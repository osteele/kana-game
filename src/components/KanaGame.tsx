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
  ParticleEffectType,
  playParticleEffect,
} from "../effects/ParticleEffects";
import { useSpeechSynthesis } from "../effects/SpeechSynthesis";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { getKanaSets } from "../kana/kana";
import { getColumnIndex, useGameStore } from "../store/gameStore";
import { AnswerColumns } from "./AnswerColumns";
import { GameHeader } from "./GameHeader";
import { HelpModal } from "./HelpModal";
import { ModeSelect } from "./ModeSelect";
import { ProgressPanel } from "./ProgressPanel";
import { RoundSummary } from "./RoundSummary";
import { TypeAnswer } from "./TypeAnswer";

const Settings = lazy(() => import("./Settings"));

const ErrorAlert = ({ message }: { message: string }) => (
  <div
    role="alert"
    className="mb-4 rounded-xl border border-[#d9a99f] bg-[#fff0ec] p-3 text-[#8f382b]"
  >
    {message}
  </div>
);

const KanaGame = () => {
  const gameStore = useGameStore();
  const [showHelp, setShowHelp] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showKanaDetails, setShowKanaDetails] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const processedFeedbackRef = useRef<object | null>(null);
  const processedRoundCompleteRef = useRef(false);
  const windowPauseActiveRef = useRef(false);
  const animationFrameRef = useRef<number | null>(null);
  const previousAnimationTimeRef = useRef<number | null>(null);
  const gameAudio = useGameAudio();
  const reducedMotion = useReducedMotion();

  const {
    speechEnabled,
    setSpeechEnabled,
    speakKana,
    apiKey,
    setApiKey,
    availableVoices,
    selectedVoice,
    setSelectedVoice,
    speakSample,
  } = useSpeechSynthesis();

  const { fallenCharacters, driftOffset, addFallenCharacter } =
    useFallingCharacters(
      gameStore.isPlaying,
      gameStore.isGamePaused,
      gameStore.isShowingFeedback,
      reducedMotion
    );

  const animate = useCallback((time: number) => {
    const previousTime = previousAnimationTimeRef.current;
    previousAnimationTimeRef.current = time;
    const state = useGameStore.getState();
    state.animateFrame(previousTime === null ? 0 : time - previousTime);
    state.checkLanding();
    animationFrameRef.current = requestAnimationFrame(animate);
  }, []);

  useEffect(() => {
    if (gameStore.isPlaying) {
      previousAnimationTimeRef.current = null;
      animationFrameRef.current = requestAnimationFrame(animate);
    }
    return () => {
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [gameStore.isPlaying, animate]);

  useEffect(() => {
    if (gameStore.isPlaying && !gameStore.isGamePaused) {
      timerRef.current = setInterval(() => {
        useGameStore.getState().tickTimer();
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [gameStore.isPlaying, gameStore.isGamePaused]);

  const triggerParticleEffect = useCallback(
    (type: ParticleEffectType) => {
      if (reducedMotion) return;
      playParticleEffect(type).catch((particleError: unknown) => {
        console.error("Particle effect error:", particleError);
        setError("The celebration effect could not be displayed.");
      });
    },
    [reducedMotion]
  );

  useEffect(() => {
    if (
      gameStore.gameMode === "learn" &&
      gameStore.currentKana &&
      !gameStore.isShowingFeedback
    ) {
      speakKana(gameStore.currentKana.kana);
    }
  }, [gameStore.currentKana, gameStore.gameMode, gameStore.isShowingFeedback, speakKana]);

  useEffect(() => {
    const feedback = gameStore.feedback;
    if (!feedback) {
      processedFeedbackRef.current = null;
      return;
    }
    if (
      feedback === processedFeedbackRef.current ||
      !gameStore.currentKana
    ) {
      return;
    }

    processedFeedbackRef.current = feedback;
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);

    const column = getColumnIndex(
      gameStore.position.x,
      gameStore.choices.length
    );
    addFallenCharacter(
      gameStore.currentKana.kana,
      column * 20 + 10,
      feedback.isCorrect
    );
    speakKana(feedback.message.ja);

    if (feedback.isCorrect) {
      gameAudio.playSuccess();
      triggerParticleEffect("success");
    } else {
      gameAudio.playFailure();
      triggerParticleEffect("failure");
    }

    if (gameStore.isRoundComplete) return;

    feedbackTimerRef.current = setTimeout(() => {
      feedbackTimerRef.current = null;
      const state = useGameStore.getState();
      if (state.isPlaying && !state.isRoundComplete) state.initializeRound();
    }, feedback.isCorrect ? 1200 : 2200);
  }, [
    addFallenCharacter,
    gameAudio,
    gameStore.choices.length,
    gameStore.currentKana,
    gameStore.feedback,
    gameStore.isRoundComplete,
    gameStore.position.x,
    speakKana,
    triggerParticleEffect,
  ]);

  useEffect(() => {
    if (!gameStore.isRoundComplete) {
      processedRoundCompleteRef.current = false;
      return;
    }
    if (processedRoundCompleteRef.current) return;

    processedRoundCompleteRef.current = true;
    gameAudio.playRoundComplete();
    triggerParticleEffect("roundComplete");
  }, [gameAudio, gameStore.isRoundComplete, triggerParticleEffect]);

  useEffect(
    () => () => {
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    },
    []
  );

  const advanceFromFeedback = useCallback(() => {
    if (feedbackTimerRef.current) {
      clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = null;
    }
    const state = useGameStore.getState();
    if (!state.isRoundComplete) state.initializeRound();
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const state = useGameStore.getState();
      if (!state.isPlaying || showHelp || showSettings) return;

      if (state.isGamePaused) {
        if (event.key === " " && state.pauseReasons.includes("manual")) {
          state.resume("manual");
          event.preventDefault();
        }
        return;
      }

      if (state.isShowingFeedback) {
        if ([" ", "Enter", "ArrowDown"].includes(event.key)) {
          advanceFromFeedback();
          event.preventDefault();
        }
        return;
      }

      if (state.gameMode === "type") return;

      if (event.key === "ArrowLeft") {
        state.updatePosition(state.position.x - 5);
      } else if (event.key === "ArrowRight") {
        state.updatePosition(state.position.x + 5);
      } else if (["1", "2", "3", "4", "5"].includes(event.key)) {
        state.updatePosition((Number(event.key) - 1) * 20 + 10);
      } else if ([" ", "Enter", "ArrowDown"].includes(event.key)) {
        state.updatePosition(undefined, 80);
        event.preventDefault();
      } else if (/^[a-zA-Z]$/.test(event.key)) {
        const letter = event.key.toLowerCase();
        const currentColumn = getColumnIndex(
          state.position.x,
          state.choices.length
        );
        const matches = state.choices
          .map((choice, index) => ({ choice, index }))
          .filter(({ choice }) => choice.romaji.startsWith(letter));
        const next =
          matches.find(({ index }) => index > currentColumn) ?? matches[0];
        if (next) state.updatePosition(next.index * 20 + 10);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [advanceFromFeedback, showHelp, showSettings]);

  const handleColumnClick = (index: number) => {
    const state = useGameStore.getState();
    if (
      !state.isPlaying ||
      state.isShowingFeedback ||
      state.isGamePaused
    ) {
      return;
    }
    const targetX = index * 20 + 10;
    const currentColumn = getColumnIndex(
      state.position.x,
      state.choices.length
    );
    state.updatePosition(targetX, currentColumn === index ? 80 : undefined);
  };

  const startGame = useCallback(() => {
    gameAudio.initializeAudio();
    useGameStore.getState().startGame();
    setError(null);
  }, [gameAudio]);

  const togglePause = useCallback(() => {
    useGameStore.getState().toggleManualPause();
  }, []);

  const toggleSettings = useCallback(() => {
    const state = useGameStore.getState();
    if (!showSettings) state.pause("settings");
    else state.resume("settings");
    setShowSettings((visible) => !visible);
  }, [showSettings]);

  const toggleHelp = useCallback(() => {
    const state = useGameStore.getState();
    if (!showHelp) state.pause("help");
    else state.resume("help");
    setShowHelp((visible) => !visible);
  }, [showHelp]);

  useEffect(() => {
    const handleGlobalKeys = (event: KeyboardEvent) => {
      if (event.key === "?" && !showSettings) toggleHelp();
      if (event.key === "Escape") {
        if (showHelp) toggleHelp();
        else if (showSettings) toggleSettings();
      }
    };
    window.addEventListener("keydown", handleGlobalKeys);
    return () => window.removeEventListener("keydown", handleGlobalKeys);
  }, [showHelp, showSettings, toggleHelp, toggleSettings]);

  useEffect(() => {
    const pauseForWindowState = () => {
      const state = useGameStore.getState();
      if (!state.isPlaying || windowPauseActiveRef.current) return;
      windowPauseActiveRef.current = true;
      state.pause("window");
    };
    const resumeFromWindowState = () => {
      if (!windowPauseActiveRef.current) return;
      windowPauseActiveRef.current = false;
      useGameStore.getState().resume("window");
    };
    const handleVisibilityChange = () => {
      if (document.hidden) pauseForWindowState();
      else if (document.hasFocus()) resumeFromWindowState();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", resumeFromWindowState);
    window.addEventListener("blur", pauseForWindowState);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", resumeFromWindowState);
      window.removeEventListener("blur", pauseForWindowState);
      if (windowPauseActiveRef.current) {
        windowPauseActiveRef.current = false;
        useGameStore.getState().resume("window");
      }
    };
  }, []);

  const practiceKana = getKanaSets(
    gameStore.level,
    gameStore.writingSystem
  );

  return (
    <main className="min-h-screen overflow-hidden px-3 py-4 text-[#243746] sm:px-5 sm:py-6">
      <div className="pointer-events-none fixed inset-0 -z-10 paper-background" />
      <div className="mx-auto w-full max-w-5xl">
        <GameHeader
          elapsedTime={gameStore.elapsedTime}
          score={gameStore.score}
          roundProgress={gameStore.roundProgress}
          streak={gameStore.streak}
          gameMode={gameStore.gameMode}
          isPlaying={gameStore.isPlaying}
          isGamePaused={gameStore.isGamePaused}
          onTogglePause={togglePause}
          onToggleHelp={toggleHelp}
          onToggleSettings={toggleSettings}
        />

        {error && <ErrorAlert message={error} />}
        {showHelp && <HelpModal onClose={toggleHelp} />}
        {showSettings && (
          <Suspense
            fallback={
              <div role="status" className="text-center text-sm text-[#65717a]">
                Opening settings…
              </div>
            }
          >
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

        {!gameStore.isPlaying ? (
          <div className="grid gap-5 lg:grid-cols-[1.7fr_1fr] lg:items-start">
            <div className="rounded-3xl border border-[#d9d0c1] bg-[#fffdf8]/80 p-5 shadow-[0_18px_50px_rgba(65,48,33,0.08)] backdrop-blur-sm sm:p-7">
              <ModeSelect
                selectedMode={gameStore.gameMode}
                onSelect={gameStore.setGameMode}
                onStart={startGame}
              />
            </div>
            <ProgressPanel kana={practiceKana} stats={gameStore.characterStats} />
          </div>
        ) : (
          <>
            <section
              aria-label="Kana game board"
              className="relative mx-auto h-[min(64vh,570px)] min-h-[450px] max-w-3xl overflow-hidden rounded-3xl border border-[#cfc3b1] bg-[#fffdf8]/85 shadow-[0_22px_60px_rgba(65,48,33,0.12)]"
            >
              <div className="absolute inset-0 game-board-pattern" />
              <div
                className="absolute bottom-24 top-0 w-px bg-gradient-to-b from-transparent via-[#294b63]/15 to-[#294b63]/40 transition-[left] duration-300"
                style={{ left: `${gameStore.position.x}%` }}
                aria-hidden="true"
              />

              {gameStore.currentKana && (
                <div
                  className={`absolute z-20 flex h-20 w-20 items-center justify-center rounded-full border bg-[#fffdf8] font-display text-5xl font-bold shadow-[0_10px_28px_rgba(50,43,35,0.18)] transition-[left,top] duration-200 ${
                    gameStore.isShowingFeedback && gameStore.feedback?.isCorrect
                      ? "border-[#56805a] text-[#315b37]"
                      : gameStore.isShowingFeedback
                        ? "border-[#b54735] text-[#8f382b]"
                        : "border-[#cfbfaa] text-[#182f46]"
                  }`}
                  style={{
                    left: `${gameStore.position.x + driftOffset.x}%`,
                    top: `calc(${gameStore.position.y}% - 4rem)`,
                    transform: "translateX(-50%)",
                  }}
                >
                  {gameStore.currentKana.kana}
                </div>
              )}

              {gameStore.feedback && (
                <div
                  aria-live="polite"
                  className={`absolute inset-x-4 bottom-28 z-30 rounded-xl border px-4 py-3 text-center text-sm font-semibold shadow-md sm:text-base ${
                    gameStore.feedback.isCorrect
                      ? "border-[#aac6a6] bg-[#eef7e9] text-[#315b37]"
                      : "border-[#dfb0a6] bg-[#fff0ec] text-[#8f382b]"
                  }`}
                >
                  <span className="mr-2 text-base">
                    {gameStore.feedback.isCorrect ? "✓" : "✕"}
                  </span>
                  {gameStore.feedback.message.en}
                  <span className="ml-2 text-xs font-normal opacity-70">
                    {(gameStore.feedback.responseTimeMs / 1000).toFixed(1)}s
                  </span>
                </div>
              )}

              {gameStore.gameMode === "type" && gameStore.currentKana ? (
                <TypeAnswer
                  kana={gameStore.currentKana.kana}
                  disabled={
                    gameStore.isShowingFeedback || gameStore.isGamePaused
                  }
                  onSubmit={gameStore.submitTypedAnswer}
                />
              ) : (
                <AnswerColumns
                  choices={gameStore.choices}
                  position={gameStore.position}
                  currentKana={gameStore.currentKana}
                  feedback={gameStore.feedback}
                  isShowingFeedback={gameStore.isShowingFeedback}
                  onColumnClick={handleColumnClick}
                />
              )}

              {gameStore.isGamePaused && !gameStore.isRoundComplete && (
                <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#fffdf8]/70 backdrop-blur-sm">
                  <div className="rounded-2xl border border-[#d6c8b4] bg-white px-8 py-5 text-center shadow-xl">
                    <div className="font-display text-2xl text-[#182f46]">Paused</div>
                    <div className="mt-1 text-sm text-[#65717a]">Take your time.</div>
                  </div>
                </div>
              )}
            </section>

            <div className="relative mx-auto h-16 w-full max-w-3xl overflow-hidden">
              {fallenCharacters.map((character, index) => (
                <div
                  key={`${index}-${character.text}`}
                  className={`absolute font-display text-xl ${
                    character.feedback ? "text-[#51724f]" : "text-[#a14939]"
                  }`}
                  style={{
                    left: `${character.x}%`,
                    top: `${character.y}%`,
                    transform: `translate(-50%, -50%) rotate(${character.rotation}deg)`,
                    opacity: Math.max(0, 1 - character.y / 100),
                  }}
                >
                  {character.text}
                </div>
              ))}
            </div>
          </>
        )}

        {gameStore.isRoundComplete && (
          <RoundSummary
            correct={gameStore.roundScore.correct}
            wrong={gameStore.roundScore.wrong}
            bestStreak={gameStore.bestStreak}
            responseTimeMs={gameStore.roundResponseTimeMs}
            masteredKana={gameStore.masteredThisRound}
            onContinue={() => gameStore.continueRound()}
            onReview={gameStore.reviewMistakes}
            onEnd={gameStore.endGame}
          />
        )}
      </div>
    </main>
  );
};

export default KanaGame;
