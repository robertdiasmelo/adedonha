import React, { useState } from "react";
import { Ambient } from "./Doodles";
import { Btn, Toggle } from "./ui";
import {
  IconArrowLeft,
  IconArrowRight,
  IconBook,
  IconBolt,
  IconDice,
  IconUsers,
} from "./Icons";
import {
  cleanCode,
  formatCode,
  makeRoomCode,
  PLAYER_COLORS,
  Profile,
} from "../net/net";
import { sfx } from "../game/audio";

export default function OnlineHome({
  initialTab,
  profile,
  onProfile,
  onCreate,
  onJoin,
  onBack,
  locked = false,
  onOpenAccount,
}: {
  initialTab: "create" | "join";
  profile: Profile;
  onProfile: (p: Profile) => void;
  onCreate: (code: string, password: string) => void;
  onJoin: (code: string, password: string) => void;
  onBack: () => void;
  locked?: boolean;
  onOpenAccount?: () => void;
}) {
  const [tab, setTab] = useState<"create" | "join">(initialTab);
  const [usePass, setUsePass] = useState(false);
  const [pass, setPass] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [joinPass, setJoinPass] = useState("");
  const [showGuide, setShowGuide] = useState(false);

  const recent: string[] = (() => {
    try {
      return JSON.parse(localStorage.getItem("adedonha.rooms.v1") ?? "[]");
    } catch {
      return [];
    }
  })();

  return (
    <div className="relative min-h-screen overflow-hidden">
      <Ambient density={0.5} />
      <div className="relative z-10 mx-auto max-w-2xl px-5 py-6 md:px-8">
        <header className="anim-rise flex items-center justify-between">
          <Btn color="ghost" onClick={onBack}>
            <IconArrowLeft size={16} /> início
          </Btn>
          <h1 className="font-display text-3xl tracking-wide md:text-4xl">Jogar online</h1>
          <span className="flex items-center gap-1.5 rounded-lg border-2 border-ink bg-leaf px-2.5 py-1 font-display text-xs tracking-widest text-milk">
            <IconUsers size={14} /> PELA INTERNET
          </span>
        </header>

        <p className="anim-rise mt-2 text-center font-hand text-lg font-bold text-ink/65" style={{ animationDelay: "70ms" }}>
          cada um no seu navegador, na sua casa — um cria a sala, o resto entra com o código.
        </p>

        {/* perfil */}
        <section className="anim-rise sticker mt-6 p-5" style={{ animationDelay: "130ms" }}>
          <h2 className="font-display text-xl">Seu nome na mesa</h2>
          <p className="text-[13px] text-inksoft">
            {locked
              ? "você está logado — seu nome vem da sua conta."
              : "fica salvo neste navegador — sua namorada cria o dela no aparelho dela."}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <span
              className="flex h-12 w-12 items-center justify-center rounded-full border-3 border-ink font-display text-xl text-milk"
              style={{ backgroundColor: profile.color }}
            >
              {(profile.name.trim()[0] ?? "?").toUpperCase()}
            </span>
            <input
              value={profile.name}
              maxLength={14}
              disabled={locked}
              onChange={(e) => onProfile({ ...profile, name: e.target.value })}
              placeholder="Como você se chama?"
              className={`h-12 min-w-0 flex-1 rounded-xl border-3 px-4 font-bold transition ${
                locked
                  ? "cursor-not-allowed border-ink/15 bg-lineblue/40 text-ink/70"
                  : "border-ink/25 bg-paper focus:border-ink focus:bg-milk"
              }`}
            />
          </div>
          <div className="mt-3 flex gap-2">
            {PLAYER_COLORS.map((c) => (
              <button
                key={c}
                disabled={locked}
                onClick={() => {
                  sfx.click();
                  onProfile({ ...profile, color: c });
                }}
                aria-label={`cor ${c}`}
                className={`h-8 w-8 rounded-full border-3 transition-transform ${
                  locked ? "opacity-40" : "hover:scale-110"
                } ${profile.color === c ? "border-ink scale-110" : "border-transparent"}`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
          {locked && onOpenAccount && (
            <button
              onClick={onOpenAccount}
              className="mt-3 font-hand text-sm font-bold text-sea underline decoration-2 underline-offset-2 hover:text-ink"
            >
              mudar nome/cor na minha conta →
            </button>
          )}
        </section>

        {/* abas criar / entrar */}
        <div className="anim-rise mt-6 flex gap-2" style={{ animationDelay: "190ms" }}>
          {(["create", "join"] as const).map((t) => (
            <button
              key={t}
              onClick={() => {
                sfx.click();
                setTab(t);
              }}
              className={`flex-1 rounded-t-xl border-3 border-b-0 px-4 py-2.5 font-display text-lg transition-colors ${
                tab === t
                  ? "border-ink bg-ink text-milk"
                  : "border-ink/25 bg-milk/60 text-ink/55 hover:text-ink"
              }`}
            >
              {t === "create" ? "Criar sala" : "Entrar numa sala"}
            </button>
          ))}
        </div>

        {tab === "create" ? (
          <section className="sheet anim-rise rounded-tl-none p-5 md:p-6" style={{ animationDelay: "240ms" }}>
            <h3 className="font-display text-2xl">Você será o anfitrião</h3>
            <p className="mt-1 text-sm text-ink/60">
              O jogo gera um código de sala na hora. Mande ele (e a senha, se tiver) para quem for
              jogar. Seu navegador comanda a partida — deixe a aba aberta!
            </p>
            <div className="mt-4">
              <Toggle
                on={usePass}
                onChange={(v) => {
                  sfx.click();
                  setUsePass(v);
                }}
                label="Proteger com senha"
                hint="quem entrar precisa digitar a senha da sala"
              />
              {usePass && (
                <input
                  value={pass}
                  onChange={(e) => setPass(e.target.value)}
                  maxLength={20}
                  placeholder="senha da sala…"
                  className="anim-pop mt-3 h-12 w-full rounded-xl border-3 border-ink/25 bg-paper px-4 font-bold tracking-widest focus:border-ink focus:bg-milk"
                />
              )}
            </div>
            <Btn
              color="red"
              big
              className="mt-5 w-full text-xl"
              disabled={profile.name.trim().length === 0}
              onClick={() => {
                sfx.pop();
                const code = makeRoomCode();
                try {
                  localStorage.setItem("adedonha.rooms.v1", JSON.stringify([code, ...recent.filter((c) => c !== code)].slice(0, 4)));
                } catch {
                  /* ok */
                }
                onCreate(code, usePass ? pass.trim() : "");
              }}
            >
              <IconDice size={22} /> Gerar código e abrir a sala
            </Btn>
            {profile.name.trim().length === 0 && (
              <p className="mt-2 text-center font-hand text-base font-bold text-stopred">escreva seu nome primeiro!</p>
            )}
          </section>
        ) : (
          <section className="sheet anim-rise rounded-tl-none p-5 md:p-6" style={{ animationDelay: "240ms" }}>
            <h3 className="font-display text-2xl">Código da sala</h3>
            <p className="mt-1 text-sm text-ink/60">peça o código para quem criou a sala (algo como ABC-123).</p>
            <input
              value={formatCode(joinCode)}
              onChange={(e) => setJoinCode(cleanCode(e.target.value))}
              placeholder="ABC-123"
              className="mt-4 h-16 w-full rounded-xl border-3 border-ink/25 bg-paper px-4 text-center font-display text-4xl tracking-[0.2em] text-inkdeep focus:border-ink focus:bg-milk"
            />
            {recent.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-ink/55">
                recentes:
                {recent.map((c) => (
                  <button
                    key={c}
                    onClick={() => {
                      sfx.click();
                      setJoinCode(c);
                    }}
                    className="rounded-lg border-2 border-ink/25 bg-milk px-2.5 py-1 font-display text-sm tracking-widest transition hover:border-ink"
                  >
                    {formatCode(c)}
                  </button>
                ))}
              </div>
            )}
            <input
              value={joinPass}
              onChange={(e) => setJoinPass(e.target.value)}
              maxLength={20}
              placeholder="senha (se a sala tiver)"
              className="mt-3 h-12 w-full rounded-xl border-3 border-ink/25 bg-paper px-4 font-bold tracking-widest focus:border-ink focus:bg-milk"
            />
            <Btn
              color="sea"
              big
              className="mt-5 w-full text-xl"
              disabled={joinCode.length !== 6 || profile.name.trim().length === 0}
              onClick={() => {
                sfx.pop();
                try {
                  localStorage.setItem("adedonha.rooms.v1", JSON.stringify([joinCode, ...recent.filter((c) => c !== joinCode)].slice(0, 4)));
                } catch {
                  /* ok */
                }
                onJoin(joinCode, joinPass.trim());
              }}
            >
              <IconBolt size={20} /> Entrar na sala
            </Btn>
            {(joinCode.length !== 6 || profile.name.trim().length === 0) && (
              <p className="mt-2 text-center font-hand text-base font-bold text-stopred">
                {profile.name.trim().length === 0 ? "escreva seu nome primeiro!" : "o código tem 6 letras/números"}
              </p>
            )}
          </section>
        )}

        <button
          onClick={() => {
            sfx.click();
            setShowGuide((s) => !s);
          }}
          className="anim-rise mx-auto mt-6 flex items-center gap-2 font-hand text-lg font-bold text-ink/60 underline decoration-stopred decoration-wavy underline-offset-4 transition hover:text-ink"
          style={{ animationDelay: "300ms" }}
        >
          <IconBook size={18} /> {showGuide ? "fechar o guia" : "como funciona o online?"}
        </button>

        {showGuide && (
          <div className="sticker anim-rise mx-auto mt-3 max-w-xl p-5 text-left">
            <ol className="space-y-2.5 font-hand text-[17px] font-bold text-ink/80">
              <li><span className="mr-2 rounded-md border-2 border-ink bg-sun px-1.5 font-display text-sm text-inkdeep">1</span> Um de vocês cria a sala e vira o <strong>anfitrião</strong> (o navegador dele comanda o jogo).</li>
              <li><span className="mr-2 rounded-md border-2 border-ink bg-sun px-1.5 font-display text-sm text-inkdeep">2</span> Ele manda o <strong>código</strong> (e a senha) pelo WhatsApp, chamada, sinal de fumaça…</li>
              <li><span className="mr-2 rounded-md border-2 border-ink bg-sun px-1.5 font-display text-sm text-inkdeep">3</span> Todo mundo entra, o anfitrião escolhe as categorias e começa.</li>
              <li><span className="mr-2 rounded-md border-2 border-ink bg-sun px-1.5 font-display text-sm text-inkdeep">4</span> Cada um preenche a <strong>sua folha ao mesmo tempo</strong> — e qualquer um pode gritar STOP para todo mundo!</li>
            </ol>
            <p className="mt-4 border-t-2 border-dashed border-lineblue pt-3 text-[13px] leading-relaxed text-ink/55">
              A conexão é feita direto entre os navegadores (WebRTC via PeerJS) — não precisa de
              servidor próprio, funciona em qualquer domínio onde o jogo estiver hospedado. Sem
              servidor também significa: sem cadastro com e-mail/senha central; seu nome fica salvo
              só no seu navegador, e a senha protege apenas a entrada na sala.
            </p>
          </div>
        )}

        <p className="anim-rise mt-6 flex items-center justify-center gap-2 pb-8 text-center text-sm text-ink/45" style={{ animationDelay: "340ms" }}>
          <IconArrowRight size={14} /> até 8 jogadores por sala · jogue com a aba aberta
        </p>
      </div>
    </div>
  );
}
