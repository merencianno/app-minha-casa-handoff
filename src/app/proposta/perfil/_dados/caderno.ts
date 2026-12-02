// O caderno da Marina para "Publicar um estudo" (T-017). Extraído de charlie/fake/biblioteca.js do pacote
// de demonstração do CTO (coleções e documentos FICTÍCIOS). O status segue o código: "Público" (já está na
// estante), "Não publicável" (vídeo e PDF), "Publicável" ou "Privado" (visibilidade do texto no caderno).

export type StatusNoCaderno = "publico" | "publicavel" | "privado" | "nao-publicavel";

export interface TextoDoCaderno {
  id: string;
  titulo: string;
  desc: string | null;
  status: StatusNoCaderno;
  /** área sugerida ao publicar */
  areaSlug: string;
  tempoLeituraMin: number;
}

export const ROTULO_DO_STATUS: Record<StatusNoCaderno, string> = {
  publico: "Público",
  publicavel: "Publicável",
  privado: "Privado",
  "nao-publicavel": "Não publicável",
};

export const NAO_PUBLICAVEL = "Por enquanto só texto vira publicação. Este continua no seu caderno.";

export const CADERNO: { colecao: string; textos: TextoDoCaderno[] }[] = [
  {
    colecao: "Economia em casa",
    textos: [
      { id: "doc-juros", titulo: "Juros compostos: o que a calculadora não mostra", desc: "A fórmula é simples, a intuição é péssima. Três contas refeitas no caderno e o lado da dívida.", status: "publico", areaSlug: "investimentos-e-financas", tempoLeituraMin: 2 },
      { id: "doc-inflacao", titulo: "Inflação e o poder de compra da família", desc: "Cada família tem a sua inflação. O que mantém o poder de compra quando os alimentos sobem mais que o índice.", status: "privado", areaSlug: "investimentos-e-financas", tempoLeituraMin: 3 },
      { id: "doc-oferta", titulo: "Oferta, demanda e o preço do pão", desc: null, status: "privado", areaSlug: "negocios-e-empreendedorismo", tempoLeituraMin: 2 },
      { id: "doc-aula-juros", titulo: "Aula gravada: juros compostos em 20 minutos", desc: "Notas de uma aula em vídeo sobre juros compostos, com transcrição.", status: "nao-publicavel", areaSlug: "investimentos-e-financas", tempoLeituraMin: 0 },
    ],
  },
  {
    colecao: "Finanças pessoais",
    textos: [
      { id: "doc-reserva", titulo: "Reserva de emergência: quanto, onde e quando mexer", desc: "Três critérios para guardar: liquidez, segurança e só depois rentabilidade. A meta da primeira etapa é um mês.", status: "publico", areaSlug: "investimentos-e-financas", tempoLeituraMin: 1 },
      { id: "doc-envelopes", titulo: "Orçamento da casa: o método dos três envelopes", desc: "Fixos, variáveis e futuro. A ordem importa: pagar o futuro primeiro.", status: "privado", areaSlug: "investimentos-e-financas", tempoLeituraMin: 2 },
    ],
  },
  {
    colecao: "Casa e família",
    textos: [
      { id: "doc-criancas", titulo: "Estudar com crianças por perto", desc: "O horário não é sagrado, é combinado. O que funcionou e o que não funcionou em casa com dois filhos.", status: "publico", areaSlug: "casamento-familia-e-filhos", tempoLeituraMin: 1 },
      { id: "doc-casal", titulo: "Combinados do casal", desc: null, status: "privado", areaSlug: "casamento-familia-e-filhos", tempoLeituraMin: 2 },
    ],
  },
  {
    colecao: "Livros do ano",
    textos: [
      { id: "doc-aprender", titulo: "Aprender a aprender — notas do capítulo 2", desc: "Releitura é ilusão de familiaridade; recuperação é o que fixa. Três práticas para a semana.", status: "publicavel", areaSlug: "estudos-e-aprendizado", tempoLeituraMin: 3 },
      { id: "doc-voz-alta", titulo: "Fichamento: o hábito da leitura em voz alta", desc: null, status: "privado", areaSlug: "livros-e-estudo-livre", tempoLeituraMin: 2 },
      { id: "doc-palestra", titulo: "Palestra: aprender a aprender, em 39 minutos", desc: "Prática de recuperação e alternância de assuntos, com as notas que fiz durante a palestra.", status: "nao-publicavel", areaSlug: "estudos-e-aprendizado", tempoLeituraMin: 0 },
    ],
  },
];
