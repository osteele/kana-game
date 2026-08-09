import { beforeAll, beforeEach, describe, expect, test } from "bun:test";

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
    isGamePaused: false,
    isShowingFeedback: false,
    isRoundComplete: false,
    lastCorrectKana: null,
    pauseReasons: [],
    position: { x: 50, y: 0 },
    gameMode: "flow",
    round: 0,
    elapsedTime: 0,
    score: { correct: 0, wrong: 0 },
    roundScore: { correct: 0, wrong: 0 },
    roundProgress: 0,
    roundResponseTimeMs: 0,
    streak: 0,
    bestStreak: 0,
    difficultyScale: 1,
    retryQueue: [],
    roundMistakes: [],
    masteredThisRound: [],
    characterStats: {},
  });
});

describe("learning loop", () => {
  test("tracks streaks, response time, and mastery", () => {
    const kana = { kana: "あ", romaji: "a" };
    gameStoreModule.useGameStore.setState({
      choices: [kana],
      currentKana: kana,
      isPlaying: true,
      questionStartedAt: Date.now() - 500,
      characterStats: {
        あ: { correct: 5, wrong: 0 },
      },
    });

    gameStoreModule.useGameStore.getState().submitTypedAnswer("a");
    const state = gameStoreModule.useGameStore.getState();

    expect(state.streak).toBe(1);
    expect(state.characterStats["あ"].totalResponseMs).toBeGreaterThanOrEqual(
      400
    );
    expect(state.masteredThisRound).toEqual(["あ"]);
  });

  test("requeues mistakes and records the confused character", () => {
    const kana = { kana: "シ", romaji: "shi" };
    const guess = { kana: "ツ", romaji: "tsu" };
    gameStoreModule.useGameStore.setState({
      choices: [kana, guess],
      currentKana: kana,
      isPlaying: true,
      round: 2,
      streak: 3,
      questionStartedAt: Date.now(),
    });

    gameStoreModule.useGameStore.getState().submitTypedAnswer("tsu");
    const state = gameStoreModule.useGameStore.getState();

    expect(state.streak).toBe(0);
    expect(state.difficultyScale).toBeLessThan(1);
    expect(state.retryQueue).toEqual([{ kana: "シ", dueQuestion: 5 }]);
    expect(state.characterStats["シ"].confusions).toEqual({ ツ: 1 });
    expect(state.roundMistakes).toEqual([kana]);
  });

  test("completes a standard round after ten answers", () => {
    const kana = { kana: "あ", romaji: "a" };
    gameStoreModule.useGameStore.setState({
      choices: [kana],
      currentKana: kana,
      gameMode: "flow",
      isPlaying: true,
    });

    for (let answer = 0; answer < 10; answer += 1) {
      gameStoreModule.useGameStore.setState({
        currentKana: kana,
        isShowingFeedback: false,
        feedback: null,
        questionStartedAt: Date.now(),
      });
      gameStoreModule.useGameStore.getState().submitTypedAnswer("a");
    }

    const state = gameStoreModule.useGameStore.getState();
    expect(state.roundProgress).toBe(10);
    expect(state.isRoundComplete).toBe(true);
    expect(state.pauseReasons).toContain("round");
  });

  test("keeps sprint mode open until its timer expires", () => {
    const kana = { kana: "あ", romaji: "a" };
    gameStoreModule.useGameStore.setState({
      choices: [kana],
      currentKana: kana,
      elapsedTime: gameStoreModule.SPRINT_DURATION - 1,
      gameMode: "sprint",
      isPlaying: true,
    });

    gameStoreModule.useGameStore.getState().tickTimer();
    expect(gameStoreModule.useGameStore.getState().isRoundComplete).toBe(true);
  });

  test("treats a Type mode landing as a timeout", () => {
    const kana = { kana: "あ", romaji: "a" };
    gameStoreModule.useGameStore.setState({
      choices: [kana],
      currentKana: kana,
      gameMode: "type",
      difficultyScale: 0.15,
      isPlaying: true,
      position: { x: 50, y: gameStoreModule.LANDING_HEIGHT },
      questionStartedAt: Date.now(),
    });

    gameStoreModule.useGameStore.getState().checkLanding();
    const state = gameStoreModule.useGameStore.getState();
    expect(state.feedback?.isCorrect).toBe(false);
    expect(state.feedback?.guess.romaji).toBe("—");
    expect(state.difficultyScale).toBeCloseTo(0.1125);
  });
});

describe("getColumnIndex", () => {
  test("keeps both horizontal boundaries inside the available columns", () => {
    expect(gameStoreModule.getColumnIndex(0, 5)).toBe(0);
    expect(gameStoreModule.getColumnIndex(100, 5)).toBe(4);
    expect(gameStoreModule.getColumnIndex(50, 0)).toBe(-1);
  });
});

describe("pause reasons", () => {
  test("keeps independent pauses balanced and idempotent", () => {
    const store = gameStoreModule.useGameStore.getState();
    store.pause("settings");
    gameStoreModule.useGameStore.getState().pause("settings");
    gameStoreModule.useGameStore.getState().pause("window");

    expect(gameStoreModule.useGameStore.getState().pauseReasons).toEqual([
      "settings",
      "window",
    ]);

    gameStoreModule.useGameStore.getState().resume("window");
    expect(gameStoreModule.useGameStore.getState().isGamePaused).toBe(true);

    gameStoreModule.useGameStore.getState().resume("settings");
    expect(gameStoreModule.useGameStore.getState().isGamePaused).toBe(false);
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
    expect(
      gameStoreModule.useGameStore.getState().characterStats["あ"].correct
    ).toBe(1);
  });
});
