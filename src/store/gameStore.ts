import { produce } from "immer";
import { create } from "zustand";

import {
  advanceMotion,
  createRound,
  GameMode,
  getColumnIndex,
  getInitialVelocity,
  LANDING_HEIGHT,
  SpeedSetting,
} from "../game/engine";
import { CharacterSet, Kana } from "../kana/kana";
import { getMasteryLevel, KanaStatsMap } from "../stats";

export { getColumnIndex, LANDING_HEIGHT };
export { generateChoices } from "../game/engine";

export const ROUND_COMPLETE_THRESHOLD = 10;
export const SPRINT_DURATION = 60;

export type PauseReason = "help" | "manual" | "round" | "settings" | "window";

export interface Feedback {
  isCorrect: boolean;
  character: string;
  message: { en: string; ja: string };
  guess: Kana;
  responseTimeMs: number;
}

interface RetryItem {
  kana: string;
  dueQuestion: number;
}

export interface GameState {
  level: number;
  round: number;
  roundProgress: number;
  score: { correct: number; wrong: number };
  roundScore: { correct: number; wrong: number };
  elapsedTime: number;
  streak: number;
  bestStreak: number;
  difficultyScale: number;
  isPlaying: boolean;
  isGamePaused: boolean;
  isShowingFeedback: boolean;
  isRoundComplete: boolean;
  currentKana: Kana | null;
  position: { x: number; y: number };
  velocity: number;
  feedback: Feedback | null;
  writingSystem: CharacterSet;
  choices: Kana[];
  characterStats: KanaStatsMap;
  speedSetting: SpeedSetting;
  gameMode: GameMode;
  pauseReasons: PauseReason[];
  lastCorrectKana: string | null;
  questionStartedAt: number;
  roundResponseTimeMs: number;
  retryQueue: RetryItem[];
  roundMistakes: Kana[];
  masteredThisRound: string[];

  startGame: (mode?: GameMode) => void;
  endGame: () => void;
  continueRound: (mode?: GameMode) => void;
  reviewMistakes: () => void;
  updatePosition: (x?: number, y?: number) => void;
  setLevel: (level: number) => void;
  setWritingSystem: (writingSystem: CharacterSet) => void;
  setSpeedSetting: (speed: SpeedSetting) => void;
  setGameMode: (mode: GameMode) => void;
  tickTimer: () => void;
  initializeRound: () => void;
  pause: (reason: PauseReason) => void;
  resume: (reason: PauseReason) => void;
  toggleManualPause: () => void;
  animateFrame: (elapsedMilliseconds: number) => void;
  checkLanding: () => void;
  submitTypedAnswer: (answer: string) => void;
}

interface PersistedGameState {
  version: 2;
  level: number;
  writingSystem: CharacterSet;
  speedSetting: SpeedSetting;
  gameMode: GameMode;
  characterStats: KanaStatsMap;
}

const STORAGE_KEY = "kanaGameState";

const MODE_SPEED: Record<GameMode, number> = {
  learn: 0.4,
  flow: 1,
  sprint: 1.2,
  review: 0.65,
  confusion: 0.7,
  type: 0.15,
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const readNumberRecord = (value: unknown): Record<string, number> => {
  if (!isRecord(value)) return {};
  return Object.fromEntries(
    Object.entries(value).filter((entry): entry is [string, number] =>
      Number.isFinite(entry[1])
    )
  );
};

const readStats = (value: unknown): KanaStatsMap => {
  if (!isRecord(value)) return {};

  return Object.fromEntries(
    Object.entries(value).flatMap(([character, stats]) => {
      if (
        !isRecord(stats) ||
        typeof stats.correct !== "number" ||
        typeof stats.wrong !== "number"
      ) {
        return [];
      }

      return [
        [
          character,
          {
            correct: stats.correct,
            wrong: stats.wrong,
            lastSeen:
              typeof stats.lastSeen === "number" ? stats.lastSeen : undefined,
            totalResponseMs:
              typeof stats.totalResponseMs === "number"
                ? stats.totalResponseMs
                : undefined,
            confusions: readNumberRecord(stats.confusions),
          },
        ],
      ];
    })
  );
};

const isGameMode = (value: unknown): value is GameMode =>
  value === "learn" ||
  value === "flow" ||
  value === "sprint" ||
  value === "review" ||
  value === "confusion" ||
  value === "type";

const loadPersistedState = (): Omit<PersistedGameState, "version"> => {
  const defaults = {
    level: 1,
    writingSystem: "hiragana" as CharacterSet,
    speedSetting: "normal" as SpeedSetting,
    gameMode: "flow" as GameMode,
    characterStats: {},
  };

  if (typeof localStorage === "undefined") return defaults;

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed: unknown = JSON.parse(saved);
      if (isRecord(parsed)) {
        return {
          level:
            typeof parsed.level === "number" && parsed.level > 0
              ? parsed.level
              : defaults.level,
          writingSystem:
            parsed.writingSystem === "hiragana" ||
            parsed.writingSystem === "katakana" ||
            parsed.writingSystem === "both"
              ? parsed.writingSystem
              : defaults.writingSystem,
          speedSetting:
            parsed.speedSetting === "slow" ||
            parsed.speedSetting === "normal" ||
            parsed.speedSetting === "fast"
              ? parsed.speedSetting
              : defaults.speedSetting,
          gameMode: isGameMode(parsed.gameMode)
            ? parsed.gameMode
            : defaults.gameMode,
          characterStats: readStats(parsed.characterStats),
        };
      }
    }

    const legacyLevel = Number(localStorage.getItem("kanaGameLevel"));
    const legacyStats = localStorage.getItem("kanaGameStats");
    return {
      ...defaults,
      level: Number.isFinite(legacyLevel) && legacyLevel > 0 ? legacyLevel : 1,
      characterStats: legacyStats ? readStats(JSON.parse(legacyStats)) : {},
    };
  } catch {
    return defaults;
  }
};

const persistState = (state: GameState): void => {
  if (typeof localStorage === "undefined") return;

  const persisted: PersistedGameState = {
    version: 2,
    level: state.level,
    writingSystem: state.writingSystem,
    speedSetting: state.speedSetting,
    gameMode: state.gameMode,
    characterStats: state.characterStats,
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
};

const persistedState = loadPersistedState();

export const useGameStore = create<GameState>((set, get) => {
  const completeRound = (): void => {
    set(
      produce((state: GameState) => {
        state.isRoundComplete = true;
        if (!state.pauseReasons.includes("round")) {
          state.pauseReasons.push("round");
        }
        state.isGamePaused = true;
      })
    );
  };

  const submitAnswer = (guess: Kana): void => {
    const state = get();
    if (
      state.isShowingFeedback ||
      state.isRoundComplete ||
      !state.currentKana
    ) {
      return;
    }

    const currentKana = state.currentKana;
    const isCorrect = guess.romaji.toLowerCase() === currentKana.romaji;
    const now = Date.now();
    const responseTimeMs = Math.max(0, now - state.questionStartedAt);
    const previousMastery = getMasteryLevel(
      state.characterStats[currentKana.kana]
    );
    const message = isCorrect
      ? {
          en: `“${currentKana.romaji}” is the correct romaji!`,
          ja: `${currentKana.kana}が正解です`,
        }
      : {
          en: `“${guess.romaji}” is incorrect. The correct answer is “${currentKana.romaji}”.`,
          ja: `${guess.kana}は違います。正解は${currentKana.kana}です`,
        };

    set(
      produce((draft: GameState) => {
        const existing = draft.characterStats[currentKana.kana] ?? {
          correct: 0,
          wrong: 0,
        };
        const confusions = { ...existing.confusions };
        if (!isCorrect && guess.kana !== "—") {
          confusions[guess.kana] = (confusions[guess.kana] ?? 0) + 1;
        }
        draft.characterStats[currentKana.kana] = {
          correct: existing.correct + (isCorrect ? 1 : 0),
          wrong: existing.wrong + (isCorrect ? 0 : 1),
          lastSeen: now,
          totalResponseMs: (existing.totalResponseMs ?? 0) + responseTimeMs,
          confusions,
        };

        const newMastery = getMasteryLevel(
          draft.characterStats[currentKana.kana]
        );
        if (
          previousMastery !== "mastered" &&
          newMastery === "mastered" &&
          !draft.masteredThisRound.includes(currentKana.kana)
        ) {
          draft.masteredThisRound.push(currentKana.kana);
        }

        draft.lastCorrectKana = isCorrect
          ? currentKana.kana
          : draft.lastCorrectKana;
        draft.isShowingFeedback = true;
        draft.feedback = {
          isCorrect,
          character: currentKana.kana,
          guess,
          message,
          responseTimeMs,
        };
        draft.score.correct += isCorrect ? 1 : 0;
        draft.score.wrong += isCorrect ? 0 : 1;
        draft.roundScore.correct += isCorrect ? 1 : 0;
        draft.roundScore.wrong += isCorrect ? 0 : 1;
        draft.roundProgress += 1;
        draft.roundResponseTimeMs += responseTimeMs;

        if (isCorrect) {
          draft.streak += 1;
          draft.bestStreak = Math.max(draft.bestStreak, draft.streak);
          draft.difficultyScale = Math.min(
            1.3,
            MODE_SPEED[draft.gameMode] + draft.streak * 0.025
          );
        } else {
          draft.streak = 0;
          draft.difficultyScale = Math.max(
            MODE_SPEED[draft.gameMode] * 0.75,
            draft.difficultyScale - 0.1
          );
          if (!draft.roundMistakes.some((kana) => kana.kana === currentKana.kana)) {
            draft.roundMistakes.push(currentKana);
          }
          if (!draft.retryQueue.some((item) => item.kana === currentKana.kana)) {
            draft.retryQueue.push({
              kana: currentKana.kana,
              dueQuestion: draft.round + 3,
            });
          }
        }
      })
    );
    persistState(get());

    if (
      get().gameMode !== "sprint" &&
      get().roundProgress >= ROUND_COMPLETE_THRESHOLD
    ) {
      completeRound();
    }
  };

  return {
    ...persistedState,
    round: 0,
    roundProgress: 0,
    score: { correct: 0, wrong: 0 },
    roundScore: { correct: 0, wrong: 0 },
    elapsedTime: 0,
    streak: 0,
    bestStreak: 0,
    difficultyScale: MODE_SPEED[persistedState.gameMode],
    isPlaying: false,
    isGamePaused: false,
    isShowingFeedback: false,
    isRoundComplete: false,
    currentKana: null,
    position: { x: 50, y: 0 },
    velocity: 0,
    feedback: null,
    choices: [],
    pauseReasons: [],
    lastCorrectKana: null,
    questionStartedAt: 0,
    roundResponseTimeMs: 0,
    retryQueue: [],
    roundMistakes: [],
    masteredThisRound: [],

    startGame: (mode) => {
      const gameMode = mode ?? get().gameMode;
      set({
        gameMode,
        isPlaying: true,
        score: { correct: 0, wrong: 0 },
        roundScore: { correct: 0, wrong: 0 },
        roundProgress: 0,
        elapsedTime: 0,
        streak: 0,
        bestStreak: 0,
        difficultyScale: MODE_SPEED[gameMode],
        position: { x: 50, y: 0 },
        velocity: 0,
        feedback: null,
        retryQueue: [],
        roundMistakes: [],
        masteredThisRound: [],
        pauseReasons: [],
        isGamePaused: false,
        isRoundComplete: false,
        isShowingFeedback: false,
      });
      persistState(get());
      get().initializeRound();
    },

    endGame: () =>
      set({
        isPlaying: false,
        isGamePaused: false,
        isRoundComplete: false,
        isShowingFeedback: false,
        pauseReasons: [],
        feedback: null,
        currentKana: null,
      }),

    continueRound: (mode) => {
      const gameMode = mode ?? get().gameMode;
      set({
        gameMode,
        roundProgress: 0,
        roundScore: { correct: 0, wrong: 0 },
        roundResponseTimeMs: 0,
        elapsedTime: gameMode === "sprint" ? 0 : get().elapsedTime,
        roundMistakes: [],
        masteredThisRound: [],
        feedback: null,
        isShowingFeedback: false,
        isRoundComplete: false,
        pauseReasons: get().pauseReasons.filter((reason) => reason !== "round"),
        isGamePaused: get().pauseReasons.some((reason) => reason !== "round"),
        difficultyScale: MODE_SPEED[gameMode],
      });
      get().initializeRound();
    },

    reviewMistakes: () => {
      const mistakes = get().roundMistakes;
      set({
        gameMode: "review",
        retryQueue: mistakes.map((kana) => ({
          kana: kana.kana,
          dueQuestion: 0,
        })),
      });
      get().continueRound("review");
    },

    updatePosition: (x, y) =>
      set(
        produce((state: GameState) => {
          if (x !== undefined) {
            state.position.x = Math.max(0, Math.min(100, x));
          }
          if (y !== undefined) {
            state.position.y = Math.max(0, Math.min(LANDING_HEIGHT, y));
          }
        })
      ),

    setLevel: (level) => {
      set({ level });
      persistState(get());
    },

    setWritingSystem: (writingSystem) => {
      set({ writingSystem });
      persistState(get());
    },

    setSpeedSetting: (speedSetting) => {
      set({ speedSetting });
      persistState(get());
    },

    setGameMode: (gameMode) => {
      set({ gameMode });
      persistState(get());
    },

    tickTimer: () => {
      const state = get();
      if (state.isRoundComplete) return;
      const elapsedTime = state.elapsedTime + 1;
      set({ elapsedTime });
      if (state.gameMode === "sprint" && elapsedTime >= SPRINT_DURATION) {
        completeRound();
      }
    },

    initializeRound: () => {
      const state = get();
      const retry = state.retryQueue.find(
        (item) => item.dueQuestion <= state.round
      );
      const round = createRound({
        level: state.level,
        writingSystem: state.writingSystem,
        stats: state.characterStats,
        lastCorrectKana: state.lastCorrectKana,
        mode: state.gameMode,
        forcedKana: retry?.kana,
      });
      const nextRound = state.round + 1;

      set({
        currentKana: round.kana,
        round: nextRound,
        choices: round.choices,
        retryQueue: retry
          ? state.retryQueue.filter((item) => item !== retry)
          : state.retryQueue,
        position: { x: 50, y: 0 },
        velocity:
          getInitialVelocity(state.speedSetting) * state.difficultyScale,
        feedback: null,
        isShowingFeedback: false,
        questionStartedAt: Date.now(),
      });
    },

    pause: (reason) =>
      set(
        produce((state: GameState) => {
          if (!state.pauseReasons.includes(reason)) {
            state.pauseReasons.push(reason);
          }
          state.isGamePaused = true;
        })
      ),

    resume: (reason) =>
      set(
        produce((state: GameState) => {
          state.pauseReasons = state.pauseReasons.filter(
            (pauseReason) => pauseReason !== reason
          );
          state.isGamePaused = state.pauseReasons.length > 0;
        })
      ),

    toggleManualPause: () => {
      const state = get();
      if (state.pauseReasons.includes("manual")) {
        state.resume("manual");
      } else {
        state.pause("manual");
      }
    },

    animateFrame: (elapsedMilliseconds) => {
      const state = get();
      if (!state.isPlaying || state.isShowingFeedback || state.isGamePaused) {
        return;
      }

      const motion = advanceMotion(
        { y: state.position.y, velocity: state.velocity },
        state.speedSetting,
        elapsedMilliseconds,
        state.difficultyScale
      );
      set({
        velocity: motion.velocity,
        position: { ...state.position, y: motion.y },
      });
    },

    checkLanding: () => {
      const state = get();
      if (
        state.position.y < LANDING_HEIGHT ||
        state.isShowingFeedback ||
        !state.currentKana
      ) {
        return;
      }

      const column = getColumnIndex(state.position.x, state.choices.length);
      const selectedChoice = state.choices[column];
      if (state.gameMode === "type") {
        submitAnswer({ kana: "—", romaji: "—" });
      } else if (selectedChoice) {
        submitAnswer(selectedChoice);
      }
    },

    submitTypedAnswer: (answer) => {
      const state = get();
      if (!state.currentKana) return;
      const normalized = answer.trim().toLowerCase();
      const guess =
        normalized === state.currentKana.romaji
          ? state.currentKana
          : state.choices.find((choice) => choice.romaji === normalized) ?? {
              kana: normalized || "—",
              romaji: normalized || "—",
            };
      submitAnswer(guess);
    },
  };
});
