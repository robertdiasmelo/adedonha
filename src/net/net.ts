import { AnswerMap, RoundOutcome, Settings } from "../game/types";

/* ---------- perfil local (salvo no navegador de cada jogador) ---------- */

export interface Profile {
  name: string;
  color: string;
}

export const PLAYER_COLORS = [
  "#e8443a",
  "#2f6be4",
  "#1fa06a",
  "#e45fa3",
  "#f97316",
  "#0d9488",
];

export interface NetPlayer {
  id: string; // "host" | "g1" | "g2" ...
  name: string;
  color: string;
  host: boolean;
  ready: boolean;
}

export type Totals = Record<string, number>;

/* ---------- protocolo (anfitrião é autoritativo) ---------- */

export type NetMsg =
  | { t: "join"; name: string; color: string; password: string }
  | {
      t: "join-ok";
      youId: string;
      players: NetPlayer[];
      settings: Settings;
      roomCode: string;
    }
  | { t: "join-deny"; reason: string }
  | { t: "players"; players: NetPlayer[] }
  | { t: "settings"; settings: Settings }
  | { t: "ready"; ready: boolean }
  | { t: "round-start"; roundIndex: number; letter: string; totals: Totals }
  | { t: "stop" }
  | { t: "round-end"; stoppedBy: string | null }
  | { t: "answers"; playerId: string; answers: AnswerMap }
  | { t: "round-results"; outcome: RoundOutcome; totals: Totals }
  /* apuração: contestação e votação de palavras (anfitrião agrega) */
  | { t: "challenge"; cellKey: string } // cellKey = `${playerId}|${categoryId}`
  | { t: "challenge-open"; cellKey: string; byName: string }
  | { t: "vote"; cellKey: string; worthIt: boolean }
  | { t: "verdict"; cellKey: string; upheld: boolean; totals: Totals }
  | { t: "match-end"; totals: Totals };

/* ---------- códigos de sala ---------- */

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function makeRoomCode(len = 6): string {
  let out = "";
  for (let i = 0; i < len; i++) {
    out += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return out;
}

export function peerIdFor(code: string): string {
  return `adedonha-stop-${code.toUpperCase()}`;
}

export function formatCode(code: string): string {
  const c = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return c.length > 3 ? `${c.slice(0, 3)}-${c.slice(3)}` : c;
}

export function cleanCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
}

export function safeSend(send: (d: NetMsg) => void, msg: NetMsg) {
  try {
    send(msg);
  } catch {
    /* conexão já era */
  }
}

/* ---------- servidores de conexão (WebRTC) ----------
 * STUN: descobre o endereço público de cada navegador.
 * TURN: retransmite os dados quando a rede bloqueia a conexão direta
 *       (muito comum em 4G/5G e em alguns roteadores) — sem ele, a sala
 *       "não responde" para quem está em certas redes.
 * Credenciais públicas e gratuitas do OpenRelay Project (metered.ca).
 */
export const ICE_CONFIG = {
  iceServers: [
    {
      urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"],
    },
    {
      urls: [
        "turn:openrelay.metered.ca:80",
        "turn:openrelay.metered.ca:443?transport=tcp",
        "turns:openrelay.metered.ca:443",
      ],
      username: "openrelayproject",
      credential: "openrelayproject",
    },
    {
      urls: [
        "turn:0.peerjs.com:3478",
        "turn:0.peerjs.com:443?transport=tcp",
      ],
      username: "peerjs",
      credential: "peerjsp",
    },
  ],
  sdpSemantics: "unified-plan",
} as const;

export const MAX_JOIN_ATTEMPTS = 3;
export const JOIN_TIMEOUT_MS = 8000;
