import {
  Clock,
  HelpCircle,
  Pause,
  Play,
  Settings as SettingsIcon,
} from "lucide-react";

interface GameHeaderProps {
  elapsedTime: number;
  score: { correct: number; wrong: number };
  isPlaying: boolean;
  isGamePaused: boolean;
  onTogglePause: () => void;
  onToggleHelp: () => void;
  onToggleSettings: () => void;
}

const formatTime = (seconds: number) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
};

export const GameHeader = ({
  elapsedTime,
  score,
  isPlaying,
  isGamePaused,
  onTogglePause,
  onToggleHelp,
  onToggleSettings,
}: GameHeaderProps) => (
  <div className="flex justify-between items-center mb-4">
    <div className="flex items-center space-x-4">
      <Clock className="w-5 h-5" aria-hidden="true" />
      <span className="text-lg" aria-label={`Time elapsed: ${formatTime(elapsedTime)}`}>
        {formatTime(elapsedTime)}
      </span>
      <div className="text-lg" aria-label={`Score: ${score.correct} correct, ${score.wrong} incorrect`}>
        <span aria-hidden="true">✓</span> {score.correct} | <span aria-hidden="true">✗</span> {score.wrong}
      </div>
    </div>
    <div className="flex items-center space-x-2">
      {isPlaying && (
        <button
          onClick={onTogglePause}
          className="p-2 rounded hover:bg-gray-100"
          aria-label={isGamePaused ? "Resume game" : "Pause game"}
          tabIndex={-1}
        >
          {isGamePaused ? (
            <Play className="w-5 h-5" aria-hidden="true" />
          ) : (
            <Pause className="w-5 h-5" aria-hidden="true" />
          )}
        </button>
      )}
      <button
        onClick={onToggleHelp}
        className="p-2 rounded hover:bg-gray-100"
        aria-label="Show help and controls"
      >
        <HelpCircle className="w-5 h-5" aria-hidden="true" />
      </button>
      <button
        onClick={onToggleSettings}
        className="p-2 rounded hover:bg-gray-100"
        aria-label="Open game settings"
      >
        <SettingsIcon className="w-5 h-5" aria-hidden="true" />
      </button>
    </div>
  </div>
);
