"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AlertCircle, AlertTriangle, ArrowLeft, Eraser, ExternalLink, MessageSquare, Minus, Plus, Save, ScanText, Sparkles, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { IconeVivo } from "@/components/casa";
import type { Cor } from "../../_dados/biblioteca";
import { guardar, iniciar, ler, urlDoArquivo } from "../../_dados/guardado";
import { SeloSalvo } from "../SeloSalvo";
import { atualizarImportado, estudoDeTexto, guardarEstudo, importadoPorId, novoId, pdfAberto, type DadosPdf, type MarcaPdf, type NotaPdf, type RetPdf } from "../../_dados/importados";
import { btn, COR_NOTA } from "../ui";
import { CORES_GRIFO, ICONE_ANOTAR, IconeTraco } from "../editor/notas";
import { EditorNotaPdf, MargemPdf, type EdicaoPdf } from "./NotasPdf";
import { Barra, EXEMPLOS, Girando, arquivoDeExemplo } from "./AdicionarDocumento";
import { carregarPdfjs, comPrazo, converterArquivo, imagemDoOperador, paginasEscaneadas, renderizar, type Convertido, type InfoPagina } from "./converter";
import { SalvarNaBiblioteca } from "./SalvarNaBiblioteca";

const LIMITE_TRECHOS = 60; // o `tf` do zip: acima disto, "Este documento é grande"

/* Leitor "PDF fiel" (T-024, lote G, item 4): o `of` do zip. O PDF original página a página (pdf.js), com
   marca-texto sobre o texto da página, e as duas saídas para estudo editável: "Reconhecer texto (OCR)" e "Texto
   inteligente (I.A)". "Salvar na biblioteca (com notas e marcações)" guarda o PDF com as marcas; "Abrir o PDF
   original em uma nova aba". Textos de interface literais do zip; o que o zip não tinha está marcado. A I.A do "Texto
   inteligente" é de exemplo (./inteligente): a limpeza é real e determinística, a reescrita por modelo é simulada.
   Diferenças, decisões nossas: o leitor mora dentro da casca (barra de vidro do Charlie), não em tela cheia; no
   toque, um toque marca a linha (arrastar rola a página); a borracha "Tirar o marca-texto" (o zip só sobrepunha
   uma cor nova). */

/** Item de texto da página, em pixels da página renderizada na escala 2. */
type Item = { s: string; x: number; y: number; w: number; h: number };
export type PaginaLida = { num: number; w: number; h: number; url: string; itens: Item[] };
type Selecao = { pag: number; rects: RetPdf[]; trecho: string; idx: number[] };
type Etapa = { msg: string; prog: number } | null;

const ESCALA = 2;
/** Tons de marca-texto: os do editor (GRIFOS), que leem como caneta sobre o papel. */
/* §357 (T-040): quatro canetas (amarelo, vermelho, azul, verde); as cores antigas dos exemplos leem como a caneta mais
   perto (laranja e rosa → vermelho, roxo → azul). Translúcidas sobre o texto (a página fica legível por baixo). */
export const GRIFO: Record<Cor, string> = {
  amarelo: "rgb(255 221 51 / 0.55)",
  vermelho: "rgb(240 84 84 / 0.42)",
  azul: "rgb(66 140 255 / 0.4)",
  verde: "rgb(64 196 96 / 0.42)",
  laranja: "rgb(240 84 84 / 0.42)",
  rosa: "rgb(240 84 84 / 0.42)",
  roxo: "rgb(66 140 255 / 0.4)",
};
const ZOOM_MIN = 0.5;
const ZOOM_MAX = 2;

/** `chave`: onde as marcas, as notas e a posição deste PDF ficam guardadas (auto-save, lote G item 9). */
export type Fonte = { arquivo: File | null; url: string | null; titulo: string; salvoId: string | null; dados: DadosPdf | null; chave: string };
/** Onde se parou no PDF (o `readPos` do zip, por página): a página do topo, quanto dela já passou e o zoom. */
type PosicaoPdf = { pag: number; dentro: number; zoom: number };

/** Resolve o PDF da URL: um salvo na biblioteca, um aberto (e guardado neste navegador) ou um exemplo. */
export async function resolverFonte(id: string | null, exemplo: string | null): Promise<Fonte | null> {
  await iniciar();
  const marcado = (chave: string, dados: DadosPdf | null) => ler<DadosPdf>(`pdf:${chave}`) ?? dados;
  if (exemplo) {
    const x = exemplo === "texto" ? EXEMPLOS[1] : EXEMPLOS[0];
    const arquivo = await arquivoDeExemplo(x.url, x.tipo);
    const chave = `exemplo-${exemplo === "texto" ? "texto" : "escaneado"}`;
    return { arquivo, url: x.url, titulo: arquivo.name.replace(/\.pdf$/i, ""), salvoId: null, dados: marcado(chave, null), chave };
  }
  const salvo = importadoPorId(id);
  if (salvo?.pdfFiel) return { arquivo: salvo.arquivo ?? null, url: salvo.pdfUrl ?? null, titulo: salvo.titulo, salvoId: salvo.id, dados: marcado(salvo.id, salvo.pdfFiel), chave: salvo.id };
  const aberto = pdfAberto(id);
  if (aberto && id) return { arquivo: aberto.arquivo, url: aberto.url, titulo: aberto.titulo, salvoId: null, dados: marcado(id, null), chave: id };
  return null;
}

export function LeitorPdf({ fonte }: { fonte: Fonte }) {
  const router = useRouter();
  const [arquivo, setArquivo] = useState<File | null>(fonte.arquivo);
  const [paginas, setPaginas] = useState<PaginaLida[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [carga, setCarga] = useState({ feito: 0, total: 0 });
  const [erroAbrir, setErroAbrir] = useState("");
  const [escaneadas, setEscaneadas] = useState({ quantas: 0, oferecer: false });
  const [avisoFechado, setAvisoFechado] = useState(false);
  /* auto-save: marcas, notas, página e zoom deste PDF */
  const chavePdf = `pdf:${fonte.chave}`;
  const chavePos = `pos:pdf:${fonte.chave}`;
  const [zoom, setZoom] = useState(() => ler<PosicaoPdf>(chavePos)?.zoom ?? 1);
  const [larguraBase, setLarguraBase] = useState(794);
  const [marcas, setMarcas] = useState<MarcaPdf[]>(fonte.dados?.marcas ?? []);
  const [notas, setNotas] = useState<NotaPdf[]>(fonte.dados?.notas ?? []);
  const [ed, setEd] = useState<EdicaoPdf | null>(null);
  const [realce, setRealce] = useState<NotaPdf | null>(null);
  const [lado, setLado] = useState(false);
  const [sel, setSel] = useState<Selecao | null>(null);
  const [previa, setPrevia] = useState<Selecao | null>(null);
  const [etapa, setEtapa] = useState<Etapa>(null);
  const [erro, setErro] = useState("");
  const [confirmar, setConfirmar] = useState<"fiel" | "ia" | null>(null);
  const [grande, setGrande] = useState<{ conv: Convertido; total: number } | null>(null);
  const [salvar, setSalvar] = useState(false);
  const [salvoId, setSalvoId] = useState<string | null>(fonte.salvoId);
  const vivo = useRef(true);
  const abortar = useRef<AbortController | null>(null);
  const arrasto = useRef<{ pag: PaginaLida; ini: { x: number; y: number }; el: HTMLElement; tipo: string; moveu: boolean } | null>(null);

  useEffect(() => {
    vivo.current = true; // o StrictMode monta duas vezes
    return () => {
      vivo.current = false;
      abortar.current?.abort();
    };
  }, []);

  /* A margem cabe ao lado da página a partir de 1024 px; abaixo, as notas vão para baixo dela. */
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const f = () => setLado(mq.matches);
    f();
    mq.addEventListener("change", f);
    return () => mq.removeEventListener("change", f);
  }, []);

  /* O arquivo: quando só há a URL (estudo salvo), baixa da própria aba. */
  useEffect(() => {
    if (arquivo || !fonte.url) return;
    let ok = true;
    fetch(fonte.url)
      .then((r) => r.blob())
      .then((b) => ok && setArquivo(new File([b], `${fonte.titulo}.pdf`, { type: "application/pdf" })))
      .catch(() => ok && (setErroAbrir("O PDF original não está disponível"), setCarregando(false)));
    return () => {
      ok = false;
    };
  }, [arquivo, fonte.url, fonte.titulo]);

  /* Abre e renderiza página a página (o efeito de abertura do zip), medindo o texto e as imagens de cada uma para
     saber se é digitalização. */
  useEffect(() => {
    if (!arquivo) return;
    let ok = true;
    const urls: string[] = [];
    (async () => {
      try {
        const m = await carregarPdfjs();
        const doc = await m.getDocument({ data: new Uint8Array(await arquivo.arrayBuffer()) }).promise;
        const info: InfoPagina[] = [];
        const lidas: PaginaLida[] = [];
        if (ok) setCarga({ feito: 0, total: doc.numPages });
        for (let n = 1; n <= doc.numPages; n++) {
          if (!ok) return;
          const page = await doc.getPage(n);
          if (n === 1) setLarguraBase(Math.round(page.getViewport({ scale: 1 }).width * (96 / 72)));
          const vp = page.getViewport({ scale: ESCALA });
          const canvas = await renderizar(page, ESCALA);
          const tc = await page.getTextContent();
          let grande = false;
          let incompleta = false;
          try {
            const ops = await comPrazo(page.getOperatorList(), 15e3, null);
            if (!ops) incompleta = true;
            else
              for (let i = 0; i < ops.fnArray.length; i++) {
                const im = await imagemDoOperador(page, m, ops, i);
                if (!im.ehImagem) continue;
                if (im.incompleta) {
                  incompleta = true;
                  continue;
                }
                if ((im.imagem?.width || 0) >= 200 && (im.imagem?.height || 0) >= 200) {
                  grande = true;
                  break;
                }
              }
          } catch {
            incompleta = true;
          }
          let chars = 0;
          const itens: Item[] = [];
          const ctx = document.createElement("canvas").getContext("2d")!;
          for (const it of tc.items) {
            if (!("str" in it) || !it.str) continue;
            chars += it.str.length;
            const t = m.Util.transform(vp.transform, it.transform);
            const h = Math.hypot(t[2], t[3]);
            ctx.font = `${h}px sans-serif`;
            const w = (it.width || 0) * ESCALA || ctx.measureText(it.str).width;
            itens.push({ s: it.str, x: t[4], y: t[5] - h, w, h });
          }
          itens.sort((a, b) => (Math.abs(a.y - b.y) < Math.max(a.h, b.h) * 0.5 ? a.x - b.x : a.y - b.y));
          info.push({ chars, temImagemGrande: grande, inspecaoIncompleta: incompleta });
          const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
          const url = blob ? URL.createObjectURL(blob) : canvas.toDataURL("image/png");
          if (blob) urls.push(url);
          lidas.push({ num: n, w: vp.width, h: vp.height, url, itens });
          if (ok) {
            setPaginas([...lidas]);
            setCarga({ feito: n, total: doc.numPages });
          }
          await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
        }
        if (ok) {
          const e = paginasEscaneadas(info);
          setEscaneadas({ quantas: e.paginasEscaneadas, oferecer: e.deveOferecer });
          setCarregando(false);
        }
      } catch (e) {
        if (ok) {
          setErroAbrir((e as Error).message || "Não foi possível abrir o PDF.");
          setCarregando(false);
        }
      }
    })();
    return () => {
      ok = false;
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [arquivo]);

  /* ---------- Seleção sobre o texto da página (o `vt`/`It`/`kt`/`qt`/`dt` do zip) ---------- */
  const pontoNaPagina = (el: HTMLElement, pg: PaginaLida, cx: number, cy: number) => {
    const r = el.getBoundingClientRect();
    const k = r.width / pg.w;
    return { x: (cx - r.left) / k, y: (cy - r.top) / k };
  };
  const itemPerto = (itens: Item[], p: { x: number; y: number }) => {
    let dentro = -1;
    let naLinha = -1;
    let dLinha = Infinity;
    let maisPerto = -1;
    let dPerto = Infinity;
    for (let i = 0; i < itens.length; i++) {
      const it = itens[i];
      const dy = Math.abs(it.y + it.h / 2 - p.y);
      const dx = p.x < it.x ? it.x - p.x : p.x > it.x + it.w ? p.x - (it.x + it.w) : 0;
      if (p.x >= it.x && p.x <= it.x + it.w && p.y >= it.y && p.y <= it.y + it.h) {
        dentro = i;
        break;
      }
      if (dy < it.h * 0.7 && dx < dLinha) {
        dLinha = dx;
        naLinha = i;
      }
      const d = dy * dy + dx * dx;
      if (d < dPerto) {
        dPerto = d;
        maisPerto = i;
      }
    }
    return dentro >= 0 ? dentro : naLinha >= 0 ? naLinha : maisPerto;
  };
  const selecionar = (pg: PaginaLida, a: { x: number; y: number }, b: { x: number; y: number }): Selecao | null => {
    let i = itemPerto(pg.itens, a);
    let j = itemPerto(pg.itens, b);
    if (i < 0 || j < 0) return null;
    if (i > j) [i, j] = [j, i];
    const idx: number[] = [];
    for (let k = i; k <= j; k++) idx.push(k);
    const linhas: { x: number; r: number; y: number; b: number }[] = [];
    for (const k of idx) {
      const it = pg.itens[k];
      const l = linhas.find((q) => Math.abs(q.y - it.y) < it.h * 0.6);
      if (l) {
        l.x = Math.min(l.x, it.x);
        l.r = Math.max(l.r, it.x + it.w);
        l.y = Math.min(l.y, it.y);
        l.b = Math.max(l.b, it.y + it.h);
      } else linhas.push({ x: it.x, r: it.x + it.w, y: it.y, b: it.y + it.h });
    }
    const rects = linhas.map((l) => ({ x: (l.x / pg.w) * 100, y: (l.y / pg.h) * 100, w: ((l.r - l.x) / pg.w) * 100, h: ((l.b - l.y) / pg.h) * 100 }));
    const trecho = idx
      .map((k) => pg.itens[k].s)
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
    return { pag: pg.num, rects, trecho, idx };
  };

  const aoApertar = (e: React.PointerEvent<HTMLDivElement>, pg: PaginaLida) => {
    if (carregando || e.button !== 0 || !pg.itens.length) return;
    const el = e.currentTarget;
    arrasto.current = { pag: pg, ini: pontoNaPagina(el, pg, e.clientX, e.clientY), el, tipo: e.pointerType, moveu: false };
    setSel(null);
    setPrevia(null);
    if (e.pointerType === "mouse") e.preventDefault();
  };
  useEffect(() => {
    const mover = (e: PointerEvent) => {
      const a = arrasto.current;
      if (!a) return;
      if (a.tipo !== "mouse") {
        a.moveu = true; // no toque, arrastar rola a página
        return;
      }
      const s = selecionar(a.pag, a.ini, pontoNaPagina(a.el, a.pag, e.clientX, e.clientY));
      if (s?.rects.length) setPrevia(s);
    };
    const soltar = (e: PointerEvent) => {
      const a = arrasto.current;
      arrasto.current = null;
      if (!a || (a.tipo !== "mouse" && a.moveu)) return;
      const fim = a.tipo === "mouse" ? pontoNaPagina(a.el, a.pag, e.clientX, e.clientY) : a.ini;
      const s = selecionar(a.pag, a.ini, fim);
      setPrevia(null);
      setSel(s && s.rects.length ? s : null);
    };
    const cancelar = () => {
      if (arrasto.current) arrasto.current.moveu = true;
    };
    window.addEventListener("pointermove", mover);
    window.addEventListener("pointerup", soltar);
    window.addEventListener("pointercancel", cancelar);
    return () => {
      window.removeEventListener("pointermove", mover);
      window.removeEventListener("pointerup", soltar);
      window.removeEventListener("pointercancel", cancelar);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [carregando]);
  useEffect(() => {
    if (!sel) return;
    const fora = (e: PointerEvent) => {
      const t = e.target as HTMLElement;
      if (!t.closest("[data-selpop]") && !t.closest("[data-pag]")) setSel(null);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setSel(null);
    document.addEventListener("pointerdown", fora, true);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", fora, true);
      document.removeEventListener("keydown", esc);
    };
  }, [sel]);

  /* Marca-texto: a cor nova recorta as marcas que estavam por baixo (o `Jt`/`Wt` do zip). */
  const recortar = (r: RetPdf, s: RetPdf): RetPdf[] => {
    if (!(Math.abs(r.y + r.h / 2 - (s.y + s.h / 2)) < Math.min(r.h, s.h) * 0.6)) return [r];
    const a = r.x;
    const b = r.x + r.w;
    const c = s.x;
    const d = s.x + s.w;
    if (d <= a || c >= b) return [r];
    const out: RetPdf[] = [];
    if (c > a) out.push({ ...r, x: a, w: c - a });
    if (d < b) out.push({ ...r, x: d, w: b - d });
    return out;
  };
  const marcar = (cor: Cor | null) => {
    if (!sel) return;
    setMarcas((ms) => {
      const resto = ms
        .map((m) => {
          if (m.pag !== sel.pag) return m;
          let rs = m.rects;
          for (const s of sel.rects) rs = rs.flatMap((r) => recortar(r, s));
          return { ...m, rects: rs };
        })
        .filter((m) => m.rects.length);
      return cor ? [...resto, { id: novoId("mk"), pag: sel.pag, rects: sel.rects, cor, trecho: sel.trecho }] : resto;
    });
    setSel(null);
  };

  /* ---------- Comentário e anotação (o `Mt`/`Ie`/`Ut` do zip) ---------- */
  const novaNota = (kind: "cmt" | "ann") => {
    if (!sel) return;
    const r = sel.rects[sel.rects.length - 1];
    setEd({ kind, id: null, pag: sel.pag, color: "amarelo", shape: "arrow", text: "", title: "", trecho: sel.trecho, x: r.x + r.w / 2, y: r.y + r.h, rects: sel.rects, html: "" });
    setSel(null);
  };
  const abrirNota = (n: NotaPdf) =>
    setEd({ kind: n.kind, id: n.id, pag: n.pag, color: (n.color as Cor) in COR_NOTA ? (n.color as Cor) : "amarelo", shape: n.shape, text: n.text, title: n.title, trecho: n.trecho, x: n.x, y: n.y, rects: n.rects ?? [], html: n.html });
  const salvarNota = (html: string) => {
    if (!ed) return;
    if (ed.kind === "cmt" && !ed.text.trim()) return setEd(null);
    const dados = { color: ed.color, shape: ed.shape, text: ed.text.trim(), title: ed.title.trim(), html };
    if (ed.id) setNotas((ns) => ns.map((n) => (n.id === ed.id ? { ...n, ...dados } : n)));
    else setNotas((ns) => [...ns, { id: novoId("nt"), kind: ed.kind, pag: ed.pag, x: ed.x, y: ed.y, trecho: ed.trecho, rects: ed.rects, ...dados }]);
    setEd(null);
  };
  const removerNota = (id: string) => {
    setNotas((ns) => ns.filter((n) => n.id !== id));
    setEd((e) => (e?.id === id ? null : e));
    setRealce(null);
  };

  /* ---------- Reconhecer texto (OCR) → estudo editável (o `V`/`$`/`Ft` do zip) ---------- */
  const titulo = fonte.titulo;
  const urlOriginal = useMemo(() => fonte.url ?? (arquivo ? urlDoArquivo(arquivo) : null), [fonte.url, arquivo]);
  const concluir = useCallback(
    (r: Convertido, falhasIa = 0) => {
      if (!vivo.current) return;
      setEtapa({ msg: "Montando no editor…", prog: 1 }); // fica até o editor abrir (sem piscar o aviso)
      const avisos: string[] = [];
      if (r.paginasPuladas > 0) {
        const v = r.paginasPuladas > 1;
        avisos.push(`${r.paginasPuladas} página${v ? "s" : ""} pulada${v ? "s" : ""} por lentidão/erro; o restante foi importado normalmente.`);
      }
      if (falhasIa > 0) {
        const v = falhasIa > 1;
        avisos.push(`O texto foi gerado, mas ${falhasIa} trecho${v ? "s" : ""} ${v ? "ficaram" : "ficou"} no texto original do OCR (a I.A. não respondeu a tempo). Você pode tentar de novo.`);
      }
      if (avisos.length) toast(avisos.join(" "));
      const e = estudoDeTexto(r.titulo, r.html, { pdfUrl: urlOriginal, arquivo });
      router.push(`/proposta/charlie/editor?id=${e.id}`);
    },
    [arquivo, router, urlOriginal],
  );
  const pedir = (modo: "fiel" | "ia") => {
    if (etapa || carregando || !arquivo) return;
    if (!escaneadas.oferecer) return setConfirmar(modo);
    executar(modo);
  };
  const executar = async (modo: "fiel" | "ia") => {
    if (etapa || !arquivo) return;
    setErro("");
    setEtapa({ msg: "Preparando o reconhecimento…", prog: 0.02 });
    const ac = new AbortController();
    abortar.current = ac;
    try {
      const escala = modo === "ia" ? 0.5 : 1; // na I.A, o reconhecimento é a primeira metade da barra (o zip)
      const r = await converterArquivo(arquivo, (msg, p) => vivo.current && setEtapa({ msg, prog: (p ?? 0) * escala }), ac.signal);
      if (modo === "fiel") return concluir({ ...r, titulo });
      const conv = { ...r, titulo };
      const total = (await import("./inteligente")).lotes(conv.blocos).length;
      if (total > LIMITE_TRECHOS) {
        setEtapa(null);
        return setGrande({ conv, total });
      }
      await polir(conv, ac);
    } catch (e) {
      if (!vivo.current) return;
      setEtapa(null);
      setErro((await import("./ocr")).mensagemDoErro(e));
    }
  };
  const cancelar = () => abortar.current?.abort();

  /* ---------- Texto inteligente (I.A): a limpeza em lotes (./inteligente), com progresso e cancelar ---------- */
  const polir = async (conv: Convertido, ac: AbortController) => {
    const { textoInteligente, resumo } = await import("./inteligente");
    const r = await textoInteligente(conv, (msg, p) => vivo.current && setEtapa({ msg, prog: p ?? 0 }), ac.signal);
    if (!vivo.current) return;
    toast("Texto inteligente de exemplo", {
      // proposta de texto: a I.A é de exemplo (no zip também era falsa)
      description: `Feito de verdade: ${resumo(r.relatorio)}. A correção de palavras por I.A é simulada nesta proposta.`,
      duration: 9000,
    });
    concluir({ ...conv, html: r.html }, r.falhas);
  };
  const continuarGrande = async () => {
    const g = grande;
    if (!g) return;
    setGrande(null);
    setEtapa({ msg: "Preparando o reconhecimento…", prog: 0.5 });
    const ac = new AbortController();
    abortar.current = ac;
    try {
      await polir(g.conv, ac);
    } catch (e) {
      if (!vivo.current) return;
      setEtapa(null);
      setErro((await import("./ocr")).mensagemDoErro(e));
    }
  };

  /* ---------- Salvar na biblioteca (com notas e marcações) ---------- */
  const aoSalvar = (d: { titulo: string; desc: string; grupo: string | null }) => {
    /* o PDF aberto vira estudo com o mesmo id: as marcas, as notas e a posição guardadas seguem com ele */
    const id = salvoId ?? (fonte.chave.startsWith("exemplo-") ? novoId("pdf") : fonte.chave);
    guardarEstudo({
      id,
      titulo: d.titulo.slice(0, 60),
      descricao: d.desc.slice(0, 170) || null,
      grupo: d.grupo,
      progresso: 0,
      capa: null,
      publicavel: false,
      tipo: "pdf",
      notas: 0,
      conteudo: "",
      margem: [],
      pdfUrl: urlOriginal,
      arquivo,
      pdfFiel: { marcas, notas },
    });
    setSalvoId(id);
    setSalvar(false);
    toast("Salvo na biblioteca", { description: `${marcas.length} marcações · ${notas.length} notas preservadas` }); // proposta de texto
  };

  /* ---------- Auto-save (lote G, item 9) ---------- */
  const primeira = useRef(true);
  useEffect(() => {
    if (primeira.current) return void (primeira.current = false);
    guardar(chavePdf, { marcas, notas } satisfies DadosPdf);
    if (salvoId) atualizarImportado(salvoId, { pdfFiel: { marcas, notas } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [marcas, notas]);
  /* a posição: a página no topo (logo abaixo das barras) e quanto dela já passou */
  const LINHA = 144;
  const restaurou = useRef(false);
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const guardarPosicao = useCallback(() => {
    if (!restaurou.current) return;
    const pags = [...document.querySelectorAll<HTMLElement>(".leitor-pdf [data-pag]")];
    const el = pags.find((e) => e.getBoundingClientRect().bottom > LINHA);
    if (!el) return;
    const r = el.getBoundingClientRect();
    guardar(chavePos, { pag: Number(el.dataset.pag), dentro: Math.min(1, Math.max(0, (LINHA - r.top) / r.height)), zoom: zoomRef.current } satisfies PosicaoPdf);
  }, [chavePos]);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const rolou = () => {
      clearTimeout(t);
      t = setTimeout(guardarPosicao, 500);
    };
    window.addEventListener("scroll", rolou, { passive: true });
    return () => {
      clearTimeout(t);
      window.removeEventListener("scroll", rolou);
    };
  }, [guardarPosicao]);
  useEffect(() => {
    if (restaurou.current) guardarPosicao();
  }, [zoom, guardarPosicao]);
  /* volta ao ponto quando a página (e a seguinte) já está desenhada; calado, como o editor (fiel ao zip) */
  useEffect(() => {
    if (restaurou.current || !paginas.length) return;
    const p = ler<PosicaoPdf>(chavePos);
    if (!p || (p.pag <= 1 && p.dentro < 0.02)) return void (restaurou.current = true);
    if (carregando && paginas.length < p.pag + 1) return;
    requestAnimationFrame(() => {
      const el = document.querySelector<HTMLElement>(`.leitor-pdf [data-pag="${p.pag}"]`);
      if (el) {
        const r = el.getBoundingClientRect();
        window.scrollTo({ top: Math.max(0, window.scrollY + r.top + p.dentro * r.height - LINHA), behavior: "instant" });
      }
      setTimeout(() => (restaurou.current = true), 200);
    });
  }, [paginas.length, carregando, chavePos]);

  const largura = Math.round(larguraBase * zoom);
  const aviso = !carregando && !erroAbrir && !etapa && !erro && !confirmar && !grande && escaneadas.oferecer && !avisoFechado;

  return (
    <div className="leitor-pdf flex flex-col">
      {/* ---------- Barra (a barra de vidro do Charlie, como o editor) ---------- */}
      <div className="vidro-casa-fino sticky top-16 z-30 -mt-6 flex h-14 items-center gap-2 px-(--gutter) shadow-none">
        <Link href="/proposta/charlie" className={cn(btn.iconeSm, "size-10 sm:w-auto sm:px-2.5")} aria-label="Biblioteca">
          <IconeVivo icone={ArrowLeft} tamanho={18} anim="voltar" />
          <span className="hidden text-[13.5px] sm:inline">Biblioteca</span>
        </Link>
        <span className="hidden h-5 w-px bg-linha-sutil sm:block" aria-hidden />
        <h1 className="min-w-0 flex-1 truncate text-[14px] font-semibold text-foreground">{titulo}</h1>
        {/* o selo do auto-save: o texto onde cabe, só o ponto (com o texto no title) no resto */}
        <SeloSalvo chaves={[chavePdf]} className="hidden max-w-[17rem] text-[12px] text-muted-foreground 2xl:inline-flex" />
        <SeloSalvo chaves={[chavePdf]} curto className="px-1 2xl:hidden" />
        <span className="hidden rounded-md border border-linha-sutil px-2 py-0.5 text-[11px] text-muted-foreground lg:inline">PDF fiel</span>
        <div className="hidden items-center gap-0.5 rounded-controle border border-linha-sutil p-0.5 lg:flex">
          <button type="button" className={cn(btn.iconeSm, "size-7")} title="Diminuir a página (zoom)" aria-label="Diminuir a página (zoom)" onClick={() => setZoom((z) => Math.max(ZOOM_MIN, +(z - 0.1).toFixed(2)))}>
            <Minus size={14} aria-hidden />
          </button>
          <span className="num w-11 text-center text-[12px] text-muted-foreground">{Math.round(zoom * 100)}%</span>
          <button type="button" className={cn(btn.iconeSm, "size-7")} title="Aumentar a página (zoom)" aria-label="Aumentar a página (zoom)" onClick={() => setZoom((z) => Math.min(ZOOM_MAX, +(z + 0.1).toFixed(2)))}>
            <Plus size={14} aria-hidden />
          </button>
        </div>
        {urlOriginal && (
          <a href={urlOriginal} target="_blank" rel="noopener noreferrer" className={btn.iconeSm} title="Abrir o PDF original em uma nova aba" aria-label="Abrir o PDF original em uma nova aba">
            <ExternalLink size={16} strokeWidth={1.75} aria-hidden />
          </a>
        )}
        <button
          type="button"
          onClick={() => pedir("fiel")}
          disabled={carregando || !!etapa}
          className={cn(btn.secundario, "h-9 px-3 text-[13px] max-xl:w-10 max-xl:px-0")}
          aria-label="Reconhecer texto (OCR)"
          title={carregando ? "Aguarde o PDF terminar de abrir" : "Reconhece o texto exatamente como está no original (OCR)"}
        >
          <ScanText size={16} strokeWidth={1.75} aria-hidden />
          <span className="max-xl:sr-only">Reconhecer texto (OCR)</span>
        </button>
        <button
          type="button"
          onClick={() => pedir("ia")}
          disabled={carregando || !!etapa}
          className={cn(btn.primario, "h-9 px-3 text-[13px] max-xl:w-10 max-xl:px-0")}
          aria-label="Gerar texto inteligente com I.A"
          title={carregando ? "Aguarde o PDF terminar de abrir" : "Reconhece e ainda limpa cabeçalhos, corrige erros e deixa a leitura fluida (I.A)"}
        >
          <Sparkles size={16} strokeWidth={1.75} aria-hidden />
          <span className="max-xl:sr-only">Texto inteligente (I.A)</span>
        </button>
        <button type="button" onClick={() => setSalvar(true)} className={cn(btn.secundario, "h-9 px-3 text-[13px] max-sm:w-10 max-sm:px-0")} title="Salvar na biblioteca (com notas e marcações)">
          <Save size={16} strokeWidth={1.75} aria-hidden />
          <span className="max-sm:sr-only">Salvar</span>
        </button>
      </div>

      {/* ---------- Barra de estado ---------- */}
      <div className="sticky top-[7.5rem] z-20 px-(--gutter)" aria-live="polite">
        {carregando && !erroAbrir && carga.total > 0 && (
          <BarraEstado>
            <Girando />
            <span className="shrink-0 text-[12.5px] font-medium text-ink-body">
              Carregando documento… {carga.feito}/{carga.total} páginas
            </span>
            <Barra valor={carga.feito / carga.total} className="min-w-20 flex-1" />
            <span className="t-legenda shrink-0 text-[11.5px] max-sm:hidden">aguarde para marcar</span>
          </BarraEstado>
        )}
        {etapa && (
          <BarraEstado>
            <Girando />
            <span className="min-w-0 flex-1 text-[12.5px] font-medium text-ink-body max-sm:basis-[calc(100%-2rem)]" role="status">
              {etapa.msg}
            </span>
            {/I\.A/.test(etapa.msg) && <span className="t-rotulo shrink-0 rounded-full bg-controle-sec px-2 py-0.5 text-[10.5px]">I.A de exemplo</span>}
            <Barra valor={etapa.prog} className="w-40 shrink-0 max-sm:w-auto max-sm:flex-1" />
            <button type="button" className={cn(btn.fantasma, "h-8 px-2.5 text-[12.5px]")} onClick={cancelar}>
              Cancelar {/* proposta de texto: o zip não tinha cancelar durante o reconhecimento */}
            </button>
          </BarraEstado>
        )}
        {!etapa && erro && (
          <BarraEstado tom="erro">
            <AlertCircle size={17} className="shrink-0 text-destructive" aria-hidden />
            <span className="min-w-0 flex-1 text-[12.5px] font-medium text-destructive" role="alert">
              {erro}
            </span>
            <button type="button" className={cn(btn.fantasma, "h-8 px-2.5 text-[12.5px]")} onClick={() => setErro("")}>
              Voltar às opções
            </button>
            <button type="button" className={cn(btn.iconeSm, "size-8")} title="Dispensar" aria-label="Dispensar" onClick={() => setErro("")}>
              <X size={14} aria-hidden />
            </button>
          </BarraEstado>
        )}
        {!etapa && !erro && grande && (
          <BarraEstado tom="aviso">
            <AlertTriangle size={17} className="shrink-0 text-[#b7791f]" aria-hidden />
            <div className="min-w-48 flex-1" role="alert">
              <p className="text-[13px] font-semibold text-[#7a5b12] dark:text-amber-300">Este documento é grande (~{grande.total} trechos)</p>
              <p className="text-[12px] text-[#9a7b32] dark:text-amber-200/80">O polimento por I.A. pode levar vários minutos. Continuar?</p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button type="button" className={cn(btn.fantasma, "h-8 px-3 text-[12.5px]")} title="Cancelar o polimento por I.A." onClick={() => setGrande(null)}>
                Cancelar
              </button>
              <button type="button" className={cn(btn.primario, "h-8 px-3 text-[12.5px]")} title="Prosseguir com o polimento por I.A." onClick={continuarGrande}>
                Continuar
              </button>
            </div>
          </BarraEstado>
        )}
        {!etapa && !erro && !grande && confirmar && (
          <BarraEstado tom="aviso">
            <div className="min-w-48 flex-1" role="alert">
              <p className="text-[13px] font-semibold text-[#7a5b12] dark:text-amber-300">Este PDF já tem texto selecionável</p>
              <p className="text-[12px] text-[#9a7b32] dark:text-amber-200/80">
                {confirmar === "ia"
                  ? "Gerar texto inteligente vai reprocessar o documento inteiro com I.A. — leva tempo e consome a sua cota do mês. Quer continuar?"
                  : "O reconhecimento vai reprocessar o documento inteiro e pode levar alguns minutos. Quer continuar?"}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button type="button" className={cn(btn.fantasma, "h-8 px-3 text-[12.5px]")} title="Voltar à leitura" onClick={() => setConfirmar(null)}>
                Cancelar
              </button>
              <button
                type="button"
                className={cn(btn.primario, "h-8 px-3 text-[12.5px]")}
                title="Prosseguir mesmo assim"
                onClick={() => {
                  const m = confirmar;
                  setConfirmar(null);
                  executar(m);
                }}
              >
                Continuar
              </button>
            </div>
          </BarraEstado>
        )}
        {aviso && (
          <BarraEstado tom="aviso">
            <AlertTriangle size={17} className="shrink-0 text-[#b7791f]" aria-hidden />
            <div className="min-w-48 flex-1">
              {escaneadas.quantas > 0 && escaneadas.quantas < paginas.length ? (
                <>
                  <p className="text-[13px] font-semibold text-[#7a5b12] dark:text-amber-300">
                    {escaneadas.quantas} de {paginas.length} páginas deste PDF são digitalizações
                  </p>
                  <p className="text-[12px] text-[#9a7b32] dark:text-amber-200/80">
                    Nessas páginas o texto é imagem — não dá para selecionar, pesquisar nem comentar. Use <strong className="font-semibold">Reconhecer texto (OCR)</strong> ou{" "}
                    <strong className="font-semibold">Texto inteligente (I.A)</strong>, aqui em cima, para transformá-las em estudo editável.
                  </p>
                </>
              ) : (
                <>
                  <p className="text-[13px] font-semibold text-[#7a5b12] dark:text-amber-300">Este PDF é uma digitalização (fac-símile)</p>
                  <p className="text-[12px] text-[#9a7b32] dark:text-amber-200/80">
                    O texto é imagem — não dá para selecionar, pesquisar nem comentar. Use <strong className="font-semibold">Reconhecer texto (OCR)</strong> ou{" "}
                    <strong className="font-semibold">Texto inteligente (I.A)</strong>, aqui em cima, para transformá-lo em estudo editável.
                  </p>
                </>
              )}
            </div>
            <button type="button" className={cn(btn.iconeSm, "size-8")} title="Dispensar" aria-label="Dispensar" onClick={() => setAvisoFechado(true)}>
              <X size={14} aria-hidden />
            </button>
          </BarraEstado>
        )}
      </div>

      {/* ---------- Páginas ---------- */}
      <div className={cn("flex flex-col items-center gap-6 px-4 pt-5 pb-24 sm:px-(--gutter)", lado && notas.length > 0 && "pr-[calc(var(--gutter)+262px)]")}>
        {erroAbrir ? (
          <div className="mx-auto mt-16 flex max-w-md flex-col items-center gap-4 text-center">
            <p className="t-corpo">{erroAbrir}</p>
            <Link href="/proposta/charlie" className={btn.secundario}>
              Voltar à Biblioteca
            </Link>
          </div>
        ) : carregando && !paginas.length ? (
          <div className="mt-20 flex flex-col items-center gap-3.5 text-muted-foreground">
            <Girando tamanho={26} />
            <span className="text-[13px]">Abrindo o PDF…</span>
          </div>
        ) : (
          paginas.map((pg) => (
            <div key={pg.num} className="relative w-full" style={{ maxWidth: largura }}>
              <div
                data-pag={pg.num}
                className={cn("pdf-pagina relative w-full overflow-hidden rounded-[3px] bg-white select-none", pg.itens.length && !carregando && "cursor-text")}
                style={{ aspectRatio: `${pg.w} / ${pg.h}`, touchAction: "pan-y" }}
                onPointerDown={(e) => aoApertar(e, pg)}
                aria-label={`Página ${pg.num}`}
                role="img"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={pg.url} alt="" draggable={false} className="pointer-events-none absolute inset-0 size-full" />
                {marcas
                  .filter((m) => m.pag === pg.num)
                  .flatMap((m) =>
                    m.rects.map((r, i) => (
                      <span
                        key={`${m.id}-${i}`}
                        data-marca={m.cor}
                        className="pdf-marca"
                        style={{ left: `${r.x}%`, top: `${r.y}%`, width: `${r.w}%`, height: `${r.h}%`, background: GRIFO[m.cor as Cor] ?? m.cor }}
                      />
                    )),
                  )}
                {realce?.pag === pg.num &&
                  (realce.rects ?? []).map((r, i) => (
                    <span key={`r${i}`} className="pdf-selecao" style={{ left: `${r.x}%`, top: `${r.y}%`, width: `${r.w}%`, height: `${r.h}%`, background: `color-mix(in srgb, ${COR_NOTA[realce.color as Cor]?.ponto ?? "#999"} 28%, transparent)` }} />
                  ))}
                {[previa, sel].map(
                  (s, k) =>
                    s?.pag === pg.num &&
                    s.rects.map((r, i) => (
                      <span key={`s${k}-${i}`} className="pdf-selecao" style={{ left: `${r.x}%`, top: `${r.y}%`, width: `${r.w}%`, height: `${r.h}%` }} />
                    )),
                )}
              </div>
              {sel?.pag === pg.num && <PopupSelecao sel={sel} aoMarcar={marcar} aoNota={novaNota} />}
              {ed?.pag === pg.num && <EditorNotaPdf ed={ed} setEd={setEd} aoSalvar={salvarNota} aoRemover={removerNota} />}
              <MargemPdf notas={notas.filter((n) => n.pag === pg.num)} lado={lado} aoAbrir={abrirNota} aoRemover={removerNota} aoRealcar={setRealce} />
            </div>
          ))
        )}
        {carregando && paginas.length > 0 && <p className="t-legenda pb-8 text-[12.5px]">Renderizando página {Math.min(carga.feito + 1, carga.total)} de {carga.total}…</p>}
      </div>

      <SalvarNaBiblioteca aberto={salvar} titulo={titulo} marcas={marcas.length} notas={notas.length} aoFechar={() => setSalvar(false)} aoSalvar={aoSalvar} />
    </div>
  );
}

function BarraEstado({ children, tom }: { children: React.ReactNode; tom?: "erro" | "aviso" }) {
  return (
    <div
      className={cn(
        "vidro-casa entra mx-auto mt-3 flex max-w-3xl flex-wrap items-center gap-3 rounded-painel px-4 py-2.5",
        tom === "aviso" && "bg-[color-mix(in_srgb,#f5d77a_22%,var(--card))]",
        tom === "erro" && "bg-[color-mix(in_srgb,var(--destructive)_8%,var(--card))]",
      )}
    >
      {children}
    </div>
  );
}

/* Barra da seleção: o marca-texto nas seis cores (as do zip, na ordem do editor) e a borracha. */
function PopupSelecao({ sel, aoMarcar, aoNota }: { sel: Selecao; aoMarcar: (c: Cor | null) => void; aoNota: (k: "cmt" | "ann") => void }) {
  const r = sel.rects[0];
  return (
    <div
      data-selpop
      className="vidro-casa entra absolute z-20 flex items-center gap-1 rounded-controle-lg p-1.5"
      style={{ left: `clamp(0px, calc(${r.x}% - 8px), calc(100% - 18rem))`, top: `calc(${r.y}% - 3.25rem)` }}
      onPointerDown={(e) => e.stopPropagation()}
      role="toolbar"
      aria-label="Trecho selecionado"
    >
      {CORES_GRIFO.map((c) => (
        <button
          key={c}
          type="button"
          className="alvo inline-flex size-7 items-center justify-center rounded-full"
          title={`Marca-texto — ${COR_NOTA[c].nome}`}
          aria-label={`Marca-texto — ${COR_NOTA[c].nome}`}
          onClick={() => aoMarcar(c)}
        >
          <span className="size-[18px] rounded-[5px] ring-1 ring-black/5" style={{ background: GRIFO[c] }} />
        </button>
      ))}
      <span className="mx-0.5 h-[18px] w-px bg-linha-sutil" aria-hidden />
      <button type="button" className={cn(btn.iconeSm, "size-8")} title="Tirar o marca-texto" aria-label="Tirar o marca-texto" onClick={() => aoMarcar(null)}>
        {/* proposta de texto: a borracha não estava no zip */}
        <Eraser size={15} strokeWidth={1.75} aria-hidden />
      </button>
      <span className="mx-0.5 h-[18px] w-px bg-linha-sutil" aria-hidden />
      <button type="button" className={cn(btn.iconeSm, "size-8")} title="Comentário" aria-label="Comentário" onClick={() => aoNota("cmt")}>
        <MessageSquare size={15} strokeWidth={1.75} aria-hidden />
      </button>
      <button type="button" className={cn(btn.iconeSm, "size-8")} title="Anotação" aria-label="Anotação" onClick={() => aoNota("ann")}>
        <IconeTraco d={ICONE_ANOTAR} tamanho={15} />
      </button>
    </div>
  );
}
