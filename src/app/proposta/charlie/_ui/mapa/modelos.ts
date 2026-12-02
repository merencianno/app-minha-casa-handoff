import { novoIdNo, type No } from "./modelo";

/* Os modelos de "Meus mapas" (§146; os templates da Home do MindMeister, S19). Estrutura só, com os rótulos como
   lugar de escrever: textos propostos (§72), sem conteúdo inventado. */

type Galho = [string, Galho[]?];
export type Modelo = { id: string; nome: string; descricao: string; arvore: Galho };

export const MODELOS: Modelo[] = [
  { id: "branco", nome: "Em branco", descricao: "Só o tema central.", arvore: ["Tema central"] },
  {
    id: "resumo",
    nome: "Resumo de leitura",
    descricao: "Ideia central, conceitos, exemplos e dúvidas.",
    arvore: ["Título do texto", [["Ideia central"], ["Conceitos", [["Conceito 1"], ["Conceito 2"]]], ["Exemplos"], ["Dúvidas"], ["O que levo daqui"]]],
  },
  {
    id: "plano",
    nome: "Plano de estudo",
    descricao: "Um objetivo dividido em semanas.",
    arvore: ["Objetivo", [["Semana 1"], ["Semana 2"], ["Semana 3"], ["Semana 4"], ["Revisão"]]],
  },
  {
    id: "decisao",
    nome: "Decisão",
    descricao: "Opções, prós e contras, critérios.",
    arvore: ["A pergunta", [["Opção A", [["Prós"], ["Contras"]]], ["Opção B", [["Prós"], ["Contras"]]], ["Critérios"]]],
  },
];

/** Os nós de um modelo (a raiz é sempre "root"; os lados dos ramos se alternam). */
export function nosDoModelo(m: Modelo): No[] {
  const out: No[] = [];
  const ir = ([texto, filhos]: Galho, pai: string | null, ordem: number, nivel: number) => {
    const id = pai ? novoIdNo() : "root";
    out.push({ id, parentId: pai, order: ordem, collapsed: false, text: texto, x: 0, y: 0, color: "t0", sourceRef: null, ...(nivel === 1 ? { lado: ordem % 2 === 0 ? (1 as const) : (-1 as const) } : {}) });
    filhos?.forEach((g, i) => ir(g, id, i, nivel + 1));
  };
  ir(m.arvore, null, 0, 0);
  return out;
}
