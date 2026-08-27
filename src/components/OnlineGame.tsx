import React, { useEffect, useRef, useState } from "react";
import Peer from "peerjs";
import type { DataConnection } from "peerjs";
import { Ambient } from "./Doodles";
import { Btn } from "./ui";
import { IconArrowLeft, IconUsers, IconX } from "./Icons";
import LetterRitual from "./LetterRitual";
import OnlinePlay from "./OnlinePlay";
import Lobby from "./Lobby";
import RoundResults from "./RoundResults";
import MatchResults from "./MatchResults";
import {
  DEFAULT_SETTINGS,
  pickLetter,
  scoreRound,
} from "../game/logic";
import { sfx } from "../game/audio";
import { AnswerMap, Player, RoundOutcome, Settings } from "../game/types";
import {
  formatCode,
  ICE_CONFIG,
  JOIN_TIMEOUT_MS,
  makeRoomCode,
  MAX_JOIN_ATTEMPTS,
  NetMsg,
  NetPlayer,
  peerIdFor,
  Profile as NetProfile,
  safeSend,
  Totals,
} from "../net/net";

type Phase =
  | "connecting"
  | "error"
  | "lobby"
  | "ritual"
  | "play"
  | "collecting"
  | "results"
  | "podium";

export default function OnlineGame({
  role,
  initialCode,
  joinPassword,
  profile,
  onExit,
}: {
  role: "host" | "guest";
  initialCode: string;
  joinPassword: string;
  profile: NetProfile;
  onExit: () => void;
}) {
  const [phase, setPhase] = useState<Phase>("connecting");
  const [errorMsg, setErrorMsg] = useState("");
  const [code, setCode] = useState(initialCode);
  const [players, setPlayers] = useState<NetPlayer[]>(() =>
    role === "host"
      ? [{ id: "host", name: profile.name.trim() || "Anfitrião", color: profile.color, host: true, ready: true }]
      : []
  );
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [roundIndex, setRoundIndex] = useState(0);
  const [letter, setLetter] = useState("A");
  const [totals, setTotals] = useState<Totals>({});
  const [outcome, setOutcome] = useState<RoundOutcome | null>(null);
  const [myAnswers, setMyAnswers] = useState<AnswerMap>({});
  const [stoppedBy, setStoppedBy] = useState<string | null>(null);
  const [playStart, setPlayStart] = useState<number | null>(null);
  const [myId, setMyId] = useState(role === "host" ? "host" : "");
  const [confirmExit, setConfirmExit] = useState(false);
  const [attempt, setAttempt] = useState(1);
  const attemptTimerRef = useRef<number | null>(null);

  /* ----- refs (callbacks do PeerJS capturam o 1º render) ----- */
  const peerRef = useRef<Peer | null>(null);
  const connsRef = useRef(new Map<string, DataConnection>()); // peerId -> conn (host)
  const idByPeerRef = useRef(new Map<string, string>()); // peerId -> playerId
  const connRef = useRef<DataConnection | null>(null); // guest
  const phaseRef = useRef<Phase>("connecting");
  const playersRef = useRef(players);
  const settingsRef = useRef(settings);
  const codeRef = useRef(initialCode);
  const myIdRef = useRef(myId);
  const myAnswersRef = useRef<AnswerMap>({});
  const letterRef = useRef("A");
  const roundIndexRef = useRef(0);
  const totalsRef = useRef<Totals>({});
  const stoppedByRef = useRef<string | null>(null);
  const answersRef = useRef<Record<string, AnswerMap>>({});
  const outcomeRef = useRef<RoundOutcome | null>(null);
  /* apuração: contestações abertas e vereditos */
  const [challenges, setChallenges] = useState<
    Record<string, { byName: string; votes: Record<string, boolean> }>
  >({});
  const [verdicts, setVerdicts] = useState<Record<string, boolean>>({});
  const challengesRef = useRef(challenges);
  const verdictsRef = useRef(verdicts);
  const pendingRef = useRef(new Set<string>());
  const endedRef = useRef(false);
  const usedLettersRef = useRef<string[]>([]);
  const seqRef = useRef(0);
  const finalizeTimer = useRef<number | null>(null);
  const joinTimer = useRef<number | null>(null);
  const gotOkRef = useRef(false);
  const failedRef = useRef(false);
  const leavingRef = useRef(false);
  const passwordRef = useRef(joinPassword.trim());
  const profileRef = useRef(profile);

  // Sincroniza a ref IMEDIATAMENTE junto com o estado: os handlers de rede
  // (PeerJS) leem phaseRef e não podem esperar o re-render do React.
  const setPhaseBoth = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };

  const fail = (msg: string) => {
    if (failedRef.current) return;
    failedRef.current = true;
    setErrorMsg(msg);
    setPhaseBoth("error");
    sfx.buzz();
  };

  const broadcast = (msg: NetMsg) => {
    connsRef.current.forEach((c) => safeSend((d) => c.send(d), msg));
  };

  const sendToHost = (msg: NetMsg) => {
    const c = connRef.current;
    if (c) safeSend((d) => c.send(d), msg);
  };

  const setPlayersAll = (next: NetPlayer[]) => {
    playersRef.current = next;
    setPlayers(next);
  };

  const setChallengesAll = (n: typeof challenges) => {
    challengesRef.current = n;
    setChallenges(n);
  };
  const setVerdictsAll = (n: typeof verdicts) => {
    verdictsRef.current = n;
    setVerdicts(n);
  };

  /* ================= fluxo compartilhado ================= */

  const enterRound = (i: number, l: string) => {
    endedRef.current = false;
    answersRef.current = {};
    outcomeRef.current = null;
    setChallengesAll({});
    setVerdictsAll({});
    pendingRef.current = new Set();
    myAnswersRef.current = {};
    setMyAnswers({});
    setOutcome(null);
    setStoppedBy(null);
    stoppedByRef.current = null;
    roundIndexRef.current = i;
    setRoundIndex(i);
    letterRef.current = l;
    setLetter(l);
    setPlayStart(null);
    setPhaseBoth("ritual");
    sfx.pop();
  };

  const onRitualDone = () => {
    setPhaseBoth("play");
    setPlayStart(performance.now());
  };

  const onChangeAnswer = (cat: string, v: string) => {
    myAnswersRef.current = { ...myAnswersRef.current, [cat]: v };
    setMyAnswers(myAnswersRef.current);
  };

  /* ================= HOST ================= */

  const finalizeRound = () => {
    if (phaseRef.current !== "collecting") return;
    if (finalizeTimer.current) {
      window.clearTimeout(finalizeTimer.current);
      finalizeTimer.current = null;
    }
    const results = scoreRound(
      playersRef.current.map<Player>((p) => ({ id: p.id, name: p.name, kind: "human" })),
      answersRef.current,
      settingsRef.current,
      letterRef.current
    );
    const newTotals: Totals = { ...totalsRef.current };
    results.forEach((r) => {
      newTotals[r.playerId] = (newTotals[r.playerId] ?? 0) + r.total;
    });
    totalsRef.current = newTotals;
    const oc: RoundOutcome = {
      letter: letterRef.current,
      stoppedBy: stoppedByRef.current,
      results,
    };
    outcomeRef.current = oc;
    setOutcome(oc);
    setTotals(newTotals);
    broadcast({ t: "round-results", outcome: oc, totals: newTotals });
    setPhaseBoth("results");
    sfx.whistle();
  };

  /* ================= apuração (contestação + votação) ================= */

  const cellPoints = (key: string): number => {
    const [pid, cid] = key.split("|");
    const cell = outcomeRef.current?.results.find((r) => r.playerId === pid)?.cells[cid];
    return cell?.points ?? 0;
  };

  const openChallenge = (key: string, byName: string) => {
    if (phaseRef.current !== "results") return;
    if (verdictsRef.current[key] !== undefined) return;
    if (challengesRef.current[key]) return;
    if (cellPoints(key) <= 0) return; // nada a anular
    setChallengesAll({
      ...challengesRef.current,
      [key]: { byName, votes: {} },
    });
    broadcast({ t: "challenge-open", cellKey: key, byName });
    sfx.buzz();
  };

  const applyVerdict = (key: string, upheld: boolean) => {
    setVerdictsAll({ ...verdictsRef.current, [key]: upheld });
    const nextCh = { ...challengesRef.current };
    delete nextCh[key];
    setChallengesAll(nextCh);
    const newTotals = { ...totalsRef.current };
    if (!upheld) {
      const [pid] = key.split("|");
      newTotals[pid] = Math.max(0, (newTotals[pid] ?? 0) - cellPoints(key));
    }
    totalsRef.current = newTotals;
    setTotals(newTotals);
    broadcast({ t: "verdict", cellKey: key, upheld, totals: newTotals });
    sfx.pop();
  };

  const checkResolve = (key: string) => {
    const ch = challengesRef.current[key];
    if (!ch) return;
    const quorum = playersRef.current.length;
    const votes = Object.values(ch.votes);
    if (votes.length < quorum) return;
    const worth = votes.filter(Boolean).length;
    applyVerdict(key, worth * 2 >= quorum); // empate mantém a palavra
  };

  const castVote = (key: string, worthIt: boolean, voterId: string) => {
    if (phaseRef.current !== "results") return;
    const ch = challengesRef.current[key];
    if (!ch || verdictsRef.current[key] !== undefined) return;
    setChallengesAll({
      ...challengesRef.current,
      [key]: { ...ch, votes: { ...ch.votes, [voterId]: worthIt } },
    });
    checkResolve(key);
  };

  /* handlers de UI (valem para anfitrião e convidado) */
  const uiChallenge = (key: string) => {
    if (role === "host") {
      const me = playersRef.current.find((p) => p.host);
      openChallenge(key, me?.name ?? "Anfitrião");
    } else {
      sendToHost({ t: "challenge", cellKey: key });
    }
  };
  const uiVote = (key: string, worthIt: boolean) => {
    if (role === "host") castVote(key, worthIt, "host");
    else sendToHost({ t: "vote", cellKey: key, worthIt });
  };

  const maybeFinalize = () => {
    if (phaseRef.current === "collecting" && pendingRef.current.size === 0) {
      finalizeRound();
    }
  };

  const endRound = (stoppedByName: string | null) => {
    if (endedRef.current || phaseRef.current !== "play") return;
    endedRef.current = true;
    stoppedByRef.current = stoppedByName;
    setStoppedBy(stoppedByName);
    setPhaseBoth("collecting");
    broadcast({ t: "round-end", stoppedBy: stoppedByName });
    sfx.stopSlam();
    // MERGE: preserva respostas de convidados que chegaram adiantadas
    // (ex.: o relógio deles zerou alguns ms antes do seu).
    answersRef.current = { ...answersRef.current, host: { ...myAnswersRef.current } };
    pendingRef.current = new Set(
      playersRef.current
        .filter((p) => !p.host && !(p.id in answersRef.current))
        .map((p) => p.id)
    );
    finalizeTimer.current = window.setTimeout(finalizeRound, 1600);
    maybeFinalize();
  };

  const startMatch = () => {
    // guard contra clique duplo: sem ele, dois round-starts sairiam
    if (phaseRef.current !== "lobby") return;
    const l = pickLetter(settingsRef.current, []);
    usedLettersRef.current = [l];
    totalsRef.current = {};
    setTotals({});
    broadcast({ t: "round-start", roundIndex: 0, letter: l, totals: {} });
    enterRound(0, l);
  };

  const onNextRound = () => {
    if (phaseRef.current !== "results") return;
    if (roundIndexRef.current + 1 >= settingsRef.current.rounds) {
      broadcast({ t: "match-end", totals: totalsRef.current });
      setPhaseBoth("podium");
      return;
    }
    const l = pickLetter(settingsRef.current, usedLettersRef.current);
    usedLettersRef.current = [...usedLettersRef.current, l];
    broadcast({
      t: "round-start",
      roundIndex: roundIndexRef.current + 1,
      letter: l,
      totals: totalsRef.current,
    });
    enterRound(roundIndexRef.current + 1, l);
  };

  const onRematch = () => {
    if (phaseRef.current !== "podium") return;
    const l = pickLetter(settingsRef.current, []);
    usedLettersRef.current = [l];
    totalsRef.current = {};
    setTotals({});
    broadcast({ t: "round-start", roundIndex: 0, letter: l, totals: {} });
    enterRound(0, l);
  };

  const hostChangeSettings = (s: Settings) => {
    settingsRef.current = s;
    setSettings(s);
    broadcast({ t: "settings", settings: s });
    sfx.click();
  };

  const hostOnData = (conn: DataConnection, msg: NetMsg) => {
    if (msg.t === "join") {
      const send = (d: NetMsg) => conn.send(d);
      if (phaseRef.current !== "lobby") {
        safeSend(send, { t: "join-deny", reason: "A partida já começou — chame a turma pra próxima!" });
        return;
      }
      if (playersRef.current.length >= 8) {
        safeSend(send, { t: "join-deny", reason: "Sala cheia — máximo de 8 jogadores." });
        return;
      }
      if (passwordRef.current && msg.password !== passwordRef.current) {
        safeSend(send, { t: "join-deny", reason: "Senha incorreta. Peça a senha para o anfitrião." });
        return;
      }
      const id = `g${++seqRef.current}`;
      connsRef.current.set(conn.peer, conn);
      idByPeerRef.current.set(conn.peer, id);
      const p: NetPlayer = {
        id,
        name: (msg.name || "Sem nome").slice(0, 14),
        color: msg.color,
        host: false,
        ready: false,
      };
      const next = [...playersRef.current, p];
      setPlayersAll(next);
      safeSend(send, {
        t: "join-ok",
        youId: id,
        players: next,
        settings: settingsRef.current,
        roomCode: codeRef.current,
      });
      broadcast({ t: "players", players: next });
      sfx.pop();
      return;
    }

    const pid = idByPeerRef.current.get(conn.peer);
    if (!pid) return;

    if (msg.t === "ready") {
      const next = playersRef.current.map((p) =>
        p.id === pid ? { ...p, ready: msg.ready } : p
      );
      setPlayersAll(next);
      broadcast({ t: "players", players: next });
      return;
    }
    if (msg.t === "stop") {
      if (phaseRef.current === "play") {
        const who = playersRef.current.find((p) => p.id === pid);
        endRound(who?.name ?? "Alguém");
      }
      return;
    }
    if (msg.t === "answers") {
      // Aceita durante o jogo E durante a coleta: o relógio de cada navegador
      // corre sozinho, então um convidado pode terminar antes do anfitrião.
      // Idempotente: reenvios apenas sobrescrevem a mesma chave.
      const ph = phaseRef.current;
      if (ph === "play" || ph === "collecting") {
        answersRef.current[msg.playerId] = msg.answers;
        pendingRef.current.delete(msg.playerId);
        maybeFinalize();
      }
      return;
    }
    if (msg.t === "challenge") {
      const who = playersRef.current.find((p) => p.id === pid);
      openChallenge(msg.cellKey, who?.name ?? "Alguém");
      return;
    }
    if (msg.t === "vote") {
      castVote(msg.cellKey, msg.worthIt, pid);
      return;
    }
  };

  const hostOnLeave = (conn: DataConnection) => {
    const pid = idByPeerRef.current.get(conn.peer);
    if (!pid) return;
    connsRef.current.delete(conn.peer);
    idByPeerRef.current.delete(conn.peer);
    const next = playersRef.current.filter((p) => p.id !== pid);
    setPlayersAll(next);
    broadcast({ t: "players", players: next });
    pendingRef.current.delete(pid);
    if (phaseRef.current === "collecting") maybeFinalize();
    // apuração em andamento: remove o voto de quem saiu e reavalie o quórum
    let changed = false;
    const nch: typeof challengesRef.current = {};
    for (const [k, ch] of Object.entries(challengesRef.current)) {
      if (pid in ch.votes) {
        changed = true;
        const votes = { ...ch.votes };
        delete votes[pid];
        nch[k] = { ...ch, votes };
      } else {
        nch[k] = ch;
      }
    }
    if (changed) {
      setChallengesAll(nch);
      Object.keys(nch).forEach(checkResolve);
    }
  };

  useEffect(() => {
    if (role !== "host") return;
    let cancelled = false;
    const tryCode = (c: string) => {
      if (cancelled) return;
      const peer = new Peer(peerIdFor(c), { debug: 0, config: ICE_CONFIG });
      peerRef.current = peer;
      peer.on("open", () => {
        // só vai ao lobby na abertura INICIAL. Um "open" disparado após uma
        // reconexão do socket (queda breve de rede) não pode resetar a fase —
        // senão uma partida em andamento seria destruída.
        if (!cancelled && phaseRef.current === "connecting") setPhaseBoth("lobby");
      });
      peer.on("disconnected", () => {
        // aba em segundo plano / troca de rede pode derrubar o socket de
        // sinalização — sem ele, ninguém consegue entrar na sala
        if (!cancelled && !peer.destroyed) {
          try {
            peer.reconnect();
          } catch {
            /* ok */
          }
        }
      });
      peer.on("error", (err) => {
        const t = (err as { type?: string }).type;
        if (t === "unavailable-id" && phaseRef.current === "connecting") {
          const nc = makeRoomCode();
          codeRef.current = nc;
          setCode(nc);
          peer.destroy();
          tryCode(nc);
        } else if (!cancelled && phaseRef.current === "connecting") {
          fail(`Não deu para abrir a sala (${t ?? "erro de rede"}). Tente de novo em instantes.`);
        }
        // Erros DEPOIS da sala aberta (socket-error, server-error…) não
        // matam a partida: o handler "disconnected" reconecta o socket e as
        // conexões diretas (WebRTC) com os jogadores seguem vivas.
      });
      peer.on("connection", (conn) => {
        conn.on("data", (d) => hostOnData(conn, d as NetMsg));
        conn.on("close", () => hostOnLeave(conn));
        conn.on("error", () => hostOnLeave(conn));
      });
    };
    tryCode(initialCode);
    return () => {
      cancelled = true;
      if (finalizeTimer.current) window.clearTimeout(finalizeTimer.current);
      peerRef.current?.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ================= GUEST ================= */

  const guestOnData = (msg: NetMsg) => {
    switch (msg.t) {
      case "join-ok":
        gotOkRef.current = true;
        if (joinTimer.current) window.clearTimeout(joinTimer.current);
        myIdRef.current = msg.youId;
        setMyId(msg.youId);
        codeRef.current = msg.roomCode;
        setCode(msg.roomCode);
        settingsRef.current = msg.settings;
        setSettings(msg.settings);
        setPlayersAll(msg.players);
        setPhaseBoth("lobby");
        sfx.fanfare();
        break;
      case "join-deny":
        fail(msg.reason);
        break;
      case "players":
        setPlayersAll(msg.players);
        break;
      case "settings":
        settingsRef.current = msg.settings;
        setSettings(msg.settings);
        break;
      case "round-start":
        totalsRef.current = msg.totals;
        setTotals(msg.totals);
        enterRound(msg.roundIndex, msg.letter);
        break;
      case "round-end": {
        const wasPlay = phaseRef.current === "play";
        if (wasPlay || phaseRef.current === "collecting") {
          endedRef.current = true;
          stoppedByRef.current = msg.stoppedBy;
          setStoppedBy(msg.stoppedBy);
          setPhaseBoth("collecting");
          if (wasPlay) sfx.stopSlam();
          // (re)envia as respostas SEMPRE — idempotente no anfitrião.
          // Cobre o caso de o envio anterior ter chegado cedo demais.
          sendToHost({
            t: "answers",
            playerId: myIdRef.current,
            answers: { ...myAnswersRef.current },
          });
        }
        break;
      }
      case "round-results":
        totalsRef.current = msg.totals;
        setTotals(msg.totals);
        setOutcome(msg.outcome);
        setPhaseBoth("results");
        sfx.whistle();
        break;
      case "challenge-open":
        if (
          verdictsRef.current[msg.cellKey] === undefined &&
          !challengesRef.current[msg.cellKey]
        ) {
          setChallengesAll({
            ...challengesRef.current,
            [msg.cellKey]: { byName: msg.byName, votes: {} },
          });
          sfx.buzz();
        }
        break;
      case "verdict": {
        setVerdictsAll({ ...verdictsRef.current, [msg.cellKey]: msg.upheld });
        const nch = { ...challengesRef.current };
        delete nch[msg.cellKey];
        setChallengesAll(nch);
        totalsRef.current = msg.totals;
        setTotals(msg.totals);
        sfx.pop();
        break;
      }
      case "match-end":
        totalsRef.current = msg.totals;
        setTotals(msg.totals);
        setPhaseBoth("podium");
        break;
      default:
        break;
    }
  };

  useEffect(() => {
    if (role !== "guest") return;
    const peer = new Peer({ debug: 0, config: ICE_CONFIG });
    peerRef.current = peer;

    // A conexão direta entre navegadores às vezes falha na primeira tentativa
    // (rede do celular, roteador, relay ocupado) — então tentamos de novo.
    const attemptJoin = (n: number) => {
      if (gotOkRef.current || failedRef.current || leavingRef.current) return;
      setAttempt(n);
      // fecha a tentativa anterior, se existir
      try {
        connRef.current?.close();
      } catch {
        /* ok */
      }
      const conn = peer.connect(peerIdFor(codeRef.current), { reliable: true });
      connRef.current = conn;
      let settled = false;
      const settle = () => {
        if (!settled) {
          settled = true;
          if (attemptTimerRef.current) window.clearTimeout(attemptTimerRef.current);
        }
      };
      attemptTimerRef.current = window.setTimeout(() => {
        if (gotOkRef.current || failedRef.current || leavingRef.current) return;
        if (n < MAX_JOIN_ATTEMPTS) {
          attemptJoin(n + 1);
        } else {
          fail(
            "Tentamos 3 vezes e a conexão com a sala não abriu. Isso costuma ser a rede de um de vocês (roteador ou operadora) bloqueando a ligação. Dicas: o anfitrião precisa manter a aba do jogo aberta e visível; no celular, experimente trocar entre Wi-Fi e 4G/5G; e tentem de novo em instantes."
          );
        }
      }, JOIN_TIMEOUT_MS);
      conn.on("open", () => {
        settle();
        if (gotOkRef.current) {
          // já entrou por outra tentativa — descarta esta
          try {
            conn.close();
          } catch {
            /* ok */
          }
          return;
        }
        safeSend((d) => conn.send(d), {
          t: "join",
          name: profileRef.current.name.trim() || "Sem nome",
          color: profileRef.current.color,
          password: passwordRef.current,
        });
      });
      conn.on("data", (d) => {
        settle();
        guestOnData(d as NetMsg);
      });
      conn.on("close", () => {
        if (leavingRef.current || failedRef.current) return;
        if (gotOkRef.current) {
          fail("O anfitrião fechou a sala (ou a conexão dele caiu).");
          return;
        }
        // caiu antes de entrar: próxima tentativa
        if (conn === connRef.current && n < MAX_JOIN_ATTEMPTS) {
          attemptJoin(n + 1);
        }
      });
      conn.on("error", () => {
        /* o evento "close" vem em seguida e dispara a nova tentativa */
      });
    };

    peer.on("open", () => attemptJoin(1));
    peer.on("disconnected", () => {
      if (!leavingRef.current && !peer.destroyed) {
        try {
          peer.reconnect();
        } catch {
          /* ok */
        }
      }
    });
    peer.on("error", (err) => {
      const t = (err as { type?: string }).type;
      if (gotOkRef.current) {
        // já está na sala: erros de sinalização não derrubam a conexão de
        // dados (WebRTC direto) — a partida continua.
        return;
      }
      if (t === "peer-unavailable") {
        fail(
          "Sala não encontrada. Confira o código com quem criou — e a pessoa precisa estar com o jogo aberto, parada na tela da sala."
        );
      } else if (t === "disconnected" || t === "socket-error" || t === "socket-closed") {
        // recuperável: o evento "disconnected" já tenta reconectar
      } else {
        fail(`Erro de conexão (${t ?? "desconhecido"}). Tente de novo.`);
      }
    });
    return () => {
      leavingRef.current = true;
      if (attemptTimerRef.current) window.clearTimeout(attemptTimerRef.current);
      peerRef.current?.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const guestStop = () => {
    if (phaseRef.current !== "play") return;
    endedRef.current = true;
    setStoppedBy("Você");
    setPhaseBoth("collecting");
    sfx.stopSlam();
    sendToHost({ t: "stop" });
    // a folha congela agora — manda já as respostas (o anfitrião aceita
    // mesmo ainda "jogando", e o round-end fará um reenvio de segurança)
    sendToHost({
      t: "answers",
      playerId: myIdRef.current,
      answers: { ...myAnswersRef.current },
    });
  };

  const guestTimeUp = () => {
    if (phaseRef.current !== "play") return;
    endedRef.current = true;
    setPhaseBoth("collecting");
    setStoppedBy(null);
    sendToHost({
      t: "answers",
      playerId: myIdRef.current,
      answers: { ...myAnswersRef.current },
    });
  };

  const guestReady = () => {
    const me = playersRef.current.find((p) => p.id === myIdRef.current);
    const next = !me?.ready;
    setPlayersAll(
      playersRef.current.map((p) => (p.id === myIdRef.current ? { ...p, ready: next } : p))
    );
    sendToHost({ t: "ready", ready: next });
    sfx.click();
  };

  /* ================= render ================= */

  const exit = () => {
    leavingRef.current = true;
    onExit();
  };

  const frozenNote =
    phase !== "collecting"
      ? null
      : stoppedBy
      ? `${stoppedBy} pediu STOP! Mãos pra cima — corrigindo as folhas…`
      : "Tempo esgotado! Corrigindo as folhas…";

  if (phase === "connecting" || phase === "error") {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-5">
        <Ambient density={0.4} />
        <div className="relative z-10 w-full max-w-md">
          {phase === "connecting" ? (
            <div className="sheet anim-pop p-8 text-center">
              <p className="anim-scribble mx-auto inline-block font-display text-6xl text-stopred">
                {role === "host" ? "..." : formatCode(code)}
              </p>
              <h2 className="mt-3 font-display text-2xl">
                {role === "host" ? "Abrindo a sua sala…" : "Entrando na sala…"}
              </h2>
              <p className="anim-blink mt-2 font-hand text-lg font-bold text-ink/55">
                {role === "host"
                  ? "conectando pela internet, segura aí"
                  : attempt > 1
                  ? `a rede é teimosa… tentativa ${attempt} de ${MAX_JOIN_ATTEMPTS}`
                  : "conectando pela internet, segura aí"}
              </p>
              <p className="mt-1.5 text-[13px] text-ink/40">
                quem criou a sala precisa estar com o jogo aberto e com a aba visível
              </p>
              <Btn color="ghost" className="mt-6" onClick={exit}>
                <IconX size={15} /> cancelar
              </Btn>
            </div>
          ) : (
            <div className="sheet anim-shake p-8 text-center">
              <p className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-3 border-ink bg-stopred font-display text-4xl text-milk">
                !
              </p>
              <h2 className="mt-4 font-display text-2xl">Não deu certo</h2>
              <p className="mt-2 font-hand text-lg font-bold leading-snug text-ink/70">{errorMsg}</p>
              <Btn color="ink" big className="mt-6 w-full" onClick={exit}>
                <IconArrowLeft size={18} /> voltar
              </Btn>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen">
      {/* barra da sala */}
      <header className="relative z-20 flex items-center gap-2 border-b-3 border-ink/10 bg-milk/80 px-4 py-2 backdrop-blur-sm md:px-6">
        <span className="font-display text-lg tracking-wide">ADEDONHA</span>
        <span className="rounded-lg border-2 border-ink bg-sun px-2 py-0.5 font-display text-sm tracking-widest text-inkdeep">
          {formatCode(code)}
        </span>
        <span className="hidden items-center gap-1.5 rounded-lg border-2 border-ink/20 bg-paper px-2 py-0.5 text-sm font-bold text-ink/60 sm:flex">
          <IconUsers size={14} /> {players.length} na mesa
        </span>
        <span
          className={`ml-1 hidden items-center gap-1.5 font-hand text-sm font-bold md:flex ${
            role === "host" ? "text-stopred" : "text-sea"
          }`}
        >
          {role === "host" ? "você é o anfitrião" : "convidado"}
        </span>
        <button
          onClick={() => {
            if (confirmExit) exit();
            else {
              sfx.click();
              setConfirmExit(true);
              window.setTimeout(() => setConfirmExit(false), 2600);
            }
          }}
          className={`ml-auto rounded-lg border-2 px-3 py-1.5 font-display text-sm transition-all ${
            confirmExit
              ? "border-ink bg-stopred text-milk"
              : "border-ink/25 text-ink/60 hover:border-stopred hover:text-stopred"
          }`}
        >
          {confirmExit ? "sair mesmo?" : role === "host" ? "fechar sala" : "sair"}
        </button>
      </header>

      <div className="relative z-10 mx-auto w-full max-w-5xl px-4 pb-8 md:px-6">
        {phase === "lobby" && (
          <div className="pt-6">
            <Lobby
              role={role}
              code={code}
              players={players}
              myId={myId}
              settings={settings}
              hasPassword={role === "host" ? passwordRef.current.length > 0 : false}
              onSettings={hostChangeSettings}
              onToggleReady={guestReady}
              onStart={startMatch}
            />
          </div>
        )}

        {(phase === "ritual") && (
          <div className="-mx-4 md:-mx-6">
            <LetterRitual
              key={`o-${roundIndex}`}
              auto
              letter={letter}
              roundIndex={roundIndex}
              totalRounds={settings.rounds}
              usedLetters={[]}
              onDone={onRitualDone}
            />
          </div>
        )}

        {(phase === "play" || phase === "collecting") && (
          <div className="-mx-4 md:-mx-6">
            <OnlinePlay
              letter={letter}
              roundIndex={roundIndex}
              totalRounds={settings.rounds}
              settings={settings}
              players={players}
              myName={players.find((p) => p.id === myId)?.name ?? "você"}
              answers={myAnswers}
              onChange={onChangeAnswer}
              frozen={phase === "collecting"}
              frozenNote={frozenNote}
              timeLimitMs={settings.roundTime * 1000}
              startTs={playStart}
              onStop={
                role === "host"
                  ? () => endRound(playersRef.current.find((p) => p.host)?.name ?? "Anfitrião")
                  : guestStop
              }
              onTimeUp={role === "host" ? () => endRound(null) : guestTimeUp}
            />
          </div>
        )}

        {phase === "results" && outcome && (
          <div className="-mx-4 pt-4 md:-mx-6">
            <RoundResults
              outcome={outcome}
              players={players.map((p) => ({ id: p.id, name: p.name, kind: "human" as const }))}
              settings={settings}
              totals={totals}
              isLast={roundIndex + 1 >= settings.rounds}
              canAdvance={role === "host"}
              waitingText={role !== "host" ? "aguardando o anfitrião sortear a próxima letra…" : undefined}
              onNext={onNextRound}
              delib={{
                myId,
                playerCount: players.length,
                challenges,
                verdicts,
                onChallenge: uiChallenge,
                onVote: uiVote,
              }}
            />
          </div>
        )}

        {phase === "podium" && (
          <div className="-mx-4 pt-4 md:-mx-6">
            <MatchResults
              players={players.map((p) => ({ id: p.id, name: p.name, kind: "human" as const }))}
              totals={totals}
              settings={settings}
              canRematch={role === "host"}
              hideSetup
              waitingText={role !== "host" ? "aguardando o anfitrião pedir revanche…" : undefined}
              onRematch={onRematch}
              onSetup={() => undefined}
              onHome={exit}
            />
          </div>
        )}
      </div>
    </div>
  );
}
