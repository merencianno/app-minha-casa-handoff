/* Conversão de documentos em estudo (T-024, lote G, item 4). Porta da importação do zip (Charlie-*.js: `Qc`, `Km`,
   `Lm`, `Wm`, `Xm`, `$m`), com os mesmos passos e as mesmas mensagens de progresso:
   - PDF: o texto de cada página pelo pdf.js, com tamanho, posição e negrito de cada linha; a página escaneada (sem
     texto e com imagem grande) passa por OCR (./ocr) e, se o OCR falhar, entra como imagem;
   - DOCX pelo mammoth; TXT e MD linha a linha;
   - a montagem: tira cabeçalho e rodapé repetidos, junta a hifenização, reconhece títulos pelo tamanho da letra,
     listas pelo marcador e parágrafos pelo espaço entre linhas.
   pdf.js e mammoth entram por import dinâmico: só pesam quando alguém importa um arquivo. */

export type LinhaTexto = { tipo?: undefined; texto: string; size: number; x?: number; y?: number; pagina?: number; bold?: boolean; quebraAntes?: boolean };
export type LinhaImg = { tipo: "img"; src: string; pagina?: number };
export type Linha = LinhaTexto | LinhaImg;
export type Bloco =
  | { tipo: "p" | "h1" | "h2" | "h3"; texto: string }
  | { tipo: "lista"; lista: "ul" | "ol"; itens: string[] }
  | { tipo: "pagina"; n: number }
  | { tipo: "img"; src: string };
export type Progresso = (msg: string, fracao?: number) => void;
export type Convertido = { html: string; titulo: string; blocos: Bloco[]; paginasPuladas: number; paginado: boolean };

/* ---------- pdf.js ---------- */

type Pdfjs = typeof import("pdfjs-dist");
let pdfjs: Pdfjs | null = null;
/** O pdf.js, carregado uma vez; o worker vem de public/charlie/ocr/ (scripts/copiar-ocr.mjs). */
export async function carregarPdfjs(): Promise<Pdfjs> {
  if (pdfjs) return pdfjs;
  const m = await import("pdfjs-dist");
  m.GlobalWorkerOptions.workerSrc = "/charlie/ocr/pdf.worker.min.js";
  pdfjs = m;
  return m;
}
export type DocPdf = Awaited<ReturnType<Pdfjs["getDocument"]>["promise"]>;
export type PaginaPdf = Awaited<ReturnType<DocPdf["getPage"]>>;

/** Promessa com prazo: devolve `seFalhar` se passar do tempo ou der erro (o `nn` do zip). */
export function comPrazo<T, F>(p: Promise<T> | T, ms: number, seFalhar: F): Promise<T | F> {
  return new Promise((ok) => {
    let feito = false;
    const t = setTimeout(() => {
      if (!feito) {
        feito = true;
        ok(seFalhar);
      }
    }, ms);
    Promise.resolve(p).then(
      (v) => {
        if (!feito) {
          feito = true;
          clearTimeout(t);
          ok(v);
        }
      },
      () => {
        if (!feito) {
          feito = true;
          clearTimeout(t);
          ok(seFalhar);
        }
      },
    );
  });
}

export const cancelado = () => new DOMException("Cancelado.", "AbortError");
const PRAZO_PAGINA = 15e3;
const PRAZO_OPERADORES = 15e3;
const PRAZO_IMAGEM = 5e3;
/** Abaixo disto, uma página com imagem grande conta como escaneada (o `Gc` do zip). */
const POUCO_TEXTO = 200;

/* ---------- Texto: normalização e montagem ---------- */

const LIGATURAS: Record<string, string> = { "ﬀ": "ff", "ﬁ": "fi", "ﬂ": "fl", "ﬃ": "ffi", "ﬄ": "ffl", "ﬅ": "ft", "ﬆ": "st" };
export function normalizar(t: string) {
  if (!t) return "";
  return t
    .replace(/[ﬀ-ﬆ]/g, (c) => LIGATURAS[c] || c)
    .replace(/[‘’‚‛]/g, "'")
    .replace(/[“”„‟]/g, '"')
    .replace(/[–—]/g, "—")
    .replace(/…/g, "…")
    .replace(/ /g, " ")
    .replace(/[-]/g, "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/[￰-￿]/g, "");
}
/** Linha ilegível: lixo de codificação ou sem nenhuma letra nem número. */
function ilegivel(t: string) {
  const n = (t || "").trim();
  return !n || (n.match(/[�]/g) || []).length / n.length > 0.4 || ((n.match(/[\p{L}\p{N}]/gu) || []).length === 0 && n.length > 2);
}
/** Linhas curtas que se repetem em metade das páginas (no mínimo 3): cabeçalho e rodapé. Números viram "#". */
function repetidas(porPagina: string[][]) {
  const conta: Record<string, number> = {};
  for (const pagina of porPagina) {
    const vistas = new Set<string>();
    for (const l of pagina) {
      const t = (l || "").trim();
      if (!t || t.length > 35) continue;
      const k = t.replace(/\d+/g, "#");
      if (!vistas.has(k)) {
        vistas.add(k);
        conta[k] = (conta[k] || 0) + 1;
      }
    }
  }
  const minimo = Math.max(3, porPagina.length * 0.5);
  return new Set(Object.keys(conta).filter((k) => conta[k] >= minimo));
}
const ehRepetida = (t: string, rep: Set<string>) => {
  const r = (t || "").trim();
  return !!r && r.length <= 35 && rep.has(r.replace(/\d+/g, "#"));
};
/** Junta duas linhas; "pala-" + "vra" vira "palavra". */
export function juntar(a: string, b: string) {
  return /[\p{L}]-$/u.test(a) && /^[\p{Ll}]/u.test(b) ? a.slice(0, -1) + b : a + " " + b;
}
const NUMERADA = /^(\d{1,2})[.)]\s+(.+)$/;
const LETRA = /^([a-z])[.)]\s+(.+)$/i;
const MARCADOR = /^([•·▪◦‣\-*])\s+(.+)$/;
function itemDeLista(t: string): { lista: "ul" | "ol"; texto: string } | null {
  let m;
  if ((m = t.match(NUMERADA))) return { lista: "ol", texto: m[2] };
  if ((m = t.match(MARCADOR))) return { lista: "ul", texto: m[2] };
  if ((m = t.match(LETRA))) return { lista: "ol", texto: m[2] };
  return null;
}
/** A margem esquerda do texto: o x do percentil 15. */
function margem(linhas: LinhaTexto[]) {
  const xs = linhas
    .map((l) => l.x)
    .filter((x): x is number => x != null)
    .sort((a, b) => a - b);
  return xs.length ? xs[Math.floor(xs.length * 0.15)] : 0;
}

/** A montagem do zip (`Lm`): linhas → blocos. `limiarTitulo`: quanto maior que a letra do corpo vira título
    (1,15 no PDF com texto; o OCR mede a altura da linha, então pede mais folga). */
export function montarBlocos(
  entrada: Linha[],
  {
    paginado = false,
    limiarTitulo = 1.15,
    recuo = true,
    folga = 1.5,
    soComFim = false,
  }: {
    paginado?: boolean;
    limiarTitulo?: number;
    /** o recuo abre parágrafo (na foto, a perspectiva entorta a margem: não) */
    recuo?: boolean;
    /** quantas entrelinhas de espaço separam parágrafos */
    folga?: number;
    /** na foto, o espaço só separa parágrafo depois de linha que fecha frase ou fica curta (a câmera estica o vão
        entre linhas cheias) */
    soComFim?: boolean;
  } = {},
): Bloco[] {
  let t: Linha[] = entrada
    .map((l) => (l.tipo === "img" ? l : { ...l, texto: normalizar(l.texto || "") }))
    .filter((l) => l.tipo === "img" || !ilegivel(l.texto));
  const porPagina: Record<number, string[]> = {};
  for (const l of t) if (l.tipo !== "img") (porPagina[l.pagina || 0] ||= []).push(l.texto);
  const rep = repetidas(Object.values(porPagina));
  t = t.filter((l) => l.tipo === "img" || !ehRepetida(l.texto, rep));

  const textos = t.filter((l): l is LinhaTexto => l.tipo !== "img");
  const tamanhos = textos
    .map((l) => l.size || 0)
    .filter(Boolean)
    .sort((a, b) => a - b);
  const corpo = tamanhos.length ? tamanhos[Math.floor(tamanhos.length / 2)] : 12;
  const maior = Math.max(...textos.map((l) => l.size || 0), corpo);
  const gaps: number[] = [];
  for (let i = 1; i < t.length; i++) {
    const a = t[i - 1];
    const b = t[i];
    if (a.tipo !== "img" && b.tipo !== "img" && a.pagina === b.pagina && a.texto && b.texto) {
      const d = Math.abs((a.y || 0) - (b.y || 0));
      if (d > 0 && d < 100) gaps.push(d);
    }
  }
  gaps.sort((a, b) => a - b);
  const entrelinha = gaps.length ? gaps[Math.floor(gaps.length / 2)] : 14;
  const esq = margem(textos);
  const comprimentos = textos.map((l) => l.texto.trim().length).sort((a, b) => a - b);
  const linhaCheia = comprimentos.length ? comprimentos[Math.floor(comprimentos.length / 2)] : 60;
  const fechaOuCurta = (t: string) => /[.!?:;…"”')\]]$/.test(t) || t.length < linhaCheia * 0.7;

  const out: Bloco[] = [];
  let par: string[] = [];
  let paginaAtual: number | null = null;
  let lista: { tipo: "lista"; lista: "ul" | "ol"; itens: string[] } | null = null;
  const fecharPar = () => {
    if (!par.length) return;
    let s = par[0];
    for (let i = 1; i < par.length; i++) s = juntar(s, par[i]);
    s = s.replace(/\s+/g, " ").trim();
    if (s) out.push({ tipo: "p", texto: s });
    par = [];
  };
  const fecharLista = () => {
    if (lista && lista.itens.length) out.push(lista);
    lista = null;
  };
  const fechar = () => {
    fecharPar();
    fecharLista();
  };
  const pagina = (n?: number) => {
    if (paginado && n != null && n !== paginaAtual) {
      fechar();
      out.push({ tipo: "pagina", n });
      paginaAtual = n;
    }
  };

  for (let i = 0; i < t.length; i++) {
    const l = t[i];
    if (l.tipo === "img") {
      fechar();
      pagina(l.pagina);
      out.push({ tipo: "img", src: l.src });
      continue;
    }
    const s = (l.texto || "").trim();
    if (!s) {
      fechar();
      continue;
    }
    pagina(l.pagina);
    if (l.quebraAntes) fecharPar();
    const tam = l.size || corpo;
    const rel = tam / corpo;
    const curta = s.length < 80;
    if (curta && rel >= limiarTitulo) {
      const r = tam / maior;
      fechar();
      out.push({ tipo: r >= 0.92 ? "h1" : r >= 0.66 ? "h2" : "h3", texto: s });
      continue;
    }
    const item = itemDeLista(s);
    if (l.bold && curta && rel >= 0.95 && !item) {
      fechar();
      out.push({ tipo: "h3", texto: s });
      continue;
    }
    if (item) {
      fecharPar();
      if (!lista || lista.lista !== item.lista) {
        fecharLista();
        lista = { tipo: "lista", lista: item.lista, itens: [] };
      }
      lista.itens.push(item.texto);
      // a continuação recuada de um item entra nele
      for (;;) {
        const prox = t[i + 1];
        if (!prox || prox.tipo === "img") break;
        const pt = (prox.texto || "").trim();
        if (!pt || itemDeLista(pt) || prox.quebraAntes) break;
        if (!((prox.x || 0) > esq + 6 && Math.abs((t[i] as LinhaTexto).y! - (prox.y || 0)) < entrelinha * 1.5)) break;
        lista.itens[lista.itens.length - 1] = juntar(lista.itens[lista.itens.length - 1], pt);
        i++;
      }
      continue;
    }
    fecharLista();
    if (recuo && l.x != null && l.x > esq + 8 && par.length) fecharPar(); // recuo abre parágrafo
    par.push(s);
    const prox = t[i + 1];
    let fim = false;
    if (!prox || prox.tipo === "img" || !(prox.texto || "").trim()) fim = true;
    else if (prox.pagina === l.pagina) {
      const d = Math.abs((l.y || 0) - (prox.y || 0));
      const recuado = recuo && prox.x != null && prox.x > esq + 8;
      if (
        (soComFim ? d > entrelinha * 1.12 && fechaOuCurta(s) : d > entrelinha * folga) ||
        recuado ||
        itemDeLista(prox.texto.trim()) ||
        (/[.!?][")'’]?$/.test(s) && /^[A-ZÀ-Þ"]/.test(prox.texto.trim()) && d > entrelinha * 1.15)
      )
        fim = true;
    }
    if (fim) fecharPar();
  }
  fechar();
  // título em duas linhas ("Educação financeira" / "para a família"): o mesmo nível, sem ponto, e a segunda em
  // minúscula viram um título só (decisão nossa; o zip deixava dois)
  const juntos: Bloco[] = [];
  for (const b of out) {
    const a = juntos[juntos.length - 1];
    if (a && a.tipo === b.tipo && (b.tipo === "h1" || b.tipo === "h2" || b.tipo === "h3") && "texto" in a && !/[.!?:;]$/.test(a.texto) && /^\p{Ll}/u.test(b.texto))
      a.texto = juntar(a.texto, b.texto);
    else juntos.push(b);
  }
  return juntos.filter((b) => (b.tipo === "lista" ? b.itens.length : b.tipo === "img" || b.tipo === "pagina" || !!b.texto));
}

export const escapar = (t: string) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Blocos → HTML do editor (o `Wm` do zip). Sem H1 no texto, o título do arquivo vira o H1. */
export function htmlDosBlocos(blocos: Bloco[], titulo?: string) {
  const r: string[] = [];
  if (titulo && !blocos.some((b) => b.tipo === "h1")) r.push(`<h1>${escapar(titulo)}</h1>`);
  for (const b of blocos) {
    if (b.tipo === "pagina") r.push(`<div class="ed-pagebreak" data-page="${b.n}" contenteditable="false"></div>`);
    else if (b.tipo === "img") r.push(`<p><img src="${b.src}" alt="" /></p>`);
    else if (b.tipo === "lista") r.push(`<${b.lista}>${b.itens.map((i) => `<li>${escapar(i)}</li>`).join("")}</${b.lista}>`);
    else r.push(`<${b.tipo}>${escapar(b.texto)}</${b.tipo}>`);
  }
  return r.join("\n");
}

/* ---------- PDF ---------- */

/** Pixels de uma imagem do PDF → PNG (o `Ym` do zip). */
function imagemParaPng(img: { width?: number; height?: number; bitmap?: ImageBitmap; data?: Uint8Array | Uint8ClampedArray }) {
  try {
    const w = img.width || 0;
    const h = img.height || 0;
    if (!w || !h) return null;
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d")!;
    const bmp = img.bitmap || (typeof ImageBitmap !== "undefined" && img instanceof ImageBitmap ? img : null);
    if (bmp) {
      ctx.drawImage(bmp, 0, 0, w, h);
      return c.toDataURL("image/png");
    }
    const d = img.data;
    if (!d) return null;
    const n = w * h;
    const out = ctx.createImageData(w, h);
    if (d.length === n * 4) out.data.set(d);
    else if (d.length === n * 3) for (let a = 0, b = 0; a < d.length; a += 3, b += 4) (out.data[b] = d[a]), (out.data[b + 1] = d[a + 1]), (out.data[b + 2] = d[a + 2]), (out.data[b + 3] = 255);
    else if (d.length === n) for (let a = 0, b = 0; a < n; a++, b += 4) (out.data[b] = out.data[b + 1] = out.data[b + 2] = d[a]), (out.data[b + 3] = 255);
    else return null;
    ctx.putImageData(out, 0, 0);
    return c.toDataURL("image/png");
  } catch {
    return null;
  }
}

type ImagemPdf = { width?: number; height?: number; bitmap?: ImageBitmap; data?: Uint8Array | Uint8ClampedArray };
/** Se o operador `i` desenha uma imagem, devolve as dimensões e os pixels (o `Vc` do zip). */
export async function imagemDoOperador(page: PaginaPdf, m: Pdfjs, ops: { fnArray: number[]; argsArray: unknown[] }, i: number) {
  const fn = ops.fnArray[i];
  const O = m.OPS as Record<string, number>;
  const objeto = fn === O.paintImageXObject || fn === O.paintImageXObjectRepeat;
  const direta = [O.paintInlineImageXObject, O.paintInlineImageXObjectGroup, O.paintImageMaskXObject, O.paintImageMaskXObjectRepeat, O.paintSolidColorImageMask].includes(fn);
  if (!objeto && !direta) return { ehImagem: false, imagem: null as ImagemPdf | null, incompleta: false };
  if (direta) return { ehImagem: true, imagem: primeiraComDimensao(ops.argsArray[i]), incompleta: false };
  const nome = (ops.argsArray[i] as unknown[] | undefined)?.[0] as string;
  const obj = await comPrazo(
    new Promise<ImagemPdf | null>((ok) => {
      try {
        (page.objs as unknown as { get: (n: string, cb: (v: ImagemPdf) => void) => void }).get(nome, ok);
      } catch {
        ok(null);
      }
    }),
    PRAZO_IMAGEM,
    null,
  );
  return { ehImagem: true, imagem: obj, incompleta: obj == null };
}
function primeiraComDimensao(v: unknown, prof = 0): ImagemPdf | null {
  if (!v || prof > 3) return null;
  if (typeof v === "object" && Number((v as ImagemPdf).width) > 0 && Number((v as ImagemPdf).height) > 0) return v as ImagemPdf;
  if (!Array.isArray(v)) return null;
  for (const x of v) {
    const r = primeiraComDimensao(x, prof + 1);
    if (r) return r;
  }
  return null;
}

export type InfoPagina = { chars: number; temImagemGrande: boolean; temImagem?: boolean; inspecaoIncompleta: boolean };
/** Quais páginas são digitalização (o `cs` do zip). Se o PDF inteiro tem menos de 40 caracteres por página, todas. */
export function paginasEscaneadas(info: InfoPagina[]) {
  const n = info.map((p) => ({ ...p, temImagem: p.temImagemGrande || !!p.temImagem }));
  let precisa = n.map((p) => (p.chars === 0 && p.temImagem) || ((p.temImagemGrande || p.inspecaoIncompleta) && p.chars < POUCO_TEXTO));
  const total = n.reduce((s, p) => s + p.chars, 0);
  if (n.length > 0 && total < n.length * 40) precisa = n.map(() => true);
  const quantas = precisa.filter(Boolean).length;
  return { precisaOcr: precisa, paginasEscaneadas: quantas, deveOferecer: quantas > 0, textoTotal: total };
}

/** Uma página renderizada num canvas (escala 2, como o zip). */
export async function renderizar(page: PaginaPdf, escala = 2) {
  const vp = page.getViewport({ scale: escala });
  const c = document.createElement("canvas");
  c.width = Math.ceil(vp.width);
  c.height = Math.ceil(vp.height);
  await page.render({ canvas: c, canvasContext: c.getContext("2d")!, viewport: vp }).promise;
  return c;
}

/** OCR das páginas escaneadas; vem de ./ocr (importado sob demanda). Devolve as linhas por página. */
export type OcrDePaginas = (doc: DocPdf, precisa: boolean[], progresso: Progresso | undefined, sinal?: AbortSignal) => Promise<{ porPagina: Map<number, Linha[]>; puladas: number }>;

/** O texto do PDF (o `Km` do zip): linhas com tamanho, posição e negrito; as imagens grandes de páginas com texto;
    as páginas escaneadas pelo OCR. */
export async function lerPdf(dados: ArrayBuffer, progresso?: Progresso, sinal?: AbortSignal) {
  const m = await carregarPdfjs();
  const doc = await m.getDocument({ data: new Uint8Array(dados) }).promise;
  const paginas: { linhas: LinhaTexto[]; imgs: LinhaImg[]; chars: number; temImagemGrande: boolean; inspecaoIncompleta: boolean }[] = [];
  let puladas = 0;
  for (let n = 1; n <= doc.numPages; n++) {
    if (sinal?.aborted) throw cancelado();
    progresso?.(`Lendo página ${n} de ${doc.numPages}…`, (n / doc.numPages) * 0.5);
    let incompleta = false;
    const r = await comPrazo(
      (async () => {
        const page = await doc.getPage(n);
        return { page, tc: await page.getTextContent() };
      })(),
      PRAZO_PAGINA,
      null,
    );
    if (!r) {
      paginas.push({ linhas: [], imgs: [], chars: 0, temImagemGrande: false, inspecaoIncompleta: true });
      puladas++;
      continue;
    }
    const { page, tc } = r;
    const estilos = (tc.styles || {}) as Record<string, { fontFamily?: string }>;
    let atual: LinhaTexto | null = null;
    let yAnt: number | null = null;
    let chars = 0;
    const linhas: LinhaTexto[] = [];
    for (const it of tc.items) {
      if (!("str" in it)) continue;
      const y = Math.round(it.transform[5]);
      const x = Math.round(it.transform[4]);
      const tam = Math.hypot(it.transform[2], it.transform[3]);
      const fonte = ((estilos[it.fontName]?.fontFamily || it.fontName || "") as string).toLowerCase();
      const negrito = /bold|black|heavy|semibold|700|800|900/.test(fonte);
      chars += (it.str || "").length;
      if (yAnt === null || Math.abs(y - yAnt) > 3) {
        if (atual) linhas.push(atual);
        atual = { texto: it.str, size: tam, x, y, pagina: n, bold: negrito };
      } else if (atual) {
        atual.texto += it.str;
        atual.size = Math.max(atual.size, tam);
        if (x < (atual.x ?? x)) atual.x = x;
      }
      yAnt = y;
    }
    if (atual) linhas.push(atual);
    const imgs: LinhaImg[] = [];
    let grande = false;
    try {
      const ops = await comPrazo(page.getOperatorList(), PRAZO_OPERADORES, null);
      if (!ops) incompleta = true;
      else
        for (let i = 0; i < ops.fnArray.length; i++) {
          const im = await imagemDoOperador(page, m, ops, i);
          if (!im.ehImagem) continue;
          if (im.incompleta) {
            incompleta = true;
            continue;
          }
          const w = im.imagem;
          if (w && (w.width || 0) > 60 && (w.height || 0) > 60) {
            const g = (w.width || 0) >= 200 && (w.height || 0) >= 200;
            if (g) grande = true;
            if (!(g && chars < POUCO_TEXTO)) {
              const src = imagemParaPng(w);
              if (src) imgs.push({ tipo: "img", src, pagina: n });
            }
          }
        }
    } catch {
      incompleta = true;
    }
    if (incompleta) puladas++;
    paginas.push({ linhas, imgs, chars, temImagemGrande: grande, inspecaoIncompleta: incompleta });
  }
  const { precisaOcr } = paginasEscaneadas(paginas);
  if (sinal?.aborted) throw cancelado();
  const ocr = precisaOcr.some(Boolean) ? await (await ocrSobDemanda())(doc, precisaOcr, progresso, sinal) : { porPagina: new Map<number, Linha[]>(), puladas: 0 };
  const linhas: Linha[] = [];
  paginas.forEach((p, i) => {
    const n = i + 1;
    if (precisaOcr[i] && ocr.porPagina.has(n)) linhas.push(...ocr.porPagina.get(n)!);
    else {
      linhas.push(...p.linhas, ...p.imgs);
    }
    linhas.push({ texto: "", size: 0 });
  });
  return { linhas, paginasPuladas: puladas + ocr.puladas, soOcr: precisaOcr.every(Boolean) };
}

/** O OCR (./ocr, com o Tesseract) só é carregado quando um PDF tem página escaneada. */
async function ocrSobDemanda(): Promise<OcrDePaginas> {
  return (await import("./ocr")).ocrDePaginas;
}

/* ---------- DOCX, TXT, MD ---------- */

/** DOCX pelo mammoth (o `Xm` do zip): títulos viram tamanhos, listas ganham o marcador, negrito inteiro vira H3. */
async function lerDocx(dados: ArrayBuffer, progresso?: Progresso): Promise<Linha[]> {
  progresso?.("Convertendo documento Word…", 0.5);
  const mammoth = (await import("mammoth")).default ?? (await import("mammoth"));
  const { value } = await mammoth.convertToHtml({ arrayBuffer: dados });
  const div = document.createElement("div");
  div.innerHTML = value;
  const out: Linha[] = [];
  const TAM: Record<string, number> = { H1: 22, H2: 17, H3: 14, H4: 13, P: 11, LI: 11 };
  div.querySelectorAll("h1,h2,h3,h4,p,li,img").forEach((el) => {
    if (el.tagName === "IMG") {
      const src = (el as HTMLImageElement).getAttribute("src");
      if (src) out.push({ tipo: "img", src });
      return;
    }
    const t = (el.textContent || "").trim();
    if (!t) return;
    if (el.tagName === "LI") {
      const ol = el.closest("ol");
      const n = ol ? Array.from(ol.querySelectorAll(":scope > li")).indexOf(el) + 1 : null;
      out.push({ texto: (n ? n + ". " : "• ") + t, size: 11, x: 40 });
    } else {
      const forte = el.querySelector("strong,b");
      const negrito = /^(H[1-4])$/.test(el.tagName) || (!!forte && el.textContent!.trim() === forte.textContent!.trim());
      out.push({ texto: t, size: TAM[el.tagName] || 11, bold: negrito });
    }
  });
  return out;
}

/** TXT linha a linha (o `$m` do zip). No MD, "#", "##" e "###" viram títulos (decisão nossa: o zip lia o MD como
    texto puro e o "#" ficava no parágrafo). */
function lerTexto(dados: ArrayBuffer, md: boolean): Linha[] {
  return new TextDecoder("utf-8")
    .decode(dados)
    .split(/\n/)
    .map((l) => {
      const h = md ? l.match(/^(#{1,3})\s+(.+)$/) : null;
      if (h) return { texto: h[2].replace(/[*_`]/g, ""), size: [22, 17, 14][h[1].length - 1], bold: true };
      return { texto: md ? l.replace(/\*\*([^*]+)\*\*/g, "$1").replace(/(^|\W)[*_]([^*_]+)[*_](?=\W|$)/g, "$1$2").replace(/`([^`]+)`/g, "$1") : l, size: 12 };
    });
}

/* ---------- Foto (a página promete "Transforme fotos em textos"; nem o zip tinha) ---------- */

const EXT_IMAGEM = ["jpg", "jpeg", "png", "webp", "gif", "bmp", "heic", "heif"];
export const ehImagem = (f: File) => f.type.startsWith("image/") || EXT_IMAGEM.includes(extensao(f.name));
const ehHeic = (f: File) => /hei[cf]/i.test(f.type) || ["heic", "heif"].includes(extensao(f.name));

/** A foto num canvas, com o lado maior entre 1.600 e 2.600 px (o tamanho em que o Tesseract lê melhor). A
    orientação da câmera (EXIF) é respeitada; HEIC, que só o Safari abre, passa pelo heic2any. */
export async function fotoNoCanvas(arquivo: File, progresso?: Progresso) {
  let bmp: ImageBitmap | null = null;
  try {
    bmp = await createImageBitmap(arquivo, { imageOrientation: "from-image" });
  } catch {
    if (!ehHeic(arquivo)) throw new Error("Não foi possível ler este arquivo.");
    progresso?.("Convertendo a foto HEIC…", 0.15); // proposta de texto
    const heic2any = (await import("heic2any")).default;
    const jpg = (await heic2any({ blob: arquivo, toType: "image/jpeg", quality: 0.92 })) as Blob;
    bmp = await createImageBitmap(jpg, { imageOrientation: "from-image" });
  }
  const maior = Math.max(bmp.width, bmp.height);
  const k = maior > 2600 ? 2600 / maior : maior < 1600 ? 1600 / maior : 1;
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close?.();
  return c;
}

async function lerFoto(arquivo: File, progresso?: Progresso, sinal?: AbortSignal): Promise<Linha[]> {
  progresso?.("Abrindo a foto…", 0.08); // proposta de texto
  const canvas = await fotoNoCanvas(arquivo, progresso);
  if (sinal?.aborted) throw cancelado();
  const linhas = await (await import("./ocr")).ocrDeImagem(canvas, progresso, sinal);
  // na foto, o parágrafo do Tesseract parte a última linha curta; quem decide é o espaço entre as linhas
  return linhas.map((l) => ({ ...l, quebraAntes: false }));
}

/* ---------- Entrada ---------- */

export const extensao = (nome: string) => (nome.split(".").pop() || "").toLowerCase();
export const semExtensao = (nome: string) => (nome || "documento").replace(/\.[^.]+$/, "");
export const ehPdf = (f: File) => extensao(f.name) === "pdf" || f.type === "application/pdf";

/** Arquivo → estudo (o `Qc` do zip; a foto é nossa). */
export async function converterArquivo(arquivo: File, progresso?: Progresso, sinal?: AbortSignal): Promise<Convertido> {
  const nome = arquivo.name || "documento";
  const titulo = semExtensao(nome);
  const dados = await arquivo.arrayBuffer();
  const ext = extensao(nome);
  let linhas: Linha[];
  let puladas = 0;
  let limiar = 1.15;
  let recuo = true;
  const folga = 1.5;
  let soComFim = false;
  const pdf = ehPdf(arquivo);
  if (pdf) {
    const r = await lerPdf(dados, progresso, sinal);
    linhas = r.linhas;
    puladas = r.paginasPuladas;
    if (r.soOcr) limiar = 1.2; // a altura da linha do OCR varia com ascendentes e descendentes
  } else if (ext === "docx" || arquivo.type.includes("wordprocessing")) linhas = await lerDocx(dados, progresso);
  else if (ext === "txt" || ext === "md" || arquivo.type.startsWith("text/")) linhas = lerTexto(dados, ext === "md");
  else if (ehImagem(arquivo)) {
    linhas = await lerFoto(arquivo, progresso, sinal);
    limiar = 1.2;
    recuo = false;
    soComFim = true;
  } else throw new Error("Formato não suportado: ." + ext + ". Use PDF, DOCX ou TXT.");
  progresso?.("Montando no editor…", 0.92);
  const blocos = montarBlocos(linhas, { paginado: pdf, limiarTitulo: limiar, recuo, folga, soComFim });
  if (!blocos.length) throw new Error("Não encontramos texto neste arquivo.");
  return { html: htmlDosBlocos(blocos, titulo), titulo, blocos, paginasPuladas: puladas, paginado: pdf };
}
