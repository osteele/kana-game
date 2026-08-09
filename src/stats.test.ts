import { describe, expect, test } from "bun:test";

import { getMasteryLevel, isDueForReview } from "./stats";

describe("mastery", () => {
  test("moves characters through learning stages", () => {
    expect(getMasteryLevel()).toBe("new");
    expect(getMasteryLevel({ correct: 1, wrong: 1 })).toBe("learning");
    expect(getMasteryLevel({ correct: 4, wrong: 1 })).toBe("familiar");
    expect(getMasteryLevel({ correct: 6, wrong: 1 })).toBe("mastered");
  });

  test("schedules weak and stale characters for review", () => {
    const now = 10 * 86_400_000;
    expect(isDueForReview({ correct: 2, wrong: 2, lastSeen: now }, now)).toBe(
      true
    );
    expect(isDueForReview({ correct: 9, wrong: 1, lastSeen: now }, now)).toBe(
      false
    );
    expect(
      isDueForReview(
        { correct: 9, wrong: 1, lastSeen: now - 4 * 86_400_000 },
        now
      )
    ).toBe(true);
  });
});
