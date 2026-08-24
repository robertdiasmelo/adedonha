import React, { useState } from "react";
import { Ambient, Squiggle, Arrow } from "./Doodles";
import { LetterTile } from "./ui";
import { IconRobot, IconUsers, IconSpeaker, IconBolt, IconBook, IconArrowRight, IconCheck } from "./Icons";
import { sfx } from "../game/audio";
import { Mode } from "../game/types";

const TITLE = "ADEDONHA".split("");
const TITLE_COLORS = ["bg-sun", "bg-stopred", "bg-lineblue", "bg-leaf", "bg-berry", "bg-sea", "bg-sun", "bg-stopred"];

export default function HomeScreen({
  onPlay,
  muted,
  onToggleMute,
}: {
  onPlay: (mode: Mode) => void;
  muted: boolean;
  onToggleMute: () => void;
}) {
  const [showHow, setShowHow] = useState(false);

  return (
    <div className="relative min-h-screen overflow-hidden">
      <Ambient />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-6xl flex-col px-5 pb-10 pt-5 md:px-10">
        {/* topo */}
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <LetterTile letter="A" size="sm" color="bg-stopred" className="rotate-[-6deg] !text-milk" />
            <span className="font-display text-lg tracking-wide">jogo de parar</span>
          </div>
          <button
            onClick={() => {
              onToggleMute();
              sfx.click();
            }}
            className="btn-squish flex h-11 w-11 items-center justify-center rounded-xl border-3 border-ink bg-milk shadow-[3px_4px_0_rgba(37,49,110,0.25)]"
            aria-label={muted ? "Ativar som" : "Silenciar"}
            title={muted ? "Ativar som" : "Silenciar"}
          >
            <IconSpeaker off={muted} size={20} />
          </button>
        </header>

        {/* conteúdo */}
        <main className="mt-6 grid flex-1 items-center gap-10 lg:mt-2 lg:grid-cols-[1.05fr_0.95fr]">
          <section className="anim-rise">
            <p className="font-hand text-xl font-bold text-stopred">
              <span className="squiggle-underline">o clássico das folhas de caderno</span>
            </p>

            <h1 className="mt-4 flex flex-wrap items-end gap-1.5" aria-label="Adedonha">
              {TITLE.map((ch, i) => (
                <span
                  key={i}
                  className={`anim-pop inline-flex h-14 w-12 items-center justify-center rounded-xl border-3 border-ink font-display text-4xl text-inkdeep shadow-[3px_4px_0_rgba(22,30,77,0.3)] md:h-20 md:w-[4.2rem] md:text-6xl ${TITLE_COLORS[i]} ${
                    i % 2 === 0 ? "rotate-[-3deg]" : "rotate-[2.5deg] translate-y-1"
                  }`}
                  style={{ animationDelay: `${i * 60}ms` }}
                >
                  {ch}
                </span>
              ))}
            </h1>
            <p className="mt-3 font-hand text-2xl font-bold text-ink">
              (também conhecido como <span className="text-stopred">STOP!</span>)
            </p>

            <p className="mt-4 max-w-lg text-[17px] leading-relaxed text-ink/80">
              Sorteia uma letra, preencha <strong>nome, animal, fruta, CEP</strong> e o que mais a
              mesa pedir — e bata na mesa antes que alguém grite <strong>STOP</strong>. Resposta
              única vale <strong className="text-leaf">100</strong>, repetida vale{" "}
              <strong className="text-[#b98a00]">50</strong>, em branco vale{" "}
              <strong className="text-stopred">0</strong>.
            </p>

            <div className="mt-7 flex max-w-lg flex-col gap-4">
              <button
                onClick={() => {
                  sfx.pop();
                  onPlay("solo");
                }}
                className="btn-squish sticker group flex items-center gap-4 border-ink p-4 text-left hover:bg-sun/40 md:p-5"
              >
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border-3 border-ink bg-sea text-milk">
                  <IconRobot size={30} />
                </span>
                <span className="flex-1">
                  <span className="block font-display text-2xl tracking-wide">Contra os Robôs</span>
                  <span className="block text-[14px] text-ink/70">
                    1 humano na mesa e até 3 máquinas — que podem gritar STOP na sua cara.
                  </span>
                </span>
                <IconArrowRight size={22} className="shrink-0 transition-transform group-hover:translate-x-1.5" />
              </button>

              <button
                onClick={() => {
                  sfx.pop();
                  onPlay("party");
                }}
                className="btn-squish sticker group flex items-center gap-4 border-ink p-4 text-left hover:bg-lineblue/50 md:p-5"
              >
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border-3 border-ink bg-stopred text-milk">
                  <IconUsers size={30} />
                </span>
                <span className="flex-1">
                  <span className="block font-display text-2xl tracking-wide">Passa o Aparelho</span>
                  <span className="block text-[14px] text-ink/70">
                    2 a 6 amigos no mesmo teclado, cada um com seu tempo. Robôs opcionais na mesa.
                  </span>
                </span>
                <IconArrowRight size={22} className="shrink-0 transition-transform group-hover:translate-x-1.5" />
              </button>
            </div>

            <button
              onClick={() => {
                sfx.click();
                setShowHow((v) => !v);
              }}
              className="mt-6 inline-flex items-center gap-2 font-display text-base tracking-wide text-ink/70 underline decoration-stopred decoration-wavy underline-offset-8 transition hover:text-ink"
            >
              <IconBook size={18} />
              {showHow ? "Fechar as regras" : "Como se joga?"}
            </button>

            {showHow && (
              <div className="anim-pop sticker mt-3 max-w-lg space-y-3 border-ink p-5">
                {[
                  ["A letra é sorteada no grito: a-de-do-nha!", "Nada de escolher letra fácil — o alfabeto decide."],
                  ["Escreva uma palavra por categoria, começando com a letra.", "Vale nome, bicho, fruta, lugar, comida... o que a mesa combinar."],
                  ["Alguém terminou? STOP! Todo mundo solta a caneta.", "Contra robôs, eles também param a rodada quando acabam."],
                  ["Única = 100, repetida = 50, em branco = 0.", "Palavra que não começa com a letra não pontua. Sem choro."],
                ].map(([t, d], i) => (
                  <div key={i} className="flex gap-3">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-sun font-display text-sm">
                      {i + 1}
                    </span>
                    <p className="text-[14px] leading-snug">
                      <strong>{t}</strong> <span className="text-ink/65">{d}</span>
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* folha de exemplo */}
          <section className="anim-rise relative hidden justify-self-center lg:block" style={{ animationDelay: "150ms" }}>
            <div
              className="sheet relative w-[400px] rotate-2 p-6 transition-transform duration-300 hover:rotate-0"
              style={{ boxShadow: "10px 12px 0 rgba(37,49,110,0.14)" }}
            >
              <div className="paper-lines rounded-md">
                <div className="flex items-center justify-between border-b-3 border-ink/80 pb-3">
                  <div className="font-hand text-lg font-bold text-stopred">rodada 1 — valendo!</div>
                  <LetterTile letter="M" size="md" color="bg-stopred" className="rotate-6 !text-milk" />
                </div>

                {[
                  ["Nome", "Marina", "100", "text-leaf"],
                  ["Animal", "macaco", "50", "text-[#b98a00]"],
                  ["Fruta", "maçã", "100", "text-leaf"],
                  ["CEP", "Manaus", "100", "text-leaf"],
                  ["Coisa", "mochila", "50", "text-[#b98a00]"],
                  ["Comida", "moqueca", "100", "text-leaf"],
                ].map(([cat, word, pts, color], i) => (
                  <div
                    key={cat}
                    className="anim-rise flex h-14 items-center gap-3 border-b-2 border-dashed border-lineblue px-1"
                    style={{ animationDelay: `${400 + i * 120}ms` }}
                  >
                    <span className="w-24 shrink-0 font-hand text-[15px] font-bold text-stopred">{cat}</span>
                    <span className="flex-1 truncate font-hand text-xl">{word}</span>
                    <span className={`font-display text-lg ${color}`}>{pts}</span>
                  </div>
                ))}

                <div className="anim-pop mt-4 flex items-center justify-between" style={{ animationDelay: "1.3s" }}>
                  <span className="font-hand text-lg text-ink/60">total da rodada</span>
                  <span className="rounded-lg border-3 border-ink bg-leaf px-3 py-1 font-display text-2xl text-milk shadow-[3px_3px_0_rgba(22,30,77,0.35)]">
                    500
                  </span>
                </div>
              </div>

              <div className="absolute -right-14 top-24 w-32 rotate-12 text-center">
                <Arrow className="mx-auto h-14 w-14 -scale-x-100 text-stopred" />
                <p className="font-hand text-[15px] font-bold leading-tight text-stopred">
                  bateu na mesa,<br />parou geral!
                </p>
              </div>
              <div className="absolute -left-10 -top-6 rotate-[-10deg]">
                <span className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-stopred bg-stopred font-display text-[13px] tracking-widest text-milk shadow-[4px_5px_0_rgba(22,30,77,0.3)]">
                  STOP
                </span>
              </div>
              <Squiggle className="absolute -bottom-8 left-10 h-8 w-32 text-sea/50" />
            </div>
          </section>
        </main>

        <footer className="mt-10 flex flex-wrap items-center justify-between gap-2 text-[13px] text-ink/50">
          <span className="flex items-center gap-1.5">
            <IconBolt size={14} className="text-sun" />
            funciona offline, no seu navegador — zero cadastro
          </span>
          <span className="flex items-center gap-1.5">
            <IconCheck size={14} className="text-leaf" />
            12 categorias · robôs com 3 níveis · placar clássico 100/50/0
          </span>
        </footer>
      </div>
    </div>
  );
}
