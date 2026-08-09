export interface KanaStats {
  correct: number;
  wrong: number;
  lastSeen?: number;
  totalResponseMs?: number;
  confusions?: Record<string, number>;
}

export interface KanaStatsMap {
  [key: string]: KanaStats;
}

export type MasteryLevel = "new" | "learning" | "familiar" | "mastered";

export const getMasteryLevel = (stats?: KanaStats): MasteryLevel => {
  if (!stats || stats.correct + stats.wrong === 0) return "new";

  const attempts = stats.correct + stats.wrong;
  const accuracy = stats.correct / attempts;
  if (stats.correct >= 6 && accuracy >= 0.85) return "mastered";
  if (stats.correct >= 3 && accuracy >= 0.7) return "familiar";
  return "learning";
};

export const isDueForReview = (
  stats: KanaStats | undefined,
  now: number
): boolean => {
  if (!stats) return true;

  const attempts = stats.correct + stats.wrong;
  const accuracy = attempts === 0 ? 0 : stats.correct / attempts;
  const reviewInterval =
    getMasteryLevel(stats) === "mastered" ? 3 * 86_400_000 : 86_400_000;

  return accuracy < 0.8 || !stats.lastSeen || now - stats.lastSeen >= reviewInterval;
};
