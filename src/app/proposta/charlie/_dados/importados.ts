// Documentos importados no Charlie (T-024, lote G, itens 4 e 5): PDF, DOCX, TXT, MD e foto viram estudos; e os
// textos criados no editor ("Novo texto"). Desde o auto-save (lote G, item 9) ficam guardados neste navegador
// (`./guardado`), com o PDF original como arquivo: recarregar não perde nada. No zip, o estudo ia para o servidor
// local e o PDF original para o armazenamento do navegador.
import type { Caderno } from "./biblioteca";
import { assinar, carregou, guardar, ler, urlDoArquivo } from "./guardado";

/** Marca-texto do leitor "PDF fiel": retângulos em % da página. */
export type RetPdf = { x: number; y: number; w: number; h: number };
export type MarcaPdf = { id: string; pag: number; rects: RetPdf[]; cor: string; trecho: string };
/** Nota do leitor: comentário (até 140 caracteres, com forma) ou anotação (título que vira a lombada + corpo). */
export type FormaNota = "arrow" | "flag" | "round" | "tab";
export type NotaPdf = {
  id: string;
  kind: "cmt" | "ann";
  pag: number;
  x: number;
  y: number;
  color: string;
  shape: FormaNota;
  text: string;
  title: string;
  html: string;
  trecho: string;
  /** As linhas do trecho (para acender na página ao passar o mouse na nota). */
  rects?: RetPdf[];
};
export type DadosPdf = { marcas: MarcaPdf[]; notas: NotaPdf[] };

export type Importado = Caderno & {
  /** Estudo salvo do leitor "PDF fiel": abre no leitor, com as marcas e as notas. */
  pdfFiel?: DadosPdf | null;
  /** O arquivo, para reabrir o leitor. */
  arquivo?: File | null;
};

let estudos: Importado[] = [];
/** PDFs abertos no leitor e ainda não salvos (id → arquivo). */
type Aberto = { arquivo: File | null; url: string; titulo: string };
let abertos = new Map<string, Aberto>();
let novasListas: { id: string; nome: string }[] = [];
/** PDFs abertos sem salvar que ficam guardados (os mais recentes; decisão nossa, para não encher o navegador). */
const MAX_ABERTOS = 5;

let cont = 0;
export const novoId = (prefixo: string) => `${prefixo}-${Date.now().toString(36)}${(cont++).toString(36)}${Math.random().toString(36).slice(2, 5)}`;

/* ---------- Guardado no navegador ---------- */
const CHAVE = "importados";
const CHAVE_ABERTOS = "pdfs-abertos";
type Salvo = { estudos: Importado[]; listas: { id: string; nome: string }[] };
let lido = false;
function sincronizar() {
  if (lido || !carregou()) return;
  lido = true;
  recarregar();
}
function recarregar() {
  const s = ler<Salvo>(CHAVE);
  if (s) {
    const daqui = estudos.filter((e) => !s.estudos.some((x) => x.id === e.id));
    /* o link do PDF original é refeito do arquivo guardado (o `blob:` antigo morreu com a página) */
    const vivos = s.estudos.map((e) => (e.arquivo && (!e.pdfUrl || e.pdfUrl.startsWith("blob:")) ? { ...e, pdfUrl: urlDoArquivo(e.arquivo) } : e));
    estudos = [...daqui, ...vivos];
    novasListas = [...novasListas.filter((l) => !s.listas.some((x) => x.id === l.id)), ...s.listas];
  }
  const a = ler<(Aberto & { id: string })[]>(CHAVE_ABERTOS);
  if (a) for (const x of a) if (!abertos.has(x.id)) abertos.set(x.id, { arquivo: x.arquivo, url: x.arquivo ? urlDoArquivo(x.arquivo) : x.url, titulo: x.titulo });
}
if (typeof window !== "undefined") {
  /* a carga do armazenamento e a outra aba */
  assinar(CHAVE, (remoto) => {
    if (!remoto) return;
    lido = true;
    recarregar();
  });
  assinar(CHAVE_ABERTOS, (remoto) => remoto && recarregar());
}
const persistir = () => guardar(CHAVE, { estudos: [...estudos], listas: [...novasListas] } satisfies Salvo, { avisarAqui: false });
const persistirAbertos = () =>
  guardar(
    CHAVE_ABERTOS,
    [...abertos].slice(-MAX_ABERTOS).map(([id, a]) => ({ id, ...a })),
    { avisarAqui: false },
  );

export const importados = () => (sincronizar(), estudos);
export const importadoPorId = (id: string | null | undefined) => (sincronizar(), id ? (estudos.find((c) => c.id === id) ?? null) : null);
export const listasCriadas = () => (sincronizar(), novasListas);

export function guardarEstudo(e: Importado) {
  sincronizar();
  const i = estudos.findIndex((x) => x.id === e.id);
  if (i >= 0) estudos[i] = e;
  else estudos.unshift(e);
  persistir();
  return e;
}
/** Muda campos de um importado (título, descrição, lista…), se existir. */
export function atualizarImportado(id: string, p: Partial<Importado>) {
  const e = importadoPorId(id);
  if (e) guardarEstudo({ ...e, ...p });
}
export function apagarImportado(id: string) {
  sincronizar();
  const antes = estudos.length;
  estudos = estudos.filter((e) => e.id !== id);
  if (estudos.length !== antes) persistir();
}

export function criarLista(nome: string) {
  sincronizar();
  const l = { id: novoId("g"), nome: nome.slice(0, 60) };
  novasListas.push(l);
  persistir();
  return l;
}

export function apagarListaCriada(id: string) {
  sincronizar();
  const antes = novasListas.length;
  novasListas = novasListas.filter((l) => l.id !== id);
  if (novasListas.length !== antes) persistir();
}

/** Abre um PDF no leitor sem salvar: devolve o id para a URL `/proposta/charlie/pdf?id=…`. */
export function abrirNoLeitor(arquivo: File | null, url: string, titulo: string) {
  sincronizar();
  const id = novoId("pdf");
  abertos.set(id, { arquivo, url: arquivo ? urlDoArquivo(arquivo) : url, titulo });
  if (abertos.size > MAX_ABERTOS) abertos = new Map([...abertos].slice(-MAX_ABERTOS));
  persistirAbertos();
  return id;
}
export const pdfAberto = (id: string | null | undefined) => (sincronizar(), id ? (abertos.get(id) ?? null) : null);

/** Estudo de texto vindo de um arquivo (o `Eo` do zip): título até 60 caracteres, sem coleção. */
export function estudoDeTexto(titulo: string, html: string, extra: Partial<Importado> = {}): Importado {
  return guardarEstudo({
    id: novoId("doc"),
    titulo: (titulo || "Documento").slice(0, 60),
    descricao: null,
    grupo: null,
    progresso: 0,
    capa: null,
    publicavel: false,
    tipo: extra.pdfUrl ? "pdf" : "texto",
    notas: 0,
    conteudo: html,
    margem: [],
    ...extra,
  });
}
