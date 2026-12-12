import { describe, expect, test } from "bun:test";

import { judgeStats, normalizeScores, rawScore, type ScoreRow, toScoreRows } from "@/lib/scoring";

const rubric = [
  { key: "impact", weight: 0.3 },
  { key: "execution", weight: 0.35 },
  { key: "innovation", weight: 0.2 },
  { key: "presentation", weight: 0.15 },
];

const rows = (judgeId: number, raws: number[]): ScoreRow[] =>
  raws.map((raw, i) => ({ judgeId, projectId: i + 1, raw }));

describe("rawScore", () => {
  test("is the weighted mean of the marks", () => {
    expect(
      rawScore({ a: 5, b: 1 }, [
        { key: "a", weight: 3 },
        { key: "b", weight: 1 },
      ])
    ).toBe(4);
    expect(
      rawScore({ impact: 5, execution: 3, innovation: 4, presentation: 4 }, rubric)
    ).toBeCloseTo(3.95, 10);
  });

  test("weights are relative, so scaling them changes nothing", () => {
    const marks = { impact: 2, execution: 5, innovation: 3, presentation: 4 };
    const scaled = rubric.map((c) => ({ ...c, weight: c.weight * 40 }));
    expect(rawScore(marks, scaled)).toBeCloseTo(rawScore(marks, rubric), 12);
  });

  test("missing and NaN marks are skipped and the remaining weights renormalized", () => {
    expect(
      rawScore({ a: 4 }, [
        { key: "a", weight: 1 },
        { key: "b", weight: 3 },
      ])
    ).toBe(4);
    expect(
      rawScore({ a: 4, b: Number.NaN }, [
        { key: "a", weight: 1 },
        { key: "b", weight: 3 },
      ])
    ).toBe(4);
  });

  test("no usable marks scores 0", () => {
    expect(rawScore({}, rubric)).toBe(0);
    expect(rawScore({ other: 5 }, rubric)).toBe(0);
  });

  test("toScoreRows applies the rubric to DB-shaped records", () => {
    const out = toScoreRows(
      [
        {
          judgeId: 1,
          projectId: 1,
          criteria: { impact: 5, execution: 3, innovation: 4, presentation: 4 },
        },
      ],
      rubric
    );
    expect(out).toHaveLength(1);
    expect(out[0]?.raw).toBeCloseTo(3.95, 10);
  });
});

describe("normalizeScores", () => {
  test("converts each judge's scores to z-scores around their own mean", () => {
    const out = normalizeScores(rows(1, [2, 3, 4]));
    const sd = Math.sqrt(2 / 3);
    expect(out.map((r) => r.z)).toEqual([
      expect.closeTo(-1 / sd, 10),
      0,
      expect.closeTo(1 / sd, 10),
    ]);
    // Global mean 3, spread 0.9.
    expect(out[1]?.normalized).toBeCloseTo(3, 10);
    expect(out[2]?.normalized).toBeCloseTo(3 + (1 / sd) * 0.9, 10);
  });

  test("a harsh and a generous judge with the same ranking produce the same normalized scores", () => {
    const out = normalizeScores([...rows(1, [1.5, 2.5, 3.5]), ...rows(2, [3, 4, 5])]);
    for (const p of [1, 2, 3]) {
      const [a, b] = out.filter((r) => r.projectId === p);
      expect(a?.normalized).toBeCloseTo(b?.normalized ?? Number.NaN, 10);
    }
  });

  test("a flat judge (float-noisy identical scores) collapses to the global mean", () => {
    const marks = { impact: 5, execution: 3, innovation: 4, presentation: 4 };
    const flatRaw = rawScore(marks, rubric); // 3.95, not exactly representable
    const input = [
      ...rows(1, [
        flatRaw,
        rawScore({ ...marks }, rubric),
        rawScore({ ...marks }, [...rubric].reverse()),
      ]),
      ...rows(2, [1, 3, 5]),
    ];
    const globalMean = input.reduce((a, r) => a + r.raw, 0) / input.length;
    const flat = normalizeScores(input).filter((r) => r.judgeId === 1);
    expect(flat).toHaveLength(3);
    for (const r of flat) {
      expect(r.z).toBe(0);
      expect(r.normalized).toBeCloseTo(globalMean, 10);
    }
  });

  test("normalized scores are clamped to the 1–5 scale", () => {
    const low = [1, 1, 1, 1, 1, 1, 1, 1, 1, 5]; // the 5 is z = +3
    const high = [5, 5, 5, 5, 5, 5, 5, 5, 5, 1]; // the 1 is z = -3
    const mid = [4, 5, 4, 5, 4, 5, 4, 5, 4, 5];
    const out = normalizeScores([...rows(1, low), ...rows(2, high), ...rows(3, mid)]);
    for (const r of out) {
      expect(r.normalized).toBeGreaterThanOrEqual(1);
      expect(r.normalized).toBeLessThanOrEqual(5);
    }
    expect(out.find((r) => r.judgeId === 1 && r.projectId === 10)?.normalized).toBe(5);
    expect(out.find((r) => r.judgeId === 2 && r.projectId === 10)?.normalized).toBe(1);
  });

  test("empty input gives empty output", () => {
    expect(normalizeScores([])).toEqual([]);
  });
});

describe("judgeStats", () => {
  test("flags flat, harsh and generous judges", () => {
    const stats = judgeStats([
      ...rows(1, [3.95, 3.95, 3.95]),
      ...rows(2, [1, 1.5, 2]),
      ...rows(3, [4.5, 5, 4.8]),
      ...rows(4, [3, 3.5, 4]),
    ]);
    const flag = (id: number) => stats.find((s) => s.judgeId === id)?.flag;
    expect(flag(1)).toBe("flat");
    expect(flag(2)).toBe("harsh");
    expect(flag(3)).toBe("generous");
    expect(flag(4)).toBeNull();
    expect(stats.find((s) => s.judgeId === 1)?.sd).toBe(0);
  });

  test("a judge with a single review is never flagged", () => {
    const stats = judgeStats([...rows(1, [1]), ...rows(2, [4, 5]), ...rows(3, [4.5, 5])]);
    const one = stats.find((s) => s.judgeId === 1);
    expect(one?.count).toBe(1);
    expect(one?.flag).toBeNull();
  });

  test("reports count, mean, offset and sorts by mean", () => {
    const stats = judgeStats([...rows(1, [4, 5]), ...rows(2, [2, 3])]);
    expect(stats.map((s) => s.judgeId)).toEqual([2, 1]);
    expect(stats[1]).toMatchObject({ count: 2, mean: 4.5, offset: 1 });
    expect(stats[0]?.offset).toBe(-1);
  });
});
