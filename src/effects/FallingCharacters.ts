import { useCallback, useEffect, useState } from "react";

export interface FallenCharacter {
  text: string;
  x: number;
  y: number;
  rotation: number;
  feedback: boolean;
  velocity: number;
  amplitude: number;
  frequency: number;
  initialX: number;
}

export const useFallingCharacters = (
  isPlaying: boolean,
  isGamePaused: boolean,
  isShowingFeedback: boolean,
  reducedMotion: boolean
) => {
  const [fallenCharacters, setFallenCharacters] = useState<FallenCharacter[]>(
    []
  );
  const [driftOffset, setDriftOffset] = useState({ x: 0, phase: 0 });

  useEffect(() => {
    if (!isPlaying || isGamePaused || reducedMotion) return;

    let animationFrame: number;
    let previousTime: number | null = null;

    const animateFrame = (time: number) => {
      const deltaTime =
        previousTime === null ? 0 : Math.min(time - previousTime, 50);
      previousTime = time;

      if (!isShowingFeedback) {
        setDriftOffset((previous) => {
          const phase = previous.phase + deltaTime * 0.0006;
          return { x: Math.sin(phase) * 2.5, phase };
        });
      }

      setFallenCharacters((previous) => {
        if (previous.length === 0) return previous;

        return previous
          .map((character) => ({
            ...character,
            x:
              character.initialX +
              Math.sin(time * character.frequency) * character.amplitude,
            y: character.y + character.velocity * deltaTime,
          }))
          .filter((character) => character.y < 100);
      });

      animationFrame = requestAnimationFrame(animateFrame);
    };

    animationFrame = requestAnimationFrame(animateFrame);
    return () => cancelAnimationFrame(animationFrame);
  }, [isPlaying, isGamePaused, isShowingFeedback, reducedMotion]);

  useEffect(() => {
    if (reducedMotion) {
      setDriftOffset({ x: 0, phase: 0 });
      setFallenCharacters([]);
    }
  }, [reducedMotion]);

  const addFallenCharacter = useCallback(
    (kana: string, x: number, isCorrect: boolean) => {
      if (reducedMotion) return;

      const initialX = x;
      setFallenCharacters((prev) => [
        ...prev,
        {
          text: kana,
          x: initialX,
          initialX,
          y: 0,
          rotation: Math.random() * 360,
          feedback: isCorrect,
          velocity: 0.03 + Math.random() * 0.02,
          amplitude: 3 + Math.random() * 2,
          frequency: 0.002 + Math.random() * 0.001,
        },
      ]);
    },
    [reducedMotion]
  );

  return {
    fallenCharacters,
    setFallenCharacters,
    driftOffset,
    addFallenCharacter,
  };
};
