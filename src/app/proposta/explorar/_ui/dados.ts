import {
  CATEGORIAS,
  categoriaDe,
  colecoes,
  dataBR,
  ehAudio,
  metaColecao,
  raizes,
  replays,
  titulo,
  type Categoria,
} from "../../inicio/_dados/catalogo";
import type { Conteudo } from "../../inicio/_dados/tipos";

/* Explorar (T-024, item 32, log §65, §67 e §70): o catálogo inteiro, fixo e completo, lido das mesmas
   funções do Início (inicio/_dados/catalogo.ts, que esta pasta só importa). Nada aqui inventa conteúdo:
   seções = as categorias do catálogo + os replays; séries = as coleções de cada categoria; itens = os
   filhos de cada coleção. O que não está nos dados (descrição, data) fica de fora. */

export type IdSecao = Exclude<Categoria, "todos"> | "replays";
export type Formato = "todos" | "video" | "audio";

export type Secao = {
  id: IdSecao;
  nome: string;
  /** coleções da categoria (cada uma com a sua capa e os seus itens) */
  series: Conteudo[];
  /** folhas soltas (os replays das transmissões) */
  soltos: Conteudo[];
};

export function secoes(): Secao[] {
  const cats = CATEGORIAS.filter((c): c is { id: Exclude<Categoria, "todos">; nome: string } => c.id !== "todos").map((c) => ({
    id: c.id,
    nome: c.nome,
    series: colecoes(c.id),
    soltos: [],
  }));
  /* "Replays": o nome da fileira das transmissões no Início. */
  return [...cats, { id: "replays", nome: "Replays", series: [], soltos: replays() }];
}

/** A seção do Explorar onde uma raiz mora (as transmissões moram nos Replays). */
export function secaoDe(c: Conteudo): string {
  if (c.tipo === "transmissao") return "Replays";
  const cat = categoriaDe(c);
  return CATEGORIAS.find((x) => x.id === cat)?.nome ?? "";
}

/** A prévia do topo: as raízes que têm quadro sem texto na arte (o fundo da prévia), na ordem do catálogo. */
export const daPrevia = () => raizes().filter((c) => c.quadro).map((item) => ({ item, secao: secaoDe(item) }));

export const formatoDe = (c: Conteudo): Exclude<Formato, "todos"> => (ehAudio(c) ? "audio" : "video");

/** Linha de metadados de uma raiz (a mesma do Início): coleção = contagem; transmissão = data do replay. */
export function metaDe(c: Conteudo) {
  if (c.tipo === "transmissao") return c.agendadaEm ? `Replay · gravada em ${dataBR(c.agendadaEm)}` : null;
  return metaColecao(c);
}

/* ---------- Busca ---------- */

/** Sem acento, minúsculo. */
export const normalizar = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
export const termos = (q: string) => normalizar(q).split(/\s+/).filter(Boolean);

const texto = (c: Conteudo) => normalizar([titulo(c), c.nome, c.descricao ?? "", c.apresentadores ?? ""].join(" "));
const casa = (t: string[], ...partes: string[]) => {
  const tudo = partes.join(" ");
  return t.every((x) => tudo.includes(x));
};

export type SerieFiltrada = { serie: Conteudo; itens: Conteudo[]; inteira: boolean };
export type SecaoFiltrada = Secao & { series: Conteudo[]; filtradas: SerieFiltrada[] };

/** Aplica a busca e o formato. Seção cujo nome casa entra inteira; série que casa entra inteira; senão, só os itens
    que casam (com o nome da série e da seção valendo como contexto). Seção sem nada some. */
export function filtrar(lista: Secao[], q: string, formato: Formato): SecaoFiltrada[] {
  const t = termos(q);
  const saida: SecaoFiltrada[] = [];
  for (const s of lista) {
    const nomeSecao = normalizar(s.nome);
    const filtradas: SerieFiltrada[] = [];
    for (const serie of s.series) {
      if (formato !== "todos" && formatoDe(serie) !== formato) continue;
      const filhos = serie.filhos ?? [];
      const daSerie = texto(serie);
      if (!t.length || casa(t, nomeSecao, daSerie)) {
        filtradas.push({ serie, itens: filhos, inteira: true });
        continue;
      }
      const itens = filhos.filter((f) => casa(t, nomeSecao, daSerie, texto(f)));
      if (itens.length) filtradas.push({ serie, itens, inteira: false });
    }
    const soltos = s.soltos.filter((c) => (formato === "todos" || formatoDe(c) === formato) && (!t.length || casa(t, nomeSecao, texto(c))));
    if (filtradas.length || soltos.length) saida.push({ ...s, series: filtradas.map((f) => f.serie), filtradas, soltos });
  }
  return saida;
}

/** Quantos itens abríveis a busca mostra (as folhas; uma coleção de um item conta como um). */
export const contar = (lista: SecaoFiltrada[]) =>
  lista.reduce((n, s) => n + s.soltos.length + s.filtradas.reduce((k, f) => k + Math.max(1, f.itens.length), 0), 0);

/* ---------- Âncoras ---------- */
export const ancoraSecao = (id: IdSecao) => `ex-${id}`;
export const ancoraSerie = (id: string) => `ex-serie-${id}`;
