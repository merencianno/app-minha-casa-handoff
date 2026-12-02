import {
  capa,
  capaGrande,
  dataBR,
  duracaoTotal,
  ehAudio,
  longa,
  raizes,
  recencia,
  relogio,
  rotuloDe,
  titulo,
} from "../../../inicio/_dados/catalogo";
import type { Conteudo } from "../../../inicio/_dados/tipos";
import { CATEGORIAS, FORMATOS, itens as itensDoCatalogo, normalizar, type Filtros, type Formato, type IdCat, type Ordem } from "../catalogo/dados";

/* Explorar, "cursos em cima e o feed" (Figma, §J81 a §J83; (imagem-conceito)).
   Tudo sai do catálogo do Início e das regras do catálogo com filtros (catalogo/dados.ts): a categoria de cada raiz
   (Pensando Alto e Sequências Proibidas viram categoria) e o formato (Vídeo, Áudio, Stories, Replays) vêm de lá; esta
   pasta só abre as séries em aulas soltas (o feed) e separa os cursos (a fileira de cima). Nada é inventado. */

/* ---------- Categoria e formato de cada raiz (as regras do catálogo com filtros) ---------- */
type DaRaiz = { cat: IdCat; formato: Exclude<Formato, "todos"> };
const DA_RAIZ = new Map<string, DaRaiz>();
for (const i of itensDoCatalogo()) if (!DA_RAIZ.has(i.raiz.id)) DA_RAIZ.set(i.raiz.id, { cat: i.cat, formato: i.formato });

export const nomeDaCat = (cat: IdCat | null) => CATEGORIAS.find((c) => c.id === cat)?.nome ?? null;

/* ---------- Cursos (a fileira de cima): as raízes com mais de uma aula ---------- */
export type Curso = { item: Conteudo; titulo: string; meta: string; capa: string };

/** "18 episódios", "29 sequências", "9 aulas": o nome do que há dentro, com as palavras do catálogo. */
function contagemDe(c: Conteudo) {
  const n = c.filhos?.length ?? 0;
  const f = c.filhos?.[0];
  const [um, varios] =
    f?.tipo === "episodio_audio" ? ["episódio", "episódios"] : c.tipo === "sequencia" ? ["sequência", "sequências"] : ["aula", "aulas"];
  return `${n} ${n === 1 ? um : varios}`;
}

export function cursos(): Curso[] {
  return raizes()
    .filter((c) => (c.filhos?.length ?? 0) > 1)
    .sort((a, b) => recencia(b) - recencia(a))
    .map((c) => {
      const total = duracaoTotal(c);
      const meta = [nomeDaCat(DA_RAIZ.get(c.id)?.cat ?? null), contagemDe(c), total ? longa(total) : null].filter(Boolean).join(" · ");
      return { item: c, titulo: titulo(c), meta, capa: capaGrande(c) };
    });
}

/* ---------- O feed: cada conteúdo solto (as aulas saem de dentro dos cursos) ---------- */
export type Aula = {
  id: string;
  item: Conteudo;
  raiz: Conteudo;
  cat: IdCat | null;
  formato: Exclude<Formato, "todos">;
  titulo: string;
  /** o subtítulo na grade única (busca e filtro): a série e a aula ("Pensando Alto · Episódio 17") */
  meta: string;
  /** o subtítulo dentro da coleção (§150): só o que o título da coleção não diz ("Episódio 17", "Gravada em 04/10/2026") */
  metaNaColecao: string;
  /** a duração no selo da capa, sempre no relógio ("6:12", "1:37:40") (§150) */
  duracao: string | null;
  capa: string;
  /** a ordem de "Mais recentes": a raiz (as transmissões primeiro, pela data; depois o id da API) e, dentro dela, a aula */
  chave: [number, number];
  texto: string;
};

/** As folhas de uma raiz: as aulas de dentro (em qualquer profundidade) ou, sem filhos, a própria raiz. */
function folhas(c: Conteudo): Conteudo[] {
  return c.filhos?.length ? c.filhos.flatMap(folhas) : [c];
}

/** A chave da raiz: as transmissões (os replays) são as mais novas, entre si pela data; o resto, pelo id da API. */
const chaveDaRaiz = (r: Conteudo) => (r.agendadaEm ? 1e13 + Date.parse(r.agendadaEm) / 1e3 : Number(r.id) || 0);

/* O subtítulo (§150): a duração saiu daqui para o selo da capa, igual em todos os cards. Na grade única, a série e o
   rótulo da aula; dentro da coleção, só o rótulo (o nome da série já é o título da coleção). As transmissões, a data
   em que foram gravadas, com as palavras do Início ("Replay · gravada em …"). */
function metaDe(item: Conteudo, raiz: Conteudo) {
  if (item.tipo === "transmissao") return item.agendadaEm ? `Replay · gravada em ${dataBR(item.agendadaEm)}` : rotuloDe(item).texto;
  return [item === raiz ? null : titulo(raiz), rotuloDe(item).curto].filter(Boolean).join(" · ");
}
function metaNaColecaoDe(item: Conteudo) {
  if (item.tipo === "transmissao") return item.agendadaEm ? `Gravada em ${dataBR(item.agendadaEm)}` : rotuloDe(item).curto;
  return rotuloDe(item).curto;
}

export function aulas(): Aula[] {
  const lista: Aula[] = [];
  for (const raiz of raizes()) {
    const r = DA_RAIZ.get(raiz.id);
    for (const item of folhas(raiz)) {
      lista.push({
        id: item.id,
        item,
        raiz,
        cat: r?.cat ?? null,
        /* o formato da raiz (regra do catálogo); um episódio em áudio solto numa raiz de vídeo cai em Áudio */
        formato: (r?.formato ?? "video") === "video" && ehAudio(item) ? "audio" : r?.formato ?? "video",
        titulo: titulo(item),
        meta: metaDe(item, raiz),
        metaNaColecao: metaNaColecaoDe(item),
        duracao: item.duracaoS ? relogio(item.duracaoS) : null,
        capa: capa(item),
        chave: [chaveDaRaiz(raiz), item === raiz ? 0 : recencia(item)],
        texto: normalizar([titulo(item), item.nome, item.descricao ?? "", titulo(raiz)].join(" ")),
      });
    }
  }
  return lista;
}

/* ---------- Filtro e ordem ---------- */
const az = (a: Aula, b: Aula) => a.titulo.localeCompare(b.titulo, "pt-BR", { numeric: true, sensitivity: "base" });
const recentes = (a: Aula, b: Aula) => b.chave[0] - a.chave[0] || b.chave[1] - a.chave[1] || az(a, b);
const ORDENAR: Record<Ordem, (a: Aula, b: Aula) => number> = {
  recentes,
  antigos: (a, b) => recentes(b, a),
  az,
  za: (a, b) => az(b, a),
};

const casa = (i: Aula, termos: string[]) => termos.every((t) => i.texto.includes(t));

/** Os filtros se combinam; `ignorar` deixa um deles de fora (a contagem de cada opção no menu dele). */
export function filtrar(todas: Aula[], f: Filtros, ignorar?: "formato" | "cat"): Aula[] {
  const termos = normalizar(f.q).split(/\s+/).filter(Boolean);
  return todas.filter(
    (i) =>
      (ignorar === "formato" || f.formato === "todos" || i.formato === f.formato) &&
      (ignorar === "cat" || f.cat === "todas" || i.cat === f.cat) &&
      casa(i, termos),
  );
}

export const ordenar = (lista: Aula[], ordem: Ordem) => [...lista].sort(ORDENAR[ordem]);

/* ---------- As coleções do feed (§148) ----------
   Sem busca nem filtro, a grade se quebra por coleção: cada série, curso ou módulo com as suas aulas, e as
   transmissões gravadas juntas em "Replays" (o nome do formato no filtro). A ordem segue a escolhida: em Mais recentes
   e Mais antigos, a coleção entra onde está a sua primeira aula na lista ordenada (as Replays na frente, como no feed);
   em A–Z e Z–A, pelo nome da coleção. Dentro dela, as aulas na mesma ordem da lista. */
export type Colecao = { id: string; nome: string; raiz: Conteudo | null; aulas: Aula[] };

const NOME_REPLAYS = FORMATOS.find((f) => f.id === "replays")!.nome;

export function colecoes(lista: Aula[], ordem: Ordem): Colecao[] {
  const por = new Map<string, Colecao>();
  for (const a of lista) {
    const replay = a.raiz.tipo === "transmissao";
    const id = replay ? "replays" : a.raiz.id;
    let c = por.get(id);
    if (!c) por.set(id, (c = { id, nome: replay ? NOME_REPLAYS : titulo(a.raiz), raiz: replay ? null : a.raiz, aulas: [] }));
    c.aulas.push(a);
  }
  const out = [...por.values()];
  if (ordem === "az" || ordem === "za") {
    out.sort((x, y) => x.nome.localeCompare(y.nome, "pt-BR", { numeric: true, sensitivity: "base" }));
    if (ordem === "za") out.reverse();
  }
  return out;
}

/** "3 aulas", "18 episódios", "29 sequências", "3 replays": a contagem miúda ao lado do nome da coleção. */
export function contagemDaColecao(c: Colecao) {
  const n = c.aulas.length;
  const [um, varios] = !c.raiz
    ? ["replay", "replays"]
    : c.raiz.tipo === "sequencia"
      ? ["sequência", "sequências"]
      : c.aulas[0]?.item.tipo === "episodio_audio"
        ? ["episódio", "episódios"]
        : ["aula", "aulas"];
  return `${n} ${n === 1 ? um : varios}`;
}
