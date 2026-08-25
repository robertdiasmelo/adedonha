import React, { useState } from "react";
import { Ambient } from "./Doodles";
import { Btn } from "./ui";
import { IconArrowLeft, IconBolt, IconCheck, IconCrown } from "./Icons";
import { sfx } from "../game/audio";
import { ptAuthError, useAuth } from "../lib/auth";
import { PLAYER_COLORS } from "../net/net";
import SupabaseSetup from "./SupabaseSetup";

type Tab = "login" | "signup";

export default function AuthScreen({
  onDone,
  onBack,
}: {
  onDone: () => void;
  onBack: () => void;
}) {
  const {
    configured,
    user,
    profile,
    loading,
    signIn,
    signUp,
    signOut,
    updateProfile,
    refreshConfigured,
  } = useAuth();

  const [tab, setTab] = useState<Tab>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [color, setColor] = useState(PLAYER_COLORS[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmSent, setConfirmSent] = useState(false);
  const [saved, setSaved] = useState(false);

  if (!configured) {
    return (
      <SupabaseSetup
        onDone={() => {
          refreshConfigured();
          sfx.pop();
        }}
        onBack={onBack}
      />
    );
  }

  const submit = async () => {
    setError("");
    setBusy(true);
    try {
      if (tab === "login") {
        await signIn(email.trim(), password);
        sfx.fanfare();
        onDone();
      } else {
        if (password !== confirm) throw new Error("As senhas não conferem.");
        if (displayName.trim().length < 2) throw new Error("Escolha um nome com pelo menos 2 letras.");
        const result = await signUp(email.trim(), password, displayName.trim(), color);
        if (result === "confirm") {
          setConfirmSent(true);
          sfx.pop();
        } else {
          sfx.fanfare();
          onDone();
        }
      }
    } catch (e) {
      setError(ptAuthError((e as Error).message));
      sfx.buzz();
    } finally {
      setBusy(false);
    }
  };

  const saveProfile = async () => {
    setBusy(true);
    try {
      await updateProfile({
        display_name: displayName.trim() || profile?.display_name,
        color,
      });
      setSaved(true);
      sfx.pop();
      window.setTimeout(() => setSaved(false), 1600);
    } finally {
      setBusy(false);
    }
  };

  /* ---------- já logado: perfil ---------- */
  if (user) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-8">
        <Ambient density={0.4} />
        <div className="relative z-10 w-full max-w-md">
          <div className="mb-4 flex justify-end">
            <Btn color="ghost" onClick={onBack}>
              <IconArrowLeft size={16} /> voltar ao jogo
            </Btn>
          </div>
          <div className="sheet p-7 text-center">
            <span
              className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border-4 border-ink font-display text-4xl text-milk"
              style={{ backgroundColor: profile?.color ?? PLAYER_COLORS[0] }}
            >
              {(profile?.display_name ?? "J")[0].toUpperCase()}
            </span>
            <h2 className="mt-3 font-display text-3xl">{profile?.display_name ?? "Jogador"}</h2>
            <p className="font-hand text-base font-bold text-ink/50">{user.email}</p>

            <div className="mt-5 text-left">
              <span className="mb-1 block font-display text-sm tracking-wide">Nome no jogo</span>
              <input
                value={displayName || profile?.display_name || ""}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={14}
                className="h-12 w-full rounded-xl border-3 border-ink/25 bg-milk px-4 font-bold focus:border-ink"
              />
              <span className="mb-1 mt-3 block font-display text-sm tracking-wide">Cor da ficha</span>
              <div className="flex flex-wrap gap-2">
                {PLAYER_COLORS.map((c) => (
                  <button
                    key={c}
                    onClick={() => setColor(c)}
                    className={`h-10 w-10 rounded-full border-3 transition-transform ${
                      color === c ? "scale-110 border-ink" : "border-ink/25 hover:scale-105"
                    }`}
                    style={{ backgroundColor: c }}
                    aria-label={`cor ${c}`}
                  />
                ))}
              </div>
              <Btn color="leaf" big className="mt-5 w-full" disabled={busy} onClick={saveProfile}>
                {saved ? <><IconCheck size={18} /> salvo!</> : "Salvar perfil"}
              </Btn>
              <Btn color="ghost" className="mt-3 w-full" onClick={() => void signOut()}>
                Sair da conta
              </Btn>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ---------- login / cadastro ---------- */
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-8">
      <Ambient density={0.4} />
      <div className="relative z-10 w-full max-w-md">
        <div className="mb-4 flex justify-end">
          <Btn color="ghost" onClick={onBack}>
            <IconArrowLeft size={16} /> voltar ao jogo
          </Btn>
        </div>

        <div className="sheet overflow-hidden">
          <div className="flex border-b-3 border-ink/70">
            {(["login", "signup"] as Tab[]).map((t) => (
              <button
                key={t}
                onClick={() => { setTab(t); setError(""); setConfirmSent(false); sfx.click(); }}
                className={`flex-1 py-3.5 font-display text-lg tracking-wide transition-colors ${
                  tab === t ? "bg-ink text-milk" : "bg-milk text-ink/50 hover:bg-paper"
                }`}
              >
                {t === "login" ? "Entrar" : "Criar conta"}
              </button>
            ))}
          </div>

          <div className="p-6">
            {loading ? (
              <p className="anim-blink py-8 text-center font-hand text-lg font-bold text-ink/50">
                conferindo sua sessão…
              </p>
            ) : confirmSent ? (
              <div className="anim-pop flex flex-col items-center gap-3 py-5 text-center">
                <IconBolt size={40} className="text-sun" />
                <h3 className="font-display text-2xl">Quase lá!</h3>
                <p className="font-hand text-base font-bold leading-snug text-ink/60">
                  Mandamos um e-mail de confirmação para <strong>{email}</strong>. Clique no link dele
                  — o jogo abre já logado. Depois é só voltar aqui e entrar.
                </p>
                <p className="max-w-sm rounded-xl border-2 border-dashed border-ink/25 bg-paper px-4 py-2.5 text-[13px] leading-snug text-ink/55">
                  O link caiu numa página de <span className="font-mono text-[12px]">localhost</span> ou
                  deu erro? É a configuração “Site URL” do Supabase (Authentication → URL Configuration).
                  Aponte ela para o endereço do jogo — mas sem essa config o seu e-mail já fica confirmado igual.
                </p>
                <Btn color="ink" onClick={() => { setConfirmSent(false); setTab("login"); }}>
                  Já confirmei — entrar
                </Btn>
              </div>
            ) : (
              <form
                className="space-y-3"
                onSubmit={(e) => { e.preventDefault(); void submit(); }}
              >
                {tab === "signup" && (
                  <>
                    <label className="block">
                      <span className="mb-1 block font-display text-sm tracking-wide">Seu nome no jogo</span>
                      <input
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        maxLength={14}
                        placeholder="ex.: Marina"
                        className="h-12 w-full rounded-xl border-3 border-ink/25 bg-milk px-4 font-bold focus:border-ink"
                      />
                    </label>
                    <div>
                      <span className="mb-1 block font-display text-sm tracking-wide">Cor da ficha</span>
                      <div className="flex flex-wrap gap-2">
                        {PLAYER_COLORS.map((c) => (
                          <button
                            type="button"
                            key={c}
                            onClick={() => setColor(c)}
                            className={`h-9 w-9 rounded-full border-3 transition-transform ${
                              color === c ? "scale-110 border-ink" : "border-ink/25 hover:scale-105"
                            }`}
                            style={{ backgroundColor: c }}
                            aria-label={`cor ${c}`}
                          />
                        ))}
                      </div>
                    </div>
                  </>
                )}

                <label className="block">
                  <span className="mb-1 block font-display text-sm tracking-wide">E-mail</span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="voce@email.com"
                    required
                    className="h-12 w-full rounded-xl border-3 border-ink/25 bg-milk px-4 focus:border-ink"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block font-display text-sm tracking-wide">Senha</span>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="mínimo 6 letras"
                    required
                    minLength={6}
                    className="h-12 w-full rounded-xl border-3 border-ink/25 bg-milk px-4 focus:border-ink"
                  />
                </label>
                {tab === "signup" && (
                  <label className="block">
                    <span className="mb-1 block font-display text-sm tracking-wide">Confirmar senha</span>
                    <input
                      type="password"
                      value={confirm}
                      onChange={(e) => setConfirm(e.target.value)}
                      placeholder="repita a senha"
                      required
                      className="h-12 w-full rounded-xl border-3 border-ink/25 bg-milk px-4 focus:border-ink"
                    />
                  </label>
                )}

                {error && (
                  <p className="anim-shake rounded-xl border-2 border-stopred bg-stopred/10 px-4 py-2.5 text-sm font-bold text-stopred">
                    {error}
                  </p>
                )}

                <Btn color={tab === "login" ? "ink" : "red"} big className="w-full" disabled={busy} type="submit">
                  {busy ? "um instante…" : tab === "login" ? "Entrar na partida" : "Criar minha conta"}
                </Btn>

                {tab === "login" && (
                  <p className="text-center font-hand text-sm font-bold text-ink/50">
                    sem conta ainda? toca em <strong>Criar conta</strong> aí em cima
                  </p>
                )}
              </form>
            )}
          </div>
        </div>

        <p className="mt-4 flex items-center justify-center gap-1.5 text-center font-hand text-sm font-bold text-ink/45">
          <IconCrown size={14} /> seu perfil fica salvo na sua conta, em qualquer aparelho
        </p>
      </div>
    </div>
  );
}
