import React from "react";
import { Ambient } from "./Doodles";
import { CATEGORY_MAP } from "../game/categories";
import { Player, RoundOutcome, Settings } from "../game/types";
import { Btn, LetterTile } from "./ui";
import {
  CategoryIcon,
  IconArrowRight,
  IconCheck,
  IconCrown,
  IconFlag,
  IconRobot,
  IconX,
} from "./Icons";
import { matchesLetter } from "../game/logic";
import { sfx } from "../game/audio";

export interface DelibState {
  myId: string;
  playerCount: number;
  challenges: Record<string, { byName: string; votes: Record<string, boolean> }>;
  verdicts: Record<string, boolean>; // cellKey -> palavra mantida?
  onChallenge: (cellKey: string) => void;
  onVote: (cellKey: string, worthIt: boolean) => void;
}

const cellKey = (playerId: string, cid: string) => `${playerId}|${cid}`;

export default function RoundResults({
  outcome,
  players,
  settings,
  totals,
  isLast,
  onNext,
  canAdvance = true,
  waitingText,
  pendingHint,
  delib,
}: {
  outcome: RoundOutcome;
  players: Player[];
  settings: Settings;
  totals: Record<string, number>;
  isLast: boolean;
  onNext: () => void;
  canAdvance?: boolean;
  waitingText?: string;
  pendingHint?: string;
  delib?: DelibState;
}) {
  /* pontos exibidos consideram os vereditos da apuração */
  const dispPoints = (playerId: string, cid: string, points: number) => {
    if (!delib) return points;
    const v = delib.verdicts[cellKey(playerId, cid)];
    return v === false ? 0 : points;
  };
  const dispTotal = (r: RoundOutcome["results"][number]) =>
    Object.entries(r.cells).reduce(
      (acc, [cid, c]) => acc + dispPoints(r.playerId, cid, c.points),
      0
    );

  const sorted = [...outcome.results].sort((a, b) => dispTotal(b) - dispTotal(a));
  const best = sorted.length ? dispTotal(sorted[0]) : 0;
  const pendingCount = delib ? Object.keys(delib.challenges).length : 0;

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
                ? `${outcome.stoppedBy} bateu na mesa: STOP!`
                : "o relógio zerou — canetas pra cima!"}
            </p>
            {delib && (
              <p className="mt-1 text-[13px] font-bold text-ink/50">
                palavra duvidosa? clique na{" "}
                <span className="mx-0.5 inline-flex items-center gap-1 rounded-md border-2 border-ink bg-paper px-1.5 py-0.5 font-display text-[11px] text-stopred">
                  <IconFlag size={11} /> não vale!
                </span>{" "}
                dela — a mesa vota e decide.
              </p>
            )}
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
            const total = dispTotal(r);
            const isBest = total === best && total > 0;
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
                      {total === 0 ? "folha em branco… dó" : `${Object.values(r.cells).filter((c) => c.valid).length} respostas válidas`}
                    </span>
                  </div>
                  <span className="anim-stamp rounded-lg border-3 border-ink bg-ink px-3 py-1 font-display text-2xl text-milk shadow-[3px_3px_0_rgba(22,30,77,0.35)]">
                    {total}
                  </span>
                </div>

                <div className="paper-lines">
                  {settings.categoryIds.map((cid, i) => {
                    const cell = r.cells[cid];
                    const cat = CATEGORY_MAP[cid];
                    const key = cellKey(r.playerId, cid);
                    const challenge = delib?.challenges[key];
                    const verdict = delib?.verdicts[key];
                    const myVote = challenge ? challenge.votes[delib.myId] : undefined;
                    const voteCount = challenge ? Object.keys(challenge.votes).length : 0;
                    const points = dispPoints(r.playerId, cid, cell.points);
                    const wrongLetter = !!cell.word && !matchesLetter(cell.word, outcome.letter);

                    return (
                      <div
                        key={cid}
                        className={`anim-rise flex min-h-14 flex-wrap items-center gap-x-3 gap-y-1.5 border-b-2 border-dashed border-lineblue/70 px-4 py-1.5 ${
                          challenge ? "bg-sun/15" : verdict === false ? "bg-stopred/6" : ""
                        }`}
                        style={{ animationDelay: `${350 + rank * 140 + i * 70}ms` }}
                      >
                        <CategoryIcon id={cid} size={17} className="shrink-0 text-inksoft" />
                        <span className="w-24 shrink-0 font-hand text-[14px] font-bold text-stopred">
                          {cat.label}
                        </span>
                        <span
                          className={`min-w-0 flex-1 basis-28 truncate font-hand text-[20px] font-bold ${
                            cell.word ? (cell.valid ? (verdict === false ? "text-ink/40 line-through decoration-2" : "") : "text-stopred line-through decoration-2") : "text-ink/30"
                          }`}
                        >
                          {cell.word || "—"}
                        </span>

                        {!cell.word ? (
                          <span className="font-display text-lg text-ink/30">0</span>
                        ) : !cell.valid ? (
                          <span className="rounded-md border-2 border-stopred/50 bg-stopred/10 px-1.5 font-display text-xs text-stopred">
                            {wrongLetter ? "letra errada" : "curta demais"}
                          </span>
                        ) : challenge ? (
                          /* ---- palavra em apuração ---- */
                          <span className="flex items-center gap-1.5">
                            {myVote === undefined ? (
                              <>
                                <button
                                  onClick={() => { sfx.click(); delib.onVote(key, true); }}
                                  className="btn-squish flex items-center gap-1 rounded-lg border-2 border-ink bg-leaf px-2 py-1 font-display text-xs text-milk shadow-[2px_2px_0_rgba(22,30,77,0.3)]"
                                >
                                  <IconCheck size={12} /> vale
                                </button>
                                <button
                                  onClick={() => { sfx.click(); delib.onVote(key, false); }}
                                  className="btn-squish flex items-center gap-1 rounded-lg border-2 border-ink bg-stopred px-2 py-1 font-display text-xs text-milk shadow-[2px_2px_0_rgba(22,30,77,0.3)]"
                                >
                                  <IconX size={12} /> não vale
                                </button>
                              </>
                            ) : (
                              <span className="anim-blink rounded-md border-2 border-ink bg-paper px-1.5 py-0.5 font-display text-xs text-ink/70">
                                seu voto: {myVote ? "vale" : "não vale"}
                              </span>
                            )}
                            <span className="font-display text-xs text-ink/50">
                              {voteCount}/{delib.playerCount}
                            </span>
                          </span>
                        ) : verdict === false ? (
                          <span className="anim-stamp rounded-md border-2 border-ink bg-stopred px-1.5 py-0.5 font-display text-sm text-milk">
                            0 <span className="text-[10px]">anulada</span>
                          </span>
                        ) : verdict === true ? (
                          <span className="anim-stamp flex items-center gap-1 rounded-md border-2 border-ink bg-leaf/15 px-1.5 py-0.5 font-display text-sm text-leaf">
                            {points} <span className="text-[10px]">confirmada</span> <IconCheck size={11} />
                          </span>
                        ) : (
                          /* ---- pontuação do sistema + botão de contestar ---- */
                          <span className="flex items-center gap-1.5">
                            {delib && (
                              <button
                                onClick={() => { sfx.click(); delib.onChallenge(key); }}
                                title="contestar esta palavra — a mesa vota"
                                className="btn-squish flex items-center gap-0.5 rounded-md border-2 border-ink/25 bg-milk px-1.5 py-0.5 font-display text-[11px] text-ink/45 hover:border-stopred hover:text-stopred"
                              >
                                <IconFlag size={11} /> não vale!
                              </button>
                            )}
                            {cell.dup ? (
                              <span className="anim-stamp flex items-center gap-1 rounded-md border-2 border-ink bg-sun px-1.5 py-0.5 font-display text-sm" style={{ animationDelay: `${500 + rank * 100 + i * 70}ms` }}>
                                {points} <span className="text-[10px]">repetida</span>
                              </span>
                            ) : (
                              <span className="anim-stamp flex items-center gap-1 rounded-md border-2 border-ink bg-leaf px-1.5 py-0.5 font-display text-sm text-milk" style={{ animationDelay: `${500 + rank * 100 + i * 70}ms` }}>
                                {points} <IconCheck size={11} />
                              </span>
                            )}
                          </span>
                        )}

                        {challenge && (
                          <span className="basis-full font-hand text-[13px] font-bold text-ink/55">
                            {challenge.byName} contestou — a mesa está votando…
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
          {canAdvance && pendingCount > 0 && (
            <p className="rounded-lg border-2 border-sun bg-sun/25 px-3 py-1.5 font-hand text-[15px] font-bold text-inkdeep">
              {pendingCount} apuraç{pendingCount > 1 ? "ões" : "ão"} em aberto — avançar agora mantém a pontuação do sistema
            </p>
          )}
          {!canAdvance && pendingHint && (
            <p className="font-hand text-base font-bold text-ink/50">{pendingHint}</p>
          )}
          <p className="font-hand text-base text-ink/50">
            {isLast ? "acabou a discussão — quem ganhou, ganhou" : "lá vamos nós de novo: a-de-do-nha!"}
          </p>
        </div>
      </div>
    </div>
  );
}
