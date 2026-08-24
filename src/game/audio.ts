/* Pequeno sintetizador WebAudio — sem assets externos. */

let ctx: AudioContext | null = null;
let muted = false;

export function setMuted(m: boolean) {
  muted = m;
}
export function isMuted() {
  return muted;
}

function ac(): AudioContext | null {
  try {
    if (!ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

interface ToneOpts {
  f: number;
  f2?: number;
  d: number;
  type?: OscillatorType;
  v?: number;
  at?: number;
}

function tone({ f, f2, d, type = "sine", v = 0.15, at = 0 }: ToneOpts) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  try {
    const t0 = c.currentTime + at;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(1, f), t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(1, f2), t0 + d);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(v, t0 + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    o.connect(g);
    g.connect(c.destination);
    o.start(t0);
    o.stop(t0 + d + 0.06);
  } catch {
    /* silêncio é melhor que erro */
  }
}

export const sfx = {
  click() {
    tone({ f: 720, d: 0.06, type: "triangle", v: 0.1 });
  },
  tick(i = 0) {
    tone({ f: 360 + (i % 26) * 22, d: 0.05, type: "square", v: 0.05 });
  },
  scribble() {
    tone({ f: 1700 + Math.random() * 700, d: 0.028, type: "square", v: 0.016 });
  },
  pop() {
    tone({ f: 500, f2: 900, d: 0.09, type: "triangle", v: 0.14 });
  },
  buzz() {
    tone({ f: 150, f2: 90, d: 0.22, type: "sawtooth", v: 0.1 });
  },
  thud() {
    tone({ f: 170, f2: 52, d: 0.3, type: "sine", v: 0.4 });
    tone({ f: 900, d: 0.06, type: "square", v: 0.06, at: 0.01 });
  },
  whistle() {
    tone({ f: 1450, d: 0.12, type: "square", v: 0.12 });
    tone({ f: 1850, d: 0.32, type: "square", v: 0.12, at: 0.13 });
  },
  stopSlam() {
    tone({ f: 230, f2: 55, d: 0.42, type: "sine", v: 0.45 });
    tone({ f: 1400, f2: 700, d: 0.1, type: "square", v: 0.09, at: 0.02 });
  },
  timeTick() {
    tone({ f: 960, d: 0.05, type: "square", v: 0.08 });
  },
  pass() {
    tone({ f: 420, f2: 680, d: 0.16, type: "triangle", v: 0.12 });
  },
  fanfare() {
    [523, 659, 784, 1047].forEach((f, i) =>
      tone({ f, d: 0.17, type: "triangle", v: 0.14, at: i * 0.09 })
    );
  },
  tada() {
    [392, 523, 659, 784, 1047, 1319].forEach((f, i) =>
      tone({ f, d: 0.2, type: "triangle", v: 0.13, at: i * 0.085 })
    );
    tone({ f: 1568, d: 0.5, type: "triangle", v: 0.1, at: 0.55 });
  },
};
