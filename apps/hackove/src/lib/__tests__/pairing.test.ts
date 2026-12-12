import { describe, expect, test } from "bun:test";

import { nextPair } from "@/lib/pairing";

const pairKey = (a: number, b: number) => (a < b ? `${a}|${b}` : `${b}|${a}`);

describe("nextPair", () => {
  test("never repeats a pair the judge has seen, and returns null when exhausted", () => {
    const ids = [1, 2, 3, 4, 5];
    const history: { winnerId: number; loserId: number }[] = [];
    const seen = new Set<string>();
    for (let i = 0; i < 10; i++) {
      const pair = nextPair(ids, history, new Map());
      expect(pair).not.toBeNull();
      const [x, y] = pair as [number, number];
      expect(x).not.toBe(y);
      expect(seen.has(pairKey(x, y))).toBe(false);
      seen.add(pairKey(x, y));
      history.push({ winnerId: x, loserId: y });
    }
    expect(seen.size).toBe(10);
    expect(nextPair(ids, history, new Map())).toBeNull();
  });

  test("returns the only unseen pair", () => {
    const history = [
      { winnerId: 1, loserId: 2 },
      { winnerId: 3, loserId: 1 },
    ];
    const pair = nextPair([1, 2, 3], history, new Map());
    expect(pair && pairKey(pair[0], pair[1])).toBe(pairKey(2, 3));
  });

  test("needs at least two projects", () => {
    expect(nextPair([], [], new Map())).toBeNull();
    expect(nextPair([1], [], new Map())).toBeNull();
  });

  test("prefers the closest strengths among equally exposed projects", () => {
    const strengths = new Map([
      [1, 4],
      [2, 1],
      [3, 3.8],
    ]);
    const pair = nextPair([1, 2, 3], [], strengths);
    expect(pair && pairKey(pair[0], pair[1])).toBe(pairKey(1, 3));
  });

  test("prefers projects the judge has compared least", () => {
    const history = [{ winnerId: 1, loserId: 2 }];
    const pair = nextPair([1, 2, 3, 4], history, new Map());
    expect(pair && pairKey(pair[0], pair[1])).toBe(pairKey(3, 4));
  });
});
