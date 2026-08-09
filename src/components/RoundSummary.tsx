import { Award, Clock3, RotateCcw, Sparkles, Target } from "lucide-react";

import { AccessibleDialog } from "./AccessibleDialog";

interface RoundSummaryProps {
  correct: number;
  wrong: number;
  bestStreak: number;
  responseTimeMs: number;
  masteredKana: string[];
  onContinue: () => void;
  onReview: () => void;
  onEnd: () => void;
}

export const RoundSummary = ({
  correct,
  wrong,
  bestStreak,
  responseTimeMs,
  masteredKana,
  onContinue,
  onReview,
  onEnd,
}: RoundSummaryProps) => {
  const attempts = correct + wrong;
  const accuracy = attempts === 0 ? 0 : Math.round((correct / attempts) * 100);
  const averageSeconds =
    attempts === 0 ? 0 : Math.round((responseTimeMs / attempts / 1000) * 10) / 10;

  return (
    <AccessibleDialog labelledBy="round-summary-title" onClose={onContinue}>
      <div className="w-[min(32rem,calc(100vw-2rem))] rounded-3xl border border-[#ded1bd] bg-[#fffdf7] p-6 shadow-2xl">
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[#f4e4c9] text-[#a56e24]">
            <Sparkles className="h-7 w-7" aria-hidden="true" />
          </div>
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#b54735]">
            Round complete
          </p>
          <h2 id="round-summary-title" className="font-display text-3xl text-[#182f46]">
            Nice practice
          </h2>
        </div>

        <div className="my-6 grid grid-cols-3 gap-3">
          <div className="rounded-2xl bg-[#edf1f2] p-3 text-center">
            <Target className="mx-auto mb-1 h-4 w-4 text-[#294b63]" />
            <div className="text-xl font-bold text-[#182f46]">{accuracy}%</div>
            <div className="text-xs text-[#65717a]">accuracy</div>
          </div>
          <div className="rounded-2xl bg-[#f5ede1] p-3 text-center">
            <Clock3 className="mx-auto mb-1 h-4 w-4 text-[#9b6a2e]" />
            <div className="text-xl font-bold text-[#182f46]">{averageSeconds}s</div>
            <div className="text-xs text-[#65717a]">average</div>
          </div>
          <div className="rounded-2xl bg-[#f7e9e4] p-3 text-center">
            <Award className="mx-auto mb-1 h-4 w-4 text-[#b54735]" />
            <div className="text-xl font-bold text-[#182f46]">{bestStreak}</div>
            <div className="text-xs text-[#65717a]">best streak</div>
          </div>
        </div>

        {masteredKana.length > 0 && (
          <div className="mb-5 rounded-2xl border border-[#ead6ae] bg-[#fff7e4] p-4 text-center">
            <div className="text-sm font-bold text-[#80591f]">Newly mastered</div>
            <div className="mt-1 font-display text-2xl text-[#182f46]">
              {masteredKana.join(" · ")}
            </div>
          </div>
        )}

        <div className="grid gap-2 sm:grid-cols-2">
          <button
            autoFocus
            type="button"
            onClick={onContinue}
            className="rounded-xl bg-[#b54735] px-4 py-3 font-bold text-white hover:bg-[#9f392b]"
          >
            Continue
          </button>
          <button
            type="button"
            onClick={onReview}
            disabled={wrong === 0}
            className="flex items-center justify-center gap-2 rounded-xl border border-[#a8b4bb] bg-white px-4 py-3 font-bold text-[#294b63] hover:bg-[#edf1f2] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <RotateCcw className="h-4 w-4" />
            Review mistakes
          </button>
        </div>
        <button
          type="button"
          onClick={onEnd}
          className="mt-3 w-full py-2 text-sm font-semibold text-[#69757c] hover:text-[#182f46]"
        >
          Return to modes
        </button>
      </div>
    </AccessibleDialog>
  );
};
