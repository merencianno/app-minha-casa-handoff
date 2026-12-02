import { PONTES } from "../../_casca/rotas";
import { ARTES } from "./artes";
import { CONTEUDOS } from "./conteudos";
import { professoresDe, type Professor } from "./professores";
import type { Conteudo, Tipo } from "./tipos";

/* Leitura do catálogo com as regras do produto (lidas do bundle do App web no pacote do CTO):
   rótulos de contagem, "N de M concluídas", "restam N min", "Replay · gravada em", rótulo do destaque. */

export type Categoria = "todos" | "familia" | "investimentos" | "essenciais";
export const CATEGORIAS: { id: Categoria; nome: string }[] = [
  { id: "todos", nome: "Todos" },
  { id: "familia", nome: "Família" },
  { id: "investimentos", nome: "Investimentos" },
  { id: "essenciais", nome: "Essenciais" },
];
export const ehCategoria = (s: string | undefined): s is Categoria => CATEGORIAS.some((c) => c.id === s);

const BASE = "/casa/proposta/inicio";
const SERIES = new Set<Tipo>(["serie_video", "serie_audio", "sequencia"]);
const FOLHAS = new Set<Tipo>(["aula", "parte_video", "episodio_audio", "transmissao"]);

/* ---------- Índice ---------- */
type Achado = { item: Conteudo; raiz: Conteudo };
const INDICE = new Map<string, Achado>();
for (const raiz of CONTEUDOS) {
  INDICE.set(raiz.id, { item: raiz, raiz });
  for (const f of raiz.filhos ?? []) INDICE.set(f.id, { item: f, raiz });
}
/** Ids que outras frentes já citam (o Fórum aponta para um episódio do Pensando Alto). */
const APELIDOS: Record<string, string> = { "pensando-alto-exemplo": "66" };

export function achar(id: string): Achado | null {
  return INDICE.get(APELIDOS[id] ?? id) ?? null;
}
export const raizes = () => CONTEUDOS;
/** Todo id que abre uma aula (coleções, folhas e apelidos): as páginas do export estático (T-020). */
export const idsDeAula = () => [...INDICE.keys(), ...Object.keys(APELIDOS)];
export const ehFolha = (c: Conteudo) => FOLHAS.has(c.tipo);

/* ---------- Títulos ---------- */
/** Padrão de título do Pensando Alto (T-024, pedido 63): a série e o número primeiro (sem zeros à esquerda), depois o
    tema, sem o sufixo "Transmissão". Só na exibição: os dados seguem literais do pacote.
    "O Futuro do Brasil - Pensando Alto #018 - Transmissão" → "Pensando Alto #18 - O Futuro do Brasil";
    "001 - Por que eu resolvi fazer isso?" → "Pensando Alto #1 - Por que eu resolvi fazer isso?";
    "017 - Pensando alto (especial): Espiritismo. Fraude ou realidade?" → "Pensando Alto #17 (especial) - Espiritismo. …". */
const PENSANDO_ALTO = "Pensando Alto";
export function titulo(c: Conteudo): string {
  const transmissao = /^(.+?)\s+-\s+Pensando Alto #0*(\d+)\s+-\s+Transmissão$/i.exec(c.nome);
  if (transmissao) return `${PENSANDO_ALTO} #${transmissao[2]} - ${transmissao[1]}`;
  if (c.tipo === "episodio_audio" && INDICE.get(c.id)?.raiz.nome === PENSANDO_ALTO) {
    const ep = /^0*(\d+)\s*-\s*(?:Pensando alto\s*(\(especial\))\s*:\s*)?(.+)$/i.exec(c.nome);
    if (ep) return `${PENSANDO_ALTO} #${ep[1]}${ep[2] ? ` ${ep[2]}` : ""} - ${ep[3]}`;
  }
  return c.nome;
}
/** Quebra do título no destaque (a partir de 640 px): o Pensando Alto quebra depois do número. */
export function linhasDoTitulo(t: string): string[] {
  if (!t.startsWith(`${PENSANDO_ALTO} #`)) return [t];
  const i = t.indexOf(" - ");
  return i < 0 ? [t] : [t.slice(0, i + 2), t.slice(i + 3)];
}

/* ---------- Mídia ---------- */
export const capa = (c: Conteudo) => `${BASE}/capas/${c.id}.webp`;
export const capaGrande = (c: Conteudo) => (c.grande ? `${BASE}/grandes/${c.id}.webp` : capa(c));
export const previa = (c: Conteudo) => (c.previa ? `${BASE}/previas/${c.id}.mp4` : null);
export const quadro = (c: Conteudo) => (c.quadro ? `${BASE}/previas/${c.id}.jpg` : null);

/* ---------- Tempo ---------- */
/** "5 min", "1h 02m" (cards) */
export function curta(s: number) {
  const min = Math.round(s / 60);
  if (min < 60) return `${Math.max(1, min)} min`;
  return `${Math.floor(min / 60)}h ${String(min % 60).padStart(2, "0")}m`;
}
/** "1 h 38 min" (destaque) */
export function longa(s: number) {
  const min = Math.round(s / 60);
  if (min < 60) return `${Math.max(1, min)} min`;
  const h = Math.floor(min / 60);
  return min % 60 ? `${h} h ${min % 60} min` : `${h} h`;
}
/** "1:37:40" */
export function relogio(s: number) {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = Math.floor(s % 60);
  const p = (n: number) => String(n).padStart(2, "0");
  return h ? `${h}:${p(m)}:${p(ss)}` : `${m}:${p(ss)}`;
}
export function dataBR(iso: string) {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(iso));
}
export function restam(c: Conteudo) {
  const p = c.progresso;
  if (!p || p.concluida || p.posicaoS <= 0 || p.posicaoS >= p.duracaoS) return null;
  return `restam ${Math.max(1, Math.round((p.duracaoS - p.posicaoS) / 60))} min`;
}
export function fracao(c: Conteudo) {
  const p = c.progresso;
  if (!p || p.duracaoS <= 0) return 0;
  return p.concluida ? 1 : Math.min(1, p.posicaoS / p.duracaoS);
}
export const duracaoTotal = (c: Conteudo) => (c.filhos?.length ? c.filhos.reduce((t, f) => t + (f.duracaoS ?? 0), 0) : c.duracaoS ?? 0);

/* ---------- Rótulos ---------- */
const CONTAGEM: Partial<Record<Tipo, [string, string, string, string]>> = {
  modulo: ["aula", "aulas", "concluída", "concluídas"],
  serie_audio: ["episódio", "episódios", "concluído", "concluídos"],
  serie_video: ["vídeo", "vídeos", "concluído", "concluídos"],
  sequencia: ["sequência", "sequências", "vista", "vistas"],
};
/** Áudio: episódio de série em áudio ou módulo todo de transcrição. */
export const ehAudio = (c: Conteudo) =>
  c.tipo === "serie_audio" || c.tipo === "episodio_audio" || (c.tipo === "modulo" && !!c.filhos?.length && c.filhos.every((f) => f.transcricao));

/** Meta do card de coleção: "3 aulas · 1 de 3 concluídas", "2 aulas em áudio · 2h 15m", "18 episódios · 19h 22m". */
export function metaColecao(c: Conteudo) {
  const filhos = c.filhos ?? [];
  const n = filhos.length;
  const audio = c.tipo === "modulo" && ehAudio(c);
  const [um, varios, feito, feitos] = audio ? ["aula em áudio", "aulas em áudio", "concluída", "concluídas"] : CONTAGEM[c.tipo] ?? CONTAGEM.modulo!;
  const k = filhos.filter((f) => f.progresso?.concluida).length;
  const total = duracaoTotal(c);
  const segunda = k > 0 ? `${k} de ${n} ${n === 1 ? feito : feitos}` : total ? curta(total) : null;
  return [`${n} ${n === 1 ? um : varios}`, segunda].filter(Boolean).join(" · ");
}

/** Meta de uma folha numa fileira: "25 min", "restam 12 min", "Concluída". */
export function metaFolha(c: Conteudo) {
  if (c.progresso?.concluida) return "Concluída";
  return restam(c) ?? (c.duracaoS ? curta(c.duracaoS) : null);
}

/** Rótulo do tipo no destaque (o mapa do produto). */
const ROTULO_TIPO: Record<Tipo, string> = {
  modulo: "Curso",
  serie_video: "Série",
  serie_audio: "Série",
  sequencia: "Série",
  transmissao: "Mentoria",
  aula: "Aula",
  parte_video: "Aula",
  episodio_audio: "Episódio",
};
export const rotuloTipo = (c: Conteudo) => ROTULO_TIPO[c.tipo];

/* ---------- Rótulos ----------
   proposta de rótulos (§70), à espera da direção. Uma função só para o rótulo de um conteúdo, a partir dos campos que
   existem (tipo, série, agendadaEm, duração, áudio, filhos). `texto` é o rótulo inteiro (eyebrow do destaque);
   `curto`, sem a série (meta dos cards, onde o título já diz a série); `aoVivo` acende o ponto vermelho:
     transmissão agora      → "Ao vivo" (ponto pulsando)
     transmissão agendada   → "Ao vivo · 15/10/2026" (ponto parado)
     transmissão passada    → "Transmissão gravada" (sem ponto); do Pensando Alto: "Pensando Alto · Transmissão gravada"
     episódio do Pensando Alto → "Pensando Alto · Episódio 18"
     curso (módulo)         → "Curso · 9 aulas" · em áudio: "Curso em áudio · 2 aulas"
     série                  → "Série · 1 vídeo" · em áudio: "Série em áudio · 18 episódios" · sequência: "Série · 2 sequências"
     aula                   → "<curso> · Aula 3" · curto: "Aula 3" */
export type Rotulo = { texto: string; curto: string; aoVivo: "agora" | "agendada" | null };
export function rotuloDe(c: Conteudo, agora: number = Date.now()): Rotulo {
  const raiz = INDICE.get(c.id)?.raiz;
  const serieDe = (r?: Conteudo) => (r && r !== c ? r.nome : null);
  const com = (serie: string | null, resto: string): Rotulo => ({ texto: serie ? `${serie} · ${resto}` : resto, curto: resto, aoVivo: null });

  if (c.tipo === "transmissao") {
    const serieId = SERIE_DA_TRANSMISSAO_ROTULO[c.id];
    const serie = serieId ? achar(serieId)?.item.nome ?? null : null;
    const ini = c.agendadaEm ? Date.parse(c.agendadaEm) : NaN;
    const fim = ini + (c.duracaoS ?? 0) * 1000;
    if (!Number.isNaN(ini) && agora >= ini && agora < fim) return { ...com(serie, "Ao vivo"), aoVivo: "agora" };
    if (!Number.isNaN(ini) && agora < ini) return { ...com(serie, `Ao vivo · ${dataBR(c.agendadaEm!)}`), aoVivo: "agendada" };
    return com(serie, "Transmissão gravada");
  }
  if (c.tipo === "episodio_audio" || c.tipo === "parte_video" || c.tipo === "aula") {
    const n = /^0*(\d+)\s*-/.exec(c.nome)?.[1] ?? /^Aula (\d+)/.exec(c.nome)?.[1] ?? (raiz?.filhos ? String(raiz.filhos.indexOf(c) + 1) : null);
    const nome = c.tipo === "episodio_audio" ? "Episódio" : "Aula";
    return com(serieDe(raiz), n ? `${nome} ${n}` : nome);
  }
  const contagem = metaColecao(c).split(" · ")[0]!; // "9 aulas", "18 episódios", "2 aulas em áudio"
  if (c.tipo === "modulo") return ehAudio(c) ? com(null, `Curso em áudio · ${contagem.replace(" em áudio", "")}`) : com(null, `Curso · ${contagem}`);
  return com(null, `${ehAudio(c) ? "Série em áudio" : "Série"} · ${contagem}`);
}
/** A série de cada transmissão, quando o título diz (o #018 é do Pensando Alto). */
const SERIE_DA_TRANSMISSAO_ROTULO: Record<string, string> = { "159": "49" };

/* ---------- Navegação ---------- */
/** A folha que um card abre: a própria, ou a próxima aula não concluída da coleção. */
export function proxima(c: Conteudo): Conteudo {
  if (!c.filhos?.length) return c;
  return c.filhos.find((f) => !f.progresso?.concluida) ?? c.filhos[0]!;
}
export const hrefDe = (c: Conteudo) => c.filhos?.length && c.tipo !== "sequencia"
  ? `/proposta/inicio/curso/${c.id}`
  : PONTES.aula(c.id);

/* ---------- Coleções por categoria ---------- */
/** As transmissões não têm categoria no pacote: a ligação abaixo é da proposta (ordena os replays de cada foco). */
const CATEGORIA_DA_TRANSMISSAO: Record<string, Categoria> = { "157": "familia", "156": "investimentos", "159": "essenciais" };

export function categoriaDe(raiz: Conteudo): Categoria | null {
  if (raiz.categoria) return raiz.categoria;
  if (SERIES.has(raiz.tipo)) return "essenciais";
  return CATEGORIA_DA_TRANSMISSAO[raiz.id] ?? null;
}

export function colecoes(cat: Exclude<Categoria, "todos">) {
  return CONTEUDOS.filter((c) => c.tipo !== "transmissao" && categoriaDe(c) === cat);
}

export function replays(cat: Categoria = "todos") {
  const todos = CONTEUDOS.filter((c) => c.tipo === "transmissao").sort((a, b) => (b.agendadaEm ?? "").localeCompare(a.agendadaEm ?? ""));
  if (cat === "todos") return todos;
  return [...todos.filter((t) => categoriaDe(t) === cat), ...todos.filter((t) => categoriaDe(t) !== cat)];
}

export type ItemContinuar = { item: Conteudo; raiz: Conteudo; meta: string };
/** Continue assistindo: o que tem posição e não terminou, do mais recente ao mais antigo. */
export function continuar(cat: Categoria = "todos"): ItemContinuar[] {
  const lista: ItemContinuar[] = [];
  for (const raiz of CONTEUDOS) {
    for (const item of raiz.filhos?.length ? raiz.filhos : [raiz]) {
      const r = restam(item);
      if (!r) continue;
      if (cat !== "todos" && categoriaDe(raiz) !== cat) continue;
      lista.push({ item, raiz, meta: `${item === raiz ? rotuloDe(item).curto : raiz.nome} · ${r}` });
    }
  }
  return lista.sort((a, b) => (b.item.progresso?.em ?? "").localeCompare(a.item.progresso?.em ?? ""));
}

/* ---------- Destaque de cada categoria ---------- */
/** O produto tem um destaque só (o Pensando Alto #018). Na proposta, cada categoria tem o seu. */
const DESTAQUE: Record<Categoria, string> = { todos: "159", familia: "22", investimentos: "34", essenciais: "101" };

export type Destaque = {
  categoria: Categoria;
  item: Conteudo;
  /** o rótulo do conteúdo (rotuloDe): eyebrow do destaque e o ponto de live quando é ao vivo */
  rotulo: Rotulo;
  duracao: string;
  video: string | null;
  poster: string;
};
export function destaque(cat: Categoria): Destaque {
  const item = achar(DESTAQUE[cat])!.item;
  return {
    categoria: cat,
    item,
    rotulo: rotuloDe(item),
    duracao: longa(duracaoTotal(item)),
    video: previa(item),
    poster: quadro(item) ?? capaGrande(item),
  };
}

/* ---------- Variante "episódios" do destaque (T-024, pedido 63, ref 04) ---------- */
/** A transmissão do Pensando Alto #018 é da série Pensando Alto (o número vem no próprio título). */
const SERIE_DA_TRANSMISSAO: Record<string, string> = { "159": "49" };
/** Os episódios da mesma série do item em destaque: os filhos dele, ou os da série a que a transmissão pertence. */
export function episodiosDe(item: Conteudo): Conteudo[] {
  if (item.filhos?.length) return item.filhos;
  const serie = SERIE_DA_TRANSMISSAO[item.id];
  return serie ? achar(serie)?.item.filhos ?? [] : [];
}
/** "Episódio 01" (do "001 - …" do nome), "Aula 1" (do "Aula 1 - …"), ou a posição na série. */
export function rotuloEpisodio(ep: Conteudo, lista: Conteudo[]) {
  const n = /^(\d{3})\s*-/.exec(ep.nome);
  if (n) return `Episódio ${String(Number(n[1])).padStart(2, "0")}`;
  const aula = /^(Aula \d+)/.exec(ep.nome);
  if (aula) return aula[1]!;
  const i = lista.indexOf(ep) + 1;
  return ep.tipo === "aula" ? `Aula ${i}` : `Episódio ${String(i).padStart(2, "0")}`;
}
/** O nome sem o número do começo ("001 - ", "Aula 1 - ", "2) "). */
export const semNumero = (nome: string) => nome.replace(/^(Aula \d+\s*-\s*|Bônus\s*-\s*|\d{3}\s*-\s*|\d+\)\s*)/, "");

/* ---------- Vitrine da hero (Figma, §J68 itens 8 e 14) ----------
   Quatro prévias em ciclo no Início: o conteúdo mais recente (selo "Novo"), uma aula de Família, um episódio do
   Pensando Alto (sem professor: só o Ícaro grava) e uma Sequência Proibida (só a capa, sem prévia nem professor, para
   guardar o suspense). Nas páginas de categoria, a mesma hero com até 4 títulos dela, do mais recente ao mais antigo.
   Só dado do pacote: títulos, números, durações e capas; nenhuma frase nova. */

const PENSANDO_ALTO_ID = "49";
const SEQUENCIAS_ID = "71";

/** A ordem de cadastro (a mesma regra do Explorar, `explorar/_ui/catalogo/dados.ts`): o pacote só data as
    transmissões; nas séries numeradas vale o número do nome ("#018", "001 - ", "1) "); no resto, o id da API. */
export function recencia(c: Conteudo): number {
  const pa = /^Pensando Alto #(\d+)/.exec(titulo(c));
  if (pa) return Number(pa[1]);
  const n = /^0*(\d+)\s*[-)]/.exec(c.nome);
  if (n && c.tipo !== "transmissao") return Number(n[1]);
  return Number(c.id) || 0;
}
/** Do mais novo ao mais velho: transmissões pela data (entre si); episódios da mesma série pelo número do nome; no
    resto, o id da API (os replays têm id maior que as séries e entram como os mais novos, como no Explorar). */
function maisNovoPrimeiro(a: Conteudo, b: Conteudo) {
  if (a.agendadaEm && b.agendadaEm) return b.agendadaEm.localeCompare(a.agendadaEm);
  const ra = INDICE.get(a.id)?.raiz;
  if (ra && ra !== a && ra === INDICE.get(b.id)?.raiz) return recencia(b) - recencia(a);
  return (Number(b.id) || 0) - (Number(a.id) || 0);
}

/** O nome do quadro separado do título: "Pensando Alto #17 (especial) - Espiritismo…" → quadro, número e nome. */
export function partesDoTitulo(c: Conteudo): { quadro: string | null; numero: string | null; especial: boolean; nome: string } {
  const t = titulo(c);
  const pa = /^Pensando Alto #(\d+)( \(especial\))? - (.+)$/.exec(t);
  if (pa) return { quadro: "Pensando Alto", numero: `#${pa[1]}`, especial: !!pa[2], nome: pa[3]! };
  const raiz = INDICE.get(c.id)?.raiz;
  const seq = raiz && raiz !== c && raiz.tipo === "sequencia" ? /^(\d+)\)\s*(.+)$/.exec(c.nome) : null;
  if (seq) return { quadro: raiz!.nome, numero: `#${seq[1]}`, especial: false, nome: seq[2]! };
  return { quadro: null, numero: null, especial: false, nome: t };
}

/* ---------- Arte sem texto + título em CSS (§140) ---------- */
export type ArteDaCapa = { src: string; titulo: string; sobre: string | null };
/** A arte do mapa (_dados/artes.ts) com o título que vai em CSS: a do próprio conteúdo ou, num episódio, a da coleção.
    O Pensando Alto leva o quadro e o número no sobretítulo ("Pensando Alto #18") e o tema no título; o episódio de
    uma coleção leva o nome da coleção no sobretítulo. Sem arte (ou nas Sequências), null: fica a capa do Ícaro. */
export function arteDa(c: Conteudo): ArteDaCapa | null {
  const raiz = INDICE.get(c.id)?.raiz ?? c;
  if (raiz.tipo === "sequencia") return null;
  const arquivo = ARTES[c.id] ?? ARTES[raiz.id];
  if (!arquivo) return null;
  const p = partesDoTitulo(c);
  const sobre = p.quadro ? [p.quadro, p.numero, p.especial ? "Especial" : null].filter(Boolean).join(" ") : raiz !== c ? titulo(raiz) : null;
  return { src: `${BASE}/artes/${arquivo}`, titulo: p.nome, sobre };
}

/** Onde acaba o título desenhado em cada arte (medido nas capas de 1280 px). Sem medida, a metade. */
const CORTE_DA_ARTE: Record<string, number> = { "159": 0.42, "22": 0.46, "50": 0.645, "100": 0.57 };
/** O foco do recorte em retrato: na prévia da Filosofia Familiar, o Ícaro (à esquerda da mesa). */
const FOCO_NO_CELULAR: Record<string, string> = { "22": "28%" };
/** §346 (T-040): o foco da arte (a capa grande 16:9) no retrato do celular, para o rosto ficar inteiro e no meio. */
const FOCO_DA_ARTE_NO_CELULAR: Record<string, string> = { "159": "68%", "22": "60%" };

export type Slide = {
  item: Conteudo;
  raiz: Conteudo;
  /** sobretítulo em versalete dourado: o quadro e o número, ou a categoria e o tipo */
  sobre: string[];
  titulo: string;
  /** o mais recente de todo o catálogo */
  novo: boolean;
  /** transmissão: "agora" = ao vivo (ponto pulsando); "gravada" = replay (ponto fixo); "agendada" = marcada */
  transmissao: "agora" | "gravada" | "agendada" | null;
  formato: "audio" | "stories" | null;
  meta: string[];
  /** a arte da capa (com o título desenhado à esquerda): entra à direita, apagada até `corte` */
  arte: string | null;
  /** onde termina o texto desenhado na arte (fração da largura); dali para a direita a arte aparece */
  corte: number;
  /** um quadro do vídeo, sem texto: entra em tela cheia */
  quadro: string | null;
  video: string | null;
  /** no celular (retrato), onde o recorte do vídeo e do quadro se centra */
  foco: string;
  /** o enquadramento horizontal da arte no celular (object-position x) */
  focoArte: string;
  /** quem dá a aula; nulo no Pensando Alto, nas Sequências e onde o pacote não diz */
  professores: Professor[] | null;
  href: string;
};

/** O conteúdo com a data mais recente do catálogo (só as transmissões têm data). */
export function maisRecente(): Conteudo {
  const datados = [...INDICE.values()].map((a) => a.item).filter((c) => c.agendadaEm && Date.parse(c.agendadaEm) <= Date.now());
  return datados.sort(maisNovoPrimeiro)[0] ?? CONTEUDOS[0]!;
}

function slideDe(item: Conteudo): Slide {
  const raiz = INDICE.get(item.id)?.raiz ?? item;
  const partes = partesDoTitulo(item);
  const doPensandoAlto = partes.quadro === "Pensando Alto" || raiz.id === PENSANDO_ALTO_ID;
  const daSequencia = raiz.id === SEQUENCIAS_ID;
  const cat = categoriaDe(raiz);
  const nomeCat = CATEGORIAS.find((c) => c.id === cat)?.nome;

  const sobre = partes.quadro
    ? [partes.quadro, partes.numero!, ...(partes.especial ? ["Especial"] : [])]
    : [nomeCat, item === raiz ? rotuloTipo(item) : raiz.nome].filter((s): s is string => !!s);

  let transmissao: Slide["transmissao"] = null;
  if (item.tipo === "transmissao") {
    const r = rotuloDe(item).aoVivo;
    transmissao = r === "agora" ? "agora" : r === "agendada" ? "agendada" : "gravada";
  }
  const formato: Slide["formato"] = daSequencia ? "stories" : ehAudio(item) || ehAudio(raiz) ? "audio" : null;

  const meta: string[] = [];
  if (item.filhos?.length && !daSequencia) meta.push(metaColecao(item).split(" · ")[0]!);
  const total = duracaoTotal(item);
  if (total) meta.push(longa(total));

  const grande = item.grande ? `${BASE}/grandes/${item.id}.webp` : null;
  /* com arte sem texto (§140), ela entra no lugar da capa grande, quase inteira: o título já é o da hero */
  const arteNova = arteDa(item);
  return {
    item,
    raiz,
    sobre,
    titulo: partes.nome,
    novo: item.id === maisRecente().id,
    transmissao,
    formato,
    meta,
    arte: arteNova?.src ?? grande ?? (item.quadro || item.previa ? null : capa(item)),
    corte: arteNova ? 0.3 : CORTE_DA_ARTE[item.id] ?? 0.5,
    foco: FOCO_NO_CELULAR[item.id] ?? "45%",
    focoArte: FOCO_DA_ARTE_NO_CELULAR[item.id] ?? "82%",
    quadro: quadro(item),
    /* as Sequências não têm prévia: só a capa, para guardar o suspense */
    video: daSequencia ? null : previa(item),
    professores: doPensandoAlto || daSequencia ? null : professoresDe(item, raiz),
    href: hrefDe(item),
  };
}

/** As quatro do Início, nesta ordem: a mais recente, Família, Pensando Alto e Sequências Proibidas. */
export function vitrineDoInicio(): Slide[] {
  const novo = maisRecente();
  /* Família: a Filosofia Familiar (Ícaro e Anna Cenci, com prévia). */
  const familia = achar("22")!.item;
  /* Pensando Alto: o episódio mais recente que não é o mesmo conteúdo do slide 1 (o #18 é a transmissão do slide 1). */
  const numeroNovo = partesDoTitulo(novo).numero;
  const episodio = [...(achar(PENSANDO_ALTO_ID)!.item.filhos ?? [])]
    .filter((e) => partesDoTitulo(e).numero !== numeroNovo)
    .sort(maisNovoPrimeiro)[0]!;
  /* Sequências Proibidas: a de capa em alta (as outras só têm a de 640 px no pacote). */
  const sequencia = [...(achar(SEQUENCIAS_ID)!.item.filhos ?? [])].filter((s) => s.grande).sort((a, b) => recencia(a) - recencia(b))[0]!;
  return [novo, familia, episodio, sequencia].map((c) => slideDe(c));
}

/** Até quatro títulos da categoria, do mais recente ao mais antigo; só os que têm capa em alta, quadro ou prévia. */
export function vitrineDaCategoria(cat: Exclude<Categoria, "todos">): Slide[] {
  return CONTEUDOS.filter((c) => categoriaDe(c) === cat && (c.grande || c.quadro || c.previa))
    .sort(maisNovoPrimeiro)
    .slice(0, 4)
    .map((c) => slideDe(c));
}

/* ---------- Ordem das páginas de categoria (§J68 item 14) ---------- */
export type Ordem = "recentes" | "antigos" | "az" | "za";
export const ORDENS: { id: Ordem; nome: string }[] = [
  { id: "recentes", nome: "Mais recentes" },
  { id: "antigos", nome: "Mais antigos" },
  { id: "az", nome: "A–Z" },
  { id: "za", nome: "Z–A" },
];
const nomeDeOrdem = (c: Conteudo) => partesDoTitulo(c).nome;
export function ordenar<T extends Conteudo>(lista: T[], ordem: Ordem): T[] {
  const l = [...lista];
  if (ordem === "recentes") return l.sort(maisNovoPrimeiro);
  if (ordem === "antigos") return l.sort((a, b) => maisNovoPrimeiro(b, a));
  const az = (a: T, b: T) => nomeDeOrdem(a).localeCompare(nomeDeOrdem(b), "pt-BR", { sensitivity: "base", numeric: true });
  return l.sort(ordem === "az" ? az : (a, b) => az(b, a));
}
