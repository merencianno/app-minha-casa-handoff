/* Comentários da aula (Aulas v2, unidade 03, T-024, #23, pedido 118): EXEMPLO, não é copy nem prova.
   A conversa da aula é a mesma do Fórum (o fio da aula); aqui é mock, com as pessoas do mock do Fórum
   (forum/_dados/forum.ts, conteúdo fictício do pacote do CTO). O primeiro texto é o do post p30 do Fórum, que cita uma
   aula; os outros são do mesmo tom, escritos para a proposta. Regra (prompt-v1 da unidade 03): só perguntas e
   anotações sobre o conteúdo, nenhum elogio à aula, nenhum resultado. O minuto é uma fração da duração da aula. */

export type RespostaExemplo = { id: string; autorId: string; min: number; texto: string; apoios: number; /** o GIF do comentário (§379) */ gifId?: string };
export type ComentarioExemplo = RespostaExemplo & {
  /** onde o chip de minuto aponta, em fração da aula (0 a 1) */
  ponto?: number;
  respostas?: RespostaExemplo[];
};

export const COMENTARIOS_EXEMPLO: ComentarioExemplo[] = [
  {
    id: "c1",
    autorId: "u-caio",
    min: 150,
    texto: "Revi esta aula ontem com o caderno aberto e saí com três perguntas. Alguém mais anotou o trecho do meio?",
    apoios: 12,
    ponto: 0.5,
  },
  { id: "c2", autorId: "u-helo", min: 95, texto: "Anotei este trecho para rever com calma no fim de semana.", apoios: 7, ponto: 0.24 },
  {
    id: "c3",
    autorId: "u-fabio",
    min: 90,
    texto: "Dúvida de iniciante: vale assistir as aulas da série na ordem?",
    apoios: 4,
    respostas: [
      { id: "c3r1", autorId: "u-luisa", min: 60, texto: "Também queria saber.", apoios: 1 },
      { id: "c3r2", autorId: "u-bernardo", min: 35, texto: "Eu estou seguindo a ordem da série.", apoios: 2 },
    ],
  },
  { id: "c4", autorId: "u-sofia", min: 40, texto: "Alguém sabe qual é o livro citado perto do fim?", apoios: 3, ponto: 0.86 },
  { id: "c5", autorId: "u-davi", min: 12, texto: "Vou ouvir de novo amanhã antes de passar as minhas notas a limpo.", apoios: 1 },
];
