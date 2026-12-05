import http from "node:http";
import { execFile } from "node:child_process";
import { writeFile, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes } from "node:crypto";

const PORT = Number(process.env.PORT || 4000);
const SECRET = process.env.CODE_RUNNER_SECRET || "";

const MAX_CONCURRENT = 2;
const MAX_QUEUED = 8;
let activeProcs = 0;
const procQueue = [];

function acquireSlot() {
  if (activeProcs < MAX_CONCURRENT) {
    activeProcs++;
    return Promise.resolve();
  }
  if (procQueue.length >= MAX_QUEUED) {
    return Promise.reject(
      new Error("Runner sedang sibuk, silakan coba lagi sebentar"),
    );
  }
  return new Promise((resolve) => procQueue.push(resolve));
}

function releaseSlot() {
  const next = procQueue.shift();
  if (next) next();
  else activeProcs--;
}

async function execFileSafe(bin, args, timeout = 4000, stdinInput) {
  await acquireSlot();
  return new Promise((resolve, reject) => {
    let settled = false;
    const proc = execFile(
      bin,
      args,
      {
        timeout,
        env: {
          PATH: process.env.PATH || "/usr/local/bin:/usr/bin:/bin",
          HOME: "/tmp",
          GOCACHE: "/tmp/go-cache",
          GOPATH: "/tmp/go",
        },
      },
      (error, stdout, stderr) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (error && !stdout && !stderr && error.code === "ENOENT") {
          reject(error);
        } else {
          const code =
            error && typeof error.code === "number" ? error.code : error ? 1 : 0;
          resolve({ stdout: stdout || "", stderr: stderr || "", exitCode: code });
        }
      },
    );
    if (proc.stdin) {
      proc.stdin.on("error", () => {});
      if (stdinInput) proc.stdin.write(stdinInput);
      proc.stdin.end();
    }
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        proc.kill("SIGKILL");
        reject(new Error("Timeout: kode berjalan terlalu lama"));
      }
    }, timeout + 500);
  }).finally(releaseSlot);
}

function execLimited(bin, args, timeout = 4000, stdinInput) {
  const script =
    'ulimit -t 10 -f 4096 -n 64 -v 786432 2>/dev/null; exec "$@"';
  return execFileSafe("sh", ["-c", script, "sh", bin, ...args], timeout, stdinInput);
}

const SQLITE_RUNNER_PY = `
import sqlite3, sys
sql = sys.argv[1]
conn = sqlite3.connect(":memory:")
cur = conn.cursor()
stmts, buf = [], ""
for line in sql.splitlines(True):
    buf += line
    if sqlite3.complete_statement(buf):
        s = buf.strip()
        if s: stmts.append(s)
        buf = ""
if buf.strip(): stmts.append(buf.strip())
outputs = []
for stmt in stmts:
    cur.execute(stmt)
    if cur.description:
        cols = [d[0] for d in cur.description]
        rows = cur.fetchall()
        str_rows = [[("NULL" if v is None else str(v)) for v in r] for r in rows]
        widths = [max([len(cols[i])] + [len(r[i]) for r in str_rows]) for i in range(len(cols))]
        header = " | ".join(cols[i].ljust(widths[i]) for i in range(len(cols)))
        sep = "-+-".join("-" * widths[i] for i in range(len(cols)))
        lines = [header, sep] + [" | ".join(r[i].ljust(widths[i]) for i in range(len(cols))) for r in str_rows]
        lines.append(f"({len(rows)} baris)")
        outputs.append("\\n".join(lines))
    else:
        rc = cur.rowcount if cur.rowcount != -1 else 0
        outputs.append(f"OK ({rc} baris terpengaruh)")
conn.commit()
print("\\n\\n".join(outputs) if outputs else "(tidak ada output)")
`;

async function handleRun({ code, language, stdin }) {
  const id = randomBytes(8).toString("hex");
  if (language === "sql") {
    const res = await execFileSafe("python3", ["-c", SQLITE_RUNNER_PY, code], 4000);
    if (res.exitCode !== 0 && res.stderr) return `❌ SQL Error:\n${res.stderr}`;
    return res.stdout || res.stderr || "(tidak ada output)";
  }
  if (language === "python") {
    const filePath = join(tmpdir(), `${id}.py`);
    try {
      await writeFile(filePath, code, "utf-8");
      const res = await execLimited("python3", [filePath], 4000, stdin);
      return res.stdout || res.stderr || "(tidak ada output)";
    } finally {
      unlink(filePath).catch(() => {});
    }
  }
  if (language === "cpp") {
    const src = join(tmpdir(), `${id}.cpp`);
    const out = join(tmpdir(), `${id}.out`);
    try {
      await writeFile(src, code, "utf-8");
      const comp = await execFileSafe("g++", ["-O2", "-std=c++17", src, "-o", out], 10000);
      if (comp.exitCode !== 0) return `❌ Compile Error (C++):\n${comp.stderr || comp.stdout}`;
      const run = await execLimited(out, [], 4000, stdin);
      return run.stdout || run.stderr || "(tidak ada output)";
    } finally {
      unlink(src).catch(() => {});
      unlink(out).catch(() => {});
    }
  }
  if (language === "rust") {
    const src = join(tmpdir(), `${id}.rs`);
    const out = join(tmpdir(), `${id}.out`);
    try {
      await writeFile(src, code, "utf-8");
      const comp = await execFileSafe("rustc", ["-O", src, "-o", out], 15000);
      if (comp.exitCode !== 0) return `❌ Compile Error (Rust):\n${comp.stderr || comp.stdout}`;
      const run = await execLimited(out, [], 4000, stdin);
      return run.stdout || run.stderr || "(tidak ada output)";
    } finally {
      unlink(src).catch(() => {});
      unlink(out).catch(() => {});
    }
  }
  if (language === "go") {
    const src = join(tmpdir(), `${id}.go`);
    const bin = join(tmpdir(), `${id}.gobin`);
    try {
      await writeFile(src, code, "utf-8");
      const comp = await execFileSafe("go", ["build", "-o", bin, src], 60000);
      if (comp.exitCode !== 0) return `❌ Compile Error (Go):\n${comp.stderr || comp.stdout}`;
      const run = await execLimited(bin, [], 4000, stdin);
      return run.stdout || run.stderr || "(tidak ada output)";
    } finally {
      unlink(src).catch(() => {});
      unlink(bin).catch(() => {});
    }
  }
  return `Bahasa ${language} tidak didukung oleh runner`;
}

const server = http.createServer(async (req, res) => {
  if (req.method === "GET" && req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true }));
    return;
  }
  if (req.method !== "POST" || req.url !== "/run") {
    res.writeHead(404);
    res.end();
    return;
  }
  if (SECRET && req.headers["x-runner-secret"] !== SECRET) {
    res.writeHead(401, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Unauthorized" }));
    return;
  }

  let raw = "";
  let tooLarge = false;
  req.on("data", (chunk) => {
    if (tooLarge) return;
    raw += chunk;
    if (raw.length > 200_000) {
      tooLarge = true;
      res.writeHead(413, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Kode terlalu besar (maks 200KB)" }));
      req.destroy();
    }
  });
  req.on("end", async () => {
    if (tooLarge) return;
    try {
      const body = JSON.parse(raw);
      const output = await handleRun(body);
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ output }));
    } catch (err) {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          output: `❌ ${err instanceof Error ? err.message : "Gagal menjalankan kode"}`,
        }),
      );
    }
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`learnify-code-runner listening on :${PORT}`);
});
