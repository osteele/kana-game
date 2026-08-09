import type { ISourceOptions } from "@tsparticles/engine";

export type ParticleEffectType = "success" | "failure" | "roundComplete";
export const PARTICLE_CONFIGS: Record<ParticleEffectType, ISourceOptions> = {
  success: {
    preset: "confetti",
    fullScreen: { enable: true },
    particles: {
      color: { value: ["#b54735", "#c18d3f", "#294b63"] },
      number: { value: 12 },
      life: { duration: { value: 0.8 } },
    },
  } as ISourceOptions,
  failure: {
    preset: "confetti",
    fullScreen: { enable: true },
    particles: {
      color: { value: "#b54735" },
      number: { value: 6 },
      life: { duration: { value: 0.6 } },
    },
  } as ISourceOptions,
  roundComplete: {
    preset: "fireworks",
    fullScreen: { enable: true },
    particles: {
      number: { value: 8 },
      life: { duration: { value: 3 } },
    },
  } as ISourceOptions,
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
  const duration = type === "roundComplete" ? 4000 : 900;

  if (container) {
    setTimeout(() => container.destroy(), duration);
  }
};
