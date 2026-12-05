import { describe, expect, it } from "bun:test";
import { runSandboxedJs, checkCodeRunRate } from "../src/app/api/code/run/route";
import { calculateUserXp } from "../src/app/api/leaderboard/route";
import { signJWT, verifyJWT } from "../src/lib/jwt";
import { ENRICHMENTS } from "../prisma/seeders/seed-enrichments";
import { CPNS_COURSES } from "../prisma/seeders/seed-cpns";
import {
  computeQuizScore,
  formatCountdown,
  projectSkdScore,
} from "../src/lib/quiz-utils";
import { shuffle, shuffleOptions } from "../src/lib/shuffle";
import { nextReview, isDue } from "../src/lib/srs";
import { scoreTryout, tryoutTotalPoints } from "../src/lib/tryout";
import { parseQuizImport } from "../src/lib/quiz-import";

describe("Learnify Sandboxed Code Runner", () => {
  it("executes JavaScript safely and captures console.log", () => {
    const output = runSandboxedJs("const x = 6 * 7; console.log('Hasil:', x);");
    expect(output).toBe("Hasil: 42");
  });

  it("transpiles and executes TypeScript cleanly", () => {
    const tsCode = `
      interface Kursus {
        judul: string;
        peserta: number;
      }
      const k: Kursus = { judul: "Learnify", peserta: 10 };
      const greet = (name: string): string => \`Halo, \${name}!\`;
      console.log(greet(k.judul), k.peserta);
    `;
    const output = runSandboxedJs(tsCode, true);
    expect(output).toBe("Halo, Learnify! 10");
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

describe("Learnify CPNS Courses", () => {
  it("provides 3 complete CPNS courses with detailed lessons and valid quizzes", () => {
    expect(CPNS_COURSES.length).toBe(3);
    const seenCourseSlugs = new Set<string>();
    const seenLessonSlugs = new Set<string>();

    for (const course of CPNS_COURSES) {
      expect(course.slug.length).toBeGreaterThan(0);
      expect(seenCourseSlugs.has(course.slug)).toBe(false);
      seenCourseSlugs.add(course.slug);
      expect(course.category).toBe("CPNS & ASN");
      expect(course.sections.length).toBeGreaterThanOrEqual(2);

      let courseQuizCount = 0;
      for (const section of course.sections) {
        expect(section.lessons.length).toBeGreaterThanOrEqual(1);
        const sectionLessonSlugs = new Set(section.lessons.map((l) => l.slug));

        for (const lesson of section.lessons) {
          expect(seenLessonSlugs.has(lesson.slug)).toBe(false);
          seenLessonSlugs.add(lesson.slug);
          const minLen = lesson.contentType === "quiz" ? 250 : 1000;
          expect(lesson.bodyText.trim().length).toBeGreaterThanOrEqual(minLen);
        }

        if (section.quizzes) {
          expect(sectionLessonSlugs.has(section.quizzes.lessonSlug)).toBe(true);
          expect(section.quizzes.items.length).toBeGreaterThanOrEqual(3);
          courseQuizCount += section.quizzes.items.length;

          for (const q of section.quizzes.items) {
            expect(q.options.length).toBe(4);
            expect(q.correctOption).toBeGreaterThanOrEqual(0);
            expect(q.correctOption).toBeLessThan(q.options.length);
            expect(q.explanation.trim().length).toBeGreaterThan(20);
          }
        }
      }

      expect(courseQuizCount).toBeGreaterThanOrEqual(4);
    }
  });
});

describe("Learnify Quiz Utils", () => {
  it("computes quiz score, percentage, and passing status accurately", () => {
    const res = computeQuizScore([0, 1, 2, 3], [0, 1, 2, null]);
    expect(res.correctCount).toBe(3);
    expect(res.total).toBe(4);
    expect(res.percent).toBe(75);
    expect(res.passed).toBe(true);

    const failRes = computeQuizScore([0, 1, 2, 3], [0, 0, 0, 0]);
    expect(failRes.correctCount).toBe(1);
    expect(failRes.percent).toBe(25);
    expect(failRes.passed).toBe(false);
  });

  it("formats countdown seconds as MM:SS", () => {
    expect(formatCountdown(0)).toBe("00:00");
    expect(formatCountdown(90)).toBe("01:30");
    expect(formatCountdown(605)).toBe("10:05");
  });

  it("computes weighted TKP points when optionScores are provided", () => {
    const res = computeQuizScore(
      [0, 2],
      [1, 2],
      0.7,
      [
        [5, 4, 3, 2],
        [2, 3, 5, 1],
      ],
    );
    expect(res.weightedPoints).toBe(9);
    expect(res.maxWeightedPoints).toBe(10);
    expect(res.percent).toBe(90);
    expect(res.passed).toBe(true);
  });

  it("projects SKD subtest score against official passing grades", () => {
    const passTwk = projectSkdScore("TWK", 20, 25);
    expect(passTwk.projectedPoints).toBe(120);
    expect(passTwk.passed).toBe(true);

    const failTiu = projectSkdScore("TIU", 5, 25);
    expect(failTiu.projectedPoints).toBe(35);
    expect(failTiu.passed).toBe(false);
  });
});

describe("Shuffle, SRS, and Tryout Scoring", () => {
  it("shuffles arrays and options while preserving correctOption and optionScores", () => {
    const arr = shuffle([1, 2, 3, 4, 5]);
    expect(arr.sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5]);

    const res = shuffleOptions(["A", "B", "C", "D"], 1, [2, 5, 3, 4]);
    expect(res.options.length).toBe(4);
    expect(res.options[res.correctOption]).toBe("B");
    expect(res.optionScores[res.correctOption]).toBe(5);
    expect(res.optionMap[res.correctOption]).toBe(1);
  });

  it("computes Leitner SRS box intervals and due checks", () => {
    const now = new Date("2026-01-01T00:00:00Z");
    const r1 = nextReview(0, true, now);
    expect(r1.box).toBe(1);
    expect(r1.dueAt.toISOString()).toBe("2026-01-02T00:00:00.000Z");
    expect(isDue(r1.dueAt, now)).toBe(false);

    const rFail = nextReview(4, false, now);
    expect(rFail.box).toBe(1);
    expect(isDue(rFail.dueAt, now)).toBe(true);
  });

  it("scores mixed TWK, TIU, and weighted TKP tryout questions", () => {
    const score = scoreTryout(
      [
        { id: "q1", subtest: "TWK", correctOption: 0, optionScores: [] },
        { id: "q2", subtest: "TIU", correctOption: 2, optionScores: [] },
        { id: "q3", subtest: "TKP", correctOption: 1, optionScores: [2, 5, 3, 4] },
      ],
      { q1: 0, q2: 1, q3: 3 },
    );
    expect(score.twkCorrect).toBe(1);
    expect(score.tiuCorrect).toBe(0);
    expect(score.tkpPoints).toBe(4);
    expect(score.tkpMaxPoints).toBe(5);
    expect(tryoutTotalPoints(score)).toBe(9);
  });

  it("parses JSON and CSV bulk quiz imports accurately", () => {
    const fromJson = parseQuizImport(
      JSON.stringify([
        {
          question: "Apa ibu kota Indonesia?",
          options: ["Bandung", "Jakarta", "Surabaya", "Medan"],
          correctOption: 1,
          optionScores: [1, 5, 2, 3],
          explanation: "Jakarta.",
        },
      ]),
    );
    expect(fromJson.length).toBe(1);
    expect(fromJson[0].correctOption).toBe(1);
    expect(fromJson[0].optionScores).toEqual([1, 5, 2, 3]);

    const fromCsv = parseQuizImport(
      `question,optionA,optionB,optionC,optionD,correctOption,explanation,optionScores\n"2+2=?",3,4,5,6,B,Empat,1|5|2|1`,
    );
    expect(fromCsv.length).toBe(1);
    expect(fromCsv[0].correctOption).toBe(1);
    expect(fromCsv[0].optionScores).toEqual([1, 5, 2, 1]);

    const fromCsv5 = parseQuizImport(
      `question,optionA,optionB,optionC,optionD,optionE,correctOption,explanation,optionScores\n"TKP 5 opsi",OpsiA,OpsiB,OpsiC,OpsiD,OpsiE,E,Skor 5 di E,1|2|3|4|5`,
    );
    expect(fromCsv5.length).toBe(1);
    expect(fromCsv5[0].options.length).toBe(5);
    expect(fromCsv5[0].correctOption).toBe(4);
    expect(fromCsv5[0].optionScores).toEqual([1, 2, 3, 4, 5]);
  });
});
