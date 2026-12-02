// Clube de estudos do Charlie (proposta T-024, lote G item 10). Dados FICTÍCIOS, tirados do zip do Ícaro
// (`charlie/fake/extras.js`: pessoas, os dois clubes, salas, materiais, comentários e o convite). Vivem só na
// memória da aba: recarregar a página volta tudo ao início, como no resto da proposta.
//
// Nomes do zip: no servidor, o clube é a "sala" e as salas dele são as "subsalas" (`/clube/salas/:id/subsalas`).
// Na tela o zip diz "clube" e "salas"; a proposta segue a tela.

export const EU = "eu";

export type Pessoa = { id: string; nome: string; arroba: string };

/* Pessoas do zip (o "eu" é a Marina Souza, a mesma do Fórum e da Biblioteca). */
export const PESSOAS: Record<string, Pessoa> = {
  [EU]: { id: EU, nome: "Marina Souza", arroba: "@marinasouza" },
  luisa: { id: "luisa", nome: "Luísa Ferraz", arroba: "@luisa.ferraz" },
  davi: { id: "davi", nome: "Davi Albuquerque", arroba: "@davi.albuquerque" },
  patricia: { id: "patricia", nome: "Patrícia Nogueira", arroba: "@patricia.nogueira" },
  helo: { id: "helo", nome: "Heloísa Camargo", arroba: "@heloisa.camargo" },
  caio: { id: "caio", nome: "Caio Medeiros", arroba: "@caio.medeiros" },
  renata: { id: "renata", nome: "Renata Vasques", arroba: "@renata.vasques" },
  /* do Fórum da proposta (não estão no clube do zip): completam o clube público cheio */
  bernardo: { id: "bernardo", nome: "Bernardo Lacerda", arroba: "@bernardo.lacerda" },
  sofia: { id: "sofia", nome: "Sofia Marques", arroba: "@sofia.marques" },
  fabio: { id: "fabio", nome: "Fábio Dantas", arroba: "@fabio.dantas" },
};

export type Papel = "criador" | "moderador" | null;
export type MeuPapel = "criador" | "moderador" | "participante";
export type Membro = { id: string; papel: Papel };

export type Comentario = {
  id: string;
  parentId: string | null;
  autor: string;
  corpo: string;
  /** o GIF do comentário (§379; o mesmo acervo do Fórum) */
  gifId?: string;
  /** há quantos minutos (só ordena; o zip não mostra a hora) */
  minutos: number;
  respostas: Comentario[];
};

export type Material = {
  id: string;
  titulo: string;
  tipo: "pdf" | "youtube";
  url: string | null;
  comentarios: Comentario[];
  /** Da página ("Veja onde todo mundo está"): onde cada pessoa parou, em página (PDF) ou segundo (vídeo).
      Só para o que o Charlie sabe medir: o PDF do zip (8 páginas) e os vídeos com duração. Progresso de exemplo. */
  paginas?: number;
  duracao?: number;
  progresso?: Record<string, number>;
  /** Da página ("faça destaques que ficam com o seu nome, comente em trechos"): os destaques no texto do PDF. */
  destaques?: Destaque[];
};

/** O status de leitura: um dos quatro e, se quiser, uma frase curta. */
export type Status = { tipo: TipoStatus; texto?: string };
export type TipoStatus = "lendo" | "em-dia" | "atrasado" | "pausado";
export const TIPOS_STATUS: { id: TipoStatus; nome: string }[] = [
  { id: "lendo", nome: "Lendo agora" }, // proposta de texto
  { id: "em-dia", nome: "Em dia" }, // proposta de texto
  { id: "atrasado", nome: "Atrasado" }, // proposta de texto
  { id: "pausado", nome: "Pausado" }, // proposta de texto
];

/** Uma etapa do cronograma: a obra ou o trecho, a sala (se houver) e as datas (AAAA-MM-DD). */
export type EtapaCronograma = { id: string; obra: string; salaId?: string; inicio: string; fim: string };

/** Um destaque no texto: página e parágrafo (do PDF do zip), o intervalo de caracteres, quem marcou e a nota. */
export type Destaque = { id: string; pessoa: string; pagina: number; paragrafo: number; ini: number; fim: number; nota?: string };

export type Sala = {
  id: string;
  nome: string;
  descricao: string;
  materiais: Material[];
  /** Da página ("Discutam ao-vivo, assistam tudo gravado"; "guarde tudo gravado em um só lugar"): as chamadas
      gravadas nesta sala. SIMULADAS: não há vídeo nem áudio, só quem estava e as marcações de tempo. */
  gravacoes?: Gravacao[];
};

/* ---------- A chamada do clube (da página; nem o zip tinha: o ao vivo do zip só existia na Sala de Aula) ----------
   "Discutam ao-vivo, asisstam tudo gravado", "Reúna as pessoas, apresente o conteúdo, entre ao-vivo e guarde tudo
   gravado em um só lugar" e, no FAQ, "em grupo há leitura e vídeo com até oito pessoas". Tudo SIMULADO: ninguém
   além de você está de verdade na chamada, e a sua câmera só abre se você pedir. */

/** Quem está na chamada do clube agora (sem você), em que sala e com que material. Uma chamada por clube. */
export type ChamadaAtiva = {
  salaId: string;
  materialId?: string | null;
  pessoas: string[];
  /** quem está apresentando (conduz a página dos outros) e em que página (0 = a primeira) */
  apresentando?: string | null;
  pagina?: number;
};

/** Uma marcação de tempo da gravação: um destaque, uma nota, uma página apresentada ou a tela compartilhada (formato
    Meet, pedido 122). `t` em segundos. */
export type MarcaGravacao = { t: number; pessoa: string; tipo: "destaque" | "nota" | "pagina" | "tela"; texto: string; pagina?: number };

export type Gravacao = {
  id: string;
  titulo: string;
  /** AAAA-MM-DD e HH:MM */
  data: string;
  hora: string;
  /** em segundos */
  duracao: number;
  /** quem gravou */
  por: string;
  /** quem esteve na chamada */
  pessoas: string[];
  materialId?: string | null;
  marcas: MarcaGravacao[];
};

/** Uma chamada marcada no cronograma do clube (data AAAA-MM-DD, hora HH:MM). */
export type ChamadaAgendada = { id: string; titulo: string; data: string; hora: string; salaId?: string };

/** O limite da chamada é o do clube (8): "leitura e vídeo com até oito pessoas". */
export const LUGARES_CHAMADA = 8;
/** Quantas pessoas a chamada tem agora (com você, se você está nela). */
export const naChamada = (c: Clube, comVoce = false) => (c.chamada?.pessoas.length ?? 0) + (comVoce ? 1 : 0);

export type ConviteEnviado = { id: string; para: string };

export type Clube = {
  id: string;
  /** quem já recebeu o aviso (push simulado) nesta aba */
  avisados?: string[];
  /** Da página ("Cores diferentes, pessoas diferentes"): a cor de cada pessoa no clube. */
  cores?: Record<string, string>;
  /** Da página ("Escolha as suas obras preferidas, crie um cronograma de estudo e avise os seus amigos"). */
  cronograma?: EtapaCronograma[];
  /** Da página ("atualize o status para que todo mundo saiba onde você está"): o status de cada pessoa. */
  status?: Record<string, Status>;
  /** A chamada em grupo do clube que está acontecendo agora (da página). SIMULADA. */
  chamada?: ChamadaAtiva | null;
  /** As chamadas marcadas no cronograma (da página: "crie um cronograma de estudo"). */
  chamadas?: ChamadaAgendada[];
  /** Da página ("Crie salas de estudo ao-vivo […] leiam em grupo"): quem está lendo ao vivo agora. SIMULADO. */
  aoVivo?: { materialId: string; pessoas: string[] } | null;
  nome: string;
  descricao: string;
  estado: "ativo" | "arquivado";
  /** da página ("Salas públicas, privadas e encerradas"; "abra as portas para a comunidade"); o zip só tinha privado */
  visibilidade: "privado" | "publico";
  meuPapel: MeuPapel;
  membros: Membro[];
  convitesEnviados: ConviteEnviado[];
  salas: Sala[];
};

export type ConviteRecebido = { id: string; de: string; clube: Clube };

export type Painel = {
  pessoas: Record<string, Pessoa>;
  clubes: Clube[];
  convites: ConviteRecebido[];
  /** clubes públicos de outras pessoas, abertos à visitação (da página) */
  comunidade: Clube[];
};

/** Da página: "Convide até 8 amigos"; FAQ: "em grupo há leitura e vídeo com até oito pessoas". Vale por clube
    (na página, "cada sala é um clube de estudo diferente") e conta você e os convites pendentes. */
export const LUGARES = 8;
export const ocupados = (c: Clube) => c.membros.length + c.convitesEnviados.length;
export const lotado = (c: Clube) => ocupados(c) >= LUGARES;

/* As ações do zip (`acoes` do clube). O zip só traz o criador (todas) e o participante (nenhuma); o moderador é
   decisão nossa: convida, cria sala, adiciona material e remove participante; papéis e arquivar ficam com o
   criador. */
export type Acao = "convidar" | "criarSala" | "adicionarArquivo" | "arquivar" | "gerenciarPapeis" | "removerParticipante";
const ACOES: Record<MeuPapel, Acao[]> = {
  criador: ["convidar", "criarSala", "adicionarArquivo", "arquivar", "gerenciarPapeis", "removerParticipante"],
  moderador: ["convidar", "criarSala", "adicionarArquivo", "removerParticipante"],
  participante: [],
};
export const pode = (c: Clube, a: Acao) => ACOES[c.meuPapel].includes(a);

/** O PDF de teste do zip ("Ensaios sobre a atenção"): o zip serve este mesmo arquivo para todo material em PDF. */
export const PDF_DO_ZIP = "/charlie/proposta/clube/ensaios-sobre-a-atencao.pdf";

const com = (id: string, papel: Papel = null): Membro => ({ id, papel });
function cm(id: string, parentId: string | null, autor: string, corpo: string, minutos: number, respostas: Comentario[] = []): Comentario {
  return { id, parentId, autor, corpo, minutos, respostas };
}

/* Textos literais do zip (extras.js). */
export function painelInicial(): Painel {
  const c1: Clube = {
    id: "c1",
    nome: "Clube de finanças da família",
    descricao: "Um espaço para estudar dinheiro em casa: reserva, orçamento e conversa de casal sem briga.",
    estado: "ativo",
    visibilidade: "privado",
    meuPapel: "criador",
    cores: { [EU]: "roxo", luisa: "azul", davi: "laranja", patricia: "rosa" },
    status: { luisa: { tipo: "em-dia" }, davi: { tipo: "atrasado", texto: "semana corrida na padaria" }, patricia: { tipo: "lendo" } }, // texto proposto
    cronograma: [
      { id: "k1", obra: "Reserva de emergência", salaId: "b1", inicio: "2026-10-06", fim: "2026-10-19" },
      { id: "k2", obra: "Orçamento do casal", salaId: "b2", inicio: "2026-10-20", fim: "2026-11-02" },
    ],
    membros: [com(EU, "criador"), com("luisa", "moderador"), com("davi"), com("patricia")],
    convitesEnviados: [{ id: "a1", para: "renata" }],
    salas: [
      {
        id: "b1",
        nome: "Reserva de emergência",
        descricao: "Quanto guardar e onde guardar.",
        materiais: [
          {
            id: "d1",
            titulo: "Planilha de gastos fixos da família (modelo)",
            tipo: "pdf",
            url: PDF_DO_ZIP, paginas: 8, progresso: { [EU]: 5, luisa: 8, davi: 2, patricia: 6 },
            destaques: [
              marcar("h1", "luisa", 0, 0, "a página durava o que precisasse durar", "Vale para a planilha também: sem pressa."),
              marcar("h2", "davi", 0, 1, "a atenção não é um recurso que se gasta, é um hábito que se cultiva", "Quero levar isso para a equipe da padaria."),
              marcar("h3", "patricia", 1, 2, "A primeira regra prática, portanto, não é sobre o texto. É sobre o cômodo.", "Domingo à noite, mesa limpa."),
              marcar("h4", EU, 3, 1, "quando a sua nota encontra a minha na mesma página"),
              marcar("h5", "luisa", 4, 0, "Saber onde cada um está deve informar a conversa, nunca pautá-la.", "Bom lembrar antes de cobrar alguém."),
            ],
            comentarios: [
              cm("e1", null, "luisa", "Este modelo separa fixo de variável, que é o que mais ajuda a enxergar para onde o dinheiro vai. Sugiro começarmos por ele.", 600, [
                cm("e2", "e1", EU, "Concordo. Preenchi com os gastos de março e foi um choque: o variável era quase o dobro do que eu imaginava.", 480, [
                  cm("e3", "e2", "davi", "Mesma coisa aqui na padaria. A gente só enxerga o variável quando escreve.", 300),
                ]),
              ]),
              cm("e4", null, "patricia", "Conseguimos usar com o meu marido no domingo. Ele sugeriu uma coluna nova para os presentes de aniversário.", 120),
            ],
          },
          {
            id: "d2",
            titulo: "Reserva de emergência em quatro minutos (vídeo)",
            tipo: "youtube",
            url: "https://www.youtube.com/watch?v=demo0000000",
            duracao: 240, // "em quatro minutos"
            progresso: { [EU]: 240, luisa: 240, davi: 60, patricia: 0 },
            comentarios: [cm("e5", null, "davi", "O trecho sobre liquidez diária resolve minha dúvida de meses.", 900)],
          },
        ],
      },
      {
        id: "b2",
        nome: "Orçamento do casal",
        descricao: "Combinados, escalas e conversas difíceis.",
        materiais: [{ id: "d3", titulo: "Os três envelopes (resumo de uma página)", tipo: "pdf", url: PDF_DO_ZIP, paginas: 8, progresso: { [EU]: 1, luisa: 3, davi: 0, patricia: 0 }, comentarios: [] }],
      },
    ],
  };
  const c2: Clube = {
    id: "c2",
    nome: "Aprender a aprender",
    descricao: "Grupo de leitura do livro de técnicas de estudo, um capítulo a cada duas semanas.",
    estado: "ativo",
    visibilidade: "privado",
    meuPapel: "participante",
    cores: { helo: "verde", [EU]: "roxo", caio: "azul", renata: "amarelo" },
    status: { helo: { tipo: "em-dia" }, caio: { tipo: "lendo", texto: "relendo a parte do caderno" }, renata: { tipo: "pausado" } }, // texto proposto
    aoVivo: { materialId: "d4", pessoas: ["helo", "caio"] },
    /* A Heloísa e o Caio estão em chamada lendo o resumo; ela apresenta a página 3. */
    chamada: { salaId: "b3", materialId: "d4", pessoas: ["helo", "caio"], apresentando: "helo", pagina: 2 },
    chamadas: [{ id: "q1", titulo: "Chamada do capítulo 2", data: "2026-10-15", hora: "20:00", salaId: "b3" }], // texto proposto
    /* "um capítulo a cada duas semanas" (descrição do zip) */
    cronograma: [
      { id: "k3", obra: "Capítulo 1", inicio: "2026-09-22", fim: "2026-10-05" }, // proposta de texto
      { id: "k4", obra: "Capítulo 2 — recuperação ativa", salaId: "b3", inicio: "2026-10-06", fim: "2026-10-19" },
      { id: "k5", obra: "Capítulo 3", inicio: "2026-10-20", fim: "2026-11-02" }, // proposta de texto
    ],
    membros: [com("helo", "criador"), com(EU), com("caio"), com("renata")],
    convitesEnviados: [],
    salas: [
      {
        id: "b3",
        nome: "Capítulo 2 — recuperação ativa",
        descricao: "Perguntas, resumos e dúvidas do capítulo.",
        gravacoes: [
          {
            id: "g1",
            titulo: "Chamada do capítulo 2", // texto proposto
            data: "2026-10-08",
            hora: "20:00",
            duracao: 2832,
            por: "helo",
            pessoas: ["helo", EU, "caio", "renata"],
            materialId: "d4",
            /* marcações de exemplo (texto proposto); os destaques são os do resumo */
            marcas: [
              { t: 95, pessoa: "helo", tipo: "pagina", texto: "Apresentou a p. 1", pagina: 1 },
              { t: 412, pessoa: "caio", tipo: "destaque", texto: "“O leitor que anota lê duas vezes” · O caderno de erros, de novo.", pagina: 4 },
              { t: 980, pessoa: EU, tipo: "nota", texto: "Testar fechar o livro e escrever três linhas antes da próxima chamada." },
              { t: 1530, pessoa: "helo", tipo: "destaque", texto: "“O grupo não dilui a leitura.” · Para abrir a próxima conversa.", pagina: 3 },
              { t: 2400, pessoa: "renata", tipo: "nota", texto: "Volto a ler na semana que vem; me esperem no capítulo 3." },
            ],
          },
        ],
        materiais: [
          {
            id: "d4",
            titulo: "Resumo do capítulo 2 (PDF)",
            tipo: "pdf",
            url: PDF_DO_ZIP, paginas: 8, progresso: { helo: 8, [EU]: 4, caio: 6, renata: 1 },
            destaques: [
              marcar("h6", "helo", 2, 1, "O grupo não dilui a leitura.", "Para abrir a próxima conversa."),
              marcar("h7", "caio", 3, 0, "O leitor que anota lê duas vezes", "O caderno de erros, de novo."),
              marcar("h8", EU, 0, 1, "E hábitos, ao contrário de recursos, crescem com o uso."),
            ],
            comentarios: [
              cm("e6", null, "helo", "Perguntas para a sala: qual prática de recuperação vocês já usam sem saber que usam?", 700, [
                cm("e7", "e6", "caio", "Eu faço o caderno de erros. Descobri agora que tem nome.", 520),
                cm("e8", "e6", EU, "Fecho o livro e escrevo três linhas. Nunca tinha chamado de recuperação.", 240),
              ]),
            ],
          },
        ],
      },
    ],
  };
  return {
    pessoas: { ...PESSOAS },
    clubes: [c1, c2],
    convites: [
      {
        id: "a2",
        de: "caio",
        clube: {
          id: "c3",
          nome: "Clube de leitura mensal",
          descricao: "Um livro por mês, um fio de conversa.",
          estado: "ativo",
          visibilidade: "privado",
          meuPapel: "participante",
          membros: [],
          convitesEnviados: [],
          salas: [],
        },
      },
    ],
    comunidade: comunidadeInicial(),
  };
}

/* Clubes públicos (da página). O "Adam Smith", cheio com 8, é a sala do quadro da página ("Clube · Sala “Adam
   Smith”", "8 amigos", "A riqueza das nações — cap. 3"); o outro lê o PDF de teste do zip e tem lugar. As
   descrições são texto proposto. */
function comunidadeInicial(): Clube[] {
  return [
    {
      id: "c4",
      nome: "Adam Smith",
      descricao: "Leitura de A riqueza das nações, um capítulo por semana.", // proposta de texto
      estado: "ativo",
      visibilidade: "publico",
      meuPapel: "participante",
      membros: [com("bernardo", "criador"), com("sofia", "moderador"), com("fabio"), com("luisa"), com("davi"), com("helo"), com("caio"), com("renata")],
      /* a chamada cheia: os 8 do clube estão nela (para ver a "sala cheia") */
      chamada: { salaId: "b4", pessoas: ["bernardo", "sofia", "fabio", "luisa", "davi", "helo", "caio", "renata"] },
      convitesEnviados: [],
      salas: [{ id: "b4", nome: "A riqueza das nações — cap. 3", descricao: "", materiais: [] }],
    },
    {
      id: "c5",
      nome: "Ensaios sobre a atenção",
      descricao: "Oito ensaios curtos sobre ler devagar e ler junto. Quem quiser, chega.", // proposta de texto
      estado: "ativo",
      visibilidade: "publico",
      meuPapel: "participante",
      membros: [com("renata", "criador"), com("patricia"), com("caio")],
      cronograma: [
        { id: "k6", obra: "Ensaios I a IV", salaId: "b5", inicio: "2026-10-13", fim: "2026-10-26" },
        { id: "k7", obra: "Ensaios V a VIII", inicio: "2026-10-27", fim: "2026-11-09" }, // proposta de texto
      ],
      convitesEnviados: [],
      salas: [
        {
          id: "b5",
          nome: "Ensaios I a IV",
          descricao: "",
          materiais: [
            {
              id: "d5",
              titulo: "Ensaios sobre a atenção (PDF)",
              tipo: "pdf",
              url: PDF_DO_ZIP, paginas: 8, progresso: { renata: 8, patricia: 4, caio: 3 },
            destaques: [marcar("h9", "renata", 3, 1, "Anotar é responder.", "Comecem por aqui.")],
              comentarios: [cm("e9", null, "renata", "Comecem pelo quarto, sobre a margem. Depois voltem ao primeiro.", 200)], // proposta de texto
            },
          ],
        },
      ],
    },
  ];
}

/** Busca do zip: sem acento e sem caixa. */
export function contem(texto: string | null | undefined, termo: string) {
  const n = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  return n(texto ?? "").includes(n(termo).trim());
}

/** Comentários em árvore: conta todos (respostas inclusive). */
export const contarComentarios = (l: Comentario[]): number => l.reduce((n, c) => n + 1 + contarComentarios(c.respostas), 0);

export const novoId = (prefixo: string) => `${prefixo}-${Math.random().toString(36).slice(2, 8)}`;

/** Acha o clube no painel (nos seus ou nos públicos). */
export const acharClube = (p: Painel, id: string) => p.clubes.find((x) => x.id === id) ?? p.comunidade.find((x) => x.id === id);

/** Acha o material (e a sala) dentro do clube. */
export function acharMaterial(c: Clube | undefined, materialId: string | null | undefined) {
  if (!c || !materialId) return null;
  for (const sala of c.salas) {
    const material = sala.materiais.find((m) => m.id === materialId);
    if (material) return { sala, material };
  }
  return null;
}

/** Id do vídeo num link do YouTube (watch?v=, youtu.be/, shorts/, embed/). */
export function idDoYoutube(url: string | null) {
  const m = (url ?? "").match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([\w-]{6,})/);
  return m ? m[1] : null;
}

export type PaginaPdf = { titulo: string; paragrafos: string[] };

/** O texto do PDF de teste do zip (`site/clube-teste.pdf`), página a página, literal. */
export const PDF_ENSAIOS = {
  titulo: "Ensaios sobre a atenção",
  subtitulo: "Edição de estudo — PDF de teste do protótipo do Clube. Texto original.",
  paginas: [
    {
      titulo: "I — O que a pressa levou",
      paragrafos: [
        "Ler devagar já foi o jeito normal de ler. Antes do relógio de bolso, o tempo do leitor era o tempo do texto: a página durava o que precisasse durar. A pressa moderna não inventou a distração — inventou a culpa de estar distraído, que é pior, porque transforma cada pausa em fracasso.",
        "Este ensaio parte de uma suspeita simples: a atenção não é um recurso que se gasta, é um hábito que se cultiva. E hábitos, ao contrário de recursos, crescem com o uso.",
      ],
    },
    {
      titulo: "II — A sala e a janela",
      paragrafos: [
        "Todo leitor conhece as duas forças. A sala é o texto: fechada, exigente, com as suas próprias regras. A janela é o mundo: aberta, barulhenta, sempre mais fácil. A leitura profunda não é vencer a janela — é fazer da sala um lugar onde vale a pena ficar.",
        "Os monges copistas sabiam disso. A cela pequena, a luz baixa, o texto copiado à mão: tudo conspirava para que a única coisa interessante do cômodo fosse a página. Nós fizemos o contrário — enchemos o cômodo de coisas interessantes e culpamos a página por perder.",
        "A primeira regra prática, portanto, não é sobre o texto. É sobre o cômodo.",
      ],
    },
    {
      titulo: "III — Ler com os outros",
      paragrafos: [
        "Há um mito do leitor solitário: o gênio na torre, o livro e mais ninguém. A história diz outra coisa. A leitura nasceu pública — em voz alta, em grupo, comentada. Agostinho se espantou ao ver Ambrósio lendo em silêncio; era raro o bastante para merecer registro.",
        "O grupo não dilui a leitura. Ele a cobra, no melhor sentido: saber que alguém vai perguntar o que você achou do capítulo três muda a qualidade da nossa presença no capítulo três. Não por medo — por antecipação da conversa.",
      ],
    },
    {
      titulo: "IV — A margem",
      paragrafos: [
        "O leitor que anota lê duas vezes: uma com os olhos, outra com a mão. A margem do livro é o primeiro caderno de todo estudioso, e as marginálias de leitores ilustres valem bibliotecas — não pelo que o autor escreveu, mas pelo que o leitor respondeu.",
        "Anotar é responder. Um livro sem margem é um monólogo; com margem, vira correspondência. E quando a margem é compartilhada — quando a sua nota encontra a minha na mesma página — a correspondência vira mesa de estudo.",
        "É essa a aposta deste ensaio: que a margem compartilhada é a forma mais antiga e mais nova de ler junto.",
      ],
    },
    {
      titulo: "V — O ritmo dos outros",
      paragrafos: [
        "Ler em grupo tem um perigo conhecido: o ritmo alheio. Um vai depressa, outro devagar, e a comparação envenena o que era prazer. A solução não é esconder o ritmo — é despi-lo de julgamento. Saber onde cada um está deve informar a conversa, nunca pautá-la.",
        "Um grupo maduro trata o ritmo como trata o clima: informação útil, responsabilidade de ninguém.",
      ],
    },
    {
      titulo: "VI — Perguntar sem concluir",
      paragrafos: [
        "A boa conversa de estudo termina sem vencedor. Isso não é falha: é o formato. Uma pergunta bem feita vale mais aberta do que respondida, porque continua trabalhando em quem a leu muito depois da conversa acabar.",
        "Os gregos tinham um nome para a conversa que busca vencer: erística. E outro para a que busca entender: dialética. A margem compartilhada é território da segunda. Quem chega com placar, chega ao lugar errado.",
      ],
    },
    {
      titulo: "VII — O tempo longo",
      paragrafos: [
        "Uma conversa sobre um livro não precisa acabar quando o livro acaba. As melhores não acabam: ficam abertas, como as anotações na margem ficam no papel, à espera do próximo leitor. Quem empresta um livro anotado empresta duas obras.",
        "Há fóruns na internet que guardam conversas de dez anos sobre um único romance — e quem chega hoje lê tudo, com as datas, como quem chega a uma casa onde a mesa nunca foi tirada.",
      ],
    },
    {
      titulo: "VIII — Começar pequeno",
      paragrafos: [
        "Quatro pessoas bastam. Talvez sejam o número ideal: poucas o bastante para que cada silêncio tenha nome, muitas o bastante para que ninguém carregue a conversa sozinho.",
        "Escolham um texto que ninguém domine. Combinem pouco: sem prazo, sem meta, sem lista de exercícios. Só o texto, a margem e o hábito de voltar.",
        "O resto, a conversa ensina.",
      ],
    },
  ] satisfies PaginaPdf[],
};

/* ---------- Onde cada um está (da página) ---------- */

/** Quanto do material a pessoa já leu ou viu, de 0 a 100; null quando o Charlie não sabe medir. */
export function pct(m: Material, pessoa: string): number | null {
  const total = m.tipo === "pdf" ? m.paginas : m.duracao;
  if (!total || !m.progresso) return null;
  return Math.round((Math.min(total, m.progresso[pessoa] ?? 0) / total) * 100);
}

/** "Ficou para trás" (regra nossa): 30 pontos ou mais abaixo da mediana do grupo naquele material. */
export const MARGEM_ATRASO = 30;
export function atrasados(c: Clube, m: Material): string[] {
  const vals = c.membros.map((x) => ({ id: x.id, v: pct(m, x.id) })).filter((x): x is { id: string; v: number } => x.v !== null);
  if (vals.length < 2) return [];
  const ord = vals.map((x) => x.v).sort((a, b) => a - b);
  const meio = Math.floor(ord.length / 2);
  const mediana = ord.length % 2 ? ord[meio] : (ord[meio - 1] + ord[meio]) / 2;
  return vals.filter((x) => x.v <= mediana - MARGEM_ATRASO).map((x) => x.id);
}

/** Onde a pessoa está no material ("p. 5 de 8", "1:00 de 4:00", "terminou"). */
export function posicao(m: Material, pessoa: string) {
  const v = m.progresso?.[pessoa] ?? 0;
  if (m.tipo === "pdf" && m.paginas) return v >= m.paginas ? "terminou" : v ? `p. ${v} de ${m.paginas}` : "não começou";
  if (m.duracao) {
    const r = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
    return v >= m.duracao ? "terminou" : v ? `${r(v)} de ${r(m.duracao)}` : "não começou";
  }
  return null;
}

/** Os materiais que o Charlie sabe medir, no clube. */
export const medidos = (c: Clube) => c.salas.flatMap((s) => s.materiais.map((m) => ({ sala: s, m }))).filter(({ m }) => m.progresso && (m.paginas || m.duracao));

/* ---------- Cores e destaques (da página) ---------- */

/** Monta um destaque de exemplo achando o trecho no parágrafo (as notas dos exemplos são texto proposto). */
function marcar(id: string, pessoa: string, pagina: number, paragrafo: number, trecho: string, nota?: string): Destaque {
  const ini = PDF_ENSAIOS.paginas[pagina].paragrafos[paragrafo].indexOf(trecho);
  if (ini < 0) throw new Error(`trecho não achado: ${trecho}`);
  return { id, pessoa, pagina, paragrafo, ini, fim: ini + trecho.length, nota };
}

/* ---------- Cronograma (da página) ---------- */

/** O "hoje" da demonstração, fixo para as datas de exemplo não mudarem de sentido (nem de servidor para navegador). */
export const HOJE = "2026-10-13";
const MESES = ["jan.", "fev.", "mar.", "abr.", "mai.", "jun.", "jul.", "ago.", "set.", "out.", "nov.", "dez."];
const dm = (d: string) => ({ dia: Number(d.slice(8, 10)), mes: Number(d.slice(5, 7)) - 1 });
/** "6 – 19 out.", "20 out. – 2 nov." */
export function periodo(inicio: string, fim: string) {
  const a = dm(inicio);
  const b = dm(fim);
  return a.mes === b.mes ? `${a.dia} – ${b.dia} ${MESES[b.mes]}` : `${a.dia} ${MESES[a.mes]} – ${b.dia} ${MESES[b.mes]}`;
}
export const dataCurta = (d: string) => `${dm(d).dia} ${MESES[dm(d).mes]}`;
const SEMANA = ["dom.", "seg.", "ter.", "qua.", "qui.", "sex.", "sáb."];
/** "qui., 15 out." (o dia da semana sai da data, sem fuso). */
export const dataComSemana = (d: string) => `${SEMANA[new Date(`${d}T12:00:00Z`).getUTCDay()]}, ${dataCurta(d)}`;
export const fase = (e: EtapaCronograma): "concluida" | "agora" | "proxima" => (e.fim < HOJE ? "concluida" : e.inicio <= HOJE ? "agora" : "proxima");
/** A etapa de agora ou, sem ela, a próxima. */
export const etapaAtual = (c: Clube) => {
  const l = [...(c.cronograma ?? [])].sort((a, b) => a.inicio.localeCompare(b.inicio));
  return l.find((e) => fase(e) === "agora") ?? l.find((e) => fase(e) === "proxima") ?? null;
};
