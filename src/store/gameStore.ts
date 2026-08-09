import { produce } from "immer";
import { create } from "zustand";

import {
  advanceMotion,
  createRound,
  getColumnIndex,
  getInitialVelocity,
  LANDING_HEIGHT,
  ROUND_COMPLETE_THRESHOLD,
  SpeedSetting,
} from "../game/engine";
import { CharacterSet, Kana } from "../kana/kana";
import { KanaStatsMap } from "../stats";

export { getColumnIndex, LANDING_HEIGHT, ROUND_COMPLETE_THRESHOLD };
export { generateChoices } from "../game/engine";

export type PauseReason = "help" | "manual" | "settings" | "window";

interface Feedback {
  isCorrect: boolean;
  character: string;
  message: { en: string; ja: string };
  guess: Kana;
}

export interface GameState {
  level: number;
  round: number;
  score: { correct: number; wrong: number };
  elapsedTime: number;
  isPlaying: boolean;
  isGamePaused: boolean;
  isShowingFeedback: boolean;
  currentKana: Kana | null;
  position: { x: number; y: number };
  velocity: number;
  feedback: Feedback | null;
  writingSystem: CharacterSet;
  choices: Kana[];
  characterStats: KanaStatsMap;
  speedSetting: SpeedSetting;
  pauseReasons: PauseReason[];
  lastCorrectKana: string | null;

  startGame: () => void;
  updatePosition: (x?: number, y?: number) => void;
  setLevel: (level: number) => void;
  setWritingSystem: (writingSystem: CharacterSet) => void;
  setSpeedSetting: (speed: SpeedSetting) => void;
  tickTimer: () => void;
  initializeRound: () => void;
  pause: (reason: PauseReason) => void;
  resume: (reason: PauseReason) => void;
  toggleManualPause: () => void;
  animateFrame: (elapsedMilliseconds: number) => void;
  checkLanding: () => void;
}

interface PersistedGameState {
  version: 1;
  level: number;
  writingSystem: CharacterSet;
  speedSetting: SpeedSetting;
  characterStats: KanaStatsMap;
}

const STORAGE_KEY = "kanaGameState";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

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
          },
        ],
      ];
    })
  );
};

const loadPersistedState = (): Omit<PersistedGameState, "version"> => {
  const defaults = {
    level: 1,
    writingSystem: "hiragana" as CharacterSet,
    speedSetting: "normal" as SpeedSetting,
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
    version: 1,
    level: state.level,
    writingSystem: state.writingSystem,
    speedSetting: state.speedSetting,
    characterStats: state.characterStats,
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
};

const persistedState = loadPersistedState();

export const useGameStore = create<GameState>((set, get) => ({
  ...persistedState,
  round: 0,
  score: { correct: 0, wrong: 0 },
  elapsedTime: 0,
  isPlaying: false,
  isGamePaused: false,
  isShowingFeedback: false,
  currentKana: null,
  position: { x: 50, y: 0 },
  velocity: 0,
  feedback: null,
  choices: [],
  pauseReasons: [],
  lastCorrectKana: null,

  startGame: () =>
    set(
      produce((state: GameState) => {
        state.isPlaying = true;
        state.score = { correct: 0, wrong: 0 };
        state.elapsedTime = 0;
        state.position = { x: 50, y: 0 };
        state.velocity = 0;
        state.feedback = null;
        state.pauseReasons = [];
        state.isGamePaused = false;
      })
    ),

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

  tickTimer: () => set((state) => ({ elapsedTime: state.elapsedTime + 1 })),

  initializeRound: () => {
    const state = get();
    const round = createRound({
      level: state.level,
      writingSystem: state.writingSystem,
      stats: state.characterStats,
      lastCorrectKana: state.lastCorrectKana,
    });

    set({
      currentKana: round.kana,
      round: state.round + 1,
      choices: round.choices,
      position: { x: 50, y: 0 },
      velocity: getInitialVelocity(state.speedSetting),
      feedback: null,
      isShowingFeedback: false,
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
      elapsedMilliseconds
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
    if (!selectedChoice) return;

    const currentKana = state.currentKana;
    const isCorrect = selectedChoice.romaji === currentKana.romaji;
    const message = isCorrect
      ? {
          en: `“${currentKana.romaji}” is the correct romaji!`,
          ja: `${currentKana.kana}が正解です`,
        }
      : {
          en: `“${selectedChoice.romaji}” is incorrect. The correct answer is “${currentKana.romaji}”.`,
          ja: `${selectedChoice.kana}は違います。正解は${currentKana.kana}です`,
        };

    set(
      produce((draft: GameState) => {
        const existing = draft.characterStats[currentKana.kana] ?? {
          correct: 0,
          wrong: 0,
        };
        draft.characterStats[currentKana.kana] = {
          correct: existing.correct + (isCorrect ? 1 : 0),
          wrong: existing.wrong + (isCorrect ? 0 : 1),
          lastSeen: Date.now(),
        };
        draft.lastCorrectKana = isCorrect
          ? currentKana.kana
          : draft.lastCorrectKana;
        draft.isShowingFeedback = true;
        draft.feedback = {
          isCorrect,
          character: currentKana.kana,
          guess: selectedChoice,
          message,
        };
        draft.score.correct += isCorrect ? 1 : 0;
        draft.score.wrong += isCorrect ? 0 : 1;
      })
    );
    persistState(get());
  },
}));
