import type { Conteudo } from "./tipos";

/* Quem dá cada aula, para a camada que aparece quando o vídeo pausa (Figma, §J50). Mock data: só o que o pacote e as
   capas mostram. O campo `apresentadores` do pacote vale primeiro; a Filosofia Familiar tem a Anna Cenci nas capas
   (briefing/2026-10-11-inventario-telas.md). Sem informação, a camada mostra um slot rotulado, sem inventar nome. */

export type Professor = { nome: string; foto?: string };

const FOTOS: Record<string, string> = {
  "Ícaro de Carvalho": "/casa/proposta/inicio/rostos/icaro.webp",
  "Anna Cenci": "/casa/proposta/inicio/rostos/ana.webp",
};

/** Cursos com a autoria vista nas capas, pelo id da raiz. */
const POR_CURSO: Record<string, string[]> = {
  "22": ["Ícaro de Carvalho", "Anna Cenci"],
};

export function professoresDe(item: Conteudo, raiz: Conteudo): Professor[] | null {
  const nomes =
    POR_CURSO[raiz.id] ??
    (item.apresentadores ?? raiz.apresentadores)
      ?.split(/\s*(?:,| e )\s*/)
      .filter(Boolean);
  if (!nomes?.length) return null;
  return nomes.map((nome) => ({ nome, foto: FOTOS[nome] }));
}
