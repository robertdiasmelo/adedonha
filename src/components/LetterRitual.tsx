import React, { useEffect, useRef, useState } from "react";
import { Ambient } from "./Doodles";
import { Btn, LetterTile } from "./ui";
import { ALPHABET } from "../game/logic";
import { sfx } from "../game/audio";
import { IconBolt } from "./Icons";

const SYLLABLES = ["A", "DE", "DO", "NHA"];

export default function LetterRitual({
  letter,
  roundIndex,
  totalRounds,
  usedLetters,
  onDone,
  auto = false,
  autoMs = 4600,
}: {
  letter: string;
  roundIndex: number;
  totalRounds: number;
  usedLetters: string[];
  onDone: () => void;
  auto?: boolean;
  autoMs?: number;
}) {
  useEffect(() => {
    if (!auto) return;
    const t = window.setTimeout(onDone, autoMs);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto]);
  const [cur, setCur] = useState("?");
  const [landed, setLanded] = useState(false);
  const [syl, setSyl] = useState(0);
  const frameRef = useRef(0);

  useEffect(() => {
    let timer = 0;
    const TOTAL = 24;
    const step = () => {
      frameRef.current += 1;
      const f = frameRef.current;
      if (f > TOTAL) {
        setCur(letter);
        setLanded(true);
        sfx.thud();
        window.setTimeout(() => sfx.fanfare(), 220);
        return;
      }
      setCur(ALPHABET[Math.floor(Math.random() * ALPHABET.length)]);
      setSyl(f % 4);
      sfx.tick(f);
      const p = f / TOTAL;
      timer = window.setTimeout(step, 42 + p * p * 210);
    };
    timer = window.setTimeout(step, 400);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-5">
      <Ambient density={0.4} />
      <div className="relative z-10 flex flex-col items-center text-center">
        <p className="anim-rise font-hand text-2xl font-bold text-ink/70">
          rodada {roundIndex + 1} de {totalRounds}
        </p>

        <div className="mt-5 flex items-end gap-2" aria-hidden>
          {SYLLABLES.map((s, i) => (
            <span
              key={s}
              className={`rounded-lg border-3 px-3 py-1.5 font-display text-2xl transition-all duration-100 md:text-3xl ${
                !landed && syl === i
                  ? "scale-115 -translate-y-1 border-ink bg-stopred text-milk shadow-[3px_4px_0_rgba(22,30,77,0.4)]"
                  : "border-ink/25 bg-milk text-ink/45"
              }`}
            >
              {s}
            </span>
          ))}
          <span className="ml-1 hidden font-hand text-xl text-ink/50 sm:block">…e a letra é:</span>
        </div>

        <div className="mt-8">
          {landed ? (
            <div className="anim-slam">
              <LetterTile letter={cur} size="xl" color="bg-stopred" className="!text-milk" />
            </div>
          ) : (
            <div key={cur} className="anim-pop" style={{ animationDuration: "90ms" }}>
              <LetterTile letter={cur} size="xl" color="bg-sun" />
            </div>
          )}
        </div>

        {landed ? (
          <div className="anim-pop mt-9 flex flex-col items-center gap-4" style={{ animationDelay: "250ms" }}>
            <p className="font-hand text-2xl font-bold">
              valendo <span className="text-lowercase text-ink/60">—</span> só vale palavra com{" "}
              <span className="rounded-md bg-sun px-2 font-display text-inkdeep">{letter}</span>!
            </p>
            {auto ? (
              <p className="anim-blink font-display text-xl tracking-wide text-ink/60">
                valendo em instantes…
              </p>
            ) : (
              <Btn color="ink" big onClick={onDone} autoFocus>
                <IconBolt size={20} className="text-sun" /> Começar!
              </Btn>
            )}
            {usedLetters.length > 0 && (
              <p className="text-sm text-ink/50">
                já saíram:{" "}
                <span className="font-display tracking-widest text-ink/70">{usedLetters.join(" · ")}</span>
              </p>
            )}
          </div>
        ) : (
          <p className="anim-blink mt-9 font-hand text-xl text-ink/50">contando nos dedos…</p>
        )}
      </div>
    </div>
  );
}
