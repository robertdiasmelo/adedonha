import React, { useState } from "react";
import { Ambient } from "./Doodles";
import { Btn } from "./ui";
import { IconArrowLeft, IconBolt, IconCheck, IconPencil, IconX } from "./Icons";
import { sfx } from "../game/audio";
import {
  cleanSupabaseUrl,
  diagnoseConnection,
  DiagStep,
  resetClient,
  saveConfig,
} from "../lib/supabase";
import { SETUP_SQL, SETUP_STEPS } from "../lib/schema";

function StepIcon({ status }: { status: DiagStep["status"] }) {
  if (status === "pending")
    return <span className="block h-2.5 w-2.5 rounded-full border-2 border-ink/25" />;
  if (status === "running")
    return (
      <span className="anim-scribble text-sea">
        <IconPencil size={17} />
      </span>
    );
  if (status === "ok")
    return (
      <span className="anim-pop flex h-6 w-6 items-center justify-center rounded-full border-2 border-ink bg-leaf text-milk">
        <IconCheck size={13} />
      </span>
    );
  if (status === "warn")
    return (
      <span className="anim-pop flex h-6 w-6 items-center justify-center rounded-full border-2 border-ink bg-sun text-inkdeep">
        <IconBolt size={13} />
      </span>
    );
  return (
    <span className="anim-pop flex h-6 w-6 items-center justify-center rounded-full border-2 border-ink bg-stopred text-milk">
      <IconX size={13} />
    </span>
  );
}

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
  const [diag, setDiag] = useState<DiagStep[] | null>(null);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<"idle" | "ok" | "noTable" | "fail">("idle");
  const [copied, setCopied] = useState(false);

  const runDiag = async () => {
    sfx.click();
    setRunning(true);
    setResult("idle");
    setDiag(null);
    const res = await diagnoseConnection(url, key, (steps) => {
      setDiag(steps);
      const active = steps.find((s) => s.status === "running");
      if (active) sfx.tick(steps.indexOf(active));
    });
    saveConfig(res.url, res.key);
    resetClient();
    if (res.url !== url) setUrl(res.url);
    setRunning(false);
    if (res.ok) {
      setResult("ok");
      sfx.fanfare();
    } else if (res.noTable) {
      setResult("noTable");
      sfx.buzz();
    } else {
      setResult("fail");
      sfx.buzz();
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

  const canRun = url.trim().length > 8 && key.trim().length > 20 && !running;
  const failedStep = diag?.find((s) => s.status === "fail");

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
              <li
                key={s.title}
                className={`anim-rise rounded-xl border-2 p-3 ${
                  step === i ? "border-ink bg-sun/25" : "border-ink/15 bg-paper"
                } ${i === 3 ? "md:col-span-2" : ""}`}
                style={{ animationDelay: `${i * 90}ms` }}
              >
                <span className="flex items-center gap-2">
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-full border-2 border-ink font-display text-sm ${
                      step === i ? "bg-ink text-milk" : "bg-sun"
                    }`}
                  >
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
                  disabled={running}
                  onChange={(e) => setUrl(e.target.value)}
                  onBlur={() => setUrl((v) => cleanSupabaseUrl(v))}
                  placeholder="https://xxxx.supabase.co"
                  className="h-12 w-full rounded-xl border-3 border-ink/25 bg-milk px-4 font-mono text-sm focus:border-ink disabled:opacity-50"
                />
              </label>
              <label className="block">
                <span className="mb-1 block font-display text-sm tracking-wide">anon public key</span>
                <input
                  value={key}
                  disabled={running}
                  onChange={(e) => setKey(e.target.value)}
                  placeholder="eyJhbGciOi..."
                  className="h-12 w-full rounded-xl border-3 border-ink/25 bg-milk px-4 font-mono text-sm focus:border-ink disabled:opacity-50"
                />
              </label>

              {/* checklist do diagnóstico */}
              {diag && (
                <div className="anim-rise overflow-hidden rounded-xl border-3 border-ink">
                  {diag.map((s, i) => (
                    <div
                      key={s.id}
                      className={`flex items-center gap-3 px-4 py-2.5 ${
                        i !== diag.length - 1 ? "border-b-2 border-dashed border-lineblue" : ""
                      } ${s.status === "fail" ? "bg-stopred/8" : s.status === "running" ? "bg-sea/8" : "bg-milk"}`}
                    >
                      <span className="w-6 shrink-0">
                        <StepIcon status={s.status} />
                      </span>
                      <span
                        className={`flex-1 font-bold ${
                          s.status === "pending" ? "text-ink/35" : "text-ink"
                        }`}
                      >
                        {s.label}
                        {s.detail && (
                          <span className="ml-2 break-all font-mono text-[12px] font-normal text-ink/50">
                            {s.detail.length > 46 ? `${s.detail.slice(0, 46)}…` : s.detail}
                          </span>
                        )}
                      </span>
                      {s.status === "running" && (
                        <span className="anim-blink font-hand text-sm font-bold text-sea">testando…</span>
                      )}
                    </div>
                  ))}
                  {failedStep?.hint && (
                    <div className="anim-shake border-t-3 border-stopred bg-stopred/10 px-4 py-3">
                      <p className="font-hand text-base font-bold leading-snug text-stopred">
                        {failedStep.hint}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {result === "ok" && (
                <div className="anim-pop flex justify-center">
                  <Btn color="leaf" big onClick={() => setStep(2)}>
                    <IconCheck size={18} /> Conexão OK — continuar
                  </Btn>
                </div>
              )}
              {result === "noTable" && (
                <div className="anim-pop flex justify-center">
                  <Btn color="sun" big onClick={() => { sfx.click(); setStep(1); }}>
                    <IconBolt size={17} /> ir para o passo 3 — rodar o SQL
                  </Btn>
                </div>
              )}

              {result !== "ok" && (
                <Btn color="ink" big className="w-full" disabled={!canRun} onClick={runDiag}>
                  {running ? "diagnosticando…" : diag ? "diagnosticar de novo" : "Salvar e diagnosticar conexão"}
                </Btn>
              )}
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
                <Btn color="leaf" big className="flex-1" onClick={runDiag} disabled={running}>
                  <IconCheck size={18} /> Já rodei o SQL — testar de novo
                </Btn>
              </div>
              <p className="font-hand text-sm text-ink/45">
                dica: o Run precisa terminar com “Success. No rows returned” — se der erro vermelho, me mande a mensagem.
              </p>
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
        </div>
      </div>
    </div>
  );
}
