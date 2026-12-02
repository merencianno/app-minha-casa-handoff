import type { PerfilDoForum } from "../../forum/_dados/forum";

/* "Editar minha casa": o degradê do fundo e os tons dos elementos. A personalização pinta a capa e o
   fundo do bloco do perfil, nunca a casca (crítica do inventário: o perfil de outra pessoa trocava o
   tema inteiro para escuro). */

export type Casa = PerfilDoForum["casa"];

export const CASA_PADRAO: Casa = {
  capaTamanho: "media",
  capa: null,
  elementos: "claro",
  fundo: { tipo: "malha", cores: ["#6a4bc4", "#c9962e", "#2f7a55"] },
  layoutDosEstudos: "timeline",
};

const mistura = (a: string, b: string, p: number) => `color-mix(in srgb, ${a} ${p}%, ${b})`;

/** Três cores sempre (o mock às vezes traz uma ou duas). */
export function tresCores(cores: string[]): [string, string, string] {
  const a = cores[0] ?? CASA_PADRAO.fundo.cores[0];
  const b = cores[1] ?? mistura(a, "#ffffff", 55);
  const c = cores[2] ?? mistura(b, "#1f1828", 70);
  return [a, b, c];
}

/** Malha (três cores), Diagonal (três cores), Halo (duas cores). */
export function degrade(fundo: Casa["fundo"]): string {
  const [a, b, c] = tresCores(fundo.cores);
  if (fundo.tipo === "diagonal") return `linear-gradient(135deg, ${a} 0%, ${b} 52%, ${c} 100%)`;
  if (fundo.tipo === "halo")
    return `radial-gradient(70% 90% at 50% 0%, ${b} 0%, transparent 72%), radial-gradient(120% 120% at 50% 120%, ${mistura(a, "#000000", 70)} 0%, transparent 70%), ${a}`;
  return [
    `radial-gradient(60% 80% at 0% 0%, ${a} 0%, transparent 70%)`,
    `radial-gradient(55% 75% at 100% 10%, ${b} 0%, transparent 70%)`,
    `radial-gradient(70% 80% at 60% 110%, ${c} 0%, transparent 70%)`,
    mistura(a, b, 50),
  ].join(", ");
}

/** "Sortear combinação": paletas que ficam de pé com texto claro ou escuro por cima. */
export const COMBINACOES: string[][] = [
  ["#2f5d8a", "#3ba38c", "#e3c48a"],
  ["#7a4b2a", "#c2633a", "#f0c27b"],
  ["#3f5c46", "#8fb08a", "#e9e1c8"],
  ["#4b2a6e", "#a46fd1", "#f1c3a8"],
  ["#1f3b4d", "#5f8fa8", "#d9e4ea"],
  ["#6e2b3a", "#d0566a", "#f6d6c9"],
  ["#24423a", "#c9962e", "#efe6d2"],
];

export const RESERVADOS = ["forum", "equipe", "charlie", "casa", "aminhacasa", "minhacasa", "admin", "suporte", "moderacao", "inicio", "perfil"];
