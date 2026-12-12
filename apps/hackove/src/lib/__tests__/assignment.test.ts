import { describe, expect, test } from "bun:test";

import {
  type AssignableJudge,
  type AssignableProject,
  type AssignmentPair,
  balanced,
  batched,
  coverage,
  eligible,
} from "@/lib/assignment";

const judges = (n: number, extra: Partial<AssignableJudge> = {}): AssignableJudge[] =>
  Array.from({ length: n }, (_, i) => ({
    id: i + 1,
    tracks: [],
    ...extra,
  }));
const projects = (n: number, trackId: number | null = null): AssignableProject[] =>
  Array.from({ length: n }, (_, i) => ({
    id: (trackId ?? 0) * 100 + i + 1,
    trackId,
  }));

const reviewsOf = (pairs: { projectId: number }[]) => {
  const m = new Map<number, number>();
  for (const p of pairs) m.set(p.projectId, (m.get(p.projectId) ?? 0) + 1);
  return m;
};
const loadOf = (pairs: { judgeId: number }[]) => {
  const m = new Map<number, number>();
  for (const p of pairs) m.set(p.judgeId, (m.get(p.judgeId) ?? 0) + 1);
  return m;
};
const key = (p: { judgeId: number; projectId: number }) => `${p.judgeId}|${p.projectId}`;

describe("eligible", () => {
  test("respects tracks and conflicts", () => {
    expect(eligible({ id: 1, tracks: [] }, { id: 1, trackId: 1 })).toBe(true);
    expect(eligible({ id: 1, tracks: [1] }, { id: 1, trackId: 1 })).toBe(true);
    expect(eligible({ id: 1, tracks: [1] }, { id: 1, trackId: 2 })).toBe(false);
    expect(eligible({ id: 1, tracks: [1] }, { id: 1, trackId: null })).toBe(true);
    expect(eligible({ id: 1, tracks: [], conflicts: new Set([1]) }, { id: 1, trackId: null })).toBe(
      false
    );
  });
});

describe("balanced", () => {
  test("every project reaches the target when there are enough judges", () => {
    const ps = projects(20);
    const pairs = balanced(judges(7), ps, 3);
    const reviews = reviewsOf(pairs);
    for (const p of ps) expect(reviews.get(p.id)).toBe(3);
    expect(new Set(pairs.map(key)).size).toBe(pairs.length); // no judge reviews a project twice
  });

  test("load is balanced within one review", () => {
    const loads = [...loadOf(balanced(judges(7), projects(20), 3)).values()];
    expect(loads).toHaveLength(7);
    expect(Math.max(...loads) - Math.min(...loads)).toBeLessThanOrEqual(1);
  });

  test("never assigns across tracks a judge is limited to", () => {
    const js = [
      ...judges(3, { tracks: [1] }),
      { id: 101, tracks: [2] },
      { id: 102, tracks: [2] },
      { id: 103, tracks: [2] },
    ];
    const ps = [...projects(6, 1), ...projects(6, 2)];
    const pairs = balanced(js, ps, 2);
    const trackOf = new Map(ps.map((p) => [p.id, p.trackId]));
    const tracksOf = new Map(js.map((j) => [j.id, j.tracks]));
    for (const pair of pairs)
      expect(tracksOf.get(pair.judgeId)).toContain(trackOf.get(pair.projectId) as number);
    for (const p of ps) expect(reviewsOf(pairs).get(p.id)).toBe(2);
  });

  test("conflicts of interest are never assigned, even when that starves a project", () => {
    const js = judges(3);
    const conflicted = js.map((j, i) => (i < 2 ? { ...j, conflicts: new Set([1]) } : j));
    const pairs = balanced(conflicted, projects(4), 2);
    const onP1 = pairs.filter((p) => p.projectId === 1).map((p) => p.judgeId);
    expect(onP1).toEqual([3]);
    expect(coverage(projects(4), pairs, 2).underCovered).toEqual([1]);
  });

  test("is idempotent: re-running with existing assignments adds nothing", () => {
    const js = judges(5);
    const ps = projects(12);
    const first = balanced(js, ps, 3);
    expect(balanced(js, ps, 3, first)).toEqual([]);
  });

  test("tops up partial coverage without duplicating existing pairs", () => {
    const js = judges(5);
    const ps = projects(12);
    const existing = balanced(js, ps, 1);
    const extra = balanced(js, ps, 3, existing);
    const all = [...existing, ...extra];
    expect(new Set(all.map(key)).size).toBe(all.length);
    for (const p of ps) expect(reviewsOf(all).get(p.id)).toBe(3);
    const loads = [...loadOf(all).values()];
    expect(Math.max(...loads) - Math.min(...loads)).toBeLessThanOrEqual(1);
  });

  test("is deterministic", () => {
    expect(balanced(judges(4), projects(9), 2)).toEqual(balanced(judges(4), projects(9), 2));
  });
});

describe("batched", () => {
  test("splits projects into contiguous chunks, one review each", () => {
    const pairs = batched(judges(3), projects(10));
    expect(pairs).toHaveLength(10);
    const byJudge = (id: number) => pairs.filter((p) => p.judgeId === id).map((p) => p.projectId);
    expect(byJudge(1)).toEqual([1, 2, 3, 4]);
    expect(byJudge(2)).toEqual([5, 6, 7, 8]);
    expect(byJudge(3)).toEqual([9, 10]);
    expect(new Set(pairs.map((p: AssignmentPair) => p.batch))).toEqual(new Set([1, 2, 3]));
  });

  test("skips ineligible pairs and handles no judges", () => {
    const js = [{ id: 1, tracks: [1] }];
    expect(batched(js, [...projects(2, 1), ...projects(2, 2)]).map((p) => p.projectId)).toEqual([
      101, 102,
    ]);
    expect(batched([], projects(3))).toEqual([]);
  });
});

describe("coverage", () => {
  test("counts fully and under-covered projects", () => {
    const ps = projects(3);
    const c = coverage(ps, [{ projectId: 1 }, { projectId: 1 }, { projectId: 2 }], 2);
    expect(c).toEqual({ projects: 3, fullyCovered: 1, underCovered: [2, 3] });
  });
});
