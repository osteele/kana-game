import {
  Clock,
  Flame,
  HelpCircle,
  Pause,
  Play,
  Settings as SettingsIcon,
} from "lucide-react";

import type { GameMode } from "../game/engine";
import { ROUND_COMPLETE_THRESHOLD, SPRINT_DURATION } from "../store/gameStore";

interface GameHeaderProps {
  elapsedTime: number;
  score: { correct: number; wrong: number };
  roundProgress: number;
  streak: number;
  gameMode: GameMode;
  isPlaying: boolean;
  isGamePaused: boolean;
  onTogglePause: () => void;
  onToggleHelp: () => void;
  onToggleSettings: () => void;
}

const MODE_NAMES: Record<GameMode, string> = {
  learn: "Learn",
  flow: "Flow",
  sprint: "Sprint",
  review: "Review",
  confusion: "Confusion Lab",
  type: "Type",
};

const formatTime = (seconds: number) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
};

export const GameHeader = ({
  elapsedTime,
  score,
  roundProgress,
  streak,
  gameMode,
  isPlaying,
  isGamePaused,
  onTogglePause,
  onToggleHelp,
  onToggleSettings,
}: GameHeaderProps) => {
  const time =
    gameMode === "sprint"
      ? Math.max(0, SPRINT_DURATION - elapsedTime)
      : elapsedTime;
  const progress = Math.min(
    100,
    gameMode === "sprint"
      ? (elapsedTime / SPRINT_DURATION) * 100
      : (roundProgress / ROUND_COMPLETE_THRESHOLD) * 100
  );

  return (
    <header className="mb-4 rounded-2xl border border-[#d9d0c1] bg-white/75 px-3 py-3 shadow-sm backdrop-blur-sm sm:px-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#182f46] font-display text-xl text-white">
            か
          </div>
          <div className="min-w-0">
            <div className="font-display text-lg font-bold leading-none text-[#182f46]">
              Fall for Kana
            </div>
            <div className="mt-1 truncate text-xs font-bold uppercase tracking-wider text-[#b54735]">
              {isPlaying ? MODE_NAMES[gameMode] : "Japanese kana practice"}
            </div>
          </div>
        </div>

        {isPlaying && (
          <div className="hidden items-center gap-2 md:flex">
            <span className="hud-pill">
              <Clock className="h-4 w-4" /> {formatTime(time)}
            </span>
            <span className="hud-pill">✓ {score.correct}</span>
            <span className="hud-pill">✕ {score.wrong}</span>
            <span className="hud-pill">
              {gameMode === "sprint"
                ? "Timed"
                : `${roundProgress}/${ROUND_COMPLETE_THRESHOLD}`}
            </span>
            <span className="hud-pill text-[#a45a24]">
              <Flame className="h-4 w-4" /> {streak}
            </span>
          </div>
        )}

        <div className="flex items-center gap-1">
          {isPlaying && (
            <button
              type="button"
              onClick={onTogglePause}
              className="icon-button"
              aria-label={isGamePaused ? "Resume game" : "Pause game"}
            >
              {isGamePaused ? <Play /> : <Pause />}
            </button>
          )}
          <button
            type="button"
            onClick={onToggleHelp}
            className="icon-button"
            aria-label="Help"
          >
            <HelpCircle />
          </button>
          <button
            type="button"
            onClick={onToggleSettings}
            className="icon-button"
            aria-label="Settings"
          >
            <SettingsIcon />
          </button>
        </div>
      </div>

      {isPlaying && (
        <>
          <div className="mt-3 flex items-center justify-between text-xs text-[#65717a] md:hidden">
            <span>{formatTime(time)}</span>
            <span>
              ✓ {score.correct} · ✕ {score.wrong} · {roundProgress}/
              {ROUND_COMPLETE_THRESHOLD}
            </span>
            <span>🔥 {streak}</span>
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#e5ded3]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#294b63] to-[#b54735] transition-[width]"
              style={{ width: `${progress}%` }}
            />
          </div>
        </>
      )}
    </header>
  );
};
