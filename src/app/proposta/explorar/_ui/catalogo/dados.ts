import {
  capaGrande,
  categoriaDe,
  dataBR,
  ehAudio,
  metaColecao,
  metaFolha,
  quadro,
  raizes,
  achar,
  titulo,
} from "../../../inicio/_dados/catalogo";
import type { Conteudo } from "../../../inicio/_dados/tipos";

/* Aulas, "catálogo com filtros" (Figma, §J65; ideia B, "faixas finas dando corpo"). Tudo sai do catálogo do Início
   (inicio/_dados), que esta pasta só lê: nenhum título, contagem ou duração é inventado aqui. */

/* ---------- Categorias (a ordem é a do pedido: Essenciais, Família, Investimentos, Pensando Alto, Sequências Proibidas) ---------- */
export type IdCat = "essenciais" | "familia" | "investimentos" | "pensando-alto" | "sequencias";
export const CATEGORIAS: { id: IdCat; nome: string }[] = [
  { id: "essenciais", nome: "Essenciais" },
  { id: "familia", nome: "Família" },
  { id: "investimentos", nome: "Investimentos" },
  { id: "pensando-alto", nome: "Pensando Alto" },
  { id: "sequencias", nome: "Sequências Proibidas" },
];

/** Pensando Alto e Sequências Proibidas são séries no catálogo (ids 49 e 71), não categorias: viram categoria aqui e
    mostram os episódios / as sequências delas. Por isso saem do Essenciais (senão apareceriam duas vezes). */
const SERIE_VIRA_CATEGORIA: Record<string, IdCat> = { "49": "pensando-alto", "71": "sequencias" };
/** A transmissão do Pensando Alto #018 (159) é da série Pensando Alto (o número vem no próprio título). */
const TRANSMISSAO_DA_SERIE: Record<string, IdCat> = { "159": "pensando-alto" };

/** O fundo da faixa de cada categoria: o quadro sem texto de um conteúdo dela (159, 22, 34, 69); as Sequências não têm
    quadro, então vai a capa da série, enquadrada acima do título da arte. `pos` = enquadramento da faixa (na linha
    dos olhos, onde há rosto). */
const FUNDO: Record<IdCat, { id: string; pos: string }> = {
  essenciais: { id: "69", pos: "center 25%" },
  familia: { id: "22", pos: "center 24%" },
  investimentos: { id: "34", pos: "center 16%" },
  "pensando-alto": { id: "159", pos: "center 44%" },
  sequencias: { id: "71", pos: "center 10%" },
};
export function fundoDa(cat: IdCat) {
  const { id, pos } = FUNDO[cat];
  const c = achar(id)?.item;
  return { src: c ? quadro(c) ?? capaGrande(c) : null, pos };
}

/* ---------- Formatos ---------- */
export type Formato = "todos" | "video" | "audio" | "stories" | "replays";
export const FORMATOS: { id: Formato; nome: string }[] = [
  { id: "todos", nome: "Todos" },
  { id: "video", nome: "Vídeo" },
  { id: "audio", nome: "Áudio" },
  { id: "stories", nome: "Stories" },
  { id: "replays", nome: "Replays" },
];
/** transmissao = Replays; sequencia (e as aulas de dentro dela) = Stories; serie_audio/episodio_audio = Áudio;
    serie_video/modulo/aula/parte_video = Vídeo. Exceção que vem do dado: o módulo só de transcrições (148) o catálogo
    já trata como áudio (ehAudio, selo ÁUDIO na capa), então ele cai em Áudio, para o filtro não contradizer o selo. */
function formatoDe(item: Conteudo, raiz: Conteudo): Exclude<Formato, "todos"> {
  if (item.tipo === "transmissao") return "replays";
  if (raiz.tipo === "sequencia") return "stories";
  if (ehAudio(item) || ehAudio(raiz)) return "audio";
  return "video";
}

/* ---------- Ordem ---------- */
export type Ordem = "recentes" | "antigos" | "az" | "za";
export const ORDENS: { id: Ordem; nome: string }[] = [
  { id: "recentes", nome: "Mais recentes" },
  { id: "antigos", nome: "Mais antigos" },
  { id: "az", nome: "A–Z" },
  { id: "za", nome: "Z–A" },
];

/** A "data" de cada capa. O pacote só traz data nas transmissões (agendadaEm); séries e cursos não têm data de
    publicação. Então a ordem cronológica usa, por categoria, o que o dado tem de mais fiel:
    - episódios do Pensando Alto e a transmissão #018: o número do episódio no título ("001 - …" = 1; "#018" = 18);
    - sequências: o número do nome ("1) Cancelado" = 1 … "29) Stories …" = 29). O campo `numero` do pacote corre AO
      CONTRÁRIO nessas duas séries (o "001" tem numero 17), por isso não serve de data;
    - séries, cursos e replays do Essenciais, Família e Investimentos: o id numérico, que é a ordem de cadastro na API
      (maior = cadastrado depois); os replays (156, 157) têm id maior que todas as séries e entram como os mais novos.
    Dentro de uma categoria a chave é sempre do mesmo tipo, então a comparação é coerente. */
function chaveDe(item: Conteudo): number {
  const t = /^Pensando Alto #(\d+)/.exec(titulo(item));
  if (t) return Number(t[1]);
  const n = /^0*(\d+)\s*[-)]/.exec(item.nome);
  if (n && item.tipo !== "transmissao") return Number(n[1]);
  return Number(item.id) || 0;
}

/* ---------- Itens (uma capa cada) ---------- */
export type Item = {
  id: string;
  item: Conteudo;
  raiz: Conteudo;
  cat: IdCat;
  formato: Exclude<Formato, "todos">;
  meta: string | null;
  chave: number;
  nome: string;
  /** nome e descrição (da capa e, numa série, das aulas dela), sem acento e minúsculo */
  texto: string;
};

export const normalizar = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

function metaDe(item: Conteudo) {
  if (item.tipo === "transmissao") return item.agendadaEm ? `Replay · gravada em ${dataBR(item.agendadaEm)}` : null;
  if (item.filhos?.length) return metaColecao(item);
  return metaFolha(item);
}

function novo(item: Conteudo, raiz: Conteudo, cat: IdCat): Item {
  const partes = [titulo(item), item.nome, item.descricao ?? ""];
  for (const f of item.filhos ?? []) partes.push(titulo(f), f.descricao ?? "");
  return {
    id: item.id,
    item,
    raiz,
    cat,
    formato: formatoDe(item, raiz),
    meta: metaDe(item),
    chave: chaveDe(item),
    nome: titulo(item),
    texto: normalizar(partes.join(" ")),
  };
}

export function itens(): Item[] {
  const lista: Item[] = [];
  for (const raiz of raizes()) {
    const vira = SERIE_VIRA_CATEGORIA[raiz.id];
    if (vira) {
      for (const f of raiz.filhos ?? []) lista.push(novo(f, raiz, vira));
      continue;
    }
    const doCatalogo = categoriaDe(raiz);
    const cat = TRANSMISSAO_DA_SERIE[raiz.id] ?? (doCatalogo && doCatalogo !== "todos" ? doCatalogo : null);
    if (cat) lista.push(novo(raiz, raiz, cat));
  }
  return lista;
}

/* ---------- Filtro ---------- */
export type Filtros = { q: string; formato: Formato; cat: IdCat | "todas"; ordem: Ordem };
export type Grupo = { id: IdCat; nome: string; itens: Item[] };

const az = (a: Item, b: Item) => a.nome.localeCompare(b.nome, "pt-BR", { numeric: true, sensitivity: "base" });
const ORDENAR: Record<Ordem, (a: Item, b: Item) => number> = {
  recentes: (a, b) => b.chave - a.chave || az(a, b),
  antigos: (a, b) => a.chave - b.chave || az(a, b),
  az,
  za: (a, b) => az(b, a),
};

/** Os filtros se combinam; categoria sem nada some. */
export function filtrar(todos: Item[], f: Filtros): Grupo[] {
  const t = normalizar(f.q).split(/\s+/).filter(Boolean);
  const passa = (i: Item) =>
    (f.formato === "todos" || i.formato === f.formato) && (f.cat === "todas" || i.cat === f.cat) && t.every((x) => i.texto.includes(x));
  const ok = todos.filter(passa);
  return CATEGORIAS.map((c) => ({ ...c, itens: ok.filter((i) => i.cat === c.id).sort(ORDENAR[f.ordem]) })).filter((g) => g.itens.length);
}

/** A contagem da faixa, com os nomes do próprio catálogo: "3 séries", "18 episódios · 1 replay", "29 sequências". */
export function contagem(g: Grupo) {
  const replays = g.itens.filter((i) => i.item.tipo === "transmissao").length;
  const resto = g.itens.length - replays;
  const nome: [string, string] =
    g.id === "pensando-alto" ? ["episódio", "episódios"] : g.id === "sequencias" ? ["sequência", "sequências"] : ["série", "séries"];
  const partes = [];
  if (resto) partes.push(`${resto} ${resto === 1 ? nome[0] : nome[1]}`);
  if (replays) partes.push(`${replays} ${replays === 1 ? "replay" : "replays"}`);
  return partes.join(" · ");
}
