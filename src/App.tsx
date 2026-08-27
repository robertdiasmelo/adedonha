import React, { Suspense, lazy, useEffect, useMemo, useState } from "react";
import HomeScreen from "./components/HomeScreen";
import SetupScreen from "./components/SetupScreen";
import LetterRitual from "./components/LetterRitual";
import PlayScreen from "./components/PlayScreen";
import RoundResults from "./components/RoundResults";
import MatchResults from "./components/MatchResults";
import OnlineHome from "./components/OnlineHome";
import { DEFAULT_SETTINGS, pickLetter, scoreRound, uid } from "./game/logic";
import { setMuted as setAudioMuted, sfx } from "./game/audio";
import {
  AnswerMap,
  Mode,
  Player,
  RoundOutcome,
  Screen,
  Settings,
} from "./game/types";
import { PLAYER_COLORS, Profile } from "./net/net";
import { AuthProvider, useAuth } from "./lib/auth";

/* Telas pesadas carregadas sob demanda (code-splitting):
   OnlineGame puxa o peerjs e AuthScreen puxa o supabase-js — assim o
   bundle inicial (home + modos locais) abre bem mais rápido. */
const OnlineGame = lazy(() => import("./components/OnlineGame"));
const AuthScreen = lazy(() => import("./components/AuthScreen"));

function ScreenLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <p className="anim-blink font-display text-2xl tracking-wide text-ink/50">
        abrindo a mesa…
      </p>
    </div>
  );
}

const LS_SETTINGS = "adedonha.settings.v1";
const LS_MUTED = "adedonha.muted.v1";
const LS_PROFILE = "adedonha.profile.v1";

function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(LS_SETTINGS);
    if (raw) {
      const parsed = JSON.parse(raw) as Settings;
      if (parsed && Array.isArray(parsed.humans) && Array.isArray(parsed.categoryIds)) {
        return { ...DEFAULT_SETTINGS, ...parsed };
      }
    }
  } catch {
    /* padrão */
  }
  return DEFAULT_SETTINGS;
}

function loadProfile(): Profile {
  try {
    const raw = localStorage.getItem(LS_PROFILE);
    if (raw) {
      const p = JSON.parse(raw) as Profile;
      if (p && typeof p.name === "string" && typeof p.color === "string") return p;
    }
  } catch {
    /* padrão */
  }
  return { name: "", color: PLAYER_COLORS[0] };
}

interface OnlineSession {
  role: "host" | "guest";
  code: string;
  password: string;
}

function Game() {
  const auth = useAuth();
  const [screen, setScreen] = useState<Screen | "onlineHome" | "online" | "auth">("home");
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [profile, setProfile] = useState<Profile>(loadProfile);
  const [onlineTab, setOnlineTab] = useState<"create" | "join">("create");
  const [session, setSession] = useState<OnlineSession | null>(null);
  const [initialMode, setInitialMode] = useState<Mode>("solo");
  const [roundIndex, setRoundIndex] = useState(0);
  const [letter, setLetter] = useState("A");
  const [usedLetters, setUsedLetters] = useState<string[]>([]);
  const [totals, setTotals] = useState<Record<string, number>>({});
  const [outcome, setOutcome] = useState<RoundOutcome | null>(null);
  const [muted, setMutedState] = useState<boolean>(() => {
    try {
      return localStorage.getItem(LS_MUTED) === "1";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    setAudioMuted(muted);
    try {
      localStorage.setItem(LS_MUTED, muted ? "1" : "0");
    } catch {
      /* ok */
    }
  }, [muted]);

  useEffect(() => {
    try {
      localStorage.setItem(LS_SETTINGS, JSON.stringify(settings));
    } catch {
      /* ok */
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(LS_PROFILE, JSON.stringify(profile));
    } catch {
      /* ok */
    }
  }, [profile]);

  const players: Player[] = useMemo(
    () => [
      ...settings.humans.map((name, i) => ({
        id: `h${i}`,
        name: name.trim() || `Jogador ${i + 1}`,
        kind: "human" as const,
      })),
      ...settings.bots.map((b) => ({
        id: b.id,
        name: b.name,
        kind: "bot" as const,
        difficulty: b.difficulty,
      })),
    ],
    [settings]
  );

  const effectiveProfile: Profile = useMemo(
    () =>
      auth.user && auth.profile
        ? { name: auth.profile.display_name, color: auth.profile.color }
        : profile,
    [auth.user, auth.profile, profile]
  );

  /* ---------- fluxo local ---------- */

  const goToSetup = (m: Mode) => {
    setInitialMode(m);
    setSettings((s) => {
      const next = { ...s };
      if (m === "solo") {
        next.humans = [s.humans[0]?.trim() || effectiveProfile.name.trim() || "Você"];
        if (next.bots.length === 0) {
          next.bots = [{ id: uid(), name: "Alê", difficulty: "medio" }];
        }
      } else if (next.humans.length < 2) {
        next.humans = ["Jogador 1", "Jogador 2"];
      }
      return next;
    });
    setScreen("setup");
  };

  const startMatch = () => {
    const first = pickLetter(settings, []);
    setUsedLetters([first]);
    setLetter(first);
    setRoundIndex(0);
    setTotals(Object.fromEntries(players.map((p) => [p.id, 0])));
    setOutcome(null);
    setScreen("ritual");
  };

  const handlePlayFinish = (answers: Record<string, AnswerMap>, stoppedBy: string | null) => {
    const results = scoreRound(players, answers, settings, letter);
    setOutcome({ letter, stoppedBy, results });
    setTotals((prev) => {
      const next = { ...prev };
      for (const r of results) next[r.playerId] = (next[r.playerId] ?? 0) + r.total;
      return next;
    });
    setScreen("roundResults");
  };

  const handleNextRound = () => {
    if (roundIndex + 1 >= settings.rounds) {
      setScreen("matchResults");
      return;
    }
    const next = pickLetter(settings, usedLetters);
    setUsedLetters((u) => [...u, next]);
    setLetter(next);
    setRoundIndex((r) => r + 1);
    setScreen("ritual");
  };

  /* ---------- fluxo online ---------- */

  const openOnline = (tab: "create" | "join") => {
    setOnlineTab(tab);
    setScreen("onlineHome");
  };

  const startOnlineSession = (role: "host" | "guest", code: string, password: string) => {
    setSession({ role, code, password });
    setScreen("online");
  };

  /* ---------- render ---------- */

  return (
    <div className="min-h-screen font-body text-ink">
      <Suspense fallback={<ScreenLoader />}>
      {screen === "home" && (
        <HomeScreen
          onPlay={goToSetup}
          onOnline={openOnline}
          profile={effectiveProfile}
          muted={muted}
          onToggleMute={() => setMutedState((m) => !m)}
          authUser={auth.user}
          authConfigured={auth.configured}
          authLoading={auth.loading}
          onOpenAuth={() => {
            sfx.click();
            setScreen("auth");
          }}
        />
      )}

      {screen === "auth" && (
        <AuthScreen
          onDone={() => {
            sfx.pop();
            setScreen("home");
          }}
          onBack={() => {
            sfx.click();
            setScreen("home");
          }}
        />
      )}

      {screen === "onlineHome" && (
        <OnlineHome
          initialTab={onlineTab}
          profile={effectiveProfile}
          onProfile={setProfile}
          locked={!!auth.user}
          onOpenAccount={() => {
            sfx.click();
            setScreen("auth");
          }}
          onCreate={(code, password) => startOnlineSession("host", code, password)}
          onJoin={(code, password) => startOnlineSession("guest", code, password)}
          onBack={() => {
            sfx.click();
            setScreen("home");
          }}
        />
      )}

      {screen === "online" && session && (
        <OnlineGame
          key={`${session.role}-${session.code}`}
          role={session.role}
          initialCode={session.code}
          joinPassword={session.password}
          profile={effectiveProfile}
          onExit={() => {
            setSession(null);
            setScreen("home");
          }}
        />
      )}

      {screen === "setup" && (
        <SetupScreen
          settings={settings}
          onChange={setSettings}
          initialMode={initialMode}
          onBack={() => {
            sfx.click();
            setScreen("home");
          }}
          onStart={() => {
            sfx.pop();
            startMatch();
          }}
        />
      )}

      {screen === "ritual" && (
        <LetterRitual
          key={`ritual-${roundIndex}`}
          letter={letter}
          roundIndex={roundIndex}
          totalRounds={settings.rounds}
          usedLetters={usedLetters.filter((l) => l !== letter)}
          onDone={() => {
            sfx.click();
            setScreen("play");
          }}
        />
      )}

      {screen === "play" && (
        <PlayScreen
          key={`play-${roundIndex}-${letter}`}
          players={players}
          settings={settings}
          letter={letter}
          roundIndex={roundIndex}
          mode={players.length === 1 || (settings.humans.length === 1 && settings.bots.length >= 1) ? "solo" : "party"}
          totals={totals}
          onFinish={handlePlayFinish}
          onQuit={() => setScreen("home")}
        />
      )}

      {screen === "roundResults" && outcome && (
        <RoundResults
          outcome={outcome}
          players={players}
          settings={settings}
          totals={totals}
          isLast={roundIndex + 1 >= settings.rounds}
          onNext={handleNextRound}
        />
      )}

      {screen === "matchResults" && (
        <MatchResults
          players={players}
          totals={totals}
          settings={settings}
          onRematch={startMatch}
          onSetup={() => setScreen("setup")}
          onHome={() => setScreen("home")}
        />
      )}
      </Suspense>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Game />
    </AuthProvider>
  );
}
