import { describe, expect, test } from "bun:test";

import {
  advanceMotion,
  createRound,
  createSeededRandom,
  generateChoices,
  getModePracticeSet,
  getInitialVelocity,
  LANDING_HEIGHT,
  selectAdaptiveKana,
} from "./engine";
import { getKanaSets, getSimilarCharacters } from "../kana/kana";

describe("deterministic rounds", () => {
  test("replays the same round from the same seed", () => {
    const create = () =>
      createRound({
        level: 8,
        writingSystem: "both",
        stats: {},
        lastCorrectKana: null,
        random: createSeededRandom(42),
        now: 1_000,
      });

    expect(create()).toEqual(create());
  });

  test("returns five distinct romaji choices", () => {
    const availableKana = getKanaSets(8, "both");
    const kana = availableKana[0];
    const choices = generateChoices(
      kana,
      availableKana,
      getSimilarCharacters(kana.kana, true),
      createSeededRandom(7)
    );

    expect(choices).toHaveLength(5);
    expect(new Set(choices.map((choice) => choice.romaji)).size).toBe(5);
  });
});

describe("adaptive selection", () => {
  test("gives an unseen character more selection weight", () => {
    const kana = getKanaSets(1, "hiragana").slice(0, 2);
    const stats = {
      [kana[0].kana]: { correct: 20, wrong: 0, lastSeen: 1_000 },
    };
    const selections = Array.from({ length: 100 }, (_, seed) =>
      selectAdaptiveKana(kana, stats, createSeededRandom(seed), 1_000).kana
    );

    expect(
      selections.filter((character) => character === kana[1].kana).length
    ).toBeGreaterThan(70);
  });
});

describe("game modes", () => {
  test("learn mode removes mastered kana while alternatives remain", () => {
    const kana = getKanaSets(1, "hiragana").slice(0, 2);
    const practiceSet = getModePracticeSet(
      kana,
      "learn",
      {
        [kana[0].kana]: { correct: 9, wrong: 1, lastSeen: 1_000 },
      },
      1_000
    );

    expect(practiceSet).toEqual([kana[1]]);
  });

  test("confusion mode selects characters with visual neighbors", () => {
    const practiceSet = getModePracticeSet(
      getKanaSets(10, "katakana"),
      "confusion",
      {},
      1_000
    );

    expect(practiceSet.length).toBeGreaterThan(0);
    expect(
      practiceSet.every(
        (character) => getSimilarCharacters(character.kana, true).length > 0
      )
    ).toBe(true);
  });
});

describe("time-based motion", () => {
  test("produces approximately the same position at 60 Hz and 120 Hz", () => {
    const run = (frameDuration: number) => {
      let motion = { y: 0, velocity: getInitialVelocity("normal") };
      let remaining = 1_000;
      while (remaining > 0) {
        const elapsed = Math.min(frameDuration, remaining);
        motion = advanceMotion(motion, "normal", elapsed);
        remaining -= elapsed;
      }
      return motion.y;
    };

    expect(Math.abs(run(1000 / 60) - run(1000 / 120))).toBeLessThan(0.2);
  });

  test("never advances beyond the landing height", () => {
    expect(
      advanceMotion(
        { y: LANDING_HEIGHT - 0.1, velocity: 1 },
        "fast",
        50
      ).y
    ).toBe(LANDING_HEIGHT);
  });
});
