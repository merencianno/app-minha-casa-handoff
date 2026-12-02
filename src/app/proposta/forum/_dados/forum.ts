// Mock do Fórum (ex-Ágora) para as telas da proposta (T-017).
//
// Extraído do pacote de demonstração do CTO (charlie/fake/motor/fixtures.js, fixtures-perfil.js,
// dados.js e dados-fixture.js). Todo o conteúdo é FICTÍCIO, escrito para a demonstração.
// Onde o mock dizia "Ágora" já está "Fórum" (decisão do dono, log §22).
// Tempo é sempre em MINUTOS ATRÁS; a formatação está em modulos/forum/briefing/modelo-do-codigo.md §5.
// Só tipos e constantes: nada de componente aqui.

/* ------------------------------------------------------------------ tipos */

export type AreaSlug =
  | "estudos-e-aprendizado"
  | "negocios-e-empreendedorismo"
  | "marketing-digital-e-vendas"
  | "investimentos-e-financas"
  | "desenvolvimento-pessoal"
  | "casamento-familia-e-filhos"
  | "livros-e-estudo-livre"
  | "ia-e-tecnologia"
  | "off-topic";

export type Genero = "f" | "m" | null;

export interface CorDeArea {
  /** texto e rótulos (contraste em fundo claro) */
  tinta: string;
  /** ponto, faixa e realce; a "lavagem" do código é esta cor a 10% */
  viva: string;
}

export interface AreaDoForum {
  id: string;
  slug: AreaSlug;
  ordem: number;
  nome: string;
  descricao: string;
  cor: CorDeArea;
}

export interface DiscussaoDoForum {
  id: string;
  areaSlug: AreaSlug;
  abertaPorId: string;
  titulo: string;
  descricao: string;
  criadaMin: number;
  /** "Discussões salvas" (estrela) */
  favorita: boolean;
}

export interface AutorDoForum {
  id: string;
  nome: string;
  /** @ global do app; Marina tem o @ escolhido, os outros seguem a regra do código (nome sem acento, espaço vira ponto) */
  arroba: string;
  genero: Genero;
  bio?: string;
  /** "no Fórum há …" */
  naPracaDesdeMin: number;
  /** escolheu aparecer online */
  presencaVisivel: boolean;
  /** quase só lê */
  leitor?: boolean;
}

export interface ImagemDoForum {
  id: string;
  largura: number;
  altura: number;
  alt: string;
  src?: string;
}

export interface OpcaoDeEnquete {
  id: string;
  texto: string;
  votos: number;
}

export type MidiaDoPost =
  | { tipo: "imagem"; imagens: [ImagemDoForum] }
  | { tipo: "album"; imagens: ImagemDoForum[] }
  | {
      tipo: "video";
      capa: ImagemDoForum;
      duracaoSeg: number;
      dominio: string;
      temLegenda: boolean;
      titulo: string;
      /** vídeo por link externo (não YouTube): o play abre em nova aba */
      url?: string;
    }
  /** vídeo do YouTube (colado no corpo ou em "Usar link de vídeo"): toca no cartão (D-060 do original) */
  | { tipo: "youtube"; id: string; inicio?: number; titulo?: string; capa?: string }
  | {
      tipo: "enquete";
      opcoes: OpcaoDeEnquete[];
      /** a imagem que vai junto da enquete (o Ícaro: "Enquete e imagem no mesmo post, somados") */
      imagens?: ImagemDoForum[];
      /** negativo = encerrada */
      encerraEmMin: number;
      meuVotoId: string | null;
    }
  | {
      tipo: "link";
      url: string;
      dominio: string;
      titulo: string;
      descricao: string;
      imagem: ImagemDoForum | null;
      /** link para um estudo do Charlie (selo "No Charlie") */
      nativo: boolean;
      charlie: { areaSlug: AreaSlug; autorId: string; tempoLeituraMin: number } | null;
    }
  /** GIF (T-040, §333, a ênfase do Figma): animado, em loop, com o selo "GIF" */
  | { tipo: "gif"; gifId: string }
  /** aula do Início citada no post (tipo novo: não existe no código; ponte Fórum → Início) */
  | {
      tipo: "aula";
      aulaId: string;
      serie: string;
      /** título da aula: slot até haver o catálogo do Início */
      titulo: string;
      capa: string;
    };

/** estudo do caderno do Charlie publicado no Fórum ("Publicar um estudo") */
export interface PublicacaoDeEstudo {
  id: string;
  titulo: string;
  /** "texto" = Apenas o texto · "completo" = Na íntegra (com marcações e notas) */
  escopo: "texto" | "completo";
  status: "publicada" | "privada";
  tempoLeituraMin: number;
  notas: number;
  trecho: string;
}

export interface PostDoForum {
  id: string;
  discussaoId: string;
  autorId: string;
  fixado: boolean;
  titulo: string | null;
  corpo: string;
  midia: MidiaDoPost | null;
  publicacao: PublicacaoDeEstudo | null;
  respostasFechadas: boolean;
  apoios: number;
  /** total de respostas do post no mock original (nem todas estão em RESPOSTAS) */
  respostas: number;
  apoiado: boolean;
  salvo: boolean;
  criadoMin: number;
  /** "Editado" na meta, ao lado do tempo (o Ícaro, R5) */
  editado?: boolean;
}

export interface RespostaDoForum {
  id: string;
  postId: string;
  /** null = resposta direta ao post; árvore de até 4 níveis */
  paiId: string | null;
  autorId: string;
  minutos: number;
  apoios: number;
  corpo: string;
  /** "Ocultado pela moderação" (o ramo filho continua vivo) */
  oculta?: boolean;
  /** o GIF da resposta (T-040, §333) */
  gifId?: string;
}

/** Os GIFs da casa (T-040, §333): recortes curtos dos vídeos que já estão no app, em public/forum/gifs/. */
export interface GifDoForum {
  id: string;
  src: string;
  /** ilustração parada que o CSS anima em loop (o "GIF" das gravuras da direção do Fórum) */
  animada?: "zoom" | "brilho";
  alt: string;
  largura: number;
  altura: number;
}
export const GIFS: GifDoForum[] = [
  { id: "g-moedas", src: "/forum/capas/moedas.webp", alt: "Moedas antigas sobre o vermelho", largura: 837, altura: 483, animada: "brilho" },
  { id: "g-cupulas", src: "/forum/capas/cupulas.webp", alt: "As cúpulas que se abrem", largura: 838, altura: 469, animada: "zoom" },
  { id: "g-multidao", src: "/forum/capas/multidao-na-tela.webp", alt: "A multidão em volta da tela", largura: 774, altura: 414, animada: "zoom" },
  { id: "g-icaro-explicando", src: "/forum/gifs/icaro-explicando.gif", alt: "O Ícaro explicando, com os fones", largura: 220, altura: 392 },
  { id: "g-icaro-surpreso", src: "/forum/gifs/icaro-surpreso.gif", alt: "O Ícaro de sobrancelha levantada", largura: 220, altura: 392 },
  { id: "g-biblioteca", src: "/forum/gifs/biblioteca-a-noite.gif", alt: "Uma biblioteca à noite, o abajur aceso sobre a poltrona", largura: 260, altura: 146 },
  { id: "g-caderno", src: "/forum/gifs/caderno-na-mesa.gif", alt: "Um caderno aberto e uma caneta na mesa", largura: 260, altura: 146 },
];
export const gifPorId = (id?: string | null) => GIFS.find((g) => g.id === id);

export type TipoDeAviso = "resposta" | "apoio" | "mencao" | "dm" | "discussao";

export interface AvisoDoForum {
  id: string;
  tipo: TipoDeAviso;
  minutos: number;
  lido: boolean;
  deQuemId: string;
  postId?: string;
  discussaoId?: string;
  conversaId?: string;
  /** apoio: quantos apoios juntos */
  quantos?: number;
  titulo?: string;
  trecho?: string;
}

export interface MensagemDoForum {
  id: string;
  minutos: number;
  minha: boolean;
  lida: boolean;
  corpo: string;
  /** "A mensagem não foi enviada." + "Tentar de novo" */
  falhou?: boolean;
  anexo?: { tipo: "arquivo"; nome: string; tamanho: string };
}

export interface ConversaDoForum {
  id: string;
  outroId: string;
  /** pedido de conversa: fica em "Pendentes" até Aceitar / Recusar / Bloquear */
  pendente?: boolean;
  mensagens: MensagemDoForum[];
}

export interface PresencaNoForum {
  autorId: string;
  /** onde está ("em <área> agora"); null = na praça */
  ondeSlug: AreaSlug | null;
  inativoMin: number;
}

export interface EstudoNoPerfil {
  id: string;
  areaSlug: AreaSlug;
  titulo: string;
  chamada: string;
  escopo: "texto" | "completo";
  tempoLeituraMin: number;
  atualizadoMin: number;
  capa: ImagemDoForum | null;
}

export interface PerfilDoForum {
  autorId: string;
  contribuicao: { posts: number; respostas: number; apoios: number };
  /** "Editar minha casa" */
  casa: {
    capaTamanho: "caixa" | "media" | "faixa";
    capa: ImagemDoForum | null;
    elementos: "claro" | "escuro";
    fundo: { tipo: "malha" | "diagonal" | "halo"; cores: string[] };
    layoutDosEstudos: "timeline" | "revista" | "colunas";
  };
  estudos: EstudoNoPerfil[];
}

export type OrdemDoFeed = "emAlta" | "recentes";

/* ------------------------------------------------------------- produto */

export const EU_ID = "u-marina";

export const ORDENS: { id: OrdemDoFeed; rotulo: string; frase: string }[] = [
  {
    id: "emAlta",
    rotulo: "Em alta",
    frase:
      "Apoios e respostas sobem o post — uma resposta vale três apoios — e a idade desce; um dia parado pesa dez vezes menos.",
  },
  {
    id: "recentes",
    rotulo: "Recentes",
    frase: "Do mais novo para o mais antigo, sem nenhum outro peso.",
  },
];
export const ORDEM_PADRAO_PRACA: OrdemDoFeed = "emAlta";
export const ORDEM_PADRAO_DISCUSSAO: OrdemDoFeed = "recentes";

export const ORDENS_DE_RESPOSTA = [
  {
    id: "melhores",
    rotulo: "Melhores",
    frase:
      "Os ramos mais apoiados e mais respondidos primeiro. Dentro de cada ramo, a ordem é cronológica.",
  },
  {
    id: "recentes",
    rotulo: "Recentes",
    frase: "Os ramos mais novos primeiro. Dentro de cada ramo, a ordem é cronológica.",
  },
] as const;

/** Em alta: log10(max(apoios + 3 × respostas, 1)) − minutosDeIdade / 1500 (maior primeiro). */
export const PESO_DA_RESPOSTA = 3;
export const MINUTOS_POR_DEZ_VEZES = 1500;

export const LIMITES = {
  postsPorPagina: 12,
  tituloDoPost: 140,
  corpoDoPost: 5000,
  /** o contador de caracteres aparece a partir daqui */
  corpoContadorDesde: 4500,
  fotosPorPost: 5,
  fotoMB: 12,
  videosPorPost: 1,
  videoMB: 200,
  opcoesDeEnquete: { min: 2, max: 6 },
  /** enquete nova encerra em 3 dias */
  enqueteDuracaoMin: 4320,
  /** texto curto (sem título nem mídia) sai em corpo grande */
  textoCurto: 90,
  mensagem: 4000,
  buscaMinLetras: 2,
  buscaMaxResultados: 20,
  bio: 140,
  motivoDaDenuncia: 140,
  tituloDaPublicacao: 200,
  chamadaDaPublicacao: 170,
  /** teto de rostos em "Quem está online" */
  presencaVisivel: 12,
  minutosParaAusente: 15,
} as const;

export const TIPOS_DE_MIDIA = {
  imagem: ["image/png", "image/jpeg", "image/webp", "image/gif", "image/avif"],
  video: ["video/mp4", "video/webm", "video/quicktime"],
} as const;

/** Manifesto e regras (#forum/regras), já com "Fórum" no lugar de "Ágora". */
export const MANIFESTO = {
  sobretitulo: "O Fórum",
  titulo: "Manifesto e regras",
  abertura:
    "O Fórum é o lugar de estudo em comum do Charlie. Ele existe porque estudar sozinho é mais lento do que precisa ser: a dúvida que trava uma pessoa por três dias costuma ser a dúvida que outra resolveu na semana passada.",
  regras: [
    {
      titulo: "Identidade real, sempre",
      texto:
        "Nome do cadastro e avatar de iniciais, em todo lugar. Zero pseudônimo, zero anonimato. Quem assina o que escreve escreve melhor — e responde melhor.",
    },
    {
      titulo: "Não existe voto negativo",
      texto:
        "A única reação é Apoiar. Discordar se escreve: o custo maior é intencional. Ninguém aqui vê um número negativo ao lado do próprio nome.",
    },
    {
      titulo: "Pergunta sem resposta é falha da casa",
      texto:
        '"Sem resposta" é uma das quatro ordenações do feed, na mesma altura das outras, para que a pergunta ignorada seja fácil de achar e difícil de esquecer. Perguntar aqui não rebaixa ninguém.',
    },
    {
      titulo: "Dez prateleiras, discussões sem fim",
      texto:
        "As macro-áreas são fixas e curadas — elas não crescem sozinhas e não ficam vazias. As discussões, essas sim, qualquer pessoa abre. É a estrutura que deixa o Fórum grande sem virar labirinto.",
    },
    {
      titulo: "Presença é sinal de vida, não vigilância",
      texto:
        "Aparecer no Fórum é opcional e desligado por padrão. Quem liga mostra que está por perto — nunca o que está lendo.",
    },
  ],
  resumo:
    "Identidade real, sempre. Discordar se escreve — não existe voto negativo. Pergunta sem resposta é falha da casa, não de quem perguntou.",
  voltar: "Voltar para o Fórum",
} as const;

/* ------------------------------------------------------------------ áreas */

export const AREAS: AreaDoForum[] = [
  { id: "a-estudos", slug: "estudos-e-aprendizado", ordem: 1, nome: "Estudos e aprendizado",
    descricao: "Como cada um lê, marca, resume e não esquece duas semanas depois.",
    cor: { tinta: "#1F63C8", viva: "#3B82F6" } },
  { id: "a-negocios", slug: "negocios-e-empreendedorismo", ordem: 2, nome: "Negócios e empreendedorismo",
    descricao: "Decisões de quem toca empresa, equipe ou o próprio negócio.",
    cor: { tinta: "#B33A25", viva: "#EF4444" } },
  { id: "a-marketing", slug: "marketing-digital-e-vendas", ordem: 3, nome: "Marketing, digital e vendas",
    descricao: "O que foi testado de verdade, com número e com o que deu errado.",
    cor: { tinta: "#B3226E", viva: "#EC4899" } },
  { id: "a-investimentos", slug: "investimentos-e-financas", ordem: 4, nome: "Investimentos e finanças",
    descricao: "Estudo de mercado sem palpite de tribuna e sem promessa de retorno.",
    cor: { tinta: "#5E7314", viva: "#84CC16" } },
  { id: "a-desenvolvimento", slug: "desenvolvimento-pessoal", ordem: 5, nome: "Desenvolvimento pessoal",
    descricao: "Hábito, foco e disciplina — o que aguentou uma terça ruim.",
    cor: { tinta: "#17795E", viva: "#2FBD97" } },
  { id: "a-familia", slug: "casamento-familia-e-filhos", ordem: 6, nome: "Casamento, família e filhos",
    descricao: "Estudar com casa cheia, e o que a casa cheia ensina de volta.",
    cor: { tinta: "#8A6300", viva: "#E0A100" } },
  { id: "a-livros", slug: "livros-e-estudo-livre", ordem: 7, nome: "Livros/literatura e estudo livre",
    descricao: "O que você está lendo, o que travou e o que valeu a pena terminar.",
    cor: { tinta: "#7A5636", viva: "#B08050" } },
  { id: "a-ia", slug: "ia-e-tecnologia", ordem: 8, nome: "I.A e tecnologia",
    descricao: "Usar a máquina para pensar melhor, não para pensar menos.",
    cor: { tinta: "#0E7490", viva: "#06B6D4" } },
  { id: "a-offtopic", slug: "off-topic", ordem: 9, nome: "OFF Topic: lobby livre",
    descricao: "O que não cabe nas outras oito. Inclusive os recados da casa.",
    cor: { tinta: "#4B5563", viva: "#6B7280" } },
];

/** área sem cor cadastrada */
export const COR_PADRAO: CorDeArea = { tinta: "#1B8A6B", viva: "#2FBD97" };

/* -------------------------------------------------------------- discussões */

export const DISCUSSOES: DiscussaoDoForum[] = [
  { id: "d-revisao", areaSlug: "estudos-e-aprendizado", abertaPorId: "u-helo",
    titulo: "Revisão espaçada na prática",
    descricao: "Calendário, cartões e o que fazer quando a revisão atrasa uma semana inteira.",
    criadaMin: 9000, favorita: true },
  { id: "d-resumo", areaSlug: "estudos-e-aprendizado", abertaPorId: "u-helo",
    titulo: "Resumir sem copiar",
    descricao: "Fechar o livro e escrever com as próprias palavras. E o que quebra em cada etapa.",
    criadaMin: 8200, favorita: false },
  { id: "d-preco", areaSlug: "negocios-e-empreendedorismo", abertaPorId: "u-davi",
    titulo: "Precificação sem achismo",
    descricao: "Custo, margem e a conta que a gente faz tarde demais.",
    criadaMin: 6800, favorita: true },
  { id: "d-filhos", areaSlug: "casamento-familia-e-filhos", abertaPorId: "u-patricia",
    titulo: "Estudar com os filhos por perto",
    descricao: "Horário, espaço e o dia em que o filho senta do lado e pede um caderno também.",
    criadaMin: 5800, favorita: false },
  { id: "d-ia-estudo", areaSlug: "ia-e-tecnologia", abertaPorId: "u-bernardo",
    titulo: "IA como parceira de estudo",
    descricao: "Pedir contra-argumento em vez de resumo. O que funciona e o que vira muleta.",
    criadaMin: 6400, favorita: true },
  { id: "d-prompts", areaSlug: "ia-e-tecnologia", abertaPorId: "u-bernardo",
    titulo: "Perguntas que rendem respostas boas",
    descricao: "Como perguntar para a máquina (e para gente) sem receber só o óbvio.",
    criadaMin: 2200, favorita: false },
  /* T-040 (§333): as abas de assunto populadas, uma ou duas discussões em cada macro-área */
  { id: "d-anuncio", areaSlug: "marketing-digital-e-vendas", abertaPorId: "u-renata",
    titulo: "Primeiro anúncio sem queimar dinheiro",
    descricao: "Público, orçamento de teste e o que olhar antes de aumentar a verba.",
    criadaMin: 4100, favorita: false },
  { id: "d-copy", areaSlug: "marketing-digital-e-vendas", abertaPorId: "u-luisa",
    titulo: "Escrever para vender sem parecer vendedor",
    descricao: "Exemplos reais de texto de loja, de direct e de vitrine.",
    criadaMin: 2600, favorita: false },
  { id: "d-reserva", areaSlug: "investimentos-e-financas", abertaPorId: EU_ID,
    titulo: "Reserva de emergência, do zero",
    descricao: "Quanto, onde guardar e quando é hora de mexer.",
    criadaMin: 5200, favorita: true },
  { id: "d-dividas", areaSlug: "investimentos-e-financas", abertaPorId: "u-caio",
    titulo: "Sair das dívidas antes de investir",
    descricao: "A ordem de quitar, a conversa com o banco e o cartão que fica na gaveta.",
    criadaMin: 3000, favorita: false },
  { id: "d-rotina", areaSlug: "desenvolvimento-pessoal", abertaPorId: "u-patricia",
    titulo: "Rotina de manhã que não depende de força de vontade",
    descricao: "Acordar, ler dez páginas e não abrir o celular antes das oito.",
    criadaMin: 4700, favorita: false },
  { id: "d-clube-livro", areaSlug: "livros-e-estudo-livre", abertaPorId: "u-sofia",
    titulo: "O livro do mês",
    descricao: "Um livro por mês, lido junto, com uma pergunta por capítulo.",
    criadaMin: 3900, favorita: true },
  { id: "d-recados", areaSlug: "off-topic", abertaPorId: "u-equipe",
    titulo: "Recados da casa",
    descricao: "Novidades, regras de convivência e boas-vindas.",
    criadaMin: 10000, favorita: false },
  { id: "d-cafe", areaSlug: "off-topic", abertaPorId: "u-sofia",
    titulo: "Café e conversa fiada",
    descricao: "O que não é estudo, mas faz bem: música, série, receita, desabafo.",
    criadaMin: 3500, favorita: false },
  // sem post nenhum: estado vazio de discussão
  { id: "d-sugestoes", areaSlug: "off-topic", abertaPorId: "u-fabio",
    titulo: "Sugestões para o Fórum",
    descricao: "Sentiu falta de algo? Escreva aqui, com calma.",
    criadaMin: 600, favorita: false },
];

/* ----------------------------------------------------------------- pessoas */

export const AUTORES: AutorDoForum[] = [
  { id: EU_ID, nome: "Marina Souza", arroba: "marinasouza", genero: "f",
    bio: "Mãe de dois, estudante de economia à noite. Escrevo o que aprendi em linguagem de gente.",
    naPracaDesdeMin: 262800, presencaVisivel: true },
  { id: "u-davi", nome: "Davi Albuquerque", arroba: "davi.albuquerque", genero: "m",
    bio: "Toco uma padaria-escola com onze pessoas. Estudo gestão pelos meus próprios erros.",
    naPracaDesdeMin: 175200, presencaVisivel: true },
  { id: "u-helo", nome: "Heloísa Camargo", arroba: "heloisa.camargo", genero: "f",
    bio: "Professora de matemática. Gosto de método de estudo que sobrevive a uma semana ruim.",
    naPracaDesdeMin: 131400, presencaVisivel: true },
  { id: "u-bernardo", nome: "Bernardo Lacerda", arroba: "bernardo.lacerda", genero: null,
    bio: "Desenvolvedor. Uso IA para discordar de mim mesmo, não para pensar menos.",
    naPracaDesdeMin: 43800, presencaVisivel: true },
  { id: "u-luisa", nome: "Luísa Ferraz", arroba: "luisa.ferraz", genero: "f",
    bio: "Contadora. Estudo mercado financeiro sem palpite e sem pressa nenhuma.",
    naPracaDesdeMin: 87600, presencaVisivel: true },
  { id: "u-patricia", nome: "Patrícia Nogueira", arroba: "patricia.nogueira", genero: "f",
    bio: "Casada há quinze anos, três filhos e uma mesa de jantar que vira escritório às nove da noite.",
    naPracaDesdeMin: 120000, presencaVisivel: true },
  { id: "u-caio", nome: "Caio Medeiros", arroba: "caio.medeiros", genero: "m",
    bio: "Leio um livro por semana e esqueço dois terços. Montei um jeito de lembrar.",
    naPracaDesdeMin: 98000, presencaVisivel: true },
  { id: "u-renata", nome: "Renata Vasques", arroba: "renata.vasques", genero: "f",
    bio: "Terapeuta ocupacional. Hábito, rotina e o que sobrevive a uma terça-feira ruim.",
    naPracaDesdeMin: 65000, presencaVisivel: false },
  { id: "u-equipe", nome: "Equipe do Fórum", arroba: "equipe.do.forum", genero: null,
    bio: "Recados da casa e boas-vindas a quem chegou agora.",
    naPracaDesdeMin: 525600, presencaVisivel: true },
  { id: "u-sofia", nome: "Sofia Marques", arroba: "sofia.marques", genero: "f", leitor: true,
    bio: "Estudo de madrugada, quando a casa dorme.",
    naPracaDesdeMin: 96000, presencaVisivel: true },
  { id: "u-fabio", nome: "Fábio Dantas", arroba: "fabio.dantas", genero: "m", leitor: true,
    bio: "Voltei a estudar aos quarenta e três. Conto isso sem cerimônia.",
    naPracaDesdeMin: 52000, presencaVisivel: true },
  { id: "u-nelson", nome: "Nelson Couto", arroba: "nelson.couto", genero: "m", leitor: true,
    bio: "Aposentado, voltei a estudar por prazer. Acompanho as discussões de livros.",
    naPracaDesdeMin: 189000, presencaVisivel: true },
  { id: "u-yasmin", nome: "Yasmin Torres", arroba: "yasmin.torres", genero: "f", leitor: true,
    bio: "Caderno de capa verde, caneta preta e muita curiosidade.",
    naPracaDesdeMin: 38000, presencaVisivel: true },
];

export const PRESENCA: PresencaNoForum[] = [
  { autorId: EU_ID, ondeSlug: null, inativoMin: 0 },
  { autorId: "u-davi", ondeSlug: "negocios-e-empreendedorismo", inativoMin: 4 },
  { autorId: "u-helo", ondeSlug: "estudos-e-aprendizado", inativoMin: 1 },
  { autorId: "u-patricia", ondeSlug: "casamento-familia-e-filhos", inativoMin: 0 },
  { autorId: "u-equipe", ondeSlug: null, inativoMin: 2 },
  { autorId: "u-sofia", ondeSlug: null, inativoMin: 0 },
  { autorId: "u-bernardo", ondeSlug: "ia-e-tecnologia", inativoMin: 21 },
  { autorId: "u-caio", ondeSlug: "livros-e-estudo-livre", inativoMin: 9 },
  { autorId: "u-nelson", ondeSlug: "livros-e-estudo-livre", inativoMin: 33 },
];
/** o contador do mock mostrava "Quem está online · 14" */
export const ONLINE_TOTAL = 14;

/* ------------------------------------------------------------------- posts */

export const POSTS: PostDoForum[] = [
  { id: "p01", discussaoId: "d-recados", autorId: "u-equipe", fixado: true,
    titulo: "Bem-vinda, bem-vindo: o Fórum é um lugar para estudar junto",
    corpo:
      "Quem estuda sozinho costuma dizer a mesma frase: não tenho com quem falar sobre isso. O Fórum existe para " +
      "isso e para mais nada. Aqui você publica um estudo do seu caderno, pergunta o que não entendeu e responde " +
      "quem sabe um pouco menos que você. Três combinados: use o seu nome, escreva como se fosse para um colega " +
      "e não transforme isto numa vitrine. As nove áreas estão abertas; se a sua dúvida não couber em nenhuma, ela " +
      "cabe no lobby.",
    midia: null, publicacao: null, respostasFechadas: false,
    apoios: 318, respostas: 7, apoiado: false, salvo: false, criadoMin: 4300 },
  { id: "p23", discussaoId: "d-ia-estudo", autorId: "u-bernardo", fixado: false,
    titulo: "Parei de pedir resumo e comecei a pedir objeção",
    corpo:
      "Depois de ler um capítulo, eu escrevo a minha tese em três linhas e peço à IA que ataque cada uma. Peço três " +
      "objeções, na ordem da mais forte para a mais fraca. A primeira quase sempre é a que eu estava evitando. " +
      "O que muda é que o trabalho continua sendo meu: eu respondo à objeção por escrito, à mão, antes de abrir " +
      "a resposta dela. Quando pulo esse passo, não aprendo nada — só fico com a sensação de que aprendi.",
    midia: null, publicacao: null, respostasFechadas: false,
    apoios: 312, respostas: 6, apoiado: false, salvo: false, criadoMin: 420 },
  { id: "p05", discussaoId: "d-resumo", autorId: "u-helo", fixado: false,
    titulo: "Como eu resumo um capítulo denso: o método das três passadas",
    corpo:
      "Primeira passada: leio inteiro, sem caneta, aceitando não entender uns trinta por cento. Segunda: volto e " +
      "marco no máximo cinco trechos — o limite é a regra, e é ele que faz a marcação significar alguma coisa. " +
      "Terceira: fecho o livro e escrevo o resumo sem olhar. O que eu não consigo escrever sem olhar é exatamente " +
      "o que eu não entendi, e é para lá que eu volto. Levo quarenta minutos num capítulo de vinte páginas e não " +
      "esqueço em duas semanas, que era o meu problema — antes eu lia no modo automático, virando página sem nada entrar.",
    midia: null, publicacao: null, respostasFechadas: false,
    apoios: 276, respostas: 4, apoiado: true, salvo: false, criadoMin: 480 },
  { id: "p02", discussaoId: "d-revisao", autorId: "u-helo", fixado: false,
    titulo: "O calendário de revisão que eu uso há dois anos",
    corpo:
      "Publiquei o estudo inteiro, com os intervalos de revisão e as três vezes em que o calendário quebrou. " +
      "O que sustenta é a regra de nunca acumular mais de dez cartões atrasados: acima disso eu descarto, e sem culpa.",
    midia: null,
    publicacao: {
      id: "pub-calendario", titulo: "O calendário de revisão: intervalos, atrasos e o limite de dez cartões",
      escopo: "texto", status: "publicada", tempoLeituraMin: 7, notas: 0,
      trecho:
        "A revisão espaçada falha por acúmulo, não por esquecimento. Quando o atraso passa de dez cartões, a fila vira " +
        "uma dívida e eu paro de abrir o aplicativo. A regra que me salvou foi simples: acima de dez, descarto os mais antigos.",
    },
    respostasFechadas: false, apoios: 144, respostas: 0, apoiado: false, salvo: true, criadoMin: 610 },
  { id: "p03", discussaoId: "d-revisao", autorId: EU_ID, fixado: false,
    titulo: "Meu quadro de revisões da semana",
    corpo:
      "Imprimi um quadro simples: sete colunas, três faixas de horário e um risco por revisão feita. " +
      "É feio e funciona melhor que qualquer aplicativo que já testei.",
    midia: { tipo: "imagem", imagens: [
      { id: "mid-p03-1", largura: 792, altura: 514, alt: "Papéis de estudo espalhados sobre a mesa, numa gravura colorida", src: "/forum/capas/documentos-na-mesa.webp" },
    ] },
    publicacao: null, respostasFechadas: false,
    apoios: 87, respostas: 0, apoiado: true, salvo: false, criadoMin: 420 },
  { id: "p04", discussaoId: "d-revisao", autorId: "u-davi", fixado: false,
    titulo: "Em que momento do dia você revisa?",
    corpo: "Eu tentei de manhã e de noite e não consigo decidir. Quero ver o que funciona para quem tem rotina bagunçada.",
    midia: { tipo: "enquete", opcoes: [
      { id: "o-04-a", texto: "De manhã, antes de qualquer outra coisa", votos: 64 },
      { id: "o-04-b", texto: "No intervalo do almoço", votos: 38 },
      { id: "o-04-c", texto: "À noite, depois de tudo", votos: 91 },
      { id: "o-04-d", texto: "Em qualquer brecha, sem horário fixo", votos: 52 },
    ], imagens: [
      { id: "mid-p04-1", largura: 1672, altura: 941, alt: "Mesa de estudos com caderno aberto, imagem ilustrativa da enquete", src: "/charlie/proposta/imagem/01-mesa-caderno-16x9-v1-codex.webp" },
    ], encerraEmMin: 2880, meuVotoId: null },
    publicacao: null, respostasFechadas: false,
    apoios: 29, respostas: 1, apoiado: false, salvo: false, criadoMin: 240 },
  { id: "p06", discussaoId: "d-resumo", autorId: "u-bernardo", fixado: false,
    titulo: null,
    corpo:
      "Encontrei este artigo sobre revisão espaçada e memória de trabalho. Está em inglês; trouxe a prévia para " +
      "a conversa porque quero testar o intervalo entre as minhas revisões. A capa abaixo é ilustrativa.",
    midia: { tipo: "link", url: "https://www.learningscientists.org/blog/2023/11/16", dominio: "learningscientists.org",
      titulo: "Spaced Practice and Working Memory",
      descricao: "Artigo de Megan Sumeracki sobre revisão espaçada, memória de trabalho e prática de recuperação.",
      imagem: { id: "mid-p06-og", largura: 838, altura: 466, alt: "A pasta de papel, capa ilustrativa para o artigo externo", src: "/forum/capas/pasta-e-moedas.webp" },
      nativo: false, charlie: null },
    publicacao: null, respostasFechadas: false,
    apoios: 58, respostas: 0, apoiado: false, salvo: true, criadoMin: 330 },
  { id: "p25", discussaoId: "d-cafe", autorId: EU_ID, fixado: false, titulo: null,
    corpo: "Alguém mais estuda de fone no sofá? Rendo mais e não sei se é isolamento ou placebo.",
    midia: null, publicacao: null, respostasFechadas: false,
    apoios: 92, respostas: 2, apoiado: false, salvo: false, criadoMin: 90 },
  // ponte Fórum → Início: post que cita uma aula (conteúdo de exemplo; título da aula é slot)
  { id: "p30", discussaoId: "d-resumo", autorId: "u-caio", fixado: false, titulo: null,
    corpo: "Revi esta aula ontem com o caderno aberto e saí com três perguntas. Alguém mais anotou o trecho do meio?",
    midia: { tipo: "aula", aulaId: "pensando-alto-exemplo", serie: "Pensando Alto",
      titulo: "Título da aula (slot)", capa: "/id/atual/t-pensando-alto.webp" },
    publicacao: null, respostasFechadas: false,
    apoios: 41, respostas: 0, apoiado: false, salvo: false, criadoMin: 150 },
  // Outros formatos do compositor original, com material de demonstração identificado no texto.
  { id: "p31", discussaoId: "d-resumo", autorId: "u-helo", fixado: false,
    titulo: "Vídeo: lembrar antes de reler",
    corpo: "Este vídeo público da Learning Scientists mostra prática de recuperação. É um exemplo de link do YouTube incorporado ao post; podemos discutir a técnica depois de assistir.",
    midia: { tipo: "youtube", id: "jfREWvtd_DM", titulo: "Retrieval Practice: A video for Students — The Learning Scientists",
      capa: "/forum/videos/retrieval-practice.jpg" },
    publicacao: null, respostasFechadas: false,
    apoios: 35, respostas: 0, apoiado: false, salvo: false, criadoMin: 170 },
  { id: "p32", discussaoId: "d-resumo", autorId: "u-caio", fixado: false,
    titulo: "Trecho de aula em vídeo",
    corpo: "Vídeo de exemplo do catálogo da casa. Queria mostrar como a prévia de um vídeo enviado aparece no feed.",
    midia: { tipo: "video", capa: { id: "mid-p32", largura: 640, altura: 360,
      alt: "Capa ilustrativa da aula em vídeo", src: "/casa/proposta/inicio/capas/34.webp" },
      duracaoSeg: 20, dominio: "Minha Casa", temLegenda: false, titulo: "Prévia de aula (exemplo)",
      url: "/casa/proposta/inicio/previas/34.mp4" },
    publicacao: null, respostasFechadas: false,
    apoios: 23, respostas: 0, apoiado: false, salvo: false, criadoMin: 190 },
  { id: "p33", discussaoId: "d-cafe", autorId: "u-sofia", fixado: false,
    titulo: "O mural da minha mesa de estudos",
    corpo: "Quatro gravuras que imprimi para a parede em cima da mesa. Qual delas vocês colocariam na de vocês?",
    midia: { tipo: "album", imagens: [
      { id: "mid-p33-1", largura: 825, altura: 446, alt: "Os sábios em volta do computador", src: "/forum/capas/sabios-no-computador.webp" },
      { id: "mid-p33-2", largura: 826, altura: 476, alt: "A mão que escreve, sobre o vermelho", src: "/forum/capas/mao-que-escreve.webp" },
      { id: "mid-p33-3", largura: 807, altura: 448, alt: "Gravura azul de uma roda de pessoas", src: "/forum/capas/roda-azul.webp" },
      { id: "mid-p33-4", largura: 819, altura: 454, alt: "As mãos e o xadrez, em azul", src: "/forum/capas/maos-e-xadrez.webp" },
    ] },
    publicacao: null, respostasFechadas: false,
    apoios: 56, respostas: 0, apoiado: false, salvo: false, criadoMin: 215 },
  { id: "p34", discussaoId: "d-revisao", autorId: "u-helo", fixado: false,
    titulo: "O estudo completo está no Charlie",
    corpo: "Quem pediu o calendário com o texto inteiro pode abrir por aqui. Esta prévia mostra um link de estudo da própria casa.",
    midia: { tipo: "link", url: "/proposta/charlie/estudo/pub-calendario", dominio: "Minha Casa",
      titulo: "O calendário de revisão: intervalos, atrasos e o limite de dez cartões",
      descricao: "Estudo publicado no Charlie · 7 min de leitura",
      imagem: { id: "mid-p34", largura: 1672, altura: 941, alt: "Caderno aberto, imagem ilustrativa do estudo no Charlie", src: "/charlie/proposta/imagem/01-mesa-caderno-16x9-v1-codex.webp" },
      nativo: true, charlie: { areaSlug: "estudos-e-aprendizado", autorId: "u-helo", tempoLeituraMin: 7 } },
    publicacao: null, respostasFechadas: false,
    apoios: 44, respostas: 0, apoiado: false, salvo: false, criadoMin: 245 },
  /* T-040 (§333): um post em cada aba de assunto que estava vazia, e os GIFs */
  { id: "p40", discussaoId: "d-anuncio", autorId: "u-renata", fixado: false,
    titulo: "Gastei R$ 50 de teste e aprendi mais que em um mês de curso",
    corpo: "Três públicos, R$ 15 cada, cinco dias. O que mais vendeu foi o público que eu achava pequeno demais. Agora só aumento a verba no que já provou que vende.",
    midia: { tipo: "enquete", opcoes: [
      { id: "o40-1", texto: "Começo pelo público amplo", votos: 18 },
      { id: "o40-2", texto: "Começo por quem já me segue", votos: 41 },
      { id: "o40-3", texto: "Ainda não anunciei", votos: 27 },
    ], encerraEmMin: 2880, meuVotoId: null },
    publicacao: null, respostasFechadas: false,
    apoios: 64, respostas: 2, apoiado: false, salvo: false, criadoMin: 240 },
  { id: "p41", discussaoId: "d-reserva", autorId: "u-caio", fixado: false,
    titulo: "Quando a reserva fechou seis meses",
    corpo: "Dois anos guardando 10% do salário, sem pular um mês. Hoje a reserva paga seis meses de casa. Não é muito dinheiro; é muito sossego.",
    midia: { tipo: "gif", gifId: "g-moedas" },
    publicacao: null, respostasFechadas: false,
    apoios: 128, respostas: 3, apoiado: false, salvo: false, criadoMin: 320 },
  { id: "p42", discussaoId: "d-rotina", autorId: "u-patricia", fixado: false,
    titulo: "Dez páginas antes do celular",
    corpo: "Trinta dias seguidos. O livro mais grosso que eu tinha na estante já está na metade.",
    midia: { tipo: "imagem", imagens: [
      { id: "mid-p42", largura: 851, altura: 455, alt: "A mão que quase aperta o botão vermelho", src: "/forum/capas/botao-vermelho.webp" },
    ] },
    publicacao: null, respostasFechadas: false,
    apoios: 87, respostas: 1, apoiado: false, salvo: false, criadoMin: 410 },
  { id: "p43", discussaoId: "d-clube-livro", autorId: "u-sofia", fixado: false,
    titulo: "Outubro: começamos amanhã",
    corpo: "Quem vier, lê o capítulo 1 até domingo e traz uma pergunta. A minha: o que você faria diferente se soubesse que ninguém ia ver?",
    midia: { tipo: "gif", gifId: "g-biblioteca" },
    publicacao: null, respostasFechadas: false,
    apoios: 52, respostas: 2, apoiado: false, salvo: false, criadoMin: 520 },
  { id: "p44", discussaoId: "d-dividas", autorId: "u-luisa", fixado: false,
    titulo: null,
    corpo: "Quitei o último boleto do cartão hoje. Dois anos. Vim aqui só pra contar.",
    midia: null, publicacao: null, respostasFechadas: false,
    apoios: 211, respostas: 2, apoiado: false, salvo: false, criadoMin: 60 },
];

/* --------------------------------------------------------------- respostas */

const r = (
  id: string, postId: string, paiId: string | null, autorId: string,
  minutos: number, apoios: number, corpo: string, oculta?: boolean,
): RespostaDoForum => ({ id, postId, paiId, autorId, minutos, apoios, corpo, ...(oculta ? { oculta } : {}) });

export const RESPOSTAS: RespostaDoForum[] = [
  // p01: árvore de 4 níveis, com uma resposta ocultada pela moderação e filho vivo
  r("r01", "p01", null, EU_ID, 3900, 22, "Assino faz um ano e esta é a primeira vez que vou mostrar um caderno meu para alguém. Um pouco de vergonha, sinceramente."),
  r("r02", "p01", "r01", "u-helo", 3600, 14, "Vergonha é o preço de a coisa funcionar. Publiquei o meu ontem cheio de erro de digitação e ninguém morreu: dois colegas apontaram um erro de fato que eu carregava havia meses."),
  r("r03", "p01", "r02", "u-equipe", 3500, 41, "É exatamente isso. Caderno bonito é caderno parado. Publiquem o que vocês estudaram de verdade, não o que ficou apresentável."),
  r("r04", "p01", "r03", EU_ID, 3400, 8, "Combinado. Publico o primeiro hoje à noite, com as margens sujas do jeito que estão."),
  r("r05", "p01", null, "u-davi", 900, 9, "Pedido: dá para deixar claro nas nove áreas o que é dúvida de quem está começando e o que é discussão avançada? Não quero atrapalhar ninguém."),
  r("r06", "p01", "r05", "u-yasmin", 700, 0, "", true),
  r("r07", "p01", "r06", "u-bernardo", 35, 3, "Concordo com a parte final, mas acho que o lobby já resolve isso sem regra nova. Quem tem dúvida de iniciante joga lá e alguém puxa para a área certa."),
  // p23
  r("r70", "p23", null, "u-helo", 400, 71, "Pedir objeção em vez de resumo é a mudança mais útil que adotei este ano. A primeira objeção quase sempre é a que eu estava evitando — e dói."),
  r("r71", "p23", "r70", "u-bernardo", 380, 22, "E o passo de responder à mão antes de abrir a resposta da máquina é o que segura o método. Pulou esse passo, virou muleta."),
  r("r72", "p23", "r71", EU_ID, 360, 13, "Vou testar esta semana com um capítulo de macroeconomia. Em qual ordem você pede as três objeções?"),
  r("r73", "p23", "r72", "u-bernardo", 340, 9, "Da mais forte para a mais fraca. Se a mais forte me derruba, nem preciso das outras duas."),
  r("r74", "p23", null, "u-luisa", 300, 16, "Cuidado com um detalhe: a IA discorda com muita eloquência mesmo quando está errada. Eu sempre confiro a objeção numa fonte antes de aceitar que ela me derrubou."),
  r("r75", "p23", "r74", "u-bernardo", 280, 19, "Ponto importante. A objeção é um convite a pensar, não um veredito. Eu confiro tudo que mexe com número."),
  // p05
  r("r16", "p05", null, EU_ID, 460, 63, "O limite de cinco marcações é o pulo do gato e quase ninguém fala dele. Sem limite eu marco meio capítulo e a marcação deixa de significar coisa alguma — vira um segundo texto tão longo quanto o primeiro."),
  r("r17", "p05", "r16", "u-helo", 440, 18, "É o único número arbitrário do método e é o mais importante. Cinco não tem nada de mágico: qualquer teto pequeno serve, desde que doa escolher."),
  r("r20", "p05", null, "u-bernardo", 380, 27, "Fiz a terceira passada de olho fechado ontem e descobri que eu não sabia explicar o conceito central. Nem um pouco. Voltei para a página trinta e passei mais uma hora lá."),
  r("r23", "p05", null, "u-fabio", 90, 4, "Dúvida de iniciante: a segunda passada é depois de quanto tempo? No mesmo dia ou no dia seguinte?"),
  // p25
  r("r77", "p25", null, "u-sofia", 85, 9, "De fone, sim! E só funciona se o fone estiver sem música. Com música eu leio a mesma linha três vezes."),
  r("r78", "p25", "r77", EU_ID, 70, 4, "Eu também! Acho que o fone é o sinal para a casa de que estou ocupada."),
  // p04
  r("r15", "p04", null, EU_ID, 200, 18, "Votei em 'à noite', mas só porque é o único horário em que ninguém me interrompe. Com a casa em silêncio eu renderia mais cedo."),
  // T-040 (§333): respostas com GIF
  { ...r("r90", "p44", null, "u-caio", 50, 31, "Isso merece GIF."), gifId: "g-icaro-surpreso" },
  r("r91", "p44", "r90", "u-luisa", 45, 8, "Hahaha. Obrigada, Caio."),
  { ...r("r92", "p41", null, "u-helo", 300, 12, "Sossego é a palavra certa."), gifId: "g-icaro-explicando" },
  r("r93", "p40", null, "u-davi", 200, 6, "Comecei por quem já me segue. Vendeu pouco, mas vendeu."),
  r("r94", "p43", null, "u-fabio", 500, 4, "Tô dentro. A minha pergunta: o que você deixou de ler por vergonha?"),
];

/* ------------------------------------------------------------------ avisos */

export const AVISOS: AvisoDoForum[] = [
  { id: "av-5", tipo: "dm", minutos: 45, lido: false, deQuemId: "u-helo", conversaId: "c-helo",
    trecho: "Publica na discussão da revisão espaçada. Sério." },
  { id: "av-1", tipo: "resposta", minutos: 85, lido: false, deQuemId: "u-sofia", postId: "p25",
    trecho: "De fone, sim! E só funciona se o fone estiver sem música. Com música eu leio a mesma linha três vezes…" },
  { id: "av-4", tipo: "mencao", minutos: 100, lido: false, deQuemId: "u-patricia",
    trecho: "…e a @Marina Souza foi a primeira a me dizer que funcionava em casa cheia." },
  { id: "av-3", tipo: "apoio", minutos: 120, lido: false, deQuemId: "u-patricia", postId: "p03", quantos: 12,
    titulo: "Meu quadro de revisões da semana" },
  { id: "av-2", tipo: "resposta", minutos: 280, lido: false, deQuemId: "u-bernardo", postId: "p23",
    trecho: "Ponto importante. A objeção é um convite a pensar, não um veredito. Eu confiro tudo que mexe com número…" },
  { id: "av-7", tipo: "discussao", minutos: 320, lido: true, deQuemId: "u-equipe", discussaoId: "d-recados",
    titulo: "Recados da casa", trecho: "Publicou os combinados de convivência em OFF Topic: lobby livre." },
  { id: "av-6", tipo: "resposta", minutos: 400, lido: true, deQuemId: "u-caio",
    trecho: "Eu faço o mesmo e acrescentei uma coluna: 'o que eu pensei na hora'…" },
  { id: "av-8", tipo: "discussao", minutos: 600, lido: true, deQuemId: "u-fabio", discussaoId: "d-sugestoes",
    titulo: "Sugestões para o Fórum", trecho: "Abriu uma discussão nova em OFF Topic: lobby livre." },
  { id: "av-9", tipo: "apoio", minutos: 900, lido: true, deQuemId: "u-renata", quantos: 5,
    titulo: "Anotar só o que errei dobrou o que eu aprendo por hora." },
];

/** "Fulano <verbo>" no aviso, literal do código */
export const VERBO_DO_AVISO: Record<TipoDeAviso, string> = {
  resposta: "respondeu você",
  mencao: "citou você",
  apoio: "apoiou o que você escreveu",
  discussao: "abriu uma discussão",
  dm: "mandou uma mensagem",
};

/* --------------------------------------------------------------- conversas */

export const CONVERSAS: ConversaDoForum[] = [
  { id: "c-davi", outroId: "u-davi", mensagens: [
    { id: "m-d1", minutos: 600, minha: true, lida: true, corpo: "Davi, vi o seu post sobre o preço do pão de queijo. Tem uma planilha de margem que eu posso te mandar?" },
    { id: "m-d2", minutos: 540, minha: false, lida: true, corpo: "Manda sim. Hoje faço tudo no caderno e já estou cansado." },
    { id: "m-d3", minutos: 90, minha: false, lida: false, corpo: "Recebi. Entendi metade e voltei para a sua nota de margem; aí fechou." },
    { id: "m-d4", minutos: 60, minha: true, lida: true, corpo: "Aquela nota levou três releituras para ficar de pé. Fico feliz que tenha servido." },
    { id: "m-d5", minutos: 2, minha: true, lida: false, corpo: "Se quiser eu te mando também a versão com as perdas de dezembro." },
  ] },
  { id: "c-helo", outroId: "u-helo", mensagens: [
    { id: "m-h1", minutos: 2880, minha: true, lida: true, corpo: "Heloísa, li o seu método das três passadas e adaptei para leitura técnica. Posso te mandar o que mudou?" },
    { id: "m-h2", minutos: 2700, minha: false, lida: true, corpo: "Manda. Fico curiosa para saber o que quebra quando o texto tem fórmula." },
    { id: "m-h3", minutos: 200, minha: true, lida: true, corpo: "Segue o plano, com as fórmulas à parte.",
      anexo: { tipo: "arquivo", nome: "plano-de-estudos-semana.pdf", tamanho: "1,4 MB" } },
    { id: "m-h4", minutos: 180, minha: true, lida: true, corpo: "Enfim: é isso. Desculpa o textão." },
    { id: "m-h5", minutos: 50, minha: false, lida: false, corpo: "Isso é melhor que o original, sem exagero." },
    { id: "m-h6", minutos: 45, minha: false, lida: false, corpo: "Publica na discussão da revisão espaçada. Sério." },
  ] },
  // pedido de conversa (aba Pendentes)
  { id: "c-pend-nelson", outroId: "u-nelson", pendente: true, mensagens: [
    { id: "m-pn1", minutos: 200, minha: false, lida: false, corpo: "Marina, aqui é o Nelson. Acompanho a discussão de livros desde o primeiro capítulo, sempre calado." },
    { id: "m-pn2", minutos: 170, minha: false, lida: false, corpo: "Dei aula durante trinta e um anos, e a sua leitura da disciplina do tempo é melhor que a que eu dava." },
    { id: "m-pn3", minutos: 140, minha: false, lida: false, corpo: "Se um dia você quiser, tenho uma caixa de apostilas datilografadas dos anos oitenta que talvez sirvam. Sem pressa nenhuma." },
  ] },
  { id: "c-pend-fabio", outroId: "u-fabio", pendente: true, mensagens: [
    { id: "m-pf1", minutos: 45, minha: false, lida: false, corpo: "Marina, desculpa escrever assim do nada. Li o seu post do caderno de erros e foi a primeira vez que aquilo fez sentido para mim." },
    { id: "m-pf2", minutos: 18, minha: false, lida: false, corpo: "A pergunta é boba: você anota o erro na hora ou só depois?" },
  ] },
];

/* ----------------------------------------------------------------- perfis */

export const PERFIS: PerfilDoForum[] = [
  { autorId: EU_ID,
    contribuicao: { posts: 4, respostas: 11, apoios: 571 },
    casa: { capaTamanho: "media",
      capa: { id: "cap-marina", largura: 2400, altura: 1200, alt: "Mesa de madeira com cadernos abertos e uma xícara de café", src: "/charlie/proposta/imagem/01-mesa-caderno-16x9-v1-codex.webp" },
      elementos: "claro", fundo: { tipo: "malha", cores: ["#2f5d8a", "#3ba38c"] }, layoutDosEstudos: "revista" },
    estudos: [
      { id: "doc-juros", areaSlug: "investimentos-e-financas", titulo: "Juros compostos: o que a calculadora não mostra",
        chamada: "A fórmula é simples, a intuição é péssima. Três contas refeitas no caderno e o lado da dívida.",
        escopo: "texto", tempoLeituraMin: 2, atualizadoMin: 900, capa: { id: "ec-juros", largura: 1672, altura: 941, alt: "Uma bola de neve no pé de uma escada", src: "/charlie/proposta/capas/c12-escada-bola-de-neve.webp" } },
      { id: "doc-criancas", areaSlug: "casamento-familia-e-filhos", titulo: "Estudar com criança por perto: o horário é combinado, não sagrado",
        chamada: "O que funcionou (e o que não funcionou) em casa com dois filhos pequenos e uma mesa de cozinha.",
        escopo: "completo", tempoLeituraMin: 1, atualizadoMin: 1440, capa: { id: "ec-criancas", largura: 1672, altura: 941, alt: "Mesa de cozinha com caderno aberto e potes", src: "/charlie/proposta/capas/c11-financas-em-familia-v2.webp" } },
      { id: "doc-reserva", areaSlug: "investimentos-e-financas", titulo: "Reserva de emergência: quanto, onde e quando mexer",
        chamada: "Três critérios para guardar: liquidez, segurança e só depois rentabilidade. A meta da primeira etapa é um mês.",
        escopo: "texto", tempoLeituraMin: 1, atualizadoMin: 4320, capa: { id: "ec-reserva", largura: 1672, altura: 941, alt: "Três envelopes sobre a mesa", src: "/charlie/proposta/capas/c05-tres-envelopes-v2.webp" } },
    ] },
  { autorId: "u-davi",
    contribuicao: { posts: 3, respostas: 8, apoios: 467 },
    casa: { capaTamanho: "faixa",
      capa: { id: "cap-davi", largura: 2000, altura: 1400, alt: "Uma balança com um pão e espigas de trigo", src: "/charlie/proposta/capas/c03-balanca-do-pao-v2.webp" },
      elementos: "escuro", fundo: { tipo: "halo", cores: ["#7a4b2a", "#c2633a"] }, layoutDosEstudos: "timeline" },
    estudos: [
      { id: "doc-davi-preco", areaSlug: "negocios-e-empreendedorismo", titulo: "A planilha de margem que mudou o meu cardápio",
        chamada: "Cinco colunas, uma tarde de trabalho e dois itens que saíram do cardápio.",
        escopo: "completo", tempoLeituraMin: 1, atualizadoMin: 600, capa: { id: "ec-davi-preco", largura: 1672, altura: 941, alt: "Uma régua de objetos sob a luz", src: "/charlie/proposta/capas/c14-regua-do-dinheiro.webp" } },
      { id: "doc-davi-vaga", areaSlug: "negocios-e-empreendedorismo", titulo: "O trigésimo dia: como escrevo uma vaga",
        chamada: "Antes de abrir uma vaga, escrevo o que a pessoa precisa saber fazer no trigésimo dia. Se eu não consigo escrever, a vaga ainda não existe. Já descartei duas vagas assim — e economizei dois salários de treinamento mal feito.",
        escopo: "texto", tempoLeituraMin: 1, atualizadoMin: 2800, capa: { id: "ec-davi-vaga", largura: 1672, altura: 941, alt: "Um fichário sob um foco de luz", src: "/charlie/proposta/capas/c13-fichario-no-palco.webp" } },
    ] },
  /* T-040: o perfil de outra pessoa com estante cheia, para a navegação da apresentação (exemplo) */
  { autorId: "u-bernardo",
    contribuicao: { posts: 2, respostas: 5, apoios: 370 },
    casa: { capaTamanho: "media",
      capa: { id: "cap-bernardo", largura: 1672, altura: 941, alt: "Biblioteca à noite com uma poltrona e um abajur aceso", src: "/charlie/proposta/imagem/03-biblioteca-noite-16x9-v1-codex.webp" },
      elementos: "escuro", fundo: { tipo: "malha", cores: ["#1f2a44", "#3a5a8c"] }, layoutDosEstudos: "revista" },
    estudos: [
      { id: "doc-bernardo-objecao", areaSlug: "ia-e-tecnologia", titulo: "Pedir objeção em vez de resumo",
        chamada: "Três perguntas que faço à máquina depois de ler, da mais forte para a mais fraca, e o passo que não pulo: responder à mão antes.",
        escopo: "completo", tempoLeituraMin: 3, atualizadoMin: 380, capa: { id: "ec-bernardo-objecao", largura: 1672, altura: 941, alt: "Uma prensa antiga sobre uma pilha de papel", src: "/charlie/proposta/capas/c11-prensa-do-resumo.webp" } },
      { id: "doc-bernardo-rascunho", areaSlug: "estudos-e-aprendizado", titulo: "O rascunho que eu jogava fora",
        chamada: "Guardar o primeiro rascunho da resposta mostrou onde eu errava sempre do mesmo jeito.",
        escopo: "texto", tempoLeituraMin: 2, atualizadoMin: 2900, capa: { id: "ec-bernardo-rascunho", largura: 1672, altura: 941, alt: "Uma bola de papel amassado de onde brota uma planta", src: "/charlie/proposta/capas/c10-rascunho-que-brota.webp" } },
    ] },
  { autorId: "u-helo",
    contribuicao: { posts: 2, respostas: 11, apoios: 618 },
    casa: { capaTamanho: "caixa", capa: null, elementos: "claro",
      fundo: { tipo: "malha", cores: ["#3f5c46"] }, layoutDosEstudos: "timeline" },
    estudos: [] },
];
