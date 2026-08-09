import { Award, Target, TrendingUp } from "lucide-react";

import type { Kana } from "../kana/kana";
import { getMasteryLevel, type KanaStatsMap } from "../stats";

interface ProgressPanelProps {
  kana: Kana[];
  stats: KanaStatsMap;
}

export const ProgressPanel = ({ kana, stats }: ProgressPanelProps) => {
  const masteryCounts = kana.reduce(
    (counts, character) => {
      counts[getMasteryLevel(stats[character.kana])] += 1;
      return counts;
    },
    { new: 0, learning: 0, familiar: 0, mastered: 0 }
  );
  const visibleStats = kana.flatMap((character) => {
    const characterStats = stats[character.kana];
    return characterStats ? [characterStats] : [];
  });
  const attempts = visibleStats.reduce(
    (total, character) => total + character.correct + character.wrong,
    0
  );
  const correct = visibleStats.reduce(
    (total, character) => total + character.correct,
    0
  );
  const accuracy = attempts === 0 ? 0 : Math.round((correct / attempts) * 100);
  const masteryPercent =
    kana.length === 0 ? 0 : Math.round((masteryCounts.mastered / kana.length) * 100);
  const trouble = kana
    .filter((character) => (stats[character.kana]?.wrong ?? 0) > 0)
    .sort((left, right) => {
      const leftStats = stats[left.kana];
      const rightStats = stats[right.kana];
      const leftRate = leftStats.wrong / (leftStats.correct + leftStats.wrong);
      const rightRate = rightStats.wrong / (rightStats.correct + rightStats.wrong);
      return rightRate - leftRate;
    })
    .slice(0, 5);

  return (
    <section
      aria-labelledby="progress-heading"
      className="rounded-3xl border border-[#d9d0c1] bg-white/70 p-5 shadow-sm backdrop-blur-sm"
    >
      <div className="mb-4 flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#71808a]">
            Your progress
          </p>
          <h2 id="progress-heading" className="font-display text-xl text-[#182f46]">
            Mastery overview
          </h2>
        </div>
        <Award className="h-7 w-7 text-[#c18d3f]" aria-hidden="true" />
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl bg-[#edf1f2] p-3">
          <Target className="mb-2 h-4 w-4 text-[#294b63]" aria-hidden="true" />
          <div className="text-xl font-bold text-[#182f46]">{masteryPercent}%</div>
          <div className="text-xs text-[#65717a]">mastered</div>
        </div>
        <div className="rounded-2xl bg-[#f5ede1] p-3">
          <TrendingUp className="mb-2 h-4 w-4 text-[#9b6a2e]" aria-hidden="true" />
          <div className="text-xl font-bold text-[#182f46]">{accuracy}%</div>
          <div className="text-xs text-[#65717a]">accuracy</div>
        </div>
        <div className="rounded-2xl bg-[#f7e9e4] p-3">
          <Award className="mb-2 h-4 w-4 text-[#b54735]" aria-hidden="true" />
          <div className="text-xl font-bold text-[#182f46]">
            {masteryCounts.mastered}
          </div>
          <div className="text-xs text-[#65717a]">of {kana.length}</div>
        </div>
      </div>

      <div className="mt-4 h-2 overflow-hidden rounded-full bg-[#e5ded3]">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#294b63] to-[#b54735] transition-[width]"
          style={{ width: `${masteryPercent}%` }}
        />
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 text-xs text-[#65717a]">
        <span>{masteryCounts.learning} learning</span>
        <span>{masteryCounts.familiar} familiar</span>
        <span>{masteryCounts.new} new</span>
      </div>

      {trouble.length > 0 && (
        <div className="mt-4 border-t border-[#e1d8cb] pt-4">
          <span className="text-xs font-bold uppercase tracking-wider text-[#71808a]">
            Review next
          </span>
          <div className="mt-2 flex flex-wrap gap-2">
            {trouble.map((character) => (
              <span
                key={character.kana}
                className="rounded-full border border-[#dfc5bc] bg-[#fff7f3] px-3 py-1 font-display text-[#8f382b]"
              >
                {character.kana} · {character.romaji}
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
