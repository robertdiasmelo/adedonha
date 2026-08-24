import React, { useMemo } from "react";

/* Ambiente da mesa: letras à deriva + rabiscos de caderno. */

const DRIFT_LETTERS = "ADELHNOST".split("");
const TILE_COLORS = ["bg-sun", "bg-lineblue", "bg-berry/70", "bg-leaf/70", "bg-stopred/70"];

export function Ambient({ density = 1 }: { density?: number }) {
  const letters = useMemo(
    () =>
      Array.from({ length: Math.round(14 * density) }, (_, i) => ({
        ch: DRIFT_LETTERS[i % DRIFT_LETTERS.length],
        left: Math.random() * 96,
        size: 22 + Math.random() * 42,
        dur: 26 + Math.random() * 30,
        delay: -Math.random() * 40,
        op: 0.06 + Math.random() * 0.08,
        rot: Math.random() * 30 - 15,
        color: TILE_COLORS[i % TILE_COLORS.length],
      })),
    [density]
  );

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* margem vermelha do caderno */}
      <div className="absolute inset-y-0 left-8 hidden w-[3px] bg-marginred/50 md:block lg:left-16" />
      {/* furos da folha */}
      {[18, 50, 82].map((t) => (
        <span
          key={t}
          className="absolute left-3 hidden h-6 w-6 rounded-full border-2 border-ink/10 bg-paper md:block lg:left-7"
          style={{ top: `${t}%` }}
        />
      ))}
      {letters.map((l, i) => (
        <span
          key={i}
          className={`absolute font-display ${l.color}`}
          style={
            {
              left: `${l.left}%`,
              top: "100%",
              fontSize: l.size,
              animation: `drift-up ${l.dur}s linear ${l.delay}s infinite`,
              "--op": l.op,
              opacity: 0,
              borderRadius: 8,
              padding: "2px 10px",
              border: "2px solid rgba(22,30,77,0.25)",
              transform: `rotate(${l.rot}deg)`,
            } as React.CSSProperties
          }
        >
          {l.ch}
        </span>
      ))}
      <Squiggle className="absolute right-[6%] top-[12%] h-16 w-40 text-stopred/30 anim-floaty" style={{ "--rot": "-8deg" } as React.CSSProperties} />
      <Star className="absolute left-[12%] bottom-[16%] h-14 w-14 text-sea/25 anim-floaty" style={{ "--rot": "10deg", animationDelay: "-2s" } as React.CSSProperties} />
      <Arrow className="absolute right-[10%] bottom-[22%] h-16 w-16 text-leaf/30 anim-floaty" style={{ "--rot": "4deg", animationDelay: "-3.4s" } as React.CSSProperties} />
      <Spiral className="absolute left-[45%] top-[8%] h-12 w-12 text-berry/25 anim-floaty" style={{ animationDelay: "-1.2s" } as React.CSSProperties} />
    </div>
  );
}

export const Squiggle = ({ className = "", style }: { className?: string; style?: React.CSSProperties }) => (
  <svg viewBox="0 0 160 40" fill="none" className={className} style={style} stroke="currentColor" strokeWidth="4" strokeLinecap="round">
    <path d="M4 24 Q 20 4 36 24 T 68 24 T 100 24 T 132 24 T 156 20" />
  </svg>
);

export const Star = ({ className = "", style }: { className?: string; style?: React.CSSProperties }) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} style={style} stroke="currentColor" strokeWidth="3.4" strokeLinejoin="round">
    <path d="M24 5l5.6 12 13.4 1.6-10 9.2 2.7 13.2L24 34.4 12.3 41l2.7-13.2-10-9.2L18.4 17 24 5z" />
  </svg>
);

export const Arrow = ({ className = "", style }: { className?: string; style?: React.CSSProperties }) => (
  <svg viewBox="0 0 64 64" fill="none" className={className} style={style} stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10 50 C 14 26, 34 12, 52 16" />
    <path d="M44 8l9 7-11 5" />
  </svg>
);

export const Spiral = ({ className = "", style }: { className?: string; style?: React.CSSProperties }) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} style={style} stroke="currentColor" strokeWidth="3" strokeLinecap="round">
    <path d="M24 24c0-3 4-4 6-1s0 7-4 7-9-3-8-8 6-9 12-7 10 8 7 14-11 10-18 6" />
  </svg>
);

const CONFETTI_COLORS = ["#e8443a", "#ffc531", "#1fa06a", "#2f6be4", "#e45fa3", "#25316e"];

export function Confetti({ count = 90 }: { count?: number }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        left: Math.random() * 100,
        w: 7 + Math.random() * 7,
        h: 10 + Math.random() * 9,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        dur: 3 + Math.random() * 3.2,
        delay: Math.random() * 2.4,
        spin: 360 + Math.random() * 720,
        round: Math.random() > 0.5,
      })),
    [count]
  );
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {pieces.map((p, i) => (
        <span
          key={i}
          className="absolute -top-6 block"
          style={
            {
              left: `${p.left}%`,
              width: p.w,
              height: p.round ? p.w : p.h,
              backgroundColor: p.color,
              borderRadius: p.round ? "50%" : 2,
              animation: `confetti-fall ${p.dur}s linear ${p.delay}s infinite`,
              "--spin": `${p.spin}deg`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
