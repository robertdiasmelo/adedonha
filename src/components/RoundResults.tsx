import React from "react";
import { Ambient } from "./Doodles";
import { CATEGORY_MAP } from "../game/categories";
import { Player, RoundOutcome, Settings } from "../game/types";
import { Btn, LetterTile } from "./ui";
import { CategoryIcon, IconArrowRight, IconCrown, IconRobot, IconCheck } from "./Icons";
import { sfx } from "../game/audio";

export default function RoundResults({
  outcome,
  players,
  settings,
  totals,
  isLast,
  onNext,
  canAdvance = true,
  waitingText,
}: {
  outcome: RoundOutcome;
  players: Player[];
  settings: Settings;
  totals: Record<string, number>;
  isLast: boolean;
  onNext: () => void;
  canAdvance?: boolean;
  waitingText?: string;
}) {
  const sorted = [...outcome.results].sort((a, b) => b.total - a.total);
  const best = sorted[0]?.total ?? 0;

  return (
    <div className="relative min-h-screen overflow-hidden">
      <Ambient density={0.5} />
      <div className="relative z-10 mx-auto max-w-4xl px-5 py-7 md:px-8">
        <header className="anim-rise flex flex-wrap items-center justify-center gap-4 text-center">
          <LetterTile letter={outcome.letter} size="lg" color="bg-stopred" className="rotate-[-5deg] !text-milk" />
          <div>
            <h1 className="font-display text-4xl tracking-wide md:text-5xl">Fim da rodada!</h1>
            <p className="mt-1 font-hand text-xl font-bold text-ink/70">
              {outcome.stoppedBy
                ? `${outcome.stoppedBy === "Você" ? "Você" : outcome.stoppedBy} bateu na mesa: STOP!`
                : "o relógio zerou — canetas pra cima!"}
            </p>
          </div>
        </header>

        {/* placar acumulado */}
        <div className="anim-rise mt-5 flex flex-wrap justify-center gap-2" style={{ animationDelay: "120ms" }}>
          {players.map((p) => (
            <span
              key={p.id}
              className="flex items-center gap-1.5 rounded-lg border-2 border-ink/20 bg-milk px-3 py-1.5 text-sm font-bold"
            >
              {p.kind === "bot" && <IconRobot size={14} className="text-sea" />}
              {p.name}
              <span className="font-display text-base text-ink">{totals[p.id] ?? 0}</span>
            </span>
          ))}
        </div>

        {/* folhas corrigidas */}
        <div className={`mt-7 grid gap-5 ${sorted.length > 1 ? "md:grid-cols-2" : ""}`}>
          {sorted.map((r, rank) => {
            const player = players.find((p) => p.id === r.playerId)!;
            const isBest = r.total === best && r.total > 0;
            return (
              <section
                key={r.playerId}
                className={`sheet anim-rise overflow-hidden ${isBest ? "border-leaf" : ""}`}
                style={{ animationDelay: `${200 + rank * 140}ms` }}
              >
                <div
                  className={`flex items-center gap-3 border-b-3 px-4 py-3 ${
                    isBest ? "border-leaf bg-leaf/12" : "border-ink/70"
                  }`}
                >
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-full border-2 border-ink font-display ${
                      rank === 0 ? "bg-sun" : rank === 1 ? "bg-lineblue" : "bg-milk"
                    }`}
                  >
                    {isBest ? <IconCrown size={18} /> : rank + 1}
                  </span>
                  <div className="flex-1">
                    <span className="flex items-center gap-1.5 font-display text-xl leading-tight">
                      {player.kind === "bot" && <IconRobot size={16} className="text-sea" />}
                      {player.name}
                    </span>
                    <span className="text-[12px] font-bold text-ink/50">
                      {r.total === 0 ? "folha em branco… dó" : `${Object.values(r.cells).filter((c) => c.valid).length} respostas válidas`}
                    </span>
                  </div>
                  <span className="anim-stamp rounded-lg border-3 border-ink bg-ink px-3 py-1 font-display text-2xl text-milk shadow-[3px_3px_0_rgba(22,30,77,0.35)]">
                    {r.total}
                  </span>
                </div>

                <div className="paper-lines">
                  {settings.categoryIds.map((cid, i) => {
                    const cell = r.cells[cid];
                    const cat = CATEGORY_MAP[cid];
                    return (
                      <div
                        key={cid}
                        className="anim-rise flex h-14 items-center gap-3 border-b-2 border-dashed border-lineblue/70 px-4"
                        style={{ animationDelay: `${350 + rank * 140 + i * 70}ms` }}
                      >
                        <CategoryIcon id={cid} size={17} className="shrink-0 text-inksoft" />
                        <span className="w-24 shrink-0 font-hand text-[14px] font-bold text-stopred">
                          {cat.label}
                        </span>
                        <span
                          className={`min-w-0 flex-1 truncate font-hand text-[20px] font-bold ${
                            cell.word ? (cell.valid ? "" : "text-stopred line-through decoration-2") : "text-ink/30"
                          }`}
                        >
                          {cell.word || "—"}
                        </span>
                        {!cell.word ? (
                          <span className="font-display text-lg text-ink/30">0</span>
                        ) : !cell.valid ? (
                          <span className="rounded-md border-2 border-stopred/50 bg-stopred/10 px-1.5 font-display text-xs text-stopred">
                            letra errada
                          </span>
                        ) : cell.dup ? (
                          <span className="anim-stamp flex items-center gap-1 rounded-md border-2 border-ink bg-sun px-1.5 py-0.5 font-display text-sm" style={{ animationDelay: `${500 + rank * 100 + i * 70}ms` }}>
                            50 <span className="text-[10px]">repetida</span>
                          </span>
                        ) : (
                          <span className="anim-stamp flex items-center gap-1 rounded-md border-2 border-ink bg-leaf px-1.5 py-0.5 font-display text-sm text-milk" style={{ animationDelay: `${500 + rank * 100 + i * 70}ms` }}>
                            100 <IconCheck size={11} />
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>

        <div className="anim-rise mt-8 flex flex-col items-center gap-2 pb-10" style={{ animationDelay: "500ms" }}>
          {canAdvance ? (
            <Btn color={isLast ? "sun" : "ink"} big onClick={() => { sfx.pop(); onNext(); }} className="text-xl">
              {isLast ? (
                <>
                  <IconCrown size={22} /> Ver o pódio final
                </>
              ) : (
                <>
                  próxima letra <IconArrowRight size={20} />
                </>
              )}
            </Btn>
          ) : (
            <p className="anim-blink rounded-xl border-3 border-ink/20 bg-milk px-5 py-3 font-display text-lg text-ink/60">
              {waitingText ?? "aguardando…"}
            </p>
          )}
          <p className="font-hand text-base text-ink/50">
            {isLast ? "acabou a discussão — quem ganhou, ganhou" : "lá vamos nós de novo: a-de-do-nha!"}
          </p>
        </div>
      </div>
    </div>
  );
}
