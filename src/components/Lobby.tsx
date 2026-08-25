import React, { useState } from "react";
import { Btn, Seg, SectionTitle, Toggle } from "./ui";
import { IconCheck, IconCrown, IconDice, IconTimer } from "./Icons";
import { CATEGORIES } from "../game/categories";
import { formatCode, NetPlayer } from "../net/net";
import { Settings } from "../game/types";
import { sfx } from "../game/audio";

export default function Lobby({
  role,
  code,
  players,
  myId,
  settings,
  hasPassword,
  onSettings,
  onToggleReady,
  onStart,
}: {
  role: "host" | "guest";
  code: string;
  players: NetPlayer[];
  myId: string;
  settings: Settings;
  hasPassword: boolean;
  onSettings: (s: Settings) => void;
  onToggleReady: () => void;
  onStart: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const me = players.find((p) => p.id === myId);
  const isHost = role === "host";
  const set = (patch: Partial<Settings>) => onSettings({ ...settings, ...patch });

  const toggleCategory = (id: string) => {
    sfx.click();
    const has = settings.categoryIds.includes(id);
    if (has && settings.categoryIds.length <= 4) return;
    if (!has && settings.categoryIds.length >= 8) return;
    set({
      categoryIds: has
        ? settings.categoryIds.filter((c) => c !== id)
        : [...settings.categoryIds, id],
    });
  };

  const copy = async () => {
    sfx.pop();
    try {
      await navigator.clipboard.writeText(formatCode(code));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const catsOk = settings.categoryIds.length >= 4 && settings.categoryIds.length <= 8;
  const canStart = players.length >= 2 && catsOk;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,380px)_1fr]">
      {/* código + jogadores */}
      <div className="space-y-5">
        <section className="sheet anim-slam rotate-[-1.2deg] p-5 text-center">
          <p className="font-hand text-lg font-bold text-ink/60">código da sala</p>
          <p className="mt-1 font-display text-5xl tracking-[0.12em] text-inkdeep md:text-6xl">
            {formatCode(code)}
          </p>
          <div className="mt-3 flex items-center justify-center gap-2">
            <Btn color={copied ? "leaf" : "ink"} onClick={copy}>
              <IconCheck size={15} /> {copied ? "copiado!" : "copiar código"}
            </Btn>
            {hasPassword && (
              <span className="rounded-lg border-2 border-ink bg-sun px-2.5 py-1.5 font-display text-xs tracking-wider text-inkdeep">
                COM SENHA
              </span>
            )}
          </div>
          <p className="mt-3 font-hand text-[15px] text-ink/55">
            mande esse código para quem for jogar — cada um abre o jogo no seu navegador e entra aqui.
          </p>
        </section>

        <section className="sticker anim-rise p-5" style={{ animationDelay: "140ms" }}>
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl">Na mesa</h2>
            <span className="font-display text-sm text-ink/50">{players.length}/8</span>
          </div>
          <ul className="mt-3 space-y-2">
            {players.map((p) => (
              <li
                key={p.id}
                className={`anim-pop flex items-center gap-3 rounded-xl border-2 px-3 py-2 ${
                  p.id === myId ? "border-ink bg-sun/25" : "border-ink/15 bg-milk"
                }`}
              >
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-ink font-display text-milk"
                  style={{ backgroundColor: p.color }}
                >
                  {p.name[0]?.toUpperCase() ?? "?"}
                </span>
                <span className="min-w-0 flex-1 truncate font-bold">
                  {p.name}
                  {p.id === myId && <span className="ml-1.5 font-hand text-sm text-ink/50">(você)</span>}
                </span>
                {p.host ? (
                  <span className="flex items-center gap-1 rounded-md border-2 border-ink bg-sun px-1.5 py-0.5 font-display text-[11px] tracking-wide text-inkdeep">
                    <IconCrown size={12} /> ANFITRIÃO
                  </span>
                ) : p.ready ? (
                  <span className="flex items-center gap-1 rounded-md border-2 border-leaf bg-leaf/15 px-1.5 py-0.5 font-display text-[11px] tracking-wide text-leaf">
                    <IconCheck size={12} /> PRONTO
                  </span>
                ) : (
                  <span className="font-hand text-sm font-bold text-ink/40">escrevendo o nome…</span>
                )}
              </li>
            ))}
          </ul>
          {players.length < 2 && (
            <p className="anim-blink mt-3 text-center font-hand text-base font-bold text-stopred">
              esperando mais gente entrar…
            </p>
          )}

          {isHost ? (
            <Btn color="red" big className="mt-4 w-full text-xl" disabled={!canStart} onClick={onStart}>
              <IconDice size={20} /> Começar a partida!
            </Btn>
          ) : (
            <Btn color={me?.ready ? "leaf" : "sea"} big className="mt-4 w-full text-xl" onClick={onToggleReady}>
              {me?.ready ? (
                <>
                  <IconCheck size={20} /> Pronto! Só esperar o anfitrião
                </>
              ) : (
                "Estou pronto!"
              )}
            </Btn>
          )}
          {!canStart && isHost && (
            <p className="mt-2 text-center font-hand text-base font-bold text-ink/55">
              {players.length < 2 ? "precisa de pelo menos 2 jogadores" : "escolha de 4 a 8 categorias"}
            </p>
          )}
        </section>
      </div>

      {/* regras */}
      <section className="sticker anim-rise h-fit p-5" style={{ animationDelay: "220ms" }}>
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl">Regras da sala</h2>
          {!isHost && (
            <span className="font-hand text-base font-bold text-ink/45">só o anfitrião mexe aqui</span>
          )}
        </div>

        <div className="mt-4">
          <SectionTitle n={1} color="bg-leaf text-milk">
            Categorias
          </SectionTitle>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => {
              const on = settings.categoryIds.includes(c.id);
              return (
                <button
                  key={c.id}
                  disabled={!isHost}
                  onClick={() => toggleCategory(c.id)}
                  className={`btn-squish rounded-xl border-3 px-3 py-1.5 transition-colors ${
                    on
                      ? "border-ink bg-ink text-milk shadow-[3px_3px_0_rgba(22,30,77,0.35)]"
                      : "border-ink/25 bg-milk text-ink/60 hover:border-ink/70"
                  } ${!isHost ? "cursor-default" : ""}`}
                >
                  <span className="block font-display text-sm leading-tight">{c.label}</span>
                </button>
              );
            })}
          </div>
          <span
            className={`mt-2 inline-block rounded-md border-2 px-2 py-0.5 font-display text-xs ${
              catsOk ? "border-leaf bg-leaf/15 text-leaf" : "border-stopred bg-stopred/10 text-stopred"
            }`}
          >
            {settings.categoryIds.length} de 4–8
          </span>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-x-8 gap-y-4">
          <div>
            <p className="mb-1.5 text-sm font-bold text-ink/70">Rodadas</p>
            <Seg options={[3, 5, 7]} value={settings.rounds} onChange={(v) => isHost && set({ rounds: v })} />
          </div>
          <div>
            <p className="mb-1.5 flex items-center gap-1.5 text-sm font-bold text-ink/70">
              <IconTimer size={15} /> Tempo por rodada
            </p>
            <Seg
              options={[60, 90, 120]}
              value={settings.roundTime}
              onChange={(v) => isHost && set({ roundTime: v })}
              format={(v) => `${v}s`}
            />
          </div>
        </div>

        <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
          <Toggle
            on={settings.excludeKwy}
            onChange={(v) => isHost && set({ excludeKwy: v })}
            label="Sem K, W e Y"
            hint="alfabeto de 23 letras"
          />
          <Toggle
            on={settings.noRepeat}
            onChange={(v) => isHost && set({ noRepeat: v })}
            label="Letra não repete"
            hint="cada rodada sorteia letra nova"
          />
          <Toggle
            on={settings.minThree}
            onChange={(v) => isHost && set({ minThree: v })}
            label="Mínimo de 3 letras"
            hint="bloqueia “D”, “De”, “di”…"
          />
        </div>
      </section>
    </div>
  );
}
