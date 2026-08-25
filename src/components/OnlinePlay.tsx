import React, { useEffect, useRef, useState } from "react";
import { Ambient } from "./Doodles";
import { CATEGORY_MAP } from "../game/categories";
import { fmtClock, isValidWord } from "../game/logic";
import { sfx } from "../game/audio";
import { AnswerMap, Settings } from "../game/types";
import { NetPlayer } from "../net/net";
import { Btn, LetterTile } from "./ui";
import { CategoryIcon, IconCheck, IconFlag, IconPencil, IconTimer, IconX } from "./Icons";

export default function OnlinePlay({
  letter,
  roundIndex,
  totalRounds,
  settings,
  players,
  myName,
  answers,
  onChange,
  frozen,
  frozenNote,
  timeLimitMs,
  startTs,
  onStop,
  onTimeUp,
}: {
  letter: string;
  roundIndex: number;
  totalRounds: number;
  settings: Settings;
  players: NetPlayer[];
  myName: string;
  answers: AnswerMap;
  onChange: (cat: string, v: string) => void;
  frozen: boolean;
  frozenNote: string | null;
  timeLimitMs: number;
  startTs: number | null;
  onStop: () => void;
  onTimeUp: () => void;
}) {
  const [remaining, setRemaining] = useState(timeLimitMs);
  const firedRef = useRef(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const onTimeUpRef = useRef(onTimeUp);
  useEffect(() => {
    onTimeUpRef.current = onTimeUp;
  });
  useEffect(() => {
    firedRef.current = false;
  }, [startTs]);

  useEffect(() => {
    if (startTs == null || frozen) return;
    let raf = 0;
    const loop = () => {
      const el = timeLimitMs - (performance.now() - startTs);
      setRemaining(Math.max(0, el));
      if (el <= 0) {
        if (!firedRef.current) {
          firedRef.current = true;
          onTimeUpRef.current();
        }
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [startTs, frozen, timeLimitMs]);

  useEffect(() => {
    if (startTs != null) inputRefs.current[0]?.focus();
  }, [startTs]);

  const onType = (cat: string, v: string) => {
    onChange(cat, v);
    if (!frozen) sfx.scribble();
  };

  const pct = Math.max(0, Math.min(1, remaining / timeLimitMs));
  const danger = remaining <= 10000 && !frozen;
  const doneCount = Object.values(answers).filter(
    (v) => v.trim().length > 0 && isValidWord(v, letter, settings)
  ).length;

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden">
      <Ambient density={0.3} />

      {/* topo */}
      <header className="relative z-10 mx-auto flex w-full max-w-2xl items-center gap-3 px-5 pt-5 md:gap-4">
        <div className="anim-stamp shrink-0">
          <LetterTile letter={letter} size="md" color="bg-stopred" className="rotate-[-4deg] !text-milk" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <p className="truncate font-hand text-lg font-bold leading-none text-ink/70">
              rodada {roundIndex + 1}/{totalRounds} · folha de{" "}
              <span className="text-ink">{myName}</span>
            </p>
            <p
              className={`flex items-center gap-1.5 font-display text-2xl leading-none ${
                danger ? "text-stopred" : "text-ink"
              }`}
            >
              <IconTimer size={18} /> {fmtClock(remaining)}
            </p>
          </div>
          <div className="mt-2 h-3.5 overflow-hidden rounded-full border-2 border-ink bg-milk">
            <div
              className={`h-full transition-[width] duration-150 ${
                danger ? "anim-danger bg-stopred" : "bg-leaf"
              }`}
              style={{ width: `${pct * 100}%` }}
            />
          </div>
        </div>
      </header>

      {/* aviso de congelamento */}
      {frozen && (
        <div className="relative z-10 mx-auto mt-3 w-full max-w-2xl px-5">
          <p className="anim-pop rounded-xl border-3 border-ink bg-ink px-4 py-2.5 text-center font-display text-lg tracking-wide text-milk">
            {frozenNote ?? "mãos pra cima!"}
          </p>
        </div>
      )}

      {/* folha */}
      <main className="relative z-10 mx-auto mt-3 w-full max-w-2xl flex-1 px-5">
        <div className={`sheet overflow-hidden ${frozen ? "opacity-90" : ""}`}>
          <div className="flex items-center gap-2 border-b-3 border-ink/70 px-4 py-2.5">
            <span className="font-hand text-base font-bold text-stopred">
              só vale com <span className="rounded bg-sun px-1.5 font-display text-inkdeep">{letter}</span>!
            </span>
            <span className="ml-auto font-hand text-sm font-bold text-leaf">
              {doneCount}/{settings.categoryIds.length} preenchidas
            </span>
          </div>
          {settings.categoryIds.map((cid, i) => {
            const cat = CATEGORY_MAP[cid];
            const value = answers[cid] ?? "";
            const ok = value.trim().length > 0 && isValidWord(value, letter, settings);
            const bad = value.trim().length > 0 && !ok;
            return (
              <div
                key={cid}
                className="anim-rise flex h-14 items-center gap-3 border-b-2 border-dashed border-lineblue/80 px-3 md:px-5"
                style={{ animationDelay: `${i * 50}ms` }}
              >
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-ink text-milk"
                  style={{ backgroundColor: `var(--color-${cat.color})` }}
                >
                  <CategoryIcon id={cid} size={19} />
                </span>
                <span className="w-24 shrink-0 font-hand text-[15px] font-bold leading-tight text-stopred md:w-32">
                  {cat.label}
                </span>
                <input
                  ref={(el) => {
                    inputRefs.current[i] = el;
                  }}
                  value={value}
                  disabled={frozen}
                  onChange={(e) => onType(cid, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      const next = inputRefs.current[i + 1];
                      if (next) next.focus();
                    }
                  }}
                  placeholder={`com ${letter}…`}
                  maxLength={28}
                  className={`h-full min-w-0 flex-1 border-b-3 bg-transparent font-hand text-[22px] font-bold transition-colors placeholder:text-ink/25 ${
                    bad
                      ? "border-stopred/70 text-stopred"
                      : ok
                      ? "border-leaf/70 text-ink"
                      : "border-transparent text-ink"
                  }`}
                />
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 ${
                    ok
                      ? "border-leaf bg-leaf/15 text-leaf"
                      : bad
                      ? "border-stopred bg-stopred/10 text-stopred"
                      : "border-ink/15 text-ink/25"
                  }`}
                >
                  {ok ? <IconCheck size={14} /> : bad ? <IconX size={13} /> : <IconPencil size={13} />}
                </span>
              </div>
            );
          })}
        </div>
      </main>

      {/* STOP */}
      <footer className="relative z-10 mx-auto flex w-full max-w-2xl items-center gap-3 px-5 py-5">
        <div className="hidden flex-1 font-hand text-base font-bold leading-tight text-ink/55 sm:block">
          terminou tudo? bata na mesa! o STOP vale pra <span className="text-stopred">todo mundo</span> na sala.
        </div>
        <Btn
          color="red"
          big
          disabled={frozen}
          onClick={() => {
            sfx.stopSlam();
            onStop();
          }}
          className={`flex-1 text-3xl sm:flex-none sm:px-12 ${danger && !frozen ? "anim-wiggle" : ""}`}
        >
          <IconFlag size={26} /> STOP!
        </Btn>
      </footer>
    </div>
  );
}
