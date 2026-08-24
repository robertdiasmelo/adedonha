import React, { useEffect } from "react";
import { Ambient, Confetti } from "./Doodles";
import { Player, Settings } from "../game/types";
import { Btn } from "./ui";
import { IconArrowLeft, IconCrown, IconRobot, IconSwap, IconBolt } from "./Icons";
import { sfx } from "../game/audio";

const MEDAL = ["bg-sun", "bg-lineblue", "bg-berry/60"];

export default function MatchResults({
  players,
  totals,
  settings,
  onRematch,
  onSetup,
  onHome,
  canRematch = true,
  hideSetup = false,
  waitingText,
}: {
  players: Player[];
  totals: Record<string, number>;
  settings: Settings;
  onRematch: () => void;
  onSetup: () => void;
  onHome: () => void;
  canRematch?: boolean;
  hideSetup?: boolean;
  waitingText?: string;
}) {
  useEffect(() => {
    sfx.tada();
  }, []);

  const ranking = [...players].sort((a, b) => (totals[b.id] ?? 0) - (totals[a.id] ?? 0));
  const champ = ranking[0];
  const podium = ranking.slice(0, 3);
  const podiumOrder = podium.length >= 3 ? [podium[1], podium[0], podium[2]] : podium;

  return (
    <div className="relative min-h-screen overflow-hidden">
      <Confetti />
      <Ambient density={0.35} />
      <div className="relative z-10 mx-auto max-w-3xl px-5 py-8 text-center md:px-8">
        <p className="anim-rise font-hand text-2xl font-bold text-stopred">
          <span className="squiggle-underline">acabou a discussão</span>
        </p>
        <h1 className="anim-pop mt-2 font-display text-5xl tracking-wide md:text-6xl" style={{ animationDelay: "100ms" }}>
          Fim de jogo!
        </h1>
        <p className="anim-rise mt-2 font-hand text-xl text-ink/65" style={{ animationDelay: "180ms" }}>
          {settings.rounds} rodadas depois, a coroa ficou com…
        </p>

        {/* campeão */}
        <div className="anim-pop mt-7 flex justify-center" style={{ animationDelay: "280ms" }}>
          <div className="sheet relative rotate-[-1.5deg] px-10 py-6 transition-transform hover:rotate-0">
            <IconCrown size={52} className="anim-floaty mx-auto text-sun" style={{ strokeWidth: 2.6 }} />
            <p className="mt-2 font-display text-5xl text-inkdeep md:text-6xl">
              {champ?.kind === "bot" && <IconRobot size={40} className="mr-2 inline text-sea" />}
              {champ?.name}
            </p>
            <p className="mt-2 font-hand text-xl font-bold text-ink/60">
              {totals[champ?.id ?? ""] ?? 0} pontos — {champ?.kind === "bot" ? "as máquinas venceram essa…" : "pode pedir música!"}
            </p>
          </div>
        </div>

        {/* pódio */}
        {podiumOrder.length > 1 && (
          <div className="mx-auto mt-10 flex max-w-xl items-end justify-center gap-3">
            {podiumOrder.map((p, i) => {
              const place = podium.indexOf(p);
              const heights = ["h-36", "h-24", "h-18"];
              const orderH = place === 0 ? heights[0] : place === 1 ? heights[1] : heights[2];
              return (
                <div key={p.id} className="anim-rise flex w-1/3 max-w-40 flex-col items-center" style={{ animationDelay: `${500 + i * 150}ms` }}>
                  <span className="mb-2 font-display text-3xl">{place + 1}º</span>
                  <span className="mb-2 max-w-full truncate font-display text-lg">{p.name}</span>
                  <div
                    className={`flex w-full items-start justify-center rounded-t-xl border-3 border-b-0 border-ink pt-2 ${orderH} ${MEDAL[place]}`}
                    style={{ boxShadow: "4px 0 0 rgba(22,30,77,0.15)" }}
                  >
                    <span className="font-display text-2xl text-inkdeep">{totals[p.id] ?? 0}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* tabela completa */}
        <div className="sticker anim-rise mx-auto mt-8 max-w-md overflow-hidden" style={{ animationDelay: "700ms" }}>
          {ranking.map((p, i) => (
            <div
              key={p.id}
              className={`flex items-center gap-3 px-4 py-2.5 ${i !== ranking.length - 1 ? "border-b-2 border-dashed border-lineblue" : ""} ${
                i === 0 ? "bg-sun/25" : ""
              }`}
            >
              <span className="w-8 font-display text-lg text-ink/50">{i + 1}º</span>
              {p.kind === "bot" ? (
                <IconRobot size={18} className="text-sea" />
              ) : (
                <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-ink bg-lineblue font-display text-xs">
                  {i + 1}
                </span>
              )}
              <span className="flex-1 truncate text-left font-bold">{p.name}</span>
              <span className="font-display text-xl">{totals[p.id] ?? 0}</span>
            </div>
          ))}
        </div>

        <div className="anim-rise mt-9 flex flex-col items-center gap-3 pb-10" style={{ animationDelay: "850ms" }}>
          {!canRematch && (
            <p className="anim-blink rounded-xl border-3 border-ink/20 bg-milk px-5 py-3 font-display text-lg text-ink/60">
              {waitingText ?? "aguardando…"}
            </p>
          )}
          <div className="flex flex-wrap justify-center gap-3">
            {canRematch && (
              <Btn color="red" big onClick={() => { sfx.pop(); onRematch(); }} className="text-xl">
                <IconBolt size={20} /> Revancha!
              </Btn>
            )}
            {!hideSetup && (
              <Btn color="paper" big onClick={() => { sfx.click(); onSetup(); }} className="text-xl">
                <IconSwap size={20} /> Mudar a mesa
              </Btn>
            )}
            <Btn color="ghost" big onClick={() => { sfx.click(); onHome(); }} className="text-xl">
              <IconArrowLeft size={18} /> Início
            </Btn>
          </div>
        </div>
      </div>
    </div>
  );
}
