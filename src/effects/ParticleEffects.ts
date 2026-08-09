import type { ISourceOptions } from "@tsparticles/engine";

export type ParticleEffectType = 'success' | 'failure' | 'roundComplete';
export const PARTICLE_CONFIGS: Record<ParticleEffectType, ISourceOptions> = {
  success: {
    preset: "confetti",
    fullScreen: { enable: true },
    particles: {
      number: { value: 50 },
      life: { duration: { value: 2 } }
    }
  } as ISourceOptions,
  failure: {
    preset: "confetti",
    fullScreen: { enable: true },
    particles: {
      color: { value: "#ff0000" },
      number: { value: 30 },
      life: { duration: { value: 1.5 } }
    }
  } as ISourceOptions,
  roundComplete: {
    preset: "fireworks",
    fullScreen: { enable: true },
    particles: {
      number: { value: 10 },
      life: { duration: { value: 3 } }
    }
  } as ISourceOptions
};

let particlesReady: Promise<
  typeof import("@tsparticles/engine").tsParticles
> | null = null;

const getParticlesEngine = () => {
  particlesReady ??= Promise.all([
    import("@tsparticles/engine"),
    import("@tsparticles/preset-confetti"),
    import("@tsparticles/preset-fireworks"),
  ]).then(async ([engine, confetti, fireworks]) => {
    await confetti.loadConfettiPreset(engine.tsParticles);
    await fireworks.loadFireworksPreset(engine.tsParticles);
    return engine.tsParticles;
  });

  return particlesReady;
};

export const playParticleEffect = async (
  type: ParticleEffectType
): Promise<void> => {
  const engine = await getParticlesEngine();
  const container = await engine.load({
    id: `${type}Particles`,
    options: PARTICLE_CONFIGS[type],
  });
  const duration = type === "roundComplete" ? 5000 : 2000;

  if (container) {
    setTimeout(() => container.destroy(), duration);
  }
};
