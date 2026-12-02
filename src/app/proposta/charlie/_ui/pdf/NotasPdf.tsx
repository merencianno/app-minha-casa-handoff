"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Bold, Italic, List, Underline, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Cor } from "../../_dados/biblioteca";
import type { FormaNota, NotaPdf, RetPdf } from "../../_dados/importados";
import { btn, COR_NOTA } from "../ui";
import { CORES_NOTA, ICONE_ANOTAR, IconeTraco, limparHtml, urlValida } from "../editor/notas";

/* Notas do leitor "PDF fiel" (T-024, lote G, item 4), fiéis ao zip (`Mt`, `Ie`, `Et`, `Ut`, a margem `pdfr-card` /
   `pdfr-spine`):
   - "Comentário": até 140 caracteres ("Curto e direto…"), cor e forma ("Forma:" ▸ Seta, ⚑ Bandeira, ● Cápsula,
     ▭ Aba); vira o cartão na margem, na altura do trecho;
   - "Anotação": título curto que vira a lombada na margem ("Título curto (vira a lombada na margem)"), cor e um corpo
     com H1, H2, negrito, itálico e lista ("Escreva a anotação…"); aberta pela lombada, ganha também H3, C1–C3,
     sublinhado, imagem e vídeo por URL, como a anotação aberta do zip.
   Decisões nossas: abaixo de 1024 px a margem não cabe ao lado da página, então as notas vão para baixo dela; passar
   o mouse no cartão acende o trecho na página. */

export const FORMAS_PDF: { id: FormaNota; nome: string; glifo: string }[] = [
  { id: "arrow", nome: "Seta", glifo: "▸" },
  { id: "flag", nome: "Bandeira", glifo: "⚑" },
  { id: "round", nome: "Cápsula", glifo: "●" },
  { id: "tab", nome: "Aba", glifo: "▭" },
];
const MAX = 140;

/** Roda um comando de formatação e devolve o cursor ao mesmo ponto do texto (a lista do Chrome o joga para o
    começo do bloco). */
function mantendoCursor(raiz: HTMLElement | null, comando: () => void) {
  const s = document.getSelection();
  if (!raiz || !s?.rangeCount || !raiz.contains(s.anchorNode)) return comando();
  const r = s.getRangeAt(0);
  const antes = document.createRange();
  antes.selectNodeContents(raiz);
  antes.setEnd(r.endContainer, r.endOffset);
  let resto = antes.toString().length;
  comando();
  const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const t = n.textContent?.length ?? 0;
    if (resto <= t) {
      const nr = document.createRange();
      nr.setStart(n, resto);
      nr.collapse(true);
      s.removeAllRanges();
      s.addRange(nr);
      return;
    }
    resto -= t;
  }
}

export type EdicaoPdf = {
  kind: "cmt" | "ann";
  id: string | null;
  pag: number;
  color: Cor;
  shape: FormaNota;
  text: string;
  title: string;
  trecho: string;
  x: number;
  y: number;
  rects: RetPdf[];
  html: string;
};

/* ---------- Popover: criar e editar ---------- */
export function EditorNotaPdf({ ed, setEd, aoSalvar, aoRemover }: { ed: EdicaoPdf; setEd: (f: (e: EdicaoPdf | null) => EdicaoPdf | null) => void; aoSalvar: (html: string) => void; aoRemover: (id: string) => void }) {
  const corpoRef = useRef<HTMLDivElement>(null);
  const caixaRef = useRef<HTMLDivElement>(null);
  const faixa = useRef<Range | null>(null);
  const [url, setUrl] = useState<{ tipo: "img" | "vid"; valor: string } | null>(null);
  const [vazio, setVazio] = useState(true);
  const cmt = ed.kind === "cmt";
  const completo = !cmt && !!ed.id; // a anotação aberta (o `$e` do zip) tem a barra inteira
  const fechar = () => setEd(() => null);
  useEffect(() => {
    if (!cmt && corpoRef.current) {
      corpoRef.current.innerHTML = limparHtml(ed.html || "");
      setVazio(!corpoRef.current.textContent?.trim() && !corpoRef.current.querySelector("img"));
    }
    const r = requestAnimationFrame(() => caixaRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
    return () => cancelAnimationFrame(r);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ed.id, ed.kind]);
  const salvar = () => aoSalvar(cmt ? "" : limparHtml(corpoRef.current?.innerHTML ?? ""));
  const corpoNivel = (n: number) => {
    document.execCommand("formatBlock", false, "p");
    let el: Node | null | undefined = document.getSelection()?.anchorNode;
    while (el && el !== corpoRef.current && !(el instanceof HTMLElement && /^(P|H1|H2|H3)$/.test(el.tagName))) el = el.parentNode;
    if (el instanceof HTMLElement && el !== corpoRef.current) el.className = n === 3 ? "" : `c${n}`;
  };
  const inserirUrl = () => {
    if (!url) return;
    const u = urlValida(url.valor);
    if (!u) return void toast("URL inválida");
    corpoRef.current?.focus();
    const s = document.getSelection();
    if (s && faixa.current) {
      s.removeAllRanges();
      s.addRange(faixa.current);
    }
    if (url.tipo === "img") document.execCommand("insertImage", false, u);
    else document.execCommand("insertHTML", false, `<a href="${u.replace(/"/g, "&quot;")}" target="_blank" rel="noreferrer">▶︎ vídeo</a>`);
    setUrl(null);
  };
  const guardarFaixa = () => {
    const s = document.getSelection();
    if (s?.rangeCount && corpoRef.current?.contains(s.anchorNode)) faixa.current = s.getRangeAt(0).cloneRange();
  };
  const ponto = COR_NOTA[ed.color].ponto;
  const restam = MAX - ed.text.length;

  return (
    <div
      ref={caixaRef}
      data-selpop
      className={cn(
        "vidro-casa-espesso entra absolute z-30 flex scroll-my-28 flex-col gap-2.5 rounded-painel-lg p-3.5",
        cmt ? "w-[min(19rem,calc(100vw-2rem))]" : "w-[min(26rem,calc(100vw-2rem))]",
      )}
      style={{
        left: `clamp(0px, calc(${ed.x}% - 9rem), calc(100% - ${cmt ? "min(19rem,calc(100vw - 2rem))" : "min(26rem,calc(100vw - 2rem))"}))`,
        top: `calc(${ed.y}% + 0.75rem)`,
        ...(cmt ? { backgroundColor: `color-mix(in srgb, ${ponto} 12%, var(--card))` } : {}),
      }}
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.key === "Escape" && (e.stopPropagation(), fechar())}
      role="dialog"
      aria-label={cmt ? "Comentário" : "Anotação"}
    >
      <div className="flex items-center gap-1.5">
        <strong className="t-rotulo flex-1 tracking-[0.05em] uppercase">{cmt ? "Comentário" : "Anotação"}</strong>
        {!cmt && <Amostras cor={ed.color} aoEscolher={(color) => setEd((p) => p && { ...p, color })} />}
        <button type="button" className={cn(btn.iconeSm, "size-7")} title="Fechar" aria-label="Fechar" onClick={fechar}>
          <X size={14} aria-hidden />
        </button>
      </div>

      {cmt ? (
        <>
          <textarea
            autoFocus
            value={ed.text}
            onChange={(e) => setEd((p) => p && { ...p, text: e.target.value.slice(0, MAX) })}
            onKeyDown={(e) => e.key === "Enter" && (e.ctrlKey || e.metaKey) && ed.text.trim() && salvar()}
            placeholder="Curto e direto…"
            data-sem-anel
            className="h-[74px] w-full resize-none rounded-controle border border-linha-sutil bg-card px-2.5 py-2 text-[13px] leading-snug text-foreground outline-none placeholder:text-muted-foreground focus:border-destaque"
          />
          <div className="flex items-center gap-1.5">
            <Amostras cor={ed.color} aoEscolher={(color) => setEd((p) => p && { ...p, color })} />
            <span className={cn("num ml-auto text-[10.5px]", restam <= 0 ? "font-semibold text-destructive" : "text-muted-foreground")}>{restam}/140</span>
          </div>
          <div className="flex items-center gap-1" role="radiogroup" aria-label="Forma">
            <span className="text-[10.5px] text-muted-foreground">Forma:</span>
            {FORMAS_PDF.map((f) => (
              <button
                key={f.id}
                type="button"
                role="radio"
                aria-checked={ed.shape === f.id}
                title={f.nome}
                aria-label={f.nome}
                onClick={() => setEd((p) => p && { ...p, shape: f.id })}
                className={cn("alvo inline-flex size-7 items-center justify-center rounded-md text-[11px] transition-colors", ed.shape === f.id ? "bg-destaque/15 text-destaque" : "text-muted-foreground hover:bg-item-hover hover:text-foreground")}
              >
                {f.glifo}
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <input
            autoFocus={!ed.id}
            value={ed.title}
            maxLength={48}
            onChange={(e) => setEd((p) => p && { ...p, title: e.target.value })}
            placeholder="Título curto (vira a lombada na margem)"
            data-sem-anel
            className="h-9 w-full rounded-controle border border-linha-sutil bg-card px-3 text-[13px] text-foreground outline-none placeholder:text-muted-foreground focus:border-destaque"
          />
          <div className="flex flex-wrap items-center gap-0.5 rounded-controle border border-linha-sutil bg-card px-1.5 py-0.5" onMouseDown={(e) => e.target instanceof HTMLInputElement || e.preventDefault()}>
            {(completo ? [1, 2, 3] : [1, 2]).map((n) => (
              <button key={`h${n}`} type="button" className={cn(btn.iconeSm, "size-7 text-[12px] font-bold")} title={completo ? `Título nível ${n}` : `Título ${n}`} onClick={() => mantendoCursor(corpoRef.current, () => document.execCommand("formatBlock", false, `h${n}`))}>
                {completo ? (
                  <span className="leitura-charlie">
                    H<sup className="text-[8px]">{n}</sup>
                  </span>
                ) : (
                  `H${n}`
                )}
              </button>
            ))}
            {completo &&
              [1, 2, 3].map((n) => (
                <button key={`c${n}`} type="button" className={cn(btn.iconeSm, "leitura-charlie size-7 text-[12px]")} title={`Corpo nível ${n}`} onClick={() => mantendoCursor(corpoRef.current, () => corpoNivel(n))}>
                  C<sup className="text-[8px]">{n}</sup>
                </button>
              ))}
            <span className="mx-0.5 h-3.5 w-px bg-linha-sutil" aria-hidden />
            <button type="button" className={cn(btn.iconeSm, "size-7")} title="Negrito" aria-label="Negrito" onClick={() => document.execCommand("bold")}>
              <Bold size={14} aria-hidden />
            </button>
            <button type="button" className={cn(btn.iconeSm, "size-7")} title="Itálico" aria-label="Itálico" onClick={() => document.execCommand("italic")}>
              <Italic size={14} aria-hidden />
            </button>
            {completo && (
              <button type="button" className={cn(btn.iconeSm, "size-7")} title="Sublinhado" aria-label="Sublinhado" onClick={() => document.execCommand("underline")}>
                <Underline size={14} aria-hidden />
              </button>
            )}
            <button type="button" className={cn(btn.iconeSm, "size-7")} title="Lista" aria-label="Lista" onClick={() => mantendoCursor(corpoRef.current, () => document.execCommand("insertUnorderedList"))}>
              <List size={14} aria-hidden />
            </button>
            {completo && (
              <>
                <span className="mx-0.5 h-3.5 w-px bg-linha-sutil" aria-hidden />
                <button type="button" className={cn(btn.iconeSm, "size-7")} title="Adicionar imagem (URL)" aria-label="Adicionar imagem (URL)" onMouseDown={guardarFaixa} onClick={() => setUrl({ tipo: "img", valor: "" })}>
                  <IconeTraco d={["M4 5h16v14H4Z", "M4 15l4.5-4.5 4 4 2.5-2.5L20 17", "M15 9h.01"]} tamanho={14} />
                </button>
                <button type="button" className={cn(btn.iconeSm, "size-7")} title="Adicionar vídeo (URL)" aria-label="Adicionar vídeo (URL)" onMouseDown={guardarFaixa} onClick={() => setUrl({ tipo: "vid", valor: "" })}>
                  <IconeTraco d={["M4 6h11v12H4Z", "M15 10l5-3v10l-5-3"]} tamanho={14} />
                </button>
              </>
            )}
          </div>
          {url && (
            <div className="flex flex-col gap-2 rounded-controle border border-linha-sutil bg-card p-2.5">
              <span className="text-[12px] font-semibold text-muted-foreground">{url.tipo === "img" ? "URL da imagem" : "URL do vídeo"}</span>
              <input
                autoFocus
                value={url.valor}
                onChange={(e) => setUrl({ ...url, valor: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === "Enter") inserirUrl();
                  if (e.key === "Escape") (e.stopPropagation(), setUrl(null));
                }}
                placeholder="https://…"
                className="h-8 rounded-md border border-linha-sutil bg-transparent px-2 text-[13px] text-foreground outline-none placeholder:text-muted-foreground focus:border-destaque"
              />
              <div className="flex justify-end gap-1.5">
                <button type="button" className={cn(btn.fantasma, "h-8 px-2.5 text-[12.5px]")} onClick={() => setUrl(null)}>
                  Cancelar
                </button>
                <button type="button" className={cn(btn.secundario, "h-8 px-2.5 text-[12.5px]")} onClick={inserirUrl}>
                  Inserir
                </button>
              </div>
            </div>
          )}
          <div className="relative">
          {vazio && <span className="pointer-events-none absolute top-2.5 left-3.5 text-[13.5px] text-muted-foreground">Escreva a anotação…</span>}
          <div
            ref={corpoRef}
            onInput={(e) => setVazio(!e.currentTarget.textContent?.trim() && !e.currentTarget.querySelector("img"))}
            className="nota-corpo pdf-nota-corpo leitura-charlie max-h-72 min-h-28 overflow-y-auto rounded-controle border border-linha-sutil bg-card px-3.5 py-2.5 text-[13.5px] leading-relaxed text-foreground outline-none focus:border-destaque"
            contentEditable
            suppressContentEditableWarning
            role="textbox"
            aria-multiline
            aria-label="Texto da anotação"
            data-sem-anel
            onKeyDown={(e) => e.key === "Enter" && (e.ctrlKey || e.metaKey) && salvar()}
            onPaste={(e) => {
              const h = e.clipboardData?.getData("text/html");
              if (h) {
                e.preventDefault();
                document.execCommand("insertHTML", false, limparHtml(h));
              }
            }}
          />
          </div>
        </>
      )}

      <div className="flex items-center gap-2">
        {ed.id && (
          <button type="button" className={cn(btn.fantasma, btn.sm, "text-destructive hover:text-destructive")} onClick={() => aoRemover(ed.id!)}>
            Remover
          </button>
        )}
        <span className="flex-1" />
        <button type="button" className={cn(btn.fantasma, btn.sm)} onClick={fechar}>
          Cancelar
        </button>
        <button type="button" className={cn(btn.primario, btn.sm)} onClick={salvar} disabled={cmt && !ed.text.trim()}>
          Salvar
        </button>
      </div>
    </div>
  );
}

function Amostras({ cor, aoEscolher }: { cor: Cor; aoEscolher: (c: Cor) => void }) {
  return (
    <span className="flex items-center gap-0.5" role="radiogroup" aria-label="Cor">
      {CORES_NOTA.map((c) => (
        <button
          key={c}
          type="button"
          role="radio"
          aria-checked={cor === c}
          title={COR_NOTA[c].nome}
          aria-label={COR_NOTA[c].nome}
          onClick={() => aoEscolher(c)}
          className="alvo inline-flex size-6 items-center justify-center"
        >
          <span className={cn("size-[18px] rounded-[5px] border-[1.5px] transition-transform", cor === c ? "scale-105 border-foreground" : "border-transparent")} style={{ background: COR_NOTA[c].ponto }} />
        </button>
      ))}
    </span>
  );
}

/* ---------- Margem de uma página: cartões (comentário) e lombadas (anotação) ---------- */
export function MargemPdf({
  notas,
  lado,
  aoAbrir,
  aoRemover,
  aoRealcar,
}: {
  notas: NotaPdf[];
  /** "lado": ao lado da página (telas largas), na altura do trecho; "baixo": empilhadas abaixo dela. */
  lado: boolean;
  aoAbrir: (n: NotaPdf) => void;
  aoRemover: (id: string) => void;
  aoRealcar: (n: NotaPdf | null) => void;
}) {
  const raiz = useRef<HTMLDivElement>(null);
  const [altura, setAltura] = useState(0);
  useLayoutEffect(() => {
    const pai = raiz.current?.parentElement;
    if (!pai) return;
    const f = () => setAltura(pai.getBoundingClientRect().height);
    f();
    const ro = new ResizeObserver(f);
    ro.observe(pai);
    return () => ro.disconnect();
  }, []);
  const ordenadas = [...notas].sort((a, b) => a.y - b.y);
  /* empilha sem sobrepor (o `U = max(I, U + 12)` do zip) */
  let piso = -Infinity;
  const pos = ordenadas.map((n) => {
    const alto = n.kind === "ann" ? 31 : 30 + Math.ceil((n.text || "").length / 30) * 18;
    const top = Math.max((n.y / 100) * altura - 14, piso + 12);
    piso = top + alto;
    return { n, top };
  });

  if (!notas.length) return <div ref={raiz} hidden />;
  return (
    <div ref={raiz} className={lado ? "absolute top-0 left-[calc(100%+14px)] w-[248px]" : "mt-3 flex flex-col gap-2.5"} aria-label="Notas de margem">
      {pos.map(({ n, top }) => {
        const c = COR_NOTA[(n.color as Cor) in COR_NOTA ? (n.color as Cor) : "amarelo"].ponto;
        const estilo = lado ? { top, position: "absolute" as const, insetInline: 0 } : undefined;
        if (n.kind === "ann")
          return (
            <div key={n.id} className="nota-lombada-envolve group/nota relative" style={estilo} data-nota-pdf="ann" onMouseEnter={() => aoRealcar(n)} onMouseLeave={() => aoRealcar(null)}>
              <button type="button" className="nota-lombada w-full" style={{ borderLeftColor: c }} title={n.title || "Anotação"} onClick={() => aoAbrir(n)}>
                <span style={{ color: c }} className="flex shrink-0">
                  <IconeTraco d={ICONE_ANOTAR} tamanho={13} />
                </span>
                <span className="min-w-0 flex-1 truncate text-left">{n.title || "Anotação"}</span>
              </button>
              <button type="button" className="nota-x" title="Remover" aria-label="Remover" onClick={() => aoRemover(n.id)}>
                ×
              </button>
            </div>
          );
        return (
          <div key={n.id} data-nota-pdf="cmt" data-forma={n.shape} className="nota-cartao group/nota relative" style={estilo} onMouseEnter={() => aoRealcar(n)} onMouseLeave={() => aoRealcar(null)}>
            <button
              type="button"
              onClick={() => aoAbrir(n)}
              className="nota-cartao-in block w-full text-left text-[12.5px] leading-[1.45] text-foreground"
              style={{ background: `color-mix(in srgb, ${c} 18%, var(--card))`, ["--aba" as string]: c }}
              aria-label={`Comentário: ${n.text}`}
            >
              {n.text}
            </button>
            <button type="button" className="nota-x" title="Remover" aria-label="Remover" onClick={() => aoRemover(n.id)}>
              ×
            </button>
          </div>
        );
      })}
    </div>
  );
}

