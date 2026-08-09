import { CharacterSet, getKanaSets, getSimilarCharacters, Kana } from "../kana/kana";
import { KanaStatsMap } from "../stats";
import { getMasteryLevel, isDueForReview } from "../stats";

export const LANDING_HEIGHT = 85;

export type RandomSource = () => number;
export type SpeedSetting = "slow" | "normal" | "fast";
export type GameMode =
  | "learn"
  | "flow"
  | "sprint"
  | "review"
  | "confusion"
  | "type";

interface MotionProfile {
  initialVelocity: number;
  acceleration: number;
}

const MOTION_PROFILES: Record<SpeedSetting, MotionProfile> = {
  slow: { initialVelocity: 0.003, acceleration: 0.000009 },
  normal: { initialVelocity: 0.006, acceleration: 0.000018 },
  fast: { initialVelocity: 0.009, acceleration: 0.000036 },
};

export interface MotionState {
  y: number;
  velocity: number;
}

export interface Round {
  kana: Kana;
  choices: Kana[];
}

export const createSeededRandom = (seed: number): RandomSource => {
  let value = seed >>> 0;

  return () => {
    value += 0x6d2b79f5;
    let result = value;
    result = Math.imul(result ^ (result >>> 15), result | 1);
    result ^= result + Math.imul(result ^ (result >>> 7), result | 61);
    return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
  };
};

export const getInitialVelocity = (speed: SpeedSetting): number =>
  MOTION_PROFILES[speed].initialVelocity;

export const advanceMotion = (
  motion: MotionState,
  speed: SpeedSetting,
  elapsedMilliseconds: number,
  difficultyScale = 1
): MotionState => {
  const delta = Math.max(0, Math.min(elapsedMilliseconds, 50));
  const scale = Math.max(0.1, Math.min(difficultyScale, 1.5));
  const acceleration = MOTION_PROFILES[speed].acceleration * scale;
  const velocity = motion.velocity + acceleration * delta;
  const y = Math.min(
    LANDING_HEIGHT,
    motion.y + motion.velocity * delta + 0.5 * acceleration * delta * delta
  );

  return { y, velocity };
};

export const getColumnIndex = (positionX: number, columnCount: number): number => {
  if (columnCount <= 0) return -1;

  return Math.max(
    0,
    Math.min(columnCount - 1, Math.floor((positionX / 100) * columnCount))
  );
};

const shuffle = <T>(items: readonly T[], random: RandomSource): T[] => {
  const shuffled = [...items];

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [
      shuffled[swapIndex],
      shuffled[index],
    ];
  }

  return shuffled;
};

const getPracticeWeight = (
  kana: Kana,
  stats: KanaStatsMap,
  now: number
): number => {
  const characterStats = stats[kana.kana];
  if (!characterStats) return 6;

  const attempts = characterStats.correct + characterStats.wrong;
  const errorRate = attempts === 0 ? 0 : characterStats.wrong / attempts;
  const daysSinceSeen = characterStats.lastSeen
    ? Math.max(0, now - characterStats.lastSeen) / 86_400_000
    : 7;

  return 1 + errorRate * 6 + Math.min(daysSinceSeen / 3, 2);
};

export const getModePracticeSet = (
  kana: readonly Kana[],
  mode: GameMode,
  stats: KanaStatsMap,
  now: number
): Kana[] => {
  const availableCharacters = new Set(kana.map((character) => character.kana));
  const filtered = kana.filter((character) => {
    if (mode === "learn") {
      return getMasteryLevel(stats[character.kana]) !== "mastered";
    }
    if (mode === "review") {
      return isDueForReview(stats[character.kana], now);
    }
    if (mode === "confusion") {
      return getSimilarCharacters(character.kana, true).some((similar) =>
        availableCharacters.has(similar)
      );
    }
    return true;
  });

  return filtered.length > 0 ? filtered : [...kana];
};

export const selectAdaptiveKana = (
  kana: readonly Kana[],
  stats: KanaStatsMap,
  random: RandomSource,
  now: number
): Kana => {
  if (kana.length === 0) {
    throw new Error("Cannot select kana from an empty practice set");
  }

  const weights = kana.map((character) =>
    getPracticeWeight(character, stats, now)
  );
  const totalWeight = weights.reduce((total, weight) => total + weight, 0);
  let target = random() * totalWeight;

  for (let index = 0; index < kana.length; index += 1) {
    target -= weights[index];
    if (target <= 0) return kana[index];
  }

  return kana[kana.length - 1];
};

export const generateChoices = (
  kana: Kana,
  availableKana: readonly Kana[],
  similarCharacters: readonly string[],
  random: RandomSource
): Kana[] => {
  const visuallySimilarKana = similarCharacters
    .map((character) =>
      availableKana.find((candidate) => candidate.kana === character)
    )
    .filter((candidate): candidate is Kana => candidate !== undefined)
    .filter((candidate) => candidate.romaji !== kana.romaji);

  const seenRomaji = new Set<string>();
  const wrongChoices = shuffle(
    availableKana.filter((candidate) => candidate.romaji !== kana.romaji),
    random
  ).filter((candidate) => {
    if (seenRomaji.has(candidate.romaji)) return false;
    seenRomaji.add(candidate.romaji);
    return true;
  });

  const distractors = [
    ...visuallySimilarKana.slice(0, 2),
    ...wrongChoices.filter(
      (candidate) =>
        !visuallySimilarKana.some(
          (similar) => similar.romaji === candidate.romaji
        )
    ),
  ].slice(0, 4);

  return shuffle([...distractors, kana], random);
};

export const createRound = ({
  level,
  writingSystem,
  stats,
  lastCorrectKana,
  mode = "flow",
  forcedKana = null,
  random = Math.random,
  now = Date.now(),
}: {
  level: number;
  writingSystem: CharacterSet;
  stats: KanaStatsMap;
  lastCorrectKana: string | null;
  mode?: GameMode;
  forcedKana?: string | null;
  random?: RandomSource;
  now?: number;
}): Round => {
  const completeSet = getKanaSets(level, writingSystem);
  const modePracticeSet = getModePracticeSet(completeSet, mode, stats, now);
  const filteredSet = modePracticeSet.filter(
    (character) => character.kana !== lastCorrectKana
  );
  const practiceSet =
    filteredSet.length > 0 ? filteredSet : modePracticeSet;
  const forcedCharacter = completeSet.find(
    (character) => character.kana === forcedKana
  );
  const kana =
    forcedCharacter ?? selectAdaptiveKana(practiceSet, stats, random, now);
  const similarCharacters = getSimilarCharacters(
    kana.kana,
    writingSystem === "both"
  );

  return {
    kana,
    choices: generateChoices(kana, completeSet, similarCharacters, random),
  };
};
