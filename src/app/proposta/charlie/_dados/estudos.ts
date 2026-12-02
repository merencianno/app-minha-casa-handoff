// O que o editor guarda de cada estudo (T-024, lote G item 9), para a Biblioteca e o editor lerem igual.
import type { Notas } from "../_ui/editor/notas";

/** O texto e as notas de um estudo (`nova`: criado no editor, com o título tirado do texto). */
export type EstudoSalvo = { html: string; notas: Notas; titulo?: string; nova?: boolean; grupo?: string | null };
export const chaveDoEstudo = (id: string) => `estudo:${id}`;
/** A posição de leitura: a fração rolada (o `readPos` do zip) e o bloco do topo, para voltar ao mesmo trecho. */
export type PosicaoLeitura = { pos: number; bloco: number; desvio: number };
export const chaveDaPosicao = (id: string) => `pos:estudo:${id}`;
