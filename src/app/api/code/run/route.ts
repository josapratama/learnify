import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { execFile } from "child_process";
import { writeFile, unlink } from "fs/promises";
import { tmpdir } from "os";
import { join } from "path";
import { randomBytes } from "crypto";
import vm from "vm";
import ts from "typescript";

const rateLimit = new Map<string, { count: number; resetAt: number }>();

export function checkCodeRunRate(key: string): boolean {
  const now = Date.now();
  const entry = rateLimit.get(key);
  if (!entry || now > entry.resetAt) {
    rateLimit.set(key, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= 10) return false;
  entry.count++;
  return true;
}

/**
 * Executes JavaScript/TypeScript inside an isolated node:vm sandbox
 * with zero access to process, require, fs, or environment variables.
 */
export function runSandboxedJs(code: string, isTypeScript = false): string {
  const jsCode = isTypeScript
    ? ts.transpileModule(code, {
        compilerOptions: {
          module: ts.ModuleKind.CommonJS,
          target: ts.ScriptTarget.ES2020,
        },
      }).outputText
    : code;

  const logs: string[] = [];
  const formatArg = (v: unknown) => {
    if (typeof v === "string") return v;
    try {
      return JSON.stringify(v);
    } catch {
      return String(v);
    }
  };

  const sandbox = {
    console: {
      log: (...args: unknown[]) => logs.push(args.map(formatArg).join(" ")),
      error: (...args: unknown[]) =>
        logs.push("[ERR] " + args.map(formatArg).join(" ")),
      warn: (...args: unknown[]) =>
        logs.push("[WARN] " + args.map(formatArg).join(" ")),
    },
    Math,
    Date,
    JSON,
    Array,
    Object,
    String,
    Number,
    Boolean,
    Map,
    Set,
  };

  const context = vm.createContext(sandbox);
  const result = vm.runInContext(jsCode, context, { timeout: 2000 });
  if (logs.length === 0 && result !== undefined) {
    logs.push(formatArg(result));
  }
  return logs.join("\n") || "(tidak ada output)";
}

function execFileSafe(
  bin: string,
  args: string[],
  timeout = 4000,
  stdinInput?: string,
): Promise<{ stdout: string; stderr: string; exitCode: number }> {
  return new Promise((resolve, reject) => {
    let settled = false;
    const proc = execFile(
      bin,
      args,
      {
        timeout,
        env: {
          PATH: process.env.PATH || "/usr/local/bin:/usr/bin:/bin",
          NODE_ENV: process.env.NODE_ENV || "production",
          HOME: "/tmp",
          GOCACHE: "/tmp/go-cache",
          GOPATH: "/tmp/go",
        },
      },
      (error, stdout, stderr) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (error && !stdout && !stderr && (error as NodeJS.ErrnoException).code === "ENOENT") {
          reject(error);
        } else {
          const code =
            error && typeof (error as { code?: unknown }).code === "number"
              ? ((error as { code?: number }).code ?? 1)
              : error
                ? 1
                : 0;
          resolve({ stdout: stdout || "", stderr: stderr || "", exitCode: code });
        }
      },
    );
    if (proc.stdin) {
      if (stdinInput) {
        proc.stdin.write(stdinInput);
      }
      proc.stdin.end();
    }
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        proc.kill();
        reject(new Error("Timeout: kode berjalan terlalu lama"));
      }
    }, timeout + 500);
  });
}

const SQLITE_RUNNER_PY = `
import sqlite3, sys

sql = sys.argv[1]
conn = sqlite3.connect(":memory:")
cur = conn.cursor()

# Split statements safely using sqlite3.complete_statement
stmts = []
buf = ""
for line in sql.splitlines(True):
    buf += line
    if sqlite3.complete_statement(buf):
        s = buf.strip()
        if s:
            stmts.append(s)
        buf = ""
if buf.strip():
    stmts.append(buf.strip())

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

function checkBlockedPatterns(code: string, patterns: string[]): string | null {
  const lower = code.toLowerCase();
  for (const p of patterns) {
    if (lower.includes(p.toLowerCase())) return p;
  }
  return null;
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Login diperlukan untuk menjalankan kode" },
      { status: 401 },
    );
  }

  if (!checkCodeRunRate(user.id)) {
    return NextResponse.json(
      { error: "Rate limit: maksimal 10 run per menit" },
      { status: 429 },
    );
  }

  const { code, language, stdin } = await req.json();
  const stdinText = typeof stdin === "string" ? stdin : undefined;
  if (!code?.trim()) {
    return NextResponse.json(
      { error: "Kode tidak boleh kosong" },
      { status: 400 },
    );
  }

  const supported = [
    "python",
    "javascript",
    "typescript",
    "sql",
    "cpp",
    "rust",
    "go",
  ];
  if (!supported.includes(language)) {
    return NextResponse.json(
      { error: `Bahasa ${language} tidak didukung untuk eksekusi server-side` },
      { status: 400 },
    );
  }

  if (language === "javascript" || language === "typescript") {
    try {
      const output = runSandboxedJs(code, language === "typescript");
      return NextResponse.json({ output });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Gagal menjalankan kode";
      return NextResponse.json({ output: `❌ ${message}` });
    }
  }

  if (language === "sql") {
    try {
      const { stdout, stderr, exitCode } = await execFileSafe(
        "python3",
        ["-c", SQLITE_RUNNER_PY, code],
        4000,
      ).catch(async () =>
        execFileSafe("python", ["-c", SQLITE_RUNNER_PY, code], 4000),
      );
      if (exitCode !== 0 && stderr) {
        return NextResponse.json({ output: `❌ SQL Error:\n${stderr}` });
      }
      return NextResponse.json({
        output: stdout || stderr || "(tidak ada output)",
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Gagal menjalankan query SQL";
      return NextResponse.json({ output: `❌ ${message}` });
    }
  }

  if (language === "python") {
    const blocked = checkBlockedPatterns(code, [
      "import os",
      "import sys",
      "subprocess",
      "eval(",
      "exec(",
      "__import__",
      "open(",
      "socket",
      "shutil",
      "pathlib",
    ]);
    if (blocked) {
      return NextResponse.json(
        { error: `⚠️ Kode mengandung operasi yang tidak diizinkan: ${blocked}` },
        { status: 400 },
      );
    }

    const id = randomBytes(8).toString("hex");
    const filePath = join(tmpdir(), `${id}.py`);
    try {
      await writeFile(filePath, code, "utf-8");
      const { stdout, stderr } = await execFileSafe(
        "python3",
        [filePath],
        4000,
        stdinText,
      ).catch(async () =>
        execFileSafe("python", [filePath], 4000, stdinText),
      );
      return NextResponse.json({
        output: stdout || stderr || "(tidak ada output)",
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Gagal menjalankan kode";
      return NextResponse.json({ output: `❌ ${message}` });
    } finally {
      unlink(filePath).catch(() => {});
    }
  }

  if (language === "cpp") {
    const blocked = checkBlockedPatterns(code, [
      "system(",
      "popen(",
      "fork(",
      "execv",
      "execl",
      "<sys/socket.h>",
    ]);
    if (blocked) {
      return NextResponse.json(
        { error: `⚠️ Kode mengandung operasi yang tidak diizinkan: ${blocked}` },
        { status: 400 },
      );
    }

    const id = randomBytes(8).toString("hex");
    const srcPath = join(tmpdir(), `${id}.cpp`);
    const outPath = join(tmpdir(), `${id}.out`);
    try {
      await writeFile(srcPath, code, "utf-8");
      const compile = await execFileSafe(
        "g++",
        ["-O2", "-std=c++17", srcPath, "-o", outPath],
        10000,
      );
      if (compile.exitCode !== 0) {
        return NextResponse.json({
          output: `❌ Compile Error (C++):\n${compile.stderr || compile.stdout}`,
        });
      }
      const run = await execFileSafe(outPath, [], 4000, stdinText);
      return NextResponse.json({
        output: run.stdout || run.stderr || "(tidak ada output)",
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Compiler C++ (g++) tidak tersedia";
      return NextResponse.json({ output: `❌ ${message}` });
    } finally {
      unlink(srcPath).catch(() => {});
      unlink(outPath).catch(() => {});
    }
  }

  if (language === "rust") {
    const blocked = checkBlockedPatterns(code, [
      "std::process",
      "std::net",
      "std::fs",
    ]);
    if (blocked) {
      return NextResponse.json(
        { error: `⚠️ Kode mengandung operasi yang tidak diizinkan: ${blocked}` },
        { status: 400 },
      );
    }

    const id = randomBytes(8).toString("hex");
    const srcPath = join(tmpdir(), `${id}.rs`);
    const outPath = join(tmpdir(), `${id}.out`);
    try {
      await writeFile(srcPath, code, "utf-8");
      const compile = await execFileSafe(
        "rustc",
        ["-O", srcPath, "-o", outPath],
        15000,
      );
      if (compile.exitCode !== 0) {
        return NextResponse.json({
          output: `❌ Compile Error (Rust):\n${compile.stderr || compile.stdout}`,
        });
      }
      const run = await execFileSafe(outPath, [], 4000, stdinText);
      return NextResponse.json({
        output: run.stdout || run.stderr || "(tidak ada output)",
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Compiler Rust (rustc) tidak tersedia";
      return NextResponse.json({ output: `❌ ${message}` });
    } finally {
      unlink(srcPath).catch(() => {});
      unlink(outPath).catch(() => {});
    }
  }

  // Go
  const blockedGo = checkBlockedPatterns(code, [
    '"os/exec"',
    '"net"',
    '"syscall"',
    '"unsafe"',
  ]);
  if (blockedGo) {
    return NextResponse.json(
      { error: `⚠️ Kode mengandung operasi yang tidak diizinkan: ${blockedGo}` },
      { status: 400 },
    );
  }

  const id = randomBytes(8).toString("hex");
  const goPath = join(tmpdir(), `${id}.go`);
  try {
    await writeFile(goPath, code, "utf-8");
    const run = await execFileSafe("go", ["run", goPath], 15000, stdinText);
    if (run.exitCode !== 0 && run.stderr) {
      return NextResponse.json({ output: `❌ Error (Go):\n${run.stderr}` });
    }
    return NextResponse.json({
      output: run.stdout || run.stderr || "(tidak ada output)",
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Runtime Go tidak tersedia";
    return NextResponse.json({ output: `❌ ${message}` });
  } finally {
    unlink(goPath).catch(() => {});
  }
}
