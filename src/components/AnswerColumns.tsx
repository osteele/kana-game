import { Check, X } from "lucide-react";

import type { Kana } from "../kana/kana";
import type { Feedback } from "../store/gameStore";
import { getColumnIndex } from "../store/gameStore";

interface AnswerColumnsProps {
  choices: Kana[];
  position: { x: number };
  currentKana: Kana | null;
  feedback: Feedback | null;
  isShowingFeedback: boolean;
  onColumnClick: (index: number) => void;
}

export const AnswerColumns = ({
  choices,
  position,
  currentKana,
  feedback,
  isShowingFeedback,
  onColumnClick,
}: AnswerColumnsProps) => {
  const selectedColumn = getColumnIndex(position.x, choices.length);

  return (
    <div className="absolute inset-x-0 bottom-0 z-10">
      <div className="relative grid grid-cols-5 gap-2 border-t border-[#d9cdbb] bg-[#f8f2e8]/95 p-3 backdrop-blur-sm sm:gap-3 sm:p-4">
        {choices.map((choice, index) => {
          const selected = index === selectedColumn;
          const correct =
            isShowingFeedback && currentKana?.romaji === choice.romaji;
          const incorrectGuess =
            isShowingFeedback &&
            !feedback?.isCorrect &&
            feedback?.guess.romaji === choice.romaji;

          return (
            <button
              key={`${choice.kana}-${choice.romaji}`}
              type="button"
              onClick={() => onColumnClick(index)}
              aria-pressed={selected}
              aria-label={`${index + 1} ${choice.romaji}`}
              disabled={isShowingFeedback}
              className={`relative min-w-0 rounded-xl border px-1 py-4 font-display text-lg font-bold transition duration-200 sm:px-3 sm:text-xl ${
                correct
                  ? "border-[#56805a] bg-[#e4f0df] text-[#315b37] ring-2 ring-[#56805a]/30"
                  : incorrectGuess
                    ? "border-[#b54735] bg-[#f9e4df] text-[#8f382b] ring-2 ring-[#b54735]/25"
                    : selected
                      ? "-translate-y-1 border-[#294b63] bg-[#dce8ed] text-[#183b52] shadow-lg"
                      : "border-[#ddd2c2] bg-[#fffdf9] text-[#314957] shadow-sm hover:-translate-y-0.5 hover:border-[#8da0ad] hover:shadow-md"
              } disabled:cursor-default`}
            >
              <span className="absolute left-2 top-1 text-[10px] font-bold text-[#929b9f]">
                {index + 1}
              </span>
              <span>{choice.romaji}</span>
              {correct && (
                <Check className="absolute right-1 top-1 h-3.5 w-3.5" aria-hidden="true" />
              )}
              {incorrectGuess && (
                <X className="absolute right-1 top-1 h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
