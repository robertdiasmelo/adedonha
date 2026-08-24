import React, { useState } from "react";
import { Ambient, Squiggle, Star } from "./Doodles";
import { Btn } from "./ui";
import {
  IconArrowRight,
  IconBook,
  IconBolt,
  IconCrown,
  IconDice,
  IconRobot,
  IconSpeaker,
  IconUsers,
} from "./Icons";
import { sfx } from "../game/audio";
import { Mode } from "../game/types";
import { Profile } from "../net/net";
import type { User } from "@supabase/supabase-js";

const CARDS = [
  { cat: "Nome", word: "Aurora" },
  { cat: "Animal", word: "Arara" },
  { cat: "Fruta", word: "Acerola" },
  { cat: "CEP", word: "Aracaju" },
  { cat: "Coisa", word: "Abajur" },
  { cat: "Comida", word: "Arroz" },
];

export default function HomeScreen({
  onPlay,
  onOnline,
  profile,
  muted,
  onToggleMute,
  authUser,
  authConfigured,
  authLoading,
  onOpenAuth,
}: {
  onPlay: (mode: Mode) => void;
  onOnline: (tab: "create" | "join") => void;
  profile: Profile;
  muted: boolean;
  onToggleMute: () => void;
  authUser: User | null;
  authConfigured: boolean;
  authLoading: boolean;
  onOpenAuth: () => void;
}) {
  const [showGuide, setShowGuide] = useState(false);

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden">
      <Ambient />

      <header className="relative z-10 flex items-center justify-between gap-3 px-5 py-4 md:px-10">
        <span className="rounded-lg border-2 border-ink bg-sun px-2.5 py-1 font-display text-xs tracking-[0.25em] text-inkdeep">
          JOGO DO STOP
        </span>
        <div className="flex items-center gap-2.5">
          {authLoading ? (
            <span className="font-hand text-sm font-bold text-ink/40">carregando…</span>
          ) : authUser ? (
            <button
              onClick={onOpenAuth}
              className="btn-squish flex items-center gap-2 rounded-xl border-3 border-ink bg-milk px-2.5 py-1.5 shadow-[3px_3px_0_rgba(37,49,110,0.25)]"
              title="minha conta"
            >
              <span
                className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-ink font-display text-sm text-milk"
                style={{ backgroundColor: profile.color }}
              >
                {(profile.name || "J")[0].toUpperCase()}
              </span>
              <span className="hidden font-display text-sm sm:block">{profile.name || "Jogador"}</span>
            </button>
          ) : authConfigured ? (
            <button
              onClick={onOpenAuth}
              className="btn-squish rounded-xl border-3 border-ink bg-sea px-3.5 py-1.5 font-display text-sm text-milk shadow-[3px_3px_0_rgba(37,49,110,0.3)]"
            >
              Entrar
            </button>
          ) : (
            <button
              onClick={onOpenAuth}
              className="btn-squish rounded-xl border-2 border-dashed border-ink/35 px-3 py-1.5 font-hand text-sm font-bold text-ink/55 hover:border-ink hover:text-ink"
              title="conectar o Supabase para habilitar login"
            >
              Conectar Supabase
            </button>
          )}
          <button
            onClick={onToggleMute}
            aria-label="alternar som"
            className="btn-squish flex h-10 w-10 items-center justify-center rounded-xl border-3 border-ink bg-milk shadow-[3px_3px_0_rgba(37,49,110,0.25)]"
          >
            <IconSpeaker off={muted} size={18} />
          </button>
        </div>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center px-5 pb-10 pt-2 text-center md:px-8">
        <p className="anim-rise font-hand text-2xl font-bold tracking-wide text-stopred">
          a-de-do-nha!
        </p>
        <h1 className="anim-pop mt-1 font-display text-[clamp(3.2rem,10vw,6.5rem)] leading-none tracking-wide text-inkdeep">
          ADEDONHA
        </h1>
        <Squiggle className="anim-rise -mt-1 h-4 w-48 text-stopred" style={{ animationDelay: "200ms" }} />
        <p className="anim-rise mt-3 max-w-xl font-hand text-xl font-bold leading-snug text-ink/70 md:text-2xl" style={{ animationDelay: "260ms" }}>
          sorteou a letra, corre pra preencher a folha — e quem terminar primeiro
          grita <span className="rounded-md bg-stopred px-2 font-display text-lg text-milk">STOP!</span>
        </p>

        {/* online em destaque */}
        <section
          className="anim-rise mt-8 w-full max-w-3xl rotate-[-0.7deg] rounded-2xl border-4 border-ink bg-ink p-6 text-left text-milk shadow-[8px_9px_0_rgba(22,30,77,0.28)] transition-transform hover:rotate-0 md:p-8"
          style={{ animationDelay: "320ms" }}
        >
          <div className="flex flex-wrap items-center gap-4">
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 font-display text-sm tracking-[0.2em] text-sun">
                <IconBolt size={16} /> NOVO · MULTIPLAYER PELA INTERNET
              </p>
              <h2 className="mt-1 font-display text-4xl leading-tight md:text-5xl">
                Jogue online <span className="text-sun">com sua gente</span>
              </h2>
              <p className="mt-2 max-w-md font-hand text-lg font-bold leading-snug text-milk/75">
                você na sua casa, ela na dela: cada um abre o jogo no próprio navegador,
                um cria a sala e o resto entra com o código. Tudo ao mesmo tempo — e o
                STOP de um vale pra todo mundo!
              </p>
            </div>
            <div className="flex w-full flex-col gap-2.5 sm:w-56">
              <Btn color="sun" big onClick={() => { sfx.pop(); onOnline("create"); }} className="text-xl">
                <IconDice size={20} /> Criar sala
              </Btn>
              <Btn
                big
                onClick={() => { sfx.pop(); onOnline("join"); }}
                className="border-milk/70 bg-transparent text-milk shadow-none hover:bg-milk/10"
              >
                <IconArrowRight size={18} /> Entrar com código
              </Btn>
              <p className="flex items-center gap-2 text-[13px] text-milk/55">
                <span
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-milk/40 font-display text-[11px]"
                  style={{ backgroundColor: profile.color }}
                >
                  {(profile.name.trim()[0] ?? "?").toUpperCase()}
                </span>
                {profile.name.trim() ? `jogando como ${profile.name.trim()}` : "escolha seu nome ao criar/entrar"}
              </p>
            </div>
          </div>
        </section>

        {/* modos locais */}
        <div className="anim-rise mt-7 flex flex-wrap items-center justify-center gap-3" style={{ animationDelay: "400ms" }}>
          <Btn color="sea" big onClick={() => { sfx.pop(); onPlay("solo"); }} className="text-xl">
            <IconRobot size={22} /> Contra os robôs
          </Btn>
          <Btn color="leaf" big onClick={() => { sfx.pop(); onPlay("party"); }} className="text-xl">
            <IconUsers size={22} /> Passa o aparelho
          </Btn>
          <button
            onClick={() => { sfx.click(); setShowGuide((s) => !s); }}
            className="flex items-center gap-1.5 font-hand text-lg font-bold text-ink/60 underline decoration-stopred decoration-wavy underline-offset-4 transition hover:text-ink"
          >
            <IconBook size={18} /> como se joga?
          </button>
        </div>

        {showGuide && (
          <div className="sticker anim-rise mt-5 w-full max-w-xl rotate-[0.4deg] p-5 text-left">
            <div className="grid gap-4 sm:grid-cols-2">
              <ol className="space-y-2 font-hand text-[17px] font-bold text-ink/80">
                <li><span className="mr-1.5 rounded-md border-2 border-ink bg-sun px-1.5 font-display text-sm text-inkdeep">1</span> A-de-do-nha sorteia uma letra.</li>
                <li><span className="mr-1.5 rounded-md border-2 border-ink bg-sun px-1.5 font-display text-sm text-inkdeep">2</span> Preencha cada categoria com palavra que começa com ela.</li>
                <li><span className="mr-1.5 rounded-md border-2 border-ink bg-sun px-1.5 font-display text-sm text-inkdeep">3</span> Terminou? <strong className="text-stopred">STOP!</strong> (ou espere o tempo acabar).</li>
                <li><span className="mr-1.5 rounded-md border-2 border-ink bg-sun px-1.5 font-display text-sm text-inkdeep">4</span> Palavra só sua: <strong>100</strong> · repetida: <strong>50</strong> · em branco: <strong>0</strong>.</li>
              </ol>
              <div className="rounded-xl border-3 border-ink bg-milk p-3 shadow-[3px_4px_0_rgba(37,49,110,0.15)]">
                <p className="text-center font-hand text-sm font-bold text-stopred">folha de exemplo · letra A</p>
                {CARDS.map((c, i) => (
                  <div key={c.cat} className="anim-rise flex items-baseline justify-between gap-3 border-b-2 border-dashed border-lineblue px-1 py-1 last:border-0" style={{ animationDelay: `${i * 90}ms` }}>
                    <span className="font-hand text-[13px] font-bold text-ink/50">{c.cat}</span>
                    <span className="font-hand text-[19px] font-bold text-ink">{c.word}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="anim-rise mt-auto flex items-center gap-2 pt-8 text-sm text-ink/40" style={{ animationDelay: "480ms" }}>
          <IconCrown size={14} />
          <p>quem somar mais pontos nas rodadas leva a coroa</p>
          <Star className="h-4 w-4 text-sun" />
        </div>
      </main>
    </div>
  );
}
