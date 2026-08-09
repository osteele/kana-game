import { beforeAll, beforeEach, describe, expect, test } from "bun:test";

import { getKanaSets, getSimilarCharacters } from "../kana/kana";

const storage = new Map<string, string>();

const localStorageMock: Storage = {
  get length() {
    return storage.size;
  },
  clear: () => storage.clear(),
  getItem: (key) => storage.get(key) ?? null,
  key: (index) => [...storage.keys()][index] ?? null,
  removeItem: (key) => storage.delete(key),
  setItem: (key, value) => storage.set(key, value),
};

let gameStoreModule: typeof import("./gameStore");

beforeAll(async () => {
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: localStorageMock,
  });
  gameStoreModule = await import("./gameStore");
});

beforeEach(() => {
  storage.clear();
  gameStoreModule.useGameStore.setState({
    currentKana: null,
    choices: [],
    feedback: null,
    isPlaying: false,
    isShowingFeedback: false,
    lastCorrectKana: null,
    position: { x: 50, y: 0 },
    score: { correct: 0, wrong: 0 },
  });
});

describe("getColumnIndex", () => {
  test("keeps both horizontal boundaries inside the available columns", () => {
    expect(gameStoreModule.getColumnIndex(0, 5)).toBe(0);
    expect(gameStoreModule.getColumnIndex(100, 5)).toBe(4);
    expect(gameStoreModule.getColumnIndex(50, 0)).toBe(-1);
  });
});

describe("generateChoices", () => {
  test("returns five distinct romaji choices at higher levels", () => {
    const kana = getKanaSets(8, "both")[0];
    const similarCharacters = getSimilarCharacters(kana.kana, true);

    for (let iteration = 0; iteration < 100; iteration += 1) {
      const choices = gameStoreModule.generateChoices(
        kana,
        8,
        "both",
        similarCharacters
      );

      expect(choices).toHaveLength(5);
      expect(new Set(choices.map((choice) => choice.romaji)).size).toBe(5);
    }
  });
});

describe("checkLanding", () => {
  test("maps the right edge to the final answer column", () => {
    const choices = [
      { kana: "い", romaji: "i" },
      { kana: "う", romaji: "u" },
      { kana: "え", romaji: "e" },
      { kana: "お", romaji: "o" },
      { kana: "あ", romaji: "a" },
    ];

    gameStoreModule.useGameStore.setState({
      choices,
      currentKana: choices[4],
      isPlaying: true,
      position: { x: 100, y: gameStoreModule.LANDING_HEIGHT },
    });

    expect(() =>
      gameStoreModule.useGameStore.getState().checkLanding()
    ).not.toThrow();
    expect(
      gameStoreModule.useGameStore.getState().feedback?.isCorrect
    ).toBe(true);
    expect(gameStoreModule.useGameStore.getState().score.correct).toBe(1);
  });
});
