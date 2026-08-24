export interface CategoryDef {
  id: string;
  label: string;
  hint: string;
  color: string; // token de cor tailwind (@theme)
}

export const CATEGORIES: CategoryDef[] = [
  { id: "nome", label: "Nome", hint: "Ana, Arthur…", color: "sea" },
  { id: "animal", label: "Animal", hint: "capivara, leão…", color: "sun" },
  { id: "fruta", label: "Fruta", hint: "caju, jabuticaba…", color: "leaf" },
  { id: "lugar", label: "CEP (lugar)", hint: "cidade, estado ou país", color: "berry" },
  { id: "coisa", label: "Coisa", hint: "objeto, qualquer um", color: "sea" },
  { id: "comida", label: "Comida", hint: "prato ou alimento", color: "stopred" },
  { id: "cor", label: "Cor", hint: "lilás, salmão…", color: "berry" },
  { id: "filme", label: "Filme ou série", hint: "Shrek, Round 6…", color: "sea" },
  { id: "banda", label: "Cantor(a) ou banda", hint: "Tim Maia, Queen…", color: "sun" },
  { id: "time", label: "Time de futebol", hint: "Santos, Milan…", color: "leaf" },
  { id: "profissao", label: "Profissão", hint: "dentista, garçom…", color: "stopred" },
  { id: "verbo", label: "Verbo", hint: "pular, sonhar…", color: "sea" },
];

export const CATEGORY_MAP: Record<string, CategoryDef> = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c])
);
