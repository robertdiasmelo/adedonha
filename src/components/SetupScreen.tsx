import React from "react";
import { Ambient } from "./Doodles";
import { Btn, Seg, SectionTitle, Toggle } from "./ui";
import {
  IconArrowLeft,
  IconDice,
  IconPlus,
  IconRobot,
  IconTrash,
  IconUsers,
  IconTimer,
} from "./Icons";
import { CATEGORIES } from "../game/categories";
import { uid } from "../game/logic";
import { BotCfg, Difficulty, Mode, Settings } from "../game/types";
import { sfx } from "../game/audio";

const BOT_NAMES = ["Alê", "Bia", "Caco", "Duda", "Eco", "Nino"];
const DIFF_LABEL: Record<Difficulty, string> = {
  facil: "de boa",
  medio: "esperto",
  dificil: "turbo",
};

export default function SetupScreen({
  settings,
  onChange,
  onStart,
  onBack,
  initialMode,
}: {
  settings: Settings;
  onChange: (s: Settings) => void;
  onStart: () => void;
  onBack: () => void;
  initialMode: Mode;
}) {
  const set = (patch: Partial<Settings>) => onChange({ ...settings, ...patch });
  const mode: Mode =
    settings.humans.length === 1 && settings.bots.length >= 1 ? "solo" : "party";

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

  const addHuman = () => {
    if (settings.humans.length >= 6) return;
    sfx.pop();
    set({ humans: [...settings.humans, `Jogador ${settings.humans.length + 1}`] });
  };
  const removeHuman = (i: number) => {
    if (settings.humans.length <= 1) return;
    sfx.click();
    set({ humans: settings.humans.filter((_, idx) => idx !== i) });
  };

  const addBot = () => {
    if (settings.bots.length >= 3) return;
    sfx.pop();
    const used = settings.bots.map((b) => b.name);
    const name = BOT_NAMES.find((n) => !used.includes(n)) ?? `Robô ${settings.bots.length + 1}`;
    const bot: BotCfg = { id: uid(), name, difficulty: "medio" };
    set({ bots: [...settings.bots, bot] });
  };
  const removeBot = (id: string) => {
    sfx.click();
    set({ bots: settings.bots.filter((b) => b.id !== id) });
  };
  const botDifficulty = (id: string, d: Difficulty) => {
    sfx.click();
    set({ bots: settings.bots.map((b) => (b.id === id ? { ...b, difficulty: d } : b)) });
  };

  const humansOk = settings.humans.every((h) => h.trim().length > 0);
  const catsOk = settings.categoryIds.length >= 4 && settings.categoryIds.length <= 8;
  const canStart = humansOk && catsOk;

  return (
    <div className="relative min-h-screen overflow-hidden">
      <Ambient density={0.6} />
      <div className="relative z-10 mx-auto max-w-3xl px-5 py-6 md:px-8">
        <header className="anim-rise flex items-center justify-between gap-3">
          <Btn color="ghost" onClick={onBack}>
            <IconArrowLeft size={16} /> início
          </Btn>
          <h1 className="font-display text-3xl tracking-wide md:text-4xl">Montar a mesa</h1>
          <span
            className={`rounded-lg border-2 border-ink px-2.5 py-1 font-display text-xs tracking-widest ${
              mode === "solo" ? "bg-sea text-milk" : "bg-stopred text-milk"
            }`}
          >
            {mode === "solo" ? "MODO ROBÔS" : "PASSA O APARELHO"}
          </span>
        </header>

        <p className="anim-rise mt-2 text-center font-hand text-lg text-ink/70" style={{ animationDelay: "80ms" }}>
          {mode === "solo"
            ? "você contra as máquinas — a mais rápida grita STOP e corta seu tempo!"
            : initialMode === "party"
            ? "cada humano joga na sua vez, com o mesmo relógio. sem espiar, hein."
            : "adicione pelo menos 2 humanos (ou 1 humano + robôs) para esse modo."}
        </p>

        <div className="mt-7 space-y-7">
          {/* humanos */}
          <section className="anim-rise sticker p-5" style={{ animationDelay: "120ms" }}>
            <div className="flex items-center justify-between">
              <SectionTitle n={1} color="bg-stopred text-milk">
                Humanos
              </SectionTitle>
              <span className="flex items-center gap-1.5 text-sm text-inksoft">
                <IconUsers size={16} /> {settings.humans.length}/6
              </span>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {settings.humans.map((h, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-lineblue font-display">
                    {i + 1}
                  </span>
                  <input
                    value={h}
                    maxLength={14}
                    onChange={(e) =>
                      set({ humans: settings.humans.map((x, idx) => (idx === i ? e.target.value : x)) })
                    }
                    placeholder={`Jogador ${i + 1}`}
                    className="h-11 w-full rounded-lg border-2 border-ink/25 bg-paper px-3 font-bold transition focus:border-ink focus:bg-milk"
                  />
                  <button
                    onClick={() => removeHuman(i)}
                    disabled={settings.humans.length <= 1}
                    className="flex h-11 w-10 shrink-0 items-center justify-center rounded-lg border-2 border-ink/20 text-inksoft transition hover:border-stopred hover:text-stopred disabled:opacity-30"
                    aria-label={`Remover jogador ${i + 1}`}
                  >
                    <IconTrash size={17} />
                  </button>
                </div>
              ))}
            </div>
            {settings.humans.length < 6 && (
              <Btn color="paper" className="mt-3" onClick={addHuman}>
                <IconPlus size={15} /> adicionar humano
              </Btn>
            )}
          </section>

          {/* robôs */}
          <section className="anim-rise sticker p-5" style={{ animationDelay: "180ms" }}>
            <div className="flex items-center justify-between">
              <SectionTitle n={2} color="bg-sea text-milk">
                Robôs
              </SectionTitle>
              <span className="flex items-center gap-1.5 text-sm text-inksoft">
                <IconRobot size={16} /> {settings.bots.length}/3
              </span>
            </div>
            {settings.bots.length === 0 ? (
              <p className="rounded-lg border-2 border-dashed border-ink/25 px-4 py-3 text-sm text-ink/60">
                Nenhum robô na mesa. Eles preenchem a folha sozinhos e — no modo Contra os Robôs —
                podem <strong className="text-stopred">gritar STOP</strong> antes de você terminar.
              </p>
            ) : (
              <div className="space-y-2.5">
                {settings.bots.map((b) => (
                  <div key={b.id} className="flex flex-wrap items-center gap-2.5">
                    <span className="flex h-11 w-11 items-center justify-center rounded-lg border-2 border-ink bg-sea text-milk">
                      <IconRobot size={20} />
                    </span>
                    <span className="min-w-24 font-display text-lg">{b.name}</span>
                    <div className="ml-auto flex items-center gap-2">
                      {(["facil", "medio", "dificil"] as Difficulty[]).map((d) => (
                        <button
                          key={d}
                          onClick={() => botDifficulty(b.id, d)}
                          className={`rounded-lg border-2 px-3 py-1.5 font-display text-xs tracking-wide transition ${
                            b.difficulty === d
                              ? d === "dificil"
                                ? "border-ink bg-stopred text-milk"
                                : d === "medio"
                                ? "border-ink bg-sun text-inkdeep"
                                : "border-ink bg-leaf text-milk"
                              : "border-ink/25 text-ink/55 hover:border-ink/60"
                          }`}
                        >
                          {DIFF_LABEL[d]}
                        </button>
                      ))}
                      <button
                        onClick={() => removeBot(b.id)}
                        className="flex h-9 w-9 items-center justify-center rounded-lg border-2 border-ink/20 text-inksoft transition hover:border-stopred hover:text-stopred"
                        aria-label={`Remover ${b.name}`}
                      >
                        <IconTrash size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {settings.bots.length < 3 && (
              <Btn color="paper" className="mt-3" onClick={addBot}>
                <IconPlus size={15} /> colocar um robô
              </Btn>
            )}
          </section>

          {/* categorias */}
          <section className="anim-rise sticker p-5" style={{ animationDelay: "240ms" }}>
            <div className="flex items-center justify-between">
              <SectionTitle n={3} color="bg-leaf text-milk">
                Categorias
              </SectionTitle>
              <span
                className={`rounded-lg border-2 px-2.5 py-1 font-display text-sm ${
                  catsOk ? "border-leaf bg-leaf/15 text-leaf" : "border-stopred bg-stopred/10 text-stopred"
                }`}
              >
                {settings.categoryIds.length} de 4–8
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => {
                const on = settings.categoryIds.includes(c.id);
                return (
                  <button
                    key={c.id}
                    onClick={() => toggleCategory(c.id)}
                    className={`btn-squish rounded-xl border-3 px-3.5 py-2 text-left transition-colors ${
                      on
                        ? "border-ink bg-ink text-milk shadow-[3px_3px_0_rgba(22,30,77,0.35)]"
                        : "border-ink/25 bg-milk text-ink/70 hover:border-ink/70"
                    }`}
                  >
                    <span className="block font-display text-[15px] leading-tight">{c.label}</span>
                    <span className={`block text-[11px] ${on ? "text-milk/60" : "text-ink/40"}`}>{c.hint}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* regras */}
          <section className="anim-rise sticker p-5" style={{ animationDelay: "300ms" }}>
            <SectionTitle n={4} color="bg-berry text-milk">
              Regras da mesa
            </SectionTitle>
            <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
              <div>
                <p className="mb-1.5 text-sm font-bold text-ink/70">Rodadas</p>
                <Seg options={[3, 5, 7]} value={settings.rounds} onChange={(v) => set({ rounds: v })} />
              </div>
              <div>
                <p className="mb-1.5 flex items-center gap-1.5 text-sm font-bold text-ink/70">
                  <IconTimer size={15} /> Tempo {mode === "party" ? "(por jogador)" : ""}
                </p>
                <Seg
                  options={[60, 90, 120]}
                  value={settings.roundTime}
                  onChange={(v) => set({ roundTime: v })}
                  format={(v) => `${v}s`}
                />
              </div>
            </div>
            <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
              <Toggle
                on={settings.excludeKwy}
                onChange={(v) => set({ excludeKwy: v })}
                label="Sem K, W e Y"
                hint="alfabeto de 23 letras, como na escola"
              />
              <Toggle
                on={settings.noRepeat}
                onChange={(v) => set({ noRepeat: v })}
                label="Letra não repete"
                hint="cada rodada sorteia uma letra nova"
              />
              <Toggle
                on={settings.minThree}
                onChange={(v) => set({ minThree: v })}
                label="Mínimo de 3 letras"
                hint="bloqueia respostas tipo “D”, “De”, “di”"
              />
            </div>
          </section>
        </div>

        <div className="anim-rise mt-8 flex flex-col items-center gap-3 pb-10" style={{ animationDelay: "360ms" }}>
          <Btn color="red" big onClick={canStart ? onStart : undefined} disabled={!canStart} className="w-full max-w-md text-2xl">
            <IconDice size={22} /> Sortear a primeira letra!
          </Btn>
          <p className="text-sm text-ink/55">
            {settings.categoryIds.length} categorias · {settings.rounds} rodadas ·{" "}
            {settings.roundTime}s {mode === "party" ? "por jogador" : "no relógio"} ·{" "}
            {settings.humans.length} humano{settings.humans.length > 1 ? "s" : ""}
            {settings.bots.length > 0 && ` + ${settings.bots.length} robô${settings.bots.length > 1 ? "s" : ""}`}
          </p>
          {!canStart && (
            <p className="font-hand text-base font-bold text-stopred">
              {!catsOk ? "escolha de 4 a 8 categorias para continuar" : "todo mundo precisa de um nome!"}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
