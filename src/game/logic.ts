import {
  AnswerMap,
  BotPlan,
  CellResult,
  Difficulty,
  Player,
  PlayerRoundResult,
  Settings,
} from "./types";
import { WORDS } from "./words";

export const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export function uid(): string {
  return Math.random().toString(36).slice(2, 9);
}

export function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function matchesLetter(word: string, letter: string): boolean {
  const w = normalize(word);
  const l = normalize(letter);
  return w.length > 0 && l.length > 0 && w[0] === l[0];
}

/** Validação da palavra: letra certa + piso mínimo de tamanho (anti-"D", "De", "di"). */
export function isValidWord(raw: string, letter: string, settings: Settings): boolean {
  if (!matchesLetter(raw, letter)) return false;
  if (settings.minThree && normalize(raw).length < 3) return false;
  return true;
}

export function letterPool(settings: Settings, used: string[]): string[] {
  let pool = [...ALPHABET];
  if (settings.excludeKwy) pool = pool.filter((l) => !["K", "W", "Y"].includes(l));
  if (settings.noRepeat) {
    const fresh = pool.filter((l) => !used.includes(l));
    if (fresh.length > 0) return fresh;
  }
  return pool;
}

export function pickLetter(settings: Settings, used: string[]): string {
  const pool = letterPool(settings, used);
  return pool[Math.floor(Math.random() * pool.length)];
}

export function fmtClock(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/* ---------------- bots ---------------- */

const DIFF_CFG: Record<
  Difficulty,
  {
    perWord: [number, number];
    blank: number;
    lag: [number, number];
    stopDelay: [number, number] | null;
  }
> = {
  facil: { perWord: [6200, 9200], blank: 0.3, lag: [1400, 2800], stopDelay: null },
  medio: { perWord: [4400, 6600], blank: 0.14, lag: [900, 2000], stopDelay: [2100, 3600] },
  dificil: { perWord: [2800, 4400], blank: 0.05, lag: [500, 1300], stopDelay: [650, 1500] },
};

export function buildBotPlans(
  bots: Player[],
  categoryIds: string[],
  letter: string,
  roundTimeMs: number,
  speedScale: number,
  allowStop: boolean
): BotPlan[] {
  return bots.map((bot) => {
    const cfg = DIFF_CFG[bot.difficulty ?? "medio"];
    let t = rand(cfg.lag[0], cfg.lag[1]) * speedScale;
    const entries = categoryIds.map((cid) => {
      const options = (WORDS[cid]?.[letter] ?? []).filter(Boolean);
      const goBlank = options.length === 0 || Math.random() < cfg.blank;
      const word = goBlank
        ? ""
        : options[Math.floor(Math.random() * options.length)];
      t += rand(cfg.perWord[0], cfg.perWord[1]) * speedScale * (goBlank ? 0.5 : 1);
      return { categoryId: cid, word, doneAt: Math.round(t) };
    });
    const last = entries.length ? entries[entries.length - 1].doneAt : 0;
    let stopAt: number | null = null;
    if (allowStop && cfg.stopDelay && last < roundTimeMs * 0.96) {
      const candidate = Math.round(last + rand(cfg.stopDelay[0], cfg.stopDelay[1]));
      if (candidate < roundTimeMs) stopAt = candidate;
    }
    return { playerId: bot.id, entries, stopAt };
  });
}

export function botAnswersAt(
  plan: BotPlan,
  elapsedMs: number
): AnswerMap {
  const map: AnswerMap = {};
  for (const e of plan.entries) {
    map[e.categoryId] = e.doneAt <= elapsedMs ? e.word : "";
  }
  return map;
}

/* ---------------- pontuação ---------------- */

export function scoreRound(
  players: Player[],
  answers: Record<string, AnswerMap>,
  settings: Settings,
  letter: string
): PlayerRoundResult[] {
  const categoryIds = settings.categoryIds;
  const results: PlayerRoundResult[] = players.map((p) => {
    const cells: Record<string, CellResult> = {};
    for (const cid of categoryIds) {
      const raw = (answers[p.id]?.[cid] ?? "").trim();
      const valid = raw.length > 0 && isValidWord(raw, letter, settings);
      cells[cid] = { word: raw, valid, points: 0, dup: false };
    }
    return { playerId: p.id, cells, total: 0 };
  });

  for (const cid of categoryIds) {
    const groups = new Map<string, number[]>();
    results.forEach((r, idx) => {
      const cell = r.cells[cid];
      if (cell.valid) {
        const key = normalize(cell.word);
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key)!.push(idx);
      }
    });
    groups.forEach((idxs) => {
      const dup = idxs.length > 1;
      for (const idx of idxs) {
        results[idx].cells[cid].dup = dup;
        results[idx].cells[cid].points = dup ? 50 : 100;
      }
    });
  }

  for (const r of results) {
    r.total = Object.values(r.cells).reduce((acc, c) => acc + c.points, 0);
  }
  return results;
}

export const DEFAULT_SETTINGS: Settings = {
  humans: ["Você"],
  bots: [{ id: "bot-a", name: "Alê", difficulty: "medio" }],
  categoryIds: ["nome", "animal", "fruta", "lugar", "coisa", "comida"],
  rounds: 3,
  roundTime: 90,
  excludeKwy: true,
  noRepeat: true,
  minThree: true,
};
