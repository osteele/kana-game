import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useFallingCharacters } from "../effects/FallingCharacters";
import { useGameAudio } from "../effects/GameSound";
import {
  playParticleEffect,
  ParticleEffectType,
} from "../effects/ParticleEffects";
import { useSpeechSynthesis } from "../effects/SpeechSynthesis";
import { useReducedMotion } from "../hooks/useReducedMotion";
import {
  getColumnIndex,
  ROUND_COMPLETE_THRESHOLD,
  useGameStore,
} from "../store/gameStore";
import { AnswerColumns } from "./AnswerColumns";
import { GameHeader } from "./GameHeader";
import { HelpModal } from "./HelpModal";

const Settings = lazy(() => import("./Settings"));

const ErrorAlert = ({ message }: { message: string }) => (
  <div role="alert" className="alert alert-error mb-4">
    <span>{message}</span>
  </div>
);

const KanaGame = () => {
  const gameStore = useGameStore();
  const [showHelp, setShowHelp] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const processedFeedbackRef = useRef<object | null>(null);
  const windowPauseActiveRef = useRef(false);

  const [error, setError] = useState<string | null>(null);
  const [showKanaDetails, setShowKanaDetails] = useState(false);
  
  // Animation frame reference
  const animationFrameRef = useRef<number | null>(null);
  const previousAnimationTimeRef = useRef<number | null>(null);

  // Animation loop
  const animate = useCallback((time: number) => {
    const previousTime = previousAnimationTimeRef.current;
    previousAnimationTimeRef.current = time;
    gameStore.animateFrame(previousTime === null ? 0 : time - previousTime);
    gameStore.checkLanding();
    animationFrameRef.current = requestAnimationFrame(animate);
  }, []);

  // Handle animation lifecycle
  useEffect(() => {
    if (gameStore.isPlaying) {
      previousAnimationTimeRef.current = null;
      animationFrameRef.current = requestAnimationFrame(animate);
    }
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [gameStore.isPlaying, animate]);

  // Start game timer
  useEffect(() => {
    if (gameStore.isPlaying && !gameStore.isGamePaused) {
      timerRef.current = setInterval(() => {
        gameStore.tickTimer();
      }, 1000);
    }
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [gameStore.isPlaying, gameStore.isGamePaused]);

  const gameAudio = useGameAudio();
  const reducedMotion = useReducedMotion();

  const triggerParticleEffect = useCallback((type: ParticleEffectType) => {
    if (reducedMotion) return;

    playParticleEffect(type).catch((err) => {
        // Let errors propagate to the console for debugging
        console.error("Particle effect error:", err);
        // But also show a user-friendly message
        setError("Failed to display particle effects. See console for details.");
      });
  }, [reducedMotion]);

  const { 
    speechEnabled, 
    setSpeechEnabled, 
    speakKana,
    apiKey,
    setApiKey,
    availableVoices,
    selectedVoice,
    setSelectedVoice,
    speakSample
  } = useSpeechSynthesis();

  const { fallenCharacters, driftOffset, addFallenCharacter } =
    useFallingCharacters(
      gameStore.isPlaying,
      gameStore.isGamePaused,
      gameStore.isShowingFeedback,
      reducedMotion
    );

  useEffect(() => {
    if (!gameStore.feedback) {
      processedFeedbackRef.current = null;
      return;
    }

    if (
      gameStore.feedback === processedFeedbackRef.current ||
      !gameStore.currentKana
    ) {
      return;
    }

    processedFeedbackRef.current = gameStore.feedback;

    if (gameStore.feedback && gameStore.currentKana) {
      if (feedbackTimerRef.current) {
        clearTimeout(feedbackTimerRef.current);
      }

      const column = getColumnIndex(
        gameStore.position.x,
        gameStore.choices.length
      );
      const initialX = column * 20 + 10;
      addFallenCharacter(
        gameStore.currentKana.kana,
        initialX,
        gameStore.feedback.isCorrect
      );

      if (gameStore.feedback?.isCorrect) {
        speakKana(gameStore.feedback.message.ja);
        gameAudio.playSuccess();
        triggerParticleEffect("success");

        if (
          gameStore.score.correct > 0 &&
          gameStore.score.correct % ROUND_COMPLETE_THRESHOLD === 0
        ) {
          gameAudio.playRoundComplete();
          triggerParticleEffect("roundComplete");
        }
      } else {
        const guess = gameStore.feedback?.guess?.kana;
        if (guess) {
          speakKana(gameStore.feedback.message.ja);
        }
        gameAudio.playFailure();
        triggerParticleEffect("failure");
      }

      const isRoundComplete =
        gameStore.feedback.isCorrect &&
        gameStore.score.correct > 0 &&
        gameStore.score.correct % ROUND_COMPLETE_THRESHOLD === 0;

      // Keep milestone feedback visible for the duration of the fireworks.
      feedbackTimerRef.current = setTimeout(() => {
        feedbackTimerRef.current = null;
        const currentState = useGameStore.getState();
        if (currentState.isPlaying) {
          currentState.initializeRound();
        }
      }, isRoundComplete ? 5000 : 2000);
    }
  }, [gameStore.feedback, speakKana, addFallenCharacter]);

  useEffect(
    () => () => {
      if (feedbackTimerRef.current) {
        clearTimeout(feedbackTimerRef.current);
      }
    },
    []
  );

  const findNextColumnByLetter = (
    currentX: number,
    letter: string,
    choices: { romaji: string }[]
  ): number | null => {
    // Convert letter to lowercase for case-insensitive matching
    letter = letter.toLowerCase();

    // Find all matching columns
    const matchingColumns = choices
      .map((choice, index) => ({ index, romaji: choice.romaji }))
      .filter(({ romaji }) => romaji.toLowerCase().startsWith(letter));

    if (matchingColumns.length === 0) return null;

    // Get current column index (0-4)
    const currentColumn = getColumnIndex(currentX, choices.length);

    // Find the next matching column after the current one
    const nextMatch = matchingColumns.find(
      ({ index }) => index > currentColumn
    );

    // If found, return that column, otherwise return the first matching column
    return nextMatch ? nextMatch.index : matchingColumns[0].index;
  };

  // Handle keyboard input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!gameStore.isPlaying || showHelp || showSettings) return;

      if (gameStore.isGamePaused) {
        if (e.key === " ") {
          gameStore.resume("manual");
          e.preventDefault();
        }
        return;
      }

      if (gameStore.isShowingFeedback) {
        if ([" ", "Enter", "ArrowDown"].includes(e.key)) {
          if (feedbackTimerRef.current) {
            clearTimeout(feedbackTimerRef.current);
            feedbackTimerRef.current = null;
          }
          gameStore.initializeRound();
          e.preventDefault();
        }
        return;
      }

      switch (e.key) {
        case "ArrowLeft":
          gameStore.updatePosition(
            Math.max(0, gameStore.position.x - 5),
            gameStore.position.y
          );
          break;
        case "ArrowRight":
          gameStore.updatePosition(gameStore.position.x + 5);
          break;
        case "1":
        case "2":
        case "3":
        case "4":
        case "5":
          const columnIndex = parseInt(e.key) - 1;
          const targetX = columnIndex * 20 + 10;
          gameStore.updatePosition(targetX);
          break;
        case " ":
        case "Enter":
        case "ArrowDown":
          gameStore.updatePosition(undefined, 80);
          e.preventDefault();
          break;
        default:
          // Handle letter keys
          if (e.key.length === 1 && /^[a-zA-Z]$/.test(e.key)) {
            const nextColumn = findNextColumnByLetter(
              gameStore.position.x,
              e.key,
              gameStore.choices
            );
            if (nextColumn !== null) {
              const targetX = nextColumn * 20 + 10;
              gameStore.updatePosition(targetX);
            }
          }
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    gameStore.isPlaying,
    gameStore.isShowingFeedback,
    gameStore.isGamePaused,
    gameStore.position,
    gameStore.choices,
    showHelp,
    showSettings
  ]);

  // Handle column click/tap
  const handleColumnClick = (index: number) => {
    if (!gameStore.isPlaying || gameStore.isShowingFeedback || gameStore.isGamePaused)
      return;
    const targetX = index * 20 + 10; // 20% per column, centered at 10%

    // Get current column based on x position
    const currentColumn = getColumnIndex(
      gameStore.position.x,
      gameStore.choices.length
    );

    if (currentColumn === index) {
      // If clicking current column, drop to bottom
      gameStore.updatePosition(targetX, 80);
    } else {
      // If clicking different column, just move horizontally
      gameStore.updatePosition(targetX);
    }
  };

  const startGame = useCallback(() => {
    // Let errors propagate to console for debugging
    gameAudio.initializeAudio();
    gameStore.startGame();
    gameStore.initializeRound();
    setError(null);
  }, [gameAudio, gameStore]);

  const togglePause = useCallback(() => {
    useGameStore.getState().toggleManualPause();
  }, []);

  const toggleSettings = useCallback(() => {
    if (!showSettings) {
      gameStore.pause("settings");
    } else {
      gameStore.resume("settings");
    }
    setShowSettings(!showSettings);
  }, [showSettings]);

  const toggleHelp = useCallback(() => {
    if (!showHelp) {
      gameStore.pause("help");
    } else {
      gameStore.resume("help");
    }
    setShowHelp(!showHelp);
  }, [showHelp]);

  // Add global keyboard handlers for help
  useEffect(() => {
    const handleGlobalKeys = (e: KeyboardEvent) => {
      switch (e.key) {
        case "?":
          if (!showSettings) {
            toggleHelp();
          }
          break;
        case "Escape":
          if (showHelp) {
            toggleHelp();
          } else if (showSettings) {
            toggleSettings();
          }
          break;
      }
    };

    window.addEventListener("keydown", handleGlobalKeys);
    return () => window.removeEventListener("keydown", handleGlobalKeys);
  }, [showHelp, showSettings, toggleHelp, toggleSettings]);

  useEffect(() => {
    const pauseForWindowState = () => {
      const currentState = useGameStore.getState();
      if (!currentState.isPlaying || windowPauseActiveRef.current) return;

      windowPauseActiveRef.current = true;
      currentState.pause("window");
    };

    const resumeFromWindowState = () => {
      if (!windowPauseActiveRef.current) return;

      windowPauseActiveRef.current = false;
      useGameStore.getState().resume("window");
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        pauseForWindowState();
      } else if (document.hasFocus()) {
        resumeFromWindowState();
      }
    };

    const handleFocus = () => {
      if (!document.hidden) resumeFromWindowState();
    };

    const handleBlur = () => pauseForWindowState();

    // Add all event listeners
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", handleFocus);
    window.addEventListener("blur", handleBlur);

    // Clean up
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("blur", handleBlur);

      if (windowPauseActiveRef.current) {
        windowPauseActiveRef.current = false;
        useGameStore.getState().resume("window");
      }
    };
  }, []);

  return (
    <div className="w-full h-full max-w-2xl mx-auto p-2 sm:p-4 select-none">
      {/* Add particle containers */}
      <div
        id="successParticles"
        className="fixed inset-0 pointer-events-none z-50"
      />
      <div
        id="failureParticles"
        className="fixed inset-0 pointer-events-none z-50"
      />
      <div
        id="roundCompleteParticles"
        className="fixed inset-0 pointer-events-none z-50"
      />

      {/* Replace header with GameHeader component */}
      <GameHeader
        elapsedTime={gameStore.elapsedTime}
        score={gameStore.score}
        isPlaying={gameStore.isPlaying}
        isGamePaused={gameStore.isGamePaused}
        onTogglePause={togglePause}
        onToggleHelp={toggleHelp}
        onToggleSettings={toggleSettings}
      />

      {error && <ErrorAlert message={error} />}

      {/* Replace help modal with HelpModal component */}
      {showHelp && <HelpModal onClose={toggleHelp} />}

      {/* Settings panel */}
      {showSettings && (
        <Suspense fallback={null}>
          <Settings
            level={gameStore.level}
            setLevel={gameStore.setLevel}
            writingSystem={gameStore.writingSystem}
            setWritingSystem={gameStore.setWritingSystem}
            showKanaDetails={showKanaDetails}
            setShowKanaDetails={setShowKanaDetails}
            speedSetting={gameStore.speedSetting}
            setSpeedSetting={gameStore.setSpeedSetting}
            speechEnabled={speechEnabled}
            setSpeechEnabled={setSpeechEnabled}
            apiKey={apiKey}
            setApiKey={setApiKey}
            availableVoices={availableVoices}
            selectedVoice={selectedVoice}
            setSelectedVoice={setSelectedVoice}
            speakSample={speakSample}
            onClose={toggleSettings}
          />
        </Suspense>
      )}

      {/* Game Area */}
      {!gameStore.isPlaying ? (
        <div className="text-center mt-20">
          <button
            onClick={startGame}
            className="px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
          >
            Start Game
          </button>
        </div>
      ) : (
        <div className="relative w-full h-[500px] border-2 border-gray-200 rounded overflow-hidden">
          {/* Falling Kana */}
          {gameStore.currentKana && (
            <div
              className={`
                absolute text-4xl transform -translate-x-1/2 z-20
                ${
                  gameStore.isShowingFeedback && gameStore.feedback?.isCorrect
                    ? "text-green-600"
                    : gameStore.isShowingFeedback
                    ? "text-red-600"
                    : "bg-gradient-to-br from-[#2d5a27] to-[#8B4513] bg-clip-text text-transparent"
                }
                font-bold drop-shadow-md
                transition-[left] duration-300 ease-in-out
              `}
              style={{
                left: `${gameStore.position.x + driftOffset.x}%`,
                top: `calc(${gameStore.position.y}% - 3rem)`,
                transform: "translateX(-50%)",
              }}
            >
              {gameStore.currentKana.kana}
            </div>
          )}

          {/* Answer columns component */}
          <AnswerColumns
            choices={gameStore.choices}
            position={gameStore.position}
            currentKana={gameStore.currentKana}
            isShowingFeedback={gameStore.isShowingFeedback}
            onColumnClick={handleColumnClick}
          />

          {/* Feedback message */}
          {gameStore.feedback && (
            <div
              className={`
                absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2
                text-xl serif feedback-message
                ${gameStore.feedback.isCorrect ? "text-green-500" : "text-red-500"}
              `}
            >
              {gameStore.feedback.message.en}
            </div>
          )}
        </div>
      )}

      {/* Fallen Characters */}
      <div className="h-20 w-full relative overflow-hidden">
        {fallenCharacters.map((char, index) => (
          <div
            key={`${index}-${char.text}`}
            className={`
              absolute text-2xl font-['Yusei_Magic']
              ${char.feedback ? "text-green-800" : "text-red-800"}
              transition-transform duration-100 ease-in-out
            `}
            style={{
              left: `${char.x}%`,
              top: `${char.y}%`,
              transform: `translate(-50%, -50%) rotate(${char.rotation}deg)`,
              opacity: Math.max(0, 1 - char.y / 100),
            }}
          >
            {char.text}
          </div>
        ))}
      </div>
    </div>
  );
};

export default KanaGame;
