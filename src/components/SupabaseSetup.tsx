import React, { useState } from "react";
import { Ambient } from "./Doodles";
import { Btn } from "./ui";
import { IconArrowLeft, IconCheck, IconX } from "./Icons";
import { sfx } from "../game/audio";
import { clearConfig, getSupabase, resetClient, saveConfig } from "../lib/supabase";
import { SETUP_SQL, SETUP_STEPS } from "../lib/schema";

type TestState =
  | { kind: "idle" }
  | { kind: "testing" }
  | { kind: "ok" }
  | { kind: "noTable" }
  | { kind: "fail"; msg: string };

export default function SupabaseSetup({
  onDone,
  onBack,
}: {
  onDone: () => void;
  onBack: () => void;
}) {
  const [url, setUrl] = useState("");
  const [key, setKey] = useState("");
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [test, setTest] = useState<TestState>({ kind: "idle" });
  const [copied, setCopied] = useState(false);

  const runTest = async () => {
    sfx.click();
    saveConfig(url, key);
    resetClient();
    setTest({ kind: "testing" });
    const sb = getSupabase();
    if (!sb) {
      setTest({ kind: "fail", msg: "URL ou chave inválidas." });
      return;
    }
    try {
      const { data, error } = await sb.from("profiles").select("id").limit(1);
      if (!error && Array.isArray(data)) {
        setTest({ kind: "ok" });
        sfx.fanfare();
      } else {
        const code = (error as { code?: string })?.code ?? "";
        const msg = (error?.message ?? "").toLowerCase();
        if (code === "42P01" || msg.includes("relation") || msg.includes("does not exist")) {
          setTest({ kind: "noTable" });
        } else {
          setTest({ kind: "fail", msg: error?.message ?? "Não conectou." });
        }
      }
    } catch {
      setTest({ kind: "fail", msg: "Não conectou. Confira URL e chave." });
    }
  };

  const copySql = async () => {
    sfx.pop();
    try {
      await navigator.clipboard.writeText(SETUP_SQL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const canTest = url.trim().length > 8 && key.trim().length > 20;

  return (
    <div className="relative flex min-h-screen items-start justify-center overflow-hidden px-5 py-8">
      <Ambient density={0.4} />
      <div className="relative z-10 w-full max-w-3xl">
        <div className="mb-5 flex items-center justify-between">
          <Btn color="ghost" onClick={onBack}>
            <IconArrowLeft size={16} /> voltar
          </Btn>
          <span className="rounded-lg border-2 border-ink bg-leaf px-3 py-1 font-display text-sm tracking-widest text-milk">
            SUPABASE
          </span>
        </div>

        <div className="sheet p-6 md:p-8">
          <h2 className="font-display text-3xl md:text-4xl">Conectar o backend</h2>
          <p className="mt-1 font-hand text-lg font-bold text-ink/60">
            três passos para habilitar login e senha de verdade
          </p>

          <ol className="mt-5 grid gap-3 md:grid-cols-2">
            {SETUP_STEPS.map((s, i) => (
              <li key={s.title} className="anim-rise rounded-xl border-2 border-ink/15 bg-paper p-3" style={{ animationDelay: `${i * 90}ms` }}>
                <span className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-ink bg-sun font-display text-sm">
                    {i + 1}
                  </span>
                  <span className="font-display text-base">{s.title}</span>
                </span>
                <p className="mt-1.5 text-[13px] leading-snug text-ink/70">{s.body}</p>
              </li>
            ))}
          </ol>

          {step === 0 && (
            <div className="mt-6 space-y-3">
              <label className="block">
                <span className="mb-1 block font-display text-sm tracking-wide">Project URL</span>
                <input
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://xxxx.supabase.co"
                  className="h-12 w-full rounded-xl border-3 border-ink/25 bg-milk px-4 font-mono text-sm focus:border-ink"
                />
              </label>
              <label className="block">
                <span className="mb-1 block font-display text-sm tracking-wide">anon public key</span>
                <input
                  value={key}
                  onChange={(e) => setKey(e.target.value)}
                  placeholder="eyJhbGciOi..."
                  className="h-12 w-full rounded-xl border-3 border-ink/25 bg-milk px-4 font-mono text-sm focus:border-ink"
                />
              </label>

              {test.kind === "fail" && (
                <p className="anim-shake flex items-center gap-2 rounded-xl border-2 border-stopred bg-stopred/10 px-4 py-2.5 text-sm font-bold text-stopred">
                  <IconX size={16} /> {test.msg}
                </p>
              )}
              {test.kind === "noTable" && (
                <p className="anim-pop flex items-center gap-2 rounded-xl border-2 border-sun bg-sun/20 px-4 py-2.5 text-sm font-bold text-inkdeep">
                  <IconCheck size={16} /> Conectou! Agora rode o SQL (passo 2) e volte aqui.
                </p>
              )}

              <Btn color="ink" big className="w-full" disabled={!canTest || test.kind === "testing"} onClick={runTest}>
                {test.kind === "testing" ? "testando…" : "Salvar e testar conexão"}
              </Btn>
            </div>
          )}

          {step === 1 && (
            <div className="mt-6 space-y-3">
              <div className="flex items-center justify-between">
                <p className="font-hand text-base font-bold text-ink/60">
                  Cole isso no SQL Editor do Supabase e clique em Run:
                </p>
                <Btn color={copied ? "leaf" : "paper"} onClick={copySql}>
                  <IconCheck size={14} /> {copied ? "copiado!" : "copiar SQL"}
                </Btn>
              </div>
              <pre className="max-h-64 overflow-auto rounded-xl border-3 border-ink bg-inkdeep p-4 font-mono text-[12px] leading-relaxed text-sun">
                {SETUP_SQL}
              </pre>
              <div className="flex gap-3">
                <Btn color="ghost" onClick={() => setStep(0)}>
                  <IconArrowLeft size={15} /> voltar
                </Btn>
                <Btn color="leaf" big className="flex-1" onClick={runTest}>
                  <IconCheck size={18} /> Já rodei o SQL — testar de novo
                </Btn>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="anim-pop mt-6 flex flex-col items-center gap-4 text-center">
              <span className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-ink bg-leaf text-milk">
                <IconCheck size={40} />
              </span>
              <div>
                <h3 className="font-display text-3xl">Tudo pronto!</h3>
                <p className="mt-1 font-hand text-lg font-bold text-ink/60">
                  Seu backend está conectado. Agora é só criar sua conta.
                </p>
              </div>
              <Btn color="red" big onClick={onDone}>
                Ir para o login
              </Btn>
            </div>
          )}

          {test.kind === "ok" && step !== 2 && (
            <div className="mt-5 flex justify-center">
              <Btn color="leaf" big onClick={() => { sfx.fanfare(); setStep(2); }}>
                <IconCheck size={18} /> Conexão OK — continuar
              </Btn>
            </div>
          )}

          {test.kind === "noTable" && step === 0 && (
            <div className="mt-3 flex justify-center">
              <Btn color="sun" onClick={() => { sfx.click(); setStep(1); }}>
                ir para o passo 2 — rodar o SQL
              </Btn>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
