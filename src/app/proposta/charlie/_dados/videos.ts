// Biblioteca de vídeos do Charlie (proposta T-011). Dados FICTÍCIOS do pacote de demonstração do produto
// (AMC-design-plataformas/charlie, as "listas de exemplo" do código da biblioteca de vídeos), sem mudar os textos.
// Cores das anotações pela mesma regra do produto. Miniaturas: as da primeira lista recortadas dos prints
// (public/charlie/proposta/videos/he-*); as outras vêm do YouTube (i.ytimg.com), como no produto, com a capa
// de papel quando não carregam. Os dois estudos em vídeo da biblioteca (c12, c13) entram também.

import type { Cor } from "./biblioteca";

export type NotaVideo = { id: string; t: number; texto: string; cor: Cor };
export type VideoEstudo = {
  id: string;
  titulo: string;
  canal: string;
  yt: string | null;
  duracao: number;
  thumb: string | null;
  /** o vídeo saiu do YouTube: usar o recorte local */
  capaLocal?: boolean;
  notas: NotaVideo[];
  /** comentários sob o vídeo (título, cor e corpo em HTML com os carimbos colados) */
  comentarios?: ComentarioVideo[];
  transcricao?: { t: number; fim: number; texto: string }[];
};
/** Comentário do caderno de vídeo, no modelo do zip: o minuto vem dos carimbos colados no corpo (span.vidmark[data-t]). */
export type ComentarioVideo = { id: string; titulo: string; cor: Cor; html: string };
/** capa da lista (lote G, item 12): imagem e o ponto de enquadramento em % (object-position), como no zip */
export type CapaLista = { url: string; x: number; y: number };
export type ListaVideos = { id: string; titulo: string; desc: string; cor: string; videos: string[]; capa?: CapaLista | null };

export const LISTAS_VIDEO: ListaVideos[] = [
 {
  "id": "vl0",
  "titulo": "História econômica do mundo",
  "desc": "A Revolução Industrial, a Grande Divergência e o que faz um país enriquecer.",
  "cor": "#fbbf24",
  "videos": [
   "vv0_0",
   "vv0_1",
   "vv0_2",
   "vv0_3",
   "vv0_4"
  ]
 },
 {
  "id": "vl1",
  "titulo": "Filosofia clássica, do começo",
  "desc": "Platão, Aristóteles e os estoicos lidos devagar, sem manual de autoajuda.",
  "cor": "#a78bfa",
  "videos": [
   "vv1_0",
   "vv1_1",
   "vv1_2",
   "vv1_3",
   "vv1_4"
  ]
 },
 {
  "id": "vl2",
  "titulo": "Copywriting e persuasão",
  "desc": "Os clássicos da propaganda direta: teste, prova e a frase que carrega o peso.",
  "cor": "#fb7185",
  "videos": [
   "vv2_0",
   "vv2_1",
   "vv2_2",
   "vv2_3",
   "vv2_4"
  ]
 },
 {
  "id": "vl3",
  "titulo": "Mercados e investimento",
  "desc": "Valor, margem de segurança e a paciência que o mercado cobra de quem tem pressa.",
  "cor": "#34d399",
  "videos": [
   "vv3_0",
   "vv3_1",
   "vv3_2",
   "vv3_3",
   "vv3_4"
  ]
 },
 {
  "id": "vl4",
  "titulo": "Jiu-jitsu como estratégia",
  "desc": "Distância, pegada e hierarquia de ameaças: a luta lida como problema de decisão.",
  "cor": "#60a5fa",
  "videos": [
   "vv4_0",
   "vv4_1",
   "vv4_2",
   "vv4_3",
   "vv4_4"
  ]
 }
];

export const VIDEOS: VideoEstudo[] = [
 {
  "id": "vv0_0",
  "titulo": "Revolução Industrial: resumo para vestibular",
  "canal": "Descomplica",
  "yt": "Y1S7_OD9Viw",
  "duracao": 600,
  "thumb": "/charlie/proposta/videos/he-1.jpg",
  "notas": [
   {
    "id": "vn0_0_0",
    "t": 90,
    "texto": "A pergunta que interessa não é por que a máquina existiu, mas por que valia a pena pagar por ela ali.",
    "cor": "amarelo" as Cor
   },
   {
    "id": "vn0_0_1",
    "t": 270,
    "texto": "Salário alto e carvão barato como preço relativo. Se vale, a invenção é resposta, não causa.",
    "cor": "laranja" as Cor
   },
   {
    "id": "vn0_0_2",
    "t": 430,
    "texto": "Ficou solto: por que a Holanda, com salário parecido, não seguiu. Conferir em Mokyr.",
    "cor": "verde" as Cor
   }
  ]
 },
 {
  "id": "vv0_1",
  "titulo": "Beyond the “Great Divergence” Debate — Kenneth Pomeranz",
  "canal": "CAPI, University of Victoria",
  "yt": "1oKdWko6K0s",
  "duracao": 5400,
  "thumb": "/charlie/proposta/videos/he-2.jpg",
  "capaLocal": true,
  "notas": [
   {
    "id": "vn0_1_0",
    "t": 810,
    "texto": "Pomeranz compara regiões, não impérios. Yangzi contra Inglaterra muda o tamanho do enigma.",
    "cor": "laranja" as Cor
   },
   {
    "id": "vn0_1_1",
    "t": 2430,
    "texto": "Carvão e colônias como acaso geográfico. Elegante demais — onde entra a instituição?",
    "cor": "verde" as Cor
   }
  ]
 },
 {
  "id": "vv0_2",
  "titulo": "Formação econômica do Brasil, parte 1 — Celso Furtado",
  "canal": "Leonardo Leite",
  "yt": "yethtGevjsI",
  "duracao": 2400,
  "thumb": "/charlie/proposta/videos/he-3.jpg",
  "notas": [
   {
    "id": "vn0_2_0",
    "t": 360,
    "texto": "A colônia como empresa mercantil: o açúcar organiza o território antes do mercado.",
    "cor": "verde" as Cor
   },
   {
    "id": "vn0_2_1",
    "t": 1080,
    "texto": "Estagnação não é falta de crescimento, é crescimento sem transformação. Guardar a distinção.",
    "cor": "azul" as Cor
   }
  ]
 },
 {
  "id": "vv0_3",
  "titulo": "O sistema de Bretton Woods",
  "canal": "Marco Batalha",
  "yt": "f38LDyeto34",
  "duracao": 900,
  "thumb": "/charlie/proposta/videos/he-4.jpg",
  "notas": [
   {
    "id": "vn0_3_0",
    "t": 135,
    "texto": "Triffin já dizia em 1960 o que 1971 confirmou: moeda nacional como reserva se contradiz.",
    "cor": "azul" as Cor
   },
   {
    "id": "vn0_3_1",
    "t": 405,
    "texto": "Nixon fecha a janela num domingo à noite. O provisório durou meio século.",
    "cor": "rosa" as Cor
   }
  ]
 },
 {
  "id": "vv0_4",
  "titulo": "Aula 14 — A hiperinflação alemã de 1923",
  "canal": "Alcides Goularti Filho",
  "yt": "Us9qRymXg3w",
  "duracao": 1500,
  "thumb": "/charlie/proposta/videos/he-5.jpg",
  "notas": []
 },
 {
  "id": "vv1_0",
  "titulo": "O mito da caverna",
  "canal": "Brasil Escola",
  "yt": "NR7DkeQ6MUo",
  "duracao": 420,
  "thumb": null,
  "notas": [
   {
    "id": "vn1_0_0",
    "t": 63,
    "texto": "A saída dói. O desconforto físico da luz não é adorno: conhecer não é confortável.",
    "cor": "laranja" as Cor
   },
   {
    "id": "vn1_0_1",
    "t": 189,
    "texto": "Quem volta para a caverna é morto. Filosofia e política já nascem em conflito aqui.",
    "cor": "verde" as Cor
   }
  ]
 },
 {
  "id": "vv1_1",
  "titulo": "Aristóteles — Ética a Nicômaco, parte 1: virtude e justiça",
  "canal": "Escola de Filosofia",
  "yt": "RMVO6ATjmoY",
  "duracao": 1800,
  "thumb": null,
  "notas": [
   {
    "id": "vn1_1_0",
    "t": 270,
    "texto": "Virtude é disposição adquirida, não intenção. A repetição vem antes do caráter.",
    "cor": "verde" as Cor
   },
   {
    "id": "vn1_1_1",
    "t": 810,
    "texto": "O meio-termo não é média aritmética: depende de quem age. Isso derruba a leitura morna.",
    "cor": "azul" as Cor
   },
   {
    "id": "vn1_1_2",
    "t": 1300,
    "texto": "Phronesis como faculdade de julgar o caso. Aproximar do juízo prudencial em Tomás.",
    "cor": "rosa" as Cor
   }
  ]
 },
 {
  "id": "vv1_2",
  "titulo": "Epicteto: a arte de viver melhor (Manual de Epicteto)",
  "canal": "Matheus Benites",
  "yt": "-GO1o-DcE18",
  "duracao": 1200,
  "thumb": null,
  "notas": [
   {
    "id": "vn1_2_0",
    "t": 180,
    "texto": "A dicotomia não consola: ela reduz o território do eu ao mínimo defensável.",
    "cor": "azul" as Cor
   }
  ]
 },
 {
  "id": "vv1_3",
  "titulo": "O tempo em Santo Agostinho",
  "canal": "Brasil Escola",
  "yt": "05PFwN5l-_w",
  "duracao": 480,
  "thumb": null,
  "notas": [
   {
    "id": "vn1_3_0",
    "t": 72,
    "texto": "Se o passado não é e o futuro não é, o tempo mede a alma medindo a si mesma.",
    "cor": "rosa" as Cor
   },
   {
    "id": "vn1_3_1",
    "t": 216,
    "texto": "A distentio animi. Vale contrastar com a duração de Bergson mais adiante.",
    "cor": "roxo" as Cor
   }
  ]
 },
 {
  "id": "vv1_4",
  "titulo": "Blaise Pascal: Pensamentos",
  "canal": "Matheus Benites",
  "yt": "lzTclDosE1I",
  "duracao": 1200,
  "thumb": null,
  "notas": [
   {
    "id": "vn1_4_0",
    "t": 180,
    "texto": "A aposta é retórica dirigida ao libertino, não prova. Ler antes o fragmento do divertissement.",
    "cor": "roxo" as Cor
   },
   {
    "id": "vn1_4_1",
    "t": 540,
    "texto": "Ele quer que o interlocutor se incomode consigo mesmo. Persuasão, não silogismo.",
    "cor": "amarelo" as Cor
   }
  ]
 },
 {
  "id": "vv2_0",
  "titulo": "Scientific Advertising — resumo comentado (Hopkins, 1923)",
  "canal": "Copy Classics",
  "yt": "XOBvPyDZlPU",
  "duracao": 1500,
  "thumb": null,
  "notas": [
   {
    "id": "vn2_0_0",
    "t": 225,
    "texto": "Hopkins mede porque não confia no próprio gosto. A humildade dele é método, não modéstia.",
    "cor": "verde" as Cor
   },
   {
    "id": "vn2_0_1",
    "t": 675,
    "texto": "Amostra grátis como teste de custo, não como gentileza. A oferta é o experimento.",
    "cor": "azul" as Cor
   }
  ]
 },
 {
  "id": "vv2_1",
  "titulo": "Breakthrough Advertising: resumo e anúncios de época",
  "canal": "Matous Rebrands",
  "yt": "ZYrsPZ_welw",
  "duracao": 1200,
  "thumb": null,
  "notas": [
   {
    "id": "vn2_1_0",
    "t": 180,
    "texto": "O nível de consciência decide a primeira frase. Escrever para o desconhecido é outro ofício.",
    "cor": "azul" as Cor
   },
   {
    "id": "vn2_1_1",
    "t": 540,
    "texto": "Mercado maduro pede mecanismo novo, não promessa maior. Anotar como diagnóstico.",
    "cor": "rosa" as Cor
   },
   {
    "id": "vn2_1_2",
    "t": 870,
    "texto": "Schwartz não cria desejo, canaliza o que já existe. A modéstia do copy é técnica.",
    "cor": "roxo" as Cor
   }
  ]
 },
 {
  "id": "vv2_2",
  "titulo": "The Boron Letters: o essencial sobre copywriting",
  "canal": "Drop Dead Copy",
  "yt": "Btg2vmO1L3A",
  "duracao": 900,
  "thumb": null,
  "notas": [
   {
    "id": "vn2_2_0",
    "t": 135,
    "texto": "A carta do pai preso ao filho: a disciplina física vem antes da frase. Estranho e coerente.",
    "cor": "rosa" as Cor
   }
  ]
 },
 {
  "id": "vv2_3",
  "titulo": "David Ogilvy — We Sell or Else",
  "canal": "Cosimo Errede",
  "yt": "1RCJzu8_IR4",
  "duracao": 2400,
  "thumb": null,
  "notas": [
   {
    "id": "vn2_3_0",
    "t": 360,
    "texto": "O título carrega oitenta por cento do dinheiro. Ele repete isso como quem viu a conta.",
    "cor": "roxo" as Cor
   },
   {
    "id": "vn2_3_1",
    "t": 1080,
    "texto": "Respeito pelo consumidor como restrição de escrita, não como postura moral.",
    "cor": "amarelo" as Cor
   }
  ]
 },
 {
  "id": "vv2_4",
  "titulo": "Science of Persuasion",
  "canal": "Team Cialdini",
  "yt": "cFdCzN7RYbw",
  "duracao": 660,
  "thumb": null,
  "notas": [
   {
    "id": "vn2_4_0",
    "t": 99,
    "texto": "Prova social negativa: dizer que muitos falham ensina a falhar. Erro comum em campanha pública.",
    "cor": "amarelo" as Cor
   }
  ]
 },
 {
  "id": "vv3_0",
  "titulo": "8 lições que aprendi com Benjamin Graham, o investidor inteligente",
  "canal": "Investidor Sardinha",
  "yt": "cWNqf1gifR8",
  "duracao": 900,
  "thumb": null,
  "notas": [
   {
    "id": "vn3_0_0",
    "t": 135,
    "texto": "Margem é ignorância admitida em número. Não é desconto, é reserva contra o erro próprio.",
    "cor": "azul" as Cor
   },
   {
    "id": "vn3_0_1",
    "t": 405,
    "texto": "Sr. Mercado como sócio bipolar. A metáfora vende, mas a disciplina é contábil.",
    "cor": "rosa" as Cor
   }
  ]
 },
 {
  "id": "vv3_1",
  "titulo": "Warren Buffett: discurso completo na Universidade da Flórida, 1998",
  "canal": "Buffett Bites",
  "yt": "a2qU1FKikaA",
  "duracao": 5400,
  "thumb": null,
  "notas": [
   {
    "id": "vn3_1_0",
    "t": 810,
    "texto": "Círculo de competência: o tamanho não importa, a borda importa. Frase de sobrevivência.",
    "cor": "rosa" as Cor
   },
   {
    "id": "vn3_1_1",
    "t": 2430,
    "texto": "Ele fala de negócio, não de papel. A pergunta é sempre quem cobra o pedágio.",
    "cor": "roxo" as Cor
   },
   {
    "id": "vn3_1_2",
    "t": 3900,
    "texto": "Sobre alavancagem: só quebra quem usa dinheiro dos outros. Reler isto num ano bom.",
    "cor": "amarelo" as Cor
   }
  ]
 },
 {
  "id": "vv3_2",
  "titulo": "The Outsiders — William Thorndike | Talks at Google",
  "canal": "Talks at Google",
  "yt": "D6h5bvxnBKk",
  "duracao": 3300,
  "thumb": null,
  "notas": [
   {
    "id": "vn3_2_0",
    "t": 495,
    "texto": "Alocação de capital como ofício principal do CEO. Operar bem é pré-requisito, não tese.",
    "cor": "roxo" as Cor
   },
   {
    "id": "vn3_2_1",
    "t": 1485,
    "texto": "Recompra tratada como investimento, com preço-teto declarado. Raro e testável.",
    "cor": "amarelo" as Cor
   }
  ]
 },
 {
  "id": "vv3_3",
  "titulo": "Análise de balanços, aula 1: introdução",
  "canal": "Magma Fusões e Aquisições",
  "yt": "CLWPpZRmTL4",
  "duracao": 1200,
  "thumb": null,
  "notas": [
   {
    "id": "vn3_3_0",
    "t": 180,
    "texto": "Fluxo de caixa antes do lucro. O lucro é opinião, o caixa é fato — ver se ele repete.",
    "cor": "amarelo" as Cor
   },
   {
    "id": "vn3_3_1",
    "t": 540,
    "texto": "Capital de giro crescendo mais rápido que a receita: sinal de folga fictícia.",
    "cor": "laranja" as Cor
   }
  ]
 },
 {
  "id": "vv3_4",
  "titulo": "Howard Marks: Mastering the Market Cycle",
  "canal": "Goldman Sachs",
  "yt": "hMNxBHuzl4k",
  "duracao": 1500,
  "thumb": null,
  "notas": [
   {
    "id": "vn3_4_0",
    "t": 225,
    "texto": "Não prever, medir a temperatura. O termômetro é o comportamento alheio, não o gráfico.",
    "cor": "laranja" as Cor
   },
   {
    "id": "vn3_4_1",
    "t": 675,
    "texto": "Risco é o que sobra depois que todos se sentem seguros.",
    "cor": "verde" as Cor
   }
  ]
 },
 {
  "id": "vv4_0",
  "titulo": "Saulo Ribeiro — Jiu-Jitsu Revolution 1: a guarda",
  "canal": "WorldMartialArts",
  "yt": "15tOO5R5QVo",
  "duracao": 600,
  "thumb": null,
  "notas": [
   {
    "id": "vn4_0_0",
    "t": 90,
    "texto": "A pegada decide antes do movimento. Quem segura a manga já escolheu o próximo minuto.",
    "cor": "rosa" as Cor
   },
   {
    "id": "vn4_0_1",
    "t": 270,
    "texto": "Sobreviver como currículo, não como covardia. Ordem invertida em quase toda academia.",
    "cor": "roxo" as Cor
   }
  ]
 },
 {
  "id": "vv4_1",
  "titulo": "Saulo Ribeiro — Jiu-Jitsu Revolution 1: passagem de guarda",
  "canal": "WorldMartialArts",
  "yt": "MZHOYWZTqNY",
  "duracao": 600,
  "thumb": null,
  "notas": [
   {
    "id": "vn4_1_0",
    "t": 150,
    "texto": "Pressão compra tempo, velocidade compra espaço. Nunca as duas na mesma sequência.",
    "cor": "roxo" as Cor
   }
  ]
 },
 {
  "id": "vv4_2",
  "titulo": "31 ataques da guarda fechada em 4 minutos",
  "canal": "Muito Mais Ação Jiu Jitsu",
  "yt": "kiGfYTpxNlw",
  "duracao": 240,
  "thumb": null,
  "notas": [
   {
    "id": "vn4_2_0",
    "t": 36,
    "texto": "Ameaça dupla: estrangulamento e raspagem no mesmo ângulo. Economia de intenção.",
    "cor": "amarelo" as Cor
   },
   {
    "id": "vn4_2_1",
    "t": 108,
    "texto": "A cadeia existe porque a defesa é previsível. Cada defesa abre a porta seguinte.",
    "cor": "laranja" as Cor
   }
  ]
 },
 {
  "id": "vv4_3",
  "titulo": "Aprenda 27 finalizações básicas do jiu-jítsu",
  "canal": "Manual do Jiu-Jitsu",
  "yt": "NJV0HIN5GWI",
  "duracao": 720,
  "thumb": null,
  "notas": [
   {
    "id": "vn4_3_0",
    "t": 108,
    "texto": "Ele descarta a força e fica com o ângulo. Isso é alocação de recurso escasso.",
    "cor": "laranja" as Cor
   },
   {
    "id": "vn4_3_1",
    "t": 324,
    "texto": "O faixa-azul luta para não perder. O erro é estratégico antes de ser técnico.",
    "cor": "verde" as Cor
   }
  ]
 },
 {
  "id": "vv4_4",
  "titulo": "Rickson Gracie: treino, conexão e o jiu-jitsu invisível",
  "canal": "InfernoCast",
  "yt": "tk9z1uraAY8",
  "duracao": 3600,
  "thumb": null,
  "notas": [
   {
    "id": "vn4_4_0",
    "t": 1500,
    "texto": "Ele chama de invisível o que é antecipação treinada. Vocabulário místico, prática exata.",
    "cor": "verde" as Cor
   }
  ]
 }
];

/* Estudos em vídeo da Biblioteca de pensamentos (c12, c13): notas e transcrição do pacote. */
const T = { t2: "verde", t3: "azul", t4: "amarelo", t5: "rosa", t6: "roxo" } as const;
VIDEOS.push(
  {
    id: "c12",
    titulo: "Aula gravada: juros compostos em 20 minutos",
    canal: "Estudo em vídeo",
    yt: null,
    duracao: 1260,
    thumb: "/charlie/proposta/videos/c12-escada-bola-de-neve.webp",
    notas: [
      { id: "vn-1", t: 95, cor: T.t4, texto: "A fórmula aparece aqui; refazer a conta de 1.000 a 1% ao mês." },
      { id: "vn-2", t: 410, cor: T.t2, texto: "Exemplo do cartão rotativo: a dívida quase quadruplica em um ano." },
      { id: "vn-3", t: 880, cor: T.t6, texto: "Pergunta para a próxima aula: e se a taxa mudar no meio do caminho?" },
    ],
    transcricao: [
      { t: 0, fim: 40, texto: "Bem-vindos. Hoje vamos ver juros compostos sem fórmula decorada, só com caderno e calculadora." },
      { t: 40, fim: 95, texto: "A ideia é uma só: o juro de um período passa a render juros no período seguinte." },
      { t: 95, fim: 160, texto: "Com mil reais a um por cento ao mês, em doze meses chegamos a pouco mais de mil cento e vinte e seis." },
      { t: 160, fim: 240, texto: "Parece pouco, mas o segundo ano já rende sobre esse valor, e é aí que a curva começa a subir." },
      { t: 410, fim: 500, texto: "O mesmo raciocínio vale para a dívida: no rotativo do cartão, o saldo cresce muito mais depressa." },
    ],
  },
  {
    id: "c13",
    titulo: "Palestra: aprender a aprender, em 39 minutos",
    canal: "Estudo em vídeo",
    yt: null,
    duracao: 2340,
    thumb: "/charlie/proposta/videos/c13-fichario-no-palco.webp",
    notas: [
      { id: "vn-4", t: 150, cor: T.t5, texto: "Definição de prática de recuperação: fechar o livro e escrever o que lembra." },
      { id: "vn-5", t: 1320, cor: T.t3, texto: "Alternar assuntos na mesma sessão parece pior e funciona melhor." },
    ],
    transcricao: [
      { t: 0, fim: 60, texto: "Vamos falar do que a pesquisa diz sobre estudar: o que funciona e o que só parece funcionar." },
      { t: 60, fim: 150, texto: "Reler e sublinhar dão sensação de familiaridade, mas pouco aprendizado duradouro." },
      { t: 150, fim: 260, texto: "A prática de recuperação inverte a lógica: em vez de ler de novo, tentamos lembrar sem consultar." },
    ],
  },
);

/* Comentários de exemplo no vv0_0 (TEXTO PROPOSTO: as listas de exemplo do zip não trazem comentários). Para mostrar
   o que o comentário leva: título, carimbo colado de uma anotação, link de referência e uma fotografia. Vêm fora da
   ordem do vídeo de propósito, para o cadeado ter o que reordenar. */
const marca = (t: number, cor: Cor, rotulo: string) =>
  `<span class="vidmark" data-t="${t}" data-cor="${cor}" role="button" tabindex="0" contenteditable="false">${rotulo}</span>&nbsp;`;
VIDEOS[0].comentarios = [
  {
    id: "vc0_0_0",
    titulo: "A invenção como resposta",
    cor: "laranja",
    html:
      `<p>${marca(270, "laranja", "4:30")}Salário alto e carvão barato como preço relativo. Se vale, a invenção é resposta, não causa.</p>` +
      `<p>Referência para a tese: <a href="https://pt.wikipedia.org/wiki/Revolu%C3%A7%C3%A3o_Industrial" target="_blank" rel="noreferrer">Revolução Industrial, na Wikipédia</a>.</p>` +
      `<p><img src="/charlie/proposta/capas/revolucao-industrial.jpg" alt=""></p>`,
  },
  {
    id: "vc0_0_1",
    titulo: "",
    cor: "amarelo",
    html: `<p>${marca(90, "amarelo", "1:30")}A pergunta que interessa não é por que a máquina existiu, mas por que valia a pena pagar por ela ali.</p>`,
  },
];

export const videoPorId = (id: string) => VIDEOS.find((v) => v.id === id) ?? null;
export const listaDoVideo = (id: string) => LISTAS_VIDEO.find((l) => l.videos.includes(id)) ?? null;
/** Miniaturas em ordem de tentativa: a do YouTube, como no produto (maxres só no player; mq, 16:9 sem tarja,
    no mosaico), depois o recorte local do print, depois nenhuma (capa de papel). O recorte só vence quando o
    vídeo saiu do YouTube (`capaLocal`): aí o YouTube devolve uma capa cinza com status 200. */
export function fontesDaThumb(v: Pick<VideoEstudo, "thumb" | "yt" | "capaLocal">, tamanho: "mosaico" | "cartao" | "player" = "cartao") {
  if (!v.yt || (v.capaLocal && v.thumb)) return v.thumb ? [v.thumb] : [];
  const yt = (q: string) => `https://i.ytimg.com/vi/${v.yt}/${q}.jpg`;
  const do_yt = tamanho === "player" ? [yt("maxresdefault"), yt("hqdefault")] : tamanho === "mosaico" ? [yt("mqdefault")] : [yt("hqdefault")];
  return [...do_yt, ...(v.thumb ? [v.thumb] : [])];
}
/** "3 h", "1 h 25 min", "40 min" (como o produto). */
export function duracaoLonga(seg: number) {
  const m = Math.round(seg / 60);
  const h = Math.floor(m / 60);
  const r = m % 60;
  return h ? (r ? `${h} h ${r} min` : `${h} h`) : `${m} min`;
}
/** Endereço do YouTube → id do vídeo (11 caracteres), ou null. */
export function idDoYoutube(url: string) {
  const s = url.trim();
  const m = s.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/i);
  return m ? m[1] : /^[\w-]{11}$/.test(s) ? s : null;
}
