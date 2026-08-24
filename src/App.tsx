import React, { useEffect, useMemo, useState } from "react";
import HomeScreen from "./components/HomeScreen";
import SetupScreen from "./components/SetupScreen";
import LetterRitual from "./components/LetterRitual";
import PlayScreen from "./components/PlayScreen";
import RoundResults from "./components/RoundResults";
import MatchResults from "./components/MatchResults";
import {
  DEFAULT_SETTINGS,
  pickLetter,
  scoreRound,
  uid,
} from "./game/logic";
import { setMuted as setAudioMuted, sfx } from "./game/audio";
import {
  AnswerMap,
  Mode,
  Player,
  RoundOutcome,
  Screen,
  Settings,
} from "./game/types";

const LS_SETTINGS = "adedonha.settings.v1";
const LS_MUTED = "adedonha.muted.v1";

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

export default function App() {
  const [screen, setScreen] = useState<Screen>("home");
  const [settings, setSettings] = useState<Settings>(loadSettings);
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

  const players: Player[] = useMemo(
    () => [
      ...settings.humans
        .map((name, i) => ({ id: `h${i}`, name: name.trim() || `Jogador ${i + 1}`, kind: "human" as const })),
      ...settings.bots.map((b) => ({
        id: b.id,
        name: b.name,
        kind: "bot" as const,
        difficulty: b.difficulty,
      })),
    ],
    [settings]
  );

  const mode: Mode =
    settings.humans.length === 1 && settings.bots.length >= 1 ? "solo" : "party";

  /* ---------- fluxo ---------- */

  const goToSetup = (m: Mode) => {
    setInitialMode(m);
    setSettings((s) => {
      const next = { ...s };
      if (m === "solo") {
        next.humans = [s.humans[0]?.trim() || "Você"];
        if (next.bots.length === 0) {
          next.bots = [{ id: uid(), name: "Alê", difficulty: "medio" }];
        }
      } else {
        if (next.humans.length < 2) {
          next.humans = ["Jogador 1", "Jogador 2"];
        }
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
    setTotals(
      Object.fromEntries(players.map((p) => [p.id, 0]))
    );
    setOutcome(null);
    setScreen("ritual");
  };

  const handlePlayFinish = (
    answers: Record<string, AnswerMap>,
    stoppedBy: string | null
  ) => {
    const results = scoreRound(players, answers, settings.categoryIds, letter);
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

  /* ---------- render ---------- */

  return (
    <div className="min-h-screen font-body text-ink">
      {screen === "home" && (
        <HomeScreen
          onPlay={goToSetup}
          muted={muted}
          onToggleMute={() => setMutedState((m) => !m)}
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
          mode={mode}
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
    </div>
  );
}
