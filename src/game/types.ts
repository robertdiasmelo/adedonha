export type Screen =
  | "home"
  | "setup"
  | "ritual"
  | "play"
  | "roundResults"
  | "matchResults";

export type Mode = "solo" | "party";
export type Difficulty = "facil" | "medio" | "dificil";

export interface BotCfg {
  id: string;
  name: string;
  difficulty: Difficulty;
}

export interface Player {
  id: string;
  name: string;
  kind: "human" | "bot";
  difficulty?: Difficulty;
}

export interface Settings {
  humans: string[];
  bots: BotCfg[];
  categoryIds: string[];
  rounds: number;
  roundTime: number; // seconds (per player no modo passa-o-aparelho)
  excludeKwy: boolean;
  noRepeat: boolean;
  minThree: boolean; // palavras com menos de 3 letras não valem
}

export interface BotEntryPlan {
  categoryId: string;
  word: string; // "" = ficou em branco
  doneAt: number; // ms desde o início da rodada
}

export interface BotPlan {
  playerId: string;
  entries: BotEntryPlan[];
  stopAt: number | null;
}

export type AnswerMap = Record<string, string>;

export interface CellResult {
  word: string;
  valid: boolean;
  points: number;
  dup: boolean;
}

export interface PlayerRoundResult {
  playerId: string;
  cells: Record<string, CellResult>;
  total: number;
}

export interface RoundOutcome {
  letter: string;
  stoppedBy: string | null; // nome de quem gritou STOP (null = tempo esgotado)
  results: PlayerRoundResult[];
}
