import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import type { User } from "@supabase/supabase-js";
import { isConfigured } from "./supabaseConfig";
import { PLAYER_COLORS } from "../net/net";

/* O cliente pesado (supabase-js) é importado sob demanda, assim o bundle
   inicial do jogo não carrega a biblioteca — só quem abre login/config. */
let modPromise: Promise<typeof import("./supabase")> | null = null;
const sbMod = () => (modPromise ??= import("./supabase"));

export interface Profile {
  display_name: string;
  color: string;
}

interface AuthCtx {
  configured: boolean;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (
    email: string,
    password: string,
    displayName: string,
    color: string
  ) => Promise<"ok" | "confirm">;
  signOut: () => Promise<void>;
  updateProfile: (patch: Partial<Profile>) => Promise<void>;
  refreshConfigured: () => void;
}

const Ctx = createContext<AuthCtx | null>(null);

export function ptAuthError(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes("invalid path specified"))
    return "A URL do projeto está com um caminho extra. Use o botão “Conectar Supabase” e salve de novo a URL (ela é limpa automaticamente).";
  if (m.includes("invalid login credentials")) return "E-mail ou senha incorretos.";
  if (m.includes("already registered")) return "Este e-mail já tem uma conta. Tente entrar.";
  if (m.includes("at least 6")) return "A senha precisa ter pelo menos 6 caracteres.";
  if (m.includes("confirm") && m.includes("email"))
    return "Confirme seu e-mail antes de entrar (veja sua caixa de entrada).";
  if (m.includes("valid email") || m.includes("unable to validate"))
    return "Digite um e-mail válido.";
  if (m.includes("rate limit") || m.includes("too many"))
    return "Muitas tentativas seguidas. Aguarde um instante e tente de novo.";
  if (m.includes("network") || m.includes("fetch"))
    return "Sem conexão com o Supabase. Confira URL e chave.";
  if (m.includes("weak password")) return "Senha muito fraca — use pelo menos 6 caracteres.";
  return msg;
}

function fallbackName(email?: string | null): string {
  if (!email) return "Jogador";
  const at = email.indexOf("@");
  return (at > 0 ? email.slice(0, at) : email).slice(0, 14) || "Jogador";
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [configured, setConfigured] = useState<boolean>(() => isConfigured());
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const loadProfile = useCallback(async (u: User) => {
    const { getSupabase } = await sbMod();
    const sb = getSupabase();
    if (!sb) return;
    try {
      const { data } = await sb
        .from("profiles")
        .select("display_name, color")
        .eq("id", u.id)
        .maybeSingle();
      if (data) {
        setProfile({ display_name: data.display_name, color: data.color });
        return;
      }
      // Primeiro acesso: cria o perfil
      const fresh: Profile = {
        display_name: fallbackName(u.email),
        color: PLAYER_COLORS[Math.floor(Math.random() * PLAYER_COLORS.length)],
      };
      await sb.from("profiles").insert({ id: u.id, ...fresh });
      setProfile(fresh);
    } catch {
      // Tabela ainda não existe: usa um perfil derivado para não travar o jogo
      setProfile({
        display_name: fallbackName(u.email),
        color: PLAYER_COLORS[0],
      });
    }
  }, []);

  useEffect(() => {
    let alive = true;
    let unsub: (() => void) | null = null;
    (async () => {
      const { getSupabase } = await sbMod();
      const sb = getSupabase();
      if (!sb) {
        if (alive) setLoading(false);
        return;
      }
      const { data } = await sb.auth.getSession();
      if (!alive) return;
      const u = data.session?.user ?? null;
      setUser(u);
      if (u) await loadProfile(u);
      if (!alive) return;
      setLoading(false);
      const { data: sub } = sb.auth.onAuthStateChange((_evt, session) => {
        if (!alive) return;
        const uu = session?.user ?? null;
        setUser(uu);
        if (uu) void loadProfile(uu);
        else setProfile(null);
      });
      unsub = () => sub.subscription.unsubscribe();
    })();
    return () => {
      alive = false;
      if (unsub) unsub();
    };
  }, [loadProfile, configured]);

  const signIn = useCallback(async (email: string, password: string) => {
    const { getSupabase } = await sbMod();
    const sb = getSupabase();
    if (!sb) throw new Error("Supabase não configurado.");
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw new Error(ptAuthError(error.message));
  }, []);

  const signUp = useCallback(
    async (email: string, password: string, displayName: string, color: string) => {
      const { getSupabase } = await sbMod();
      const sb = getSupabase();
      if (!sb) throw new Error("Supabase não configurado.");
      const { data, error } = await sb.auth.signUp({
        email,
        password,
        options: { data: { display_name: displayName } },
      });
      if (error) throw new Error(ptAuthError(error.message));
      const u = data.user;
      if (u) {
        try {
          await sb.from("profiles").insert({
            id: u.id,
            display_name: displayName.trim() || fallbackName(u.email),
            color,
          });
        } catch {
          /* tabela pode não existir ainda */
        }
      }
      return data.session ? "ok" : "confirm";
    },
    []
  );

  const signOut = useCallback(async () => {
    const { getSupabase } = await sbMod();
    const sb = getSupabase();
    if (!sb) return;
    await sb.auth.signOut();
    setUser(null);
    setProfile(null);
  }, []);

  const updateProfile = useCallback(
    async (patch: Partial<Profile>) => {
      const { getSupabase } = await sbMod();
      const sb = getSupabase();
      if (!sb || !user) return;
      const next = { ...(profile ?? {}), ...patch } as Profile;
      setProfile(next);
      try {
        await sb.from("profiles").update(patch).eq("id", user.id);
      } catch {
        /* mantém local mesmo sem tabela */
      }
    },
    [user, profile]
  );

  const refreshConfigured = useCallback(() => {
    // reseta o cliente em background (o módulo pode nem ter carregado ainda)
    void sbMod().then((m) => m.resetClient());
    setConfigured(isConfigured());
  }, []);

  return (
    <Ctx.Provider
      value={{
        configured,
        user,
        profile,
        loading,
        signIn,
        signUp,
        signOut,
        updateProfile,
        refreshConfigured,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useAuth(): AuthCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth fora do AuthProvider");
  return v;
}
