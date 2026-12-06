// Local synthetic switch sounds. Audio is created only inside a visitor gesture.
export const CLICK_PROFILES = {
  cover: { durationMs: 60, contact: 920, body: 140, decay: 0.015 },
  "cart-add": { durationMs: 45, contact: 2400, body: 410, decay: 0.009 },
  "cart-remove": { durationMs: 52, contact: 1350, body: 220, decay: 0.011 },
  nav: { durationMs: 35, contact: 3400, body: 660, decay: 0.006 },
} as const;
export type ClickKind = keyof typeof CLICK_PROFILES;
export function isClickKind(value: string | undefined): value is ClickKind {
  return value !== undefined && Object.hasOwn(CLICK_PROFILES, value);
}
/**
 * Motion sounds: a panel locking together, a panel coming apart, the sun rising.
 * Softer than the clicks, and never closer together than MOTION_GAP_MS.
 */
export const MOTION_PROFILES = {
  assemble: { durationMs: 120, level: 0.55 },
  apart: { durationMs: 80, level: 0.35 },
  rise: { durationMs: 260, level: 0.4 },
} as const;
export type MotionKind = keyof typeof MOTION_PROFILES;
export const MOTION_GAP_MS = 160;
const CLICK_GAIN = 0.085;
type AudioContextConstructor = typeof AudioContext;

function buildClick(context: AudioContext, kind: ClickKind): AudioBuffer {
  const profile = CLICK_PROFILES[kind];
  const length = Math.round((context.sampleRate * profile.durationMs) / 1000);
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const samples = buffer.getChannelData(0);
  let noise = 1977;
  for (let index = 0; index < length; index += 1) {
    const t = index / context.sampleRate;
    noise = (noise * 16807) % 2147483647;
    const snap = (noise / 1073741823.5 - 1) * Math.exp(-t / 0.003) * 0.24;
    const contact = Math.sin(2 * Math.PI * profile.contact * t) * Math.exp(-t / 0.004) * 0.3;
    const body = Math.sin(2 * Math.PI * profile.body * t) * Math.exp(-t / profile.decay) * 0.4;
    const tail = Math.min(1, (length - index) / (length * 0.25));
    samples[index] = (snap + contact + body) * tail;
  }
  return buffer;
}

function buildMotion(context: AudioContext, kind: MotionKind): AudioBuffer {
  const profile = MOTION_PROFILES[kind];
  const length = Math.round((context.sampleRate * profile.durationMs) / 1000);
  const total = profile.durationMs / 1000;
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const samples = buffer.getChannelData(0);
  const knock = (t: number, at: number, hz: number, decay: number) =>
    t < at ? 0 : Math.sin(2 * Math.PI * hz * (t - at)) * Math.exp(-(t - at) / decay);
  for (let index = 0; index < length; index += 1) {
    const t = index / context.sampleRate;
    let value: number;
    if (kind === "assemble") {
      // Two pieces meeting: a low knock, then a higher latch.
      value = knock(t, 0, 170, 0.018) * 0.6 + knock(t, 0.05, 310, 0.014) * 0.4;
    } else if (kind === "apart") {
      value = knock(t, 0, 120, 0.02);
    } else {
      // A short rising tone with a soft start and end.
      const hz = 220 + 300 * (t / total);
      value = Math.sin(2 * Math.PI * hz * t) * Math.sin(Math.PI * (t / total)) ** 2;
    }
    const tail = Math.min(1, (length - index) / (length * 0.25));
    samples[index] = value * tail * profile.level;
  }
  return buffer;
}

/** One soft tick per step, pitched by its level (0–1): a row of bars appearing one by one. */
export const STEP_TICK_MS = 45;
function buildSteps(context: AudioContext, levels: readonly number[], stepMs: number, delayMs: number): AudioBuffer {
  const rate = context.sampleRate;
  const length = Math.round((rate * (delayMs + stepMs * (levels.length - 1) + STEP_TICK_MS)) / 1000);
  const buffer = context.createBuffer(1, length, rate);
  const samples = buffer.getChannelData(0);
  const tick = Math.round((rate * STEP_TICK_MS) / 1000);
  levels.forEach((level, step) => {
    const from = Math.round((rate * (delayMs + stepMs * step)) / 1000);
    const hz = 260 + 620 * Math.min(1, Math.max(0, level));
    for (let index = 0; index < tick && from + index < length; index += 1) {
      const t = index / rate;
      const attack = Math.min(1, t / 0.002);
      samples[from + index] = Math.sin(2 * Math.PI * hz * t) * Math.exp(-t / 0.011) * attack * 0.34;
    }
  });
  return buffer;
}

export function createClickSound() {
  const steps = new Map<string, AudioBuffer>();
  let motion: Record<MotionKind, AudioBuffer> | null = null;
  let lastMotion = -Infinity;
  let context: AudioContext | null = null;
  let master: GainNode | null = null;
  let buffers: Record<ClickKind, AudioBuffer> | null = null;
  let enabled = false;
  const active = new Set<AudioBufferSourceNode>();

  function ensure(): boolean {
    if (context) return true;
    try {
      const Constructor = window.AudioContext ??
        (window as { webkitAudioContext?: AudioContextConstructor }).webkitAudioContext;
      if (!Constructor) return false;
      const audio = new Constructor();
      context = audio;
      master = audio.createGain();
      master.connect(audio.destination);
      buffers = {
        cover: buildClick(audio, "cover"),
        "cart-add": buildClick(audio, "cart-add"),
        "cart-remove": buildClick(audio, "cart-remove"),
        nav: buildClick(audio, "nav"),
      };
      motion = {
        assemble: buildMotion(audio, "assemble"),
        apart: buildMotion(audio, "apart"),
        rise: buildMotion(audio, "rise"),
      };
      return true;
    } catch {
      void context?.close().catch(() => undefined);
      context = null;
      master = null;
      buffers = null;
      motion = null;
      return false;
    }
  }
  function silence() {
    if (master) master.gain.value = 0;
    for (const source of active) {
      try { source.stop(); } catch { /* Optional sound: unsupported stop is harmless. */ }
    }
    active.clear();
  }
  function start(buffer: AudioBuffer) {
    if (!context || !master) return;
    try {
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(master);
      active.add(source);
      source.onended = () => { active.delete(source); source.disconnect(); };
      source.start();
    } catch { /* Sound is optional. */ }
  }
  return {
    /** Called only from a user gesture. */
    setEnabled(next: boolean) {
      enabled = next;
      try {
        if (next) {
          if (!ensure() || !context || !master) return;
          master.gain.value = CLICK_GAIN;
          void context.resume().catch(() => undefined);
        } else {
          silence();
          void context?.suspend().catch(() => undefined);
        }
      } catch { /* No Web Audio: the page remains functional and silent. */ }
    },
    play(kind: ClickKind = "nav") {
      if (!enabled || !buffers) return;
      start(buffers[kind]);
    },
    /** Sound for a movement on the page; `now` is a millisecond clock. Drops sounds that crowd each other. */
    playMotion(kind: MotionKind, now: number = performance.now()) {
      if (!enabled || !motion) return;
      if (kind !== "rise") {
        if (now - lastMotion < MOTION_GAP_MS) return;
        lastMotion = now;
      }
      start(motion[kind]);
    },
    /** A run of ticks timed to a staggered animation: one per level, `stepMs` apart after `delayMs`. */
    playSteps(levels: readonly number[], stepMs: number, delayMs = 0) {
      if (!enabled || !context) return;
      try {
        const key = `${levels.join(",")}|${stepMs}|${delayMs}`;
        let buffer = steps.get(key);
        if (!buffer) {
          buffer = buildSteps(context, levels, stepMs, delayMs);
          steps.set(key, buffer);
        }
        start(buffer);
      } catch { /* Sound is optional. */ }
    },
    dispose() {
      steps.clear();
      enabled = false;
      silence();
      try { void context?.close().catch(() => undefined); } catch { /* Optional audio. */ }
      context = null;
    },
  };
}
