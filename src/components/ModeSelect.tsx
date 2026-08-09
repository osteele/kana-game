import {
  BookOpen,
  Keyboard,
  RotateCcw,
  ScanSearch,
  Timer,
  Waves,
} from "lucide-react";
import type { ComponentType } from "react";

import type { GameMode } from "../game/engine";

interface ModeDefinition {
  mode: GameMode;
  name: string;
  description: string;
  badge: string;
  icon: ComponentType<{ className?: string }>;
}

export const GAME_MODES: ModeDefinition[] = [
  {
    mode: "learn",
    name: "Learn",
    description: "A gentle pace for new and developing kana.",
    badge: "Guided",
    icon: BookOpen,
  },
  {
    mode: "flow",
    name: "Flow",
    description: "Adaptive practice that follows your performance.",
    badge: "Recommended",
    icon: Waves,
  },
  {
    mode: "sprint",
    name: "Sprint",
    description: "Answer as many as you can in sixty seconds.",
    badge: "Timed",
    icon: Timer,
  },
  {
    mode: "review",
    name: "Review",
    description: "Revisit due and frequently missed characters.",
    badge: "Focused",
    icon: RotateCcw,
  },
  {
    mode: "confusion",
    name: "Confusion Lab",
    description: "Contrast kana that are easy to mix up.",
    badge: "Precision",
    icon: ScanSearch,
  },
  {
    mode: "type",
    name: "Type",
    description: "Recall romaji without multiple-choice clues.",
    badge: "Challenge",
    icon: Keyboard,
  },
];

interface ModeSelectProps {
  selectedMode: GameMode;
  onSelect: (mode: GameMode) => void;
  onStart: () => void;
}

export const ModeSelect = ({
  selectedMode,
  onSelect,
  onStart,
}: ModeSelectProps) => (
  <section aria-labelledby="mode-heading" className="space-y-5">
    <div className="text-center">
      <p className="mb-2 text-xs font-bold uppercase tracking-[0.28em] text-[#b54735]">
        Choose your practice
      </p>
      <h2 id="mode-heading" className="font-display text-3xl text-[#182f46]">
        How would you like to train?
      </h2>
    </div>

    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {GAME_MODES.map(({ mode, name, description, badge, icon: Icon }) => {
        const selected = mode === selectedMode;
        return (
          <button
            key={mode}
            type="button"
            aria-pressed={selected}
            onClick={() => onSelect(mode)}
            className={`group rounded-2xl border p-4 text-left transition duration-200 ${
              selected
                ? "border-[#b54735] bg-[#fff8ed] shadow-[0_10px_30px_rgba(104,61,34,0.12)] ring-2 ring-[#b54735]/15"
                : "border-[#d9d0c1] bg-white/75 hover:-translate-y-0.5 hover:border-[#8da0ad] hover:shadow-md"
            }`}
          >
            <div className="mb-3 flex items-start justify-between gap-3">
              <span
                className={`rounded-xl p-2 ${
                  selected
                    ? "bg-[#b54735] text-white"
                    : "bg-[#e9edf0] text-[#294b63] group-hover:bg-[#dfe7eb]"
                }`}
              >
                <Icon className="h-5 w-5" />
              </span>
              <span className="rounded-full bg-[#e9e0d2] px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#705c49]">
                {badge}
              </span>
            </div>
            <div className="font-display text-lg font-bold text-[#182f46]">
              {name}
            </div>
            <p className="mt-1 text-sm leading-5 text-[#5d6870]">
              {description}
            </p>
          </button>
        );
      })}
    </div>

    <div className="text-center">
      <button
        type="button"
        onClick={onStart}
        className="rounded-full bg-[#b54735] px-8 py-3 font-bold text-white shadow-[0_8px_20px_rgba(181,71,53,0.28)] transition hover:-translate-y-0.5 hover:bg-[#9f392b]"
      >
        Begin practice
      </button>
    </div>
  </section>
);
