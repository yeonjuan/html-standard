import type { Leaf, Model } from "./model.js";

export type MatchResult =
  | { matched: true }
  /**
   * `position` is the furthest token which could not be matched. It equals the
   * number of tokens if content is missing at the end.
   */
  | { matched: false; position: number; expected: Leaf[] };

/**
 * Matches all the tokens against the model.
 *
 * Tracks the set of reachable positions rather than backtracking, so the cost
 * stays polynomial for any model.
 */
export function match<T>(
  model: Model,
  tokens: T[],
  matchesLeaf: (leaf: Leaf, token: T) => boolean,
): MatchResult {
  let furthest = 0;
  let expected: Leaf[] = [];

  const fail = (position: number, leaf: Leaf) => {
    if (position > furthest) {
      furthest = position;
      expected = [];
    }
    if (position === furthest) {
      expected.push(leaf);
    }
  };

  const step = (current: Model, starts: Set<number>): Set<number> => {
    switch (current.type) {
      case "seq":
        return current.items.reduce(
          (positions, item) => step(item, positions),
          starts,
        );
      case "choice": {
        const ends = new Set<number>();
        for (const item of current.items) {
          step(item, starts).forEach((end) => ends.add(end));
        }
        return ends;
      }
      case "repeat": {
        const ends = new Set<number>(current.min === 0 ? starts : []);
        const seen = new Set<number>();
        let positions = starts;
        for (let i = 1; i <= current.max && positions.size > 0; i++) {
          positions = step(current.item, positions);
          if (i >= current.min) {
            positions = new Set([...positions].filter((p) => !seen.has(p)));
            positions.forEach((p) => {
              seen.add(p);
              ends.add(p);
            });
          }
        }
        return ends;
      }
      default: {
        const ends = new Set<number>();
        for (const position of starts) {
          if (
            position < tokens.length &&
            matchesLeaf(current, tokens[position])
          ) {
            ends.add(position + 1);
          } else {
            fail(position, current);
          }
        }
        return ends;
      }
    }
  };

  const ends = step(model, new Set([0]));
  if (ends.has(tokens.length)) {
    return { matched: true };
  }
  const end = Math.max(0, ...ends);
  return end > furthest
    ? { matched: false, position: end, expected: [] }
    : { matched: false, position: furthest, expected };
}
