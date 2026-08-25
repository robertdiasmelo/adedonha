import React, { useEffect, useMemo, useRef, useState } from "react";
import { CATEGORY_MAP } from "../game/categories";
import { botAnswersAt, buildBotPlans, fmtClock, isValidWord } from "../game/logic";
import { sfx } from "../game/audio";
import { AnswerMap, Mode, Player, Settings } from "../game/types";
import { Btn, LetterTile } from "./ui";
import {
  CategoryIcon,
  IconCheck,
  IconFlag,
  IconHand,
  IconPencil,
  IconRobot,
  IconTimer,
  IconX,
} from "./Icons";

type Phase = "pass" | "play" | "stopped";

export default function PlayScreen({
  players,
  settings,
  letter,
  roundIndex,
  mode,
  totals,
  onFinish,
  onQuit,
}: {
  players: Player[];
  settings: Settings;
  letter: string;
  roundIndex: number;
  mode: Mode;
  totals: Record<string, number>;
  onFinish: (answers: Record<string, AnswerMap>, stoppedBy: string | null) => void;
  onQuit: () => void;
}) {
  const humans = useMemo(() => players.filter((p) => p.kind === "human"), [players]);
  const bots = useMemo(() => players.filter((p) => p.kind === "bot"), [players]);
  const roundTimeMs = settings.roundTime * 1000;

  const plans = useMemo(
    () =>
      buildBotPlans(
        bots,
        settings.categoryIds,
        letter,
        roundTimeMs,
        mode === "party" ? Math.max(1, humans.length) : 1,
        mode === "solo"
      ),
    // gerado uma única vez por rodada
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const [phase, setPhase] = useState<Phase>(mode === "party" ? "pass" : "play");
  const [turnIdx, setTurnIdx] = useState(0);
  const [current, setCurrent] = useState<AnswerMap>({});
  const [now, setNow] = useState(() => performance.now());
  const [stoppedBy, setStoppedBy] = useState<string | null>(null);
  const [quitAsk, setQuitAsk] = useState(false);

  const currentRef = useRef<AnswerMap>(current);
  currentRef.current = current;
  const turnStartRef = useRef(performance.now());
  const offsetRef = useRef(0); // ms acumulados das vezes anteriores
  const turnEndedRef = useRef(false);
  const humanAnswersRef = useRef<Record<string, AnswerMap>>({});
  const lastSecRef = useRef(-1);
  const finishedRef = useRef(false);
  const scribbleRef = useRef(0);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (mode === "solo") turnStartRef.current = performance.now();
  }, [mode]);

  const turnElapsed = phase === "play" ? now - turnStartRef.current : 0;
  const totalElapsed = offsetRef.current + turnElapsed;
  const remaining = Math.max(0, roundTimeMs - turnElapsed);

  function finalize(atTotal: number, stopName: string | null) {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const answers: Record<string, AnswerMap> = {};
    humans.forEach((h, i) => {
      answers[h.id] =
        humanAnswersRef.current[h.id] ?? (i === turnIdx ? { ...currentRef.current } : {});
    });
    for (const plan of plans) {
      answers[plan.playerId] = botAnswersAt(plan, atTotal);
    }
    onFinish(answers, stopName);
  }

  function doStop(name: string, atTotal: number) {
    if (finishedRef.current) return;
    setStoppedBy(name);
    setPhase("stopped");
    sfx.whistle();
    window.setTimeout(() => sfx.stopSlam(), 120);
    window.setTimeout(() => finalize(atTotal, name), 1700);
  }

  function endTurn(te: number) {
    if (finishedRef.current || turnEndedRef.current) return;
    turnEndedRef.current = true;
    humanAnswersRef.current[humans[turnIdx].id] = { ...currentRef.current };
    if (mode === "party" && turnIdx < humans.length - 1) {
      sfx.pass();
      offsetRef.current += Math.min(te, roundTimeMs);
      setTurnIdx((i) => i + 1);
      setCurrent({});
      currentRef.current = {};
      lastSecRef.current = -1;
      setPhase("pass");
    } else {
      finalize(offsetRef.current + Math.min(te, roundTimeMs), null);
    }
  }

  /* relógio */
  useEffect(() => {
    if (phase !== "play") return;
    const iv = window.setInterval(() => {
      const t = performance.now();
      setNow(t);
      const te = t - turnStartRef.current;
      const total = offsetRef.current + te;

      const sec = Math.ceil(Math.max(0, roundTimeMs - te) / 1000);
      if (sec <= 10 && sec >= 0 && sec !== lastSecRef.current) {
        lastSecRef.current = sec;
        if (sec > 0) sfx.timeTick();
      }

      // robô grita STOP
      for (const plan of plans) {
        if (plan.stopAt != null && total >= plan.stopAt) {
          const bot = bots.find((b) => b.id === plan.playerId);
          sfx.buzz();
          doStop(bot?.name ?? "Robô", plan.stopAt);
          return;
        }
      }
      if (te >= roundTimeMs) {
        sfx.buzz();
        endTurn(roundTimeMs);
      }
    }, 100);
    return () => window.clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, turnIdx]);

  const startTurn = () => {
    sfx.pop();
    turnStartRef.current = performance.now();
    turnEndedRef.current = false;
    lastSecRef.current = -1;
    setNow(performance.now());
    setPhase("play");
    window.setTimeout(() => inputRefs.current[0]?.focus(), 80);
  };

  const onType = (cid: string, value: string) => {
    setCurrent((c) => ({ ...c, [cid]: value }));
    const t = performance.now();
    if (t - scribbleRef.current > 70 && value.length > 0) {
      scribbleRef.current = t;
      sfx.scribble();
    }
  };

  const handleStopClick = () => {
    if (phase !== "play") return;
    if (mode === "solo") {
      doStop("Você", offsetRef.current + (performance.now() - turnStartRef.current));
    } else {
      sfx.whistle();
      endTurn(performance.now() - turnStartRef.current);
    }
  };

  const activeHuman = humans[Math.min(turnIdx, humans.length - 1)];
  const danger = remaining <= 10_000 && phase === "play";

  const botRows = plans.map((plan) => {
    const bot = bots.find((b) => b.id === plan.playerId)!;
    const written = plan.entries.filter((e) => e.doneAt <= totalElapsed).length;
    const total = plan.entries.length;
    return { plan, bot, written, total, done: written >= total };
  });
  const almostBot = botRows.find((b) => !b.done && b.total - b.written === 1);

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="relative z-10 mx-auto flex min-h-screen max-w-4xl flex-col px-4 py-4 md:px-8">
        {/* topo */}
        <header className="anim-rise flex items-center gap-3">
          <button
            onClick={() => setQuitAsk(true)}
            className="btn-squish flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-ink/25 bg-milk text-ink/60 hover:border-stopred hover:text-stopred"
            aria-label="Sair da partida"
          >
            <IconX size={17} />
          </button>
          <span className="rounded-lg border-2 border-ink/20 bg-milk px-2.5 py-1 font-display text-xs tracking-widest text-ink/60">
            RODADA {roundIndex + 1}/{settings.rounds}
          </span>
          <div className="ml-auto flex items-center gap-3">
            <LetterTile letter={letter} size="md" color="bg-stopred" className="rotate-3 !text-milk" />
            <div className="w-28 text-right md:w-36">
              <div
                className={`flex items-center justify-end gap-1.5 font-display text-3xl tabular-nums leading-none ${
                  danger ? "text-stopred" : "text-ink"
                } ${danger ? "anim-blink" : ""}`}
              >
                <IconTimer size={22} className={danger ? "text-stopred" : "text-ink/50"} />
                {fmtClock(remaining)}
              </div>
              <div className="mt-1.5 h-2.5 overflow-hidden rounded-full border-2 border-ink bg-milk">
                <div
                  className={`h-full rounded-full transition-[width] duration-150 ${
                    danger ? "bg-stopred" : "bg-leaf"
                  }`}
                  style={{ width: `${Math.max(0, (remaining / roundTimeMs) * 100)}%` }}
                />
              </div>
            </div>
          </div>
        </header>

        {/* placar vivo */}
        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
          {players.map((p) => {
            const writing =
              phase === "play" && (mode === "solo" ? p.kind === "human" : p.id === activeHuman?.id);
            return (
              <span
                key={p.id}
                className={`flex shrink-0 items-center gap-1.5 rounded-lg border-2 px-2.5 py-1 text-[13px] font-bold transition ${
                  writing
                    ? "border-ink bg-sun shadow-[2px_2px_0_rgba(22,30,77,0.3)]"
                    : "border-ink/15 bg-milk/80 text-ink/70"
                }`}
              >
                {p.kind === "bot" && <IconRobot size={14} className="text-sea" />}
                {p.name}
                <span className="font-display text-sm text-ink/60">{totals[p.id] ?? 0}</span>
                {writing && <IconPencil size={13} className="anim-scribble text-ink" />}
              </span>
            );
          })}
        </div>

        {/* vez de quem */}
        <p className="mt-2 text-center font-hand text-lg font-bold text-ink/70">
          {mode === "solo" ? (
            <>
              sua vez — escreva tudo com <span className="text-stopred">{letter}</span> antes que um robô pare!
            </>
          ) : (
            <>
              vez de <span className="rounded bg-sun px-1.5 font-display text-base text-inkdeep">{activeHuman?.name}</span>{" "}
              — os outros não espiam!
            </>
          )}
        </p>

        {/* folha */}
        <main className="mt-3 flex-1">
          <div className="sheet overflow-hidden">
            <div className="flex items-center gap-2 border-b-3 border-ink/70 px-4 py-2.5 md:px-6">
              <span className="font-hand text-base font-bold text-stopred">
                folha de {mode === "solo" ? "você" : activeHuman?.name}
              </span>
              <span className="ml-auto hidden font-hand text-sm text-ink/40 sm:block">
                Enter pula pra próxima linha
              </span>
            </div>
            <div className="paper-lines">
            {settings.categoryIds.map((cid, i) => {
              const cat = CATEGORY_MAP[cid];
              const value = current[cid] ?? "";
              const ok = value.trim().length > 0 && isValidWord(value, letter, settings);
              const bad = value.trim().length > 0 && !ok;
              return (
                <div
                  key={cid}
                  className="anim-rise flex h-14 items-center gap-3 border-b-2 border-dashed border-lineblue/80 px-3 md:px-5"
                  style={{ animationDelay: `${i * 60}ms` }}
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
                    disabled={phase !== "play"}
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
          </div>

          {/* robôs */}
          {botRows.length > 0 && (
            <div className="mt-4">
              {mode === "solo" && almostBot && (
                <p className="anim-blink mb-2 text-center font-hand text-lg font-bold text-stopred">
                  segura a caneta — {almostBot.bot.name} está na última palavra!
                </p>
              )}
              <div className="flex flex-wrap justify-center gap-2.5">
                {botRows.map(({ bot, written, total, done, plan }) => (
                  <div
                    key={bot.id}
                    className={`sticker flex items-center gap-2.5 border-ink px-3 py-2 ${
                      done ? "bg-leaf/15" : ""
                    }`}
                  >
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-lg border-2 border-ink ${
                        done ? "bg-leaf text-milk" : "bg-sea text-milk"
                      }`}
                    >
                      {done ? <IconFlag size={17} /> : <IconRobot size={18} className={phase === "play" ? "anim-scribble" : ""} />}
                    </span>
                    <span>
                      <span className="block font-display text-sm leading-tight">{bot.name}</span>
                      <span className="block text-[11px] font-bold text-ink/55">
                        {done ? "folha pronta!" : `${written}/${total} palavras`}
                      </span>
                    </span>
                    <span className="flex gap-0.5">
                      {plan.entries.map((e, i) => (
                        <span
                          key={i}
                          className={`h-2.5 w-2.5 rounded-sm border ${
                            e.doneAt <= totalElapsed ? "border-ink bg-sun" : "border-ink/20 bg-milk"
                          }`}
                        />
                      ))}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>

        {/* stop */}
        <footer className="sticky bottom-0 z-20 flex flex-col items-center gap-1 pb-2 pt-4">
          <button
            onClick={handleStopClick}
            disabled={phase !== "play"}
            className={`btn-squish flex h-24 w-24 items-center justify-center rounded-full border-4 border-inkdeep font-display text-xl tracking-wider text-milk transition-transform hover:scale-105 active:scale-95 md:h-28 md:w-28 md:text-2xl ${
              mode === "solo" ? "bg-stopred" : "bg-leaf"
            } ${danger ? "anim-danger" : ""}`}
            style={{ boxShadow: "0 6px 0 rgba(22,30,77,0.85), 0 10px 24px rgba(22,30,77,0.3)" }}
          >
            {mode === "solo" ? "STOP!" : "TERMINEI!"}
          </button>
          <span className="rounded-full bg-paper/90 px-3 py-0.5 text-[12px] font-bold text-ink/50">
            {mode === "solo"
              ? "pare agora e feche a rodada"
              : "fecha a sua vez e passa o aparelho"}
          </span>
        </footer>
      </div>

      {/* passare o aparelho */}
      {phase === "pass" && activeHuman && (
        <div className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-inkdeep/95 px-6 text-center">
          <div className="anim-pop">
            <IconHand size={64} className="mx-auto text-sun" />
            <p className="mt-4 font-hand text-3xl font-bold text-milk/85">passe o aparelho para</p>
            <p className="mt-3 font-display text-6xl text-sun md:text-7xl">{activeHuman.name}</p>
            <p className="mt-4 font-hand text-xl text-milk/60">
              a letra é <span className="rounded-md bg-stopred px-2 py-0.5 font-display text-milk">{letter}</span> — sem espiar a folha alheia!
            </p>
            <Btn color="sun" big className="mt-8 text-xl" onClick={startTurn} autoFocus>
              Sou {activeHuman.name} — valendo!
            </Btn>
            <p className="mt-3 text-sm text-milk/40">
              jogador {turnIdx + 1} de {humans.length}
            </p>
          </div>
        </div>
      )}

      {/* STOP! */}
      {phase === "stopped" && (
        <div className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-paper/95 px-6 text-center">
          <div className="anim-slam">
            <span className="flex h-48 w-48 items-center justify-center rounded-full border-8 border-stopred bg-milk font-display text-6xl tracking-wider text-stopred shadow-[8px_10px_0_rgba(37,49,110,0.2)] md:h-60 md:w-60 md:text-7xl">
              STOP!
            </span>
          </div>
          <p className="anim-pop mt-8 font-display text-3xl" style={{ animationDelay: "350ms" }}>
            {stoppedBy === "Você" ? "Você" : stoppedBy} bateu na mesa!
          </p>
          <p className="anim-blink mt-2 font-hand text-xl text-ink/60">canetas pra cima…</p>
        </div>
      )}

      {/* sair? */}
      {quitAsk && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-inkdeep/80 px-6">
          <div className="anim-pop sticker w-full max-w-sm border-ink p-6 text-center">
            <p className="font-display text-2xl">Abandonar a partida?</p>
            <p className="mt-1 text-sm text-ink/60">o placar desta mesa vai pro lixo.</p>
            <div className="mt-5 flex justify-center gap-3">
              <Btn color="ghost" onClick={() => setQuitAsk(false)}>
                continuar
              </Btn>
              <Btn color="red" onClick={onQuit}>
                sair mesmo
              </Btn>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
