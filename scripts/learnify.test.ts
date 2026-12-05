import { describe, expect, it } from "bun:test";
import { runSandboxedJs, checkCodeRunRate } from "../src/app/api/code/run/route";
import { calculateUserXp } from "../src/app/api/leaderboard/route";
import { signJWT, verifyJWT } from "../src/lib/jwt";
import { ENRICHMENTS } from "../prisma/seeders/seed-enrichments";

describe("Learnify Sandboxed Code Runner", () => {
  it("executes JavaScript safely and captures console.log", () => {
    const output = runSandboxedJs("const x = 6 * 7; console.log('Hasil:', x);");
    expect(output).toBe("Hasil: 42");
  });

  it("transpiles and executes TypeScript cleanly", () => {
    const tsCode = `
      const greet = (name: string): string => \`Halo, \${name}!\`;
      console.log(greet("Learnify"));
    `;
    const output = runSandboxedJs(tsCode, true);
    expect(output).toBe("Halo, Learnify!");
  });

  it("blocks access to process, require, and host environment", () => {
    expect(() => runSandboxedJs("console.log(process.env)")).toThrow();
    expect(() => runSandboxedJs("const fs = require('fs');")).toThrow();
  });

  it("enforces per-user rate limit of 10 runs per minute", () => {
    const key = `test_user_${Date.now()}`;
    for (let i = 0; i < 10; i++) {
      expect(checkCodeRunRate(key)).toBe(true);
    }
    expect(checkCodeRunRate(key)).toBe(false);
  });
});

describe("Learnify Leaderboard XP", () => {
  it("computes XP from completed lessons, quizzes, and streak", () => {
    expect(
      calculateUserXp({ completedLessons: 4, passedQuizzes: 2, streak: 3 }),
    ).toBe(475);
    expect(
      calculateUserXp({ completedLessons: -1, passedQuizzes: 0, streak: 0 }),
    ).toBe(0);
  });
});

describe("Learnify JWT", () => {
  it("signs and verifies JWT payload", async () => {
    const token = await signJWT({
      userId: "u_1",
      email: "a@learnify.app",
      role: "student",
    });
    const payload = await verifyJWT(token);
    expect(payload?.userId).toBe("u_1");
    expect(payload?.role).toBe("student");
  });
});

describe("Learnify Course Enrichments", () => {
  it("provides valid lessons and quizzes for all 15 enriched courses", () => {
    expect(ENRICHMENTS.length).toBe(15);
    const seenSlugs = new Set<string>();
    for (const item of ENRICHMENTS) {
      expect(item.courseSlug.length).toBeGreaterThan(0);
      expect(seenSlugs.has(item.quizSlug)).toBe(false);
      seenSlugs.add(item.quizSlug);
      expect(item.quizIntro.trim().length).toBeGreaterThanOrEqual(500);
      for (const l of item.lessons) {
        expect(l.bodyText.trim().length).toBeGreaterThanOrEqual(1000);
        expect(seenSlugs.has(l.slug)).toBe(false);
        seenSlugs.add(l.slug);
      }
      expect(item.quizzes.length).toBe(3);
      for (const q of item.quizzes) {
        expect(q.options.length).toBe(4);
        expect(q.correctOption).toBeGreaterThanOrEqual(0);
        expect(q.correctOption).toBeLessThan(q.options.length);
      }
    }
  });
});
