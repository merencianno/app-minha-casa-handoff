"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Bold, Eraser, Italic, Link2, MessageSquare, Underline, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Cor, NotaMargem } from "../../_dados/biblioteca";
import { btn, COR_NOTA } from "../ui";

/* Comentários e anotações do editor (lote G, item 1), fiéis ao zip do Ícaro (Charlie-*.js):
   - "Comentar trecho": nota curta (até 140 caracteres, "Curto e direto…"), cor, e o cartão na margem com quatro
     formas de post-it (Seta, Retângulo, Arredondado, Bandeirola);
   - "Anotar trecho": título curto que vira a lombada na margem, cor e um corpo rico (H1–H3, C1–C3, negrito,
     itálico, sublinhado, link, imagem e vídeo por URL).
   As duas ficam presas ao trecho (span .cmt[data-cid] / .ann[data-aid]); editar, apagar e remover tiram a âncora.
   Tudo em memória (mock): recarregar volta aos dados de exemplo. */

export type Tom = "t2" | "t3" | "t4" | "t5" | "t6" | "t7";
export type Forma = "arrow" | "rect" | "round" | "flag";
export type Nota = { id: string; tipo: "comentario" | "anotacao"; cor: Cor; titulo: string; texto: string; html: string; forma?: Forma };
export type Notas = Record<string, Nota>;

/* Ordem e tons do zip: t4 Amarelo, t7 Laranja, t2 Verde, t3 Azul, t5 Rosa, t6 Roxo. */
export const CORES_NOTA: Cor[] = ["amarelo", "laranja", "verde", "azul", "rosa", "roxo"];
/** §357 (T-040): o marca-texto tem exatamente quatro cores, as de caneta: amarelo, vermelho, azul e verde. */
export const CORES_GRIFO: Cor[] = ["amarelo", "vermelho", "azul", "verde"];
export const TOM_DA_COR: Record<Cor, Tom> = { amarelo: "t4", vermelho: "t5", laranja: "t7", verde: "t2", azul: "t3", rosa: "t5", roxo: "t6" };
const FORMAS: { id: Forma; nome: string; d: string }[] = [
  { id: "arrow", nome: "Seta", d: "M6.5 1.5H20a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H6.5L1.5 6Z" },
  { id: "rect", nome: "Retângulo", d: "M3 1.5h17a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2Z" },
  { id: "round", nome: "Arredondado", d: "M7.5 1.5H20a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H7.5a4.5 4.5 0 0 1 0-9Z" },
  { id: "flag", nome: "Bandeirola", d: "M2 1.5h18a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H2l4-4.5Z" },
];
const MAX_COMENTARIO = 140;

const escapar = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** As notas de exemplo (margem dos dados) no modelo do editor: a anotação ganha corpo em HTML. */
export function notasDaMargem(margem: NotaMargem[]): Notas {
  return Object.fromEntries(
    margem.map((n) => [
      n.id,
      { id: n.id, tipo: n.tipo, cor: n.cor, titulo: n.titulo ?? "", texto: n.tipo === "comentario" ? n.texto : "", html: n.tipo === "anotacao" ? `<p>${escapar(n.texto)}</p>` : "" },
    ]),
  );
}

export const novoIdNota = () => "n" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

/** URL http(s) válida (o "Hi" do zip): aceita sem protocolo. */
export function urlValida(t: string): string | null {
  let n = (t || "").trim();
  if (!n) return null;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(n)) n = `https://${n}`;
  try {
    const u = new URL(n);
    return u.protocol === "http:" || u.protocol === "https:" ? u.href : null;
  } catch {
    return null;
  }
}

/** Limpa HTML colado ou salvo: sem script, sem on*, sem javascript:. */
export function limparHtml(html: string): string {
  if (typeof window === "undefined") return html;
  const d = new DOMParser().parseFromString(`<div>${html}</div>`, "text/html");
  d.querySelectorAll("script, style, iframe, object, embed, link, meta").forEach((e) => e.remove());
  d.querySelectorAll("*").forEach((e) => {
    [...e.attributes].forEach((a) => {
      if (/^on/i.test(a.name) || (/^(href|src)$/i.test(a.name) && /^\s*javascript:/i.test(a.value))) e.removeAttribute(a.name);
    });
  });
  return d.body.firstElementChild?.innerHTML ?? "";
}

/** Prende o trecho ao id: o truque do zip (hiliteColor com uma cor-marca) atravessa parágrafos sem quebrar o DOM. */
export function ancorar(doc: HTMLElement, range: Range, tipo: Nota["tipo"], id: string, tom: Tom): boolean {
  const sel = document.getSelection();
  if (!sel) return false;
  doc.focus({ preventScroll: true });
  sel.removeAllRanges();
  sel.addRange(range);
  const MARCA = "rgb(1, 2, 3)";
  document.execCommand("styleWithCSS", false, "true");
  document.execCommand("hiliteColor", false, MARCA);
  document.execCommand("styleWithCSS", false, "false");
  let ok = false;
  doc.querySelectorAll<HTMLElement>("[style]").forEach((el) => {
    if (el.style.backgroundColor !== MARCA) return;
    el.style.backgroundColor = "";
    if (!el.getAttribute("style")?.trim()) el.removeAttribute("style");
    const s = document.createElement("span");
    s.className = tipo === "comentario" ? "cmt" : "ann";
    s.setAttribute(tipo === "comentario" ? "data-cid" : "data-aid", id);
    s.dataset.c = tom;
    while (el.firstChild) s.appendChild(el.firstChild);
    if (el.tagName === "SPAN" && el.attributes.length === 0) el.replaceWith(s);
    else el.appendChild(s);
    ok = true;
  });
  sel.removeAllRanges();
  return ok;
}

export function ancorasDe(doc: HTMLElement | null, id: string) {
  return doc ? [...doc.querySelectorAll<HTMLElement>(`[data-cid="${id}"], [data-aid="${id}"]`)] : [];
}

/** Tira a âncora (o texto fica). */
export function desancorar(doc: HTMLElement | null, id: string) {
  ancorasDe(doc, id).forEach((el) => {
    while (el.firstChild) el.parentNode!.insertBefore(el.firstChild, el);
    el.remove();
  });
}

/* ---------- Ícones do zip (traço) ---------- */
export function IconeTraco({ d, tamanho = 16 }: { d: string[]; tamanho?: number }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {d.map((p) => (
        <path key={p} d={p} />
      ))}
    </svg>
  );
}
export const ICONE_ANOTAR = ["M4 4h16v11.5L15.5 20H4Z", "M15.5 20v-4.5H20"];
const ICONE_IMAGEM = ["M4 5h16v14H4Z", "M4 15l4.5-4.5 4 4 2.5-2.5L20 17", "M15 9h.01"];
const ICONE_VIDEO = ["M4 6h11v12H4Z", "M15 10l5-3v10l-5-3"];

/* ---------- Bolha da seleção: marca-texto em duas fileiras · Comentar · Anotar ----------
   T-025 (tarefa 6 da call de 14/10: "é só dar literalmente dois cliques no texto… ele abre o editor de cor, de
   marcador. O editor de comentário está aqui"). Como no original (portal, a bolha do marca-texto e o painel irmão): o
   duplo clique seleciona a palavra e a seleção abre a bolha; em cima o destaque (forte), embaixo o trabalho (pastel), a
   borracha e, ao lado, Comentar trecho e Anotar trecho. Nossos: o vidro, os ícones e a fonte. */
export type MarcaTexto = { id: string; nome: string };
/** §357 (T-040, a direção: "amarelo, vermelho, azul e verde, não vai inventar moda nessas cores"): quatro canetas. As
    chaves seguem as gravadas no texto (h1 amarelo, h4 vermelho, h3 azul, h2 verde); as antigas h5 e h6 (laranja e roxo
    do original) aparecem como vermelho e azul (charlie.css). */
export const MARCAS_TEXTO: MarcaTexto[] = [
  { id: "h1", nome: "amarelo" },
  { id: "h4", nome: "vermelho" },
  { id: "h3", nome: "azul" },
  { id: "h2", nome: "verde" },
];
export type EstadoBolha = { top: number; bottom: number; left: number; ativa: string | null; suave: boolean; podeLimpar: boolean };

export function BarraSelecao({
  estado,
  larguraArea,
  abaixo = false,
  aoMarcar,
  aoLimpar,
  aoComentar,
  aoAnotar,
}: {
  estado: EstadoBolha;
  larguraArea: number;
  /** Celular com toque (T-040, A3-a): a bolha fica 12 px ABAIXO da seleção, porque a do sistema (Copiar, Colar…) ocupa o
      alto; as ações são as mesmas. */
  abaixo?: boolean;
  aoMarcar: (id: string, suave: boolean) => void;
  aoLimpar: () => void;
  aoComentar: () => void;
  aoAnotar: () => void;
}) {
  /* As medidas e o desenho do original: o marca-texto centrado 12 px acima da seleção (amostras de 18, raio 5, vão de 5,
     duas fileiras), a borracha depois de um fio, e o painel irmão de Comentar e Anotar 10 px à direita. Preso dentro da
     folha. */
  /* no toque as amostras são maiores (24 px) e a bolha fica centrada na folha, com Comentar/Anotar numa segunda linha */
  const left = abaixo ? larguraArea / 2 : Math.max(120, Math.min(larguraArea - 216, estado.left));
  const painel = "vidro-casa bolha-opaca entra flex items-center gap-[9px] rounded-[11px] px-3 py-[9px]";
  return (
    <div
      data-bolha-selecao
      className={cn("nao-imprime absolute z-20", abaixo && "flex flex-col items-center gap-2")}
      style={abaixo ? { top: estado.bottom + 12, left, transform: "translateX(-50%)" } : { top: Math.max(10, estado.top - 12), left, transform: "translate(-50%, -100%)" }}
      onMouseDown={(e) => e.preventDefault()}
      onPointerDown={(e) => e.preventDefault()}
      role="toolbar"
      aria-label="Trecho selecionado"
    >
      <div className={painel}>
        <div className="flex flex-col gap-[5px]" role="group" aria-label="Marca-texto">
          {[false, true].map((suave) => (
            <div key={String(suave)} className="flex items-center gap-[5px]">
              {MARCAS_TEXTO.map((m) => {
                const rotulo = suave ? `Marcar parágrafo em ${m.nome}` : `Marcar em ${m.nome}`;
                return (
                  <button
                    key={m.id}
                    type="button"
                    className="marca-amostra"
                    data-hl={m.id}
                    data-hls={suave ? "s" : undefined}
                    title={rotulo}
                    aria-label={rotulo}
                    aria-pressed={estado.ativa === m.id && estado.suave === suave}
                    onClick={() => aoMarcar(m.id, suave)}
                  />
                );
              })}
            </div>
          ))}
        </div>
        <span className="mx-0.5 h-4 w-px shrink-0 bg-linha-sutil" aria-hidden />
        <button
          type="button"
          className={btn.iconeSm}
          title={estado.podeLimpar ? "Remover marcação" : "Nada marcado na seleção"}
          aria-label="Remover marcação"
          disabled={!estado.podeLimpar}
          onClick={aoLimpar}
        >
          <Eraser size={15} strokeWidth={1.75} aria-hidden />
        </button>
      </div>
      {/* comentar / anotar: painel irmão, ao lado das cores */}
      <div className={cn(painel, abaixo ? "gap-2 py-1" : "absolute top-0 left-[calc(100%+10px)] gap-1")}>
        <button type="button" className={cn(btn.iconeSm, abaixo && "h-11 w-auto gap-2 px-3 text-[13.5px]")} title="Comentar trecho" aria-label="Comentar trecho" onClick={aoComentar}>
          <MessageSquare size={15} strokeWidth={1.75} aria-hidden />
          {abaixo && "Comentar"}
        </button>
        <button type="button" className={cn(btn.iconeSm, abaixo && "h-11 w-auto gap-2 px-3 text-[13.5px]")} title="Anotar trecho" aria-label="Anotar trecho" onClick={aoAnotar}>
          <IconeTraco d={ICONE_ANOTAR} tamanho={15} />
          {abaixo && "Anotar"}
        </button>
      </div>
    </div>
  );
}

/* ---------- Popover de comentário e anotação ---------- */
export type EdicaoNota = {
  tipo: Nota["tipo"];
  id: string | null; // null = nova (o trecho está guardado no Editor)
  ver: boolean; // true = leitura (anotação aberta, ou modo leitura)
  top: number;
  left: number;
  texto: string;
  cor: Cor;
  titulo: string;
  largura?: number;
  altura?: number;
};

const TAMANHO_ANOTACAO = { w: 520, min: 220, max: 360 };

export function PopoverNota({
  ed,
  setEd,
  nota,
  podeEditar,
  larguraArea,
  citacao,
  aoSalvar,
  aoRemover,
}: {
  ed: EdicaoNota;
  setEd: (f: (e: EdicaoNota | null) => EdicaoNota | null) => void;
  nota: Nota | undefined;
  podeEditar: boolean;
  larguraArea: number;
  /** Celular (T-040, A5-a): o trecho citado em cima do campo, porque a margem de notas não cabe e o texto fica sob o
      teclado. Só na nota nova. */
  citacao?: string;
  aoSalvar: (html: string) => void;
  aoRemover: (id: string) => void;
}) {
  const corpoRef = useRef<HTMLDivElement>(null);
  const caixaRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const r = requestAnimationFrame(() => caixaRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
    return () => cancelAnimationFrame(r);
  }, [ed.id, ed.ver]);
  const faixaUrl = useRef<Range | null>(null);
  const [url, setUrl] = useState<{ tipo: "link" | "imagem" | "video"; valor: string } | null>(null);
  const anotacao = ed.tipo === "anotacao";
  const fechar = () => setEd(() => null);

  /* Corpo da anotação: carrega o HTML guardado ao abrir para editar. */
  useEffect(() => {
    if (anotacao && !ed.ver && corpoRef.current) corpoRef.current.innerHTML = ed.id ? limparHtml(nota?.html ?? "") : "";
    setUrl(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ed.id, ed.tipo, ed.ver]);

  /* Arrastar pelo alto (cpdrag) e redimensionar a anotação pelo canto (cpresize), como no zip. */
  const arrastar = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button, input, textarea, [contenteditable='true']")) return;
    e.preventDefault();
    const o = { x: e.clientX, y: e.clientY, top: ed.top, left: ed.left };
    const mover = (m: PointerEvent) => setEd((p) => p && { ...p, top: Math.max(8, o.top + m.clientY - o.y), left: o.left + m.clientX - o.x });
    const soltar = () => {
      document.removeEventListener("pointermove", mover);
      document.removeEventListener("pointerup", soltar);
    };
    document.addEventListener("pointermove", mover);
    document.addEventListener("pointerup", soltar);
  };
  const redimensionar = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const o = { x: e.clientX, y: e.clientY, w: ed.largura ?? TAMANHO_ANOTACAO.w, h: ed.altura ?? TAMANHO_ANOTACAO.min + 60 };
    const maxW = larguraArea - 24;
    const mover = (m: PointerEvent) =>
      setEd((p) => p && { ...p, largura: Math.max(320, Math.min(maxW, o.w + m.clientX - o.x)), altura: Math.max(110, Math.min(540, o.h + (m.clientY - o.y) * 0.85)) });
    const soltar = () => {
      document.removeEventListener("pointermove", mover);
      document.removeEventListener("pointerup", soltar);
    };
    document.addEventListener("pointermove", mover);
    document.addEventListener("pointerup", soltar);
  };

  const guardarFaixa = () => {
    const s = document.getSelection();
    if (s?.rangeCount && corpoRef.current?.contains(s.anchorNode)) faixaUrl.current = s.getRangeAt(0).cloneRange();
  };
  const aplicarUrl = () => {
    if (!url) return;
    const u = urlValida(url.valor);
    if (!u) return void toast("URL inválida");
    corpoRef.current?.focus();
    const s = document.getSelection();
    if (s && faixaUrl.current) {
      s.removeAllRanges();
      s.addRange(faixaUrl.current);
    }
    if (url.tipo === "link") {
      if (s && !s.isCollapsed) document.execCommand("createLink", false, u);
      else document.execCommand("insertHTML", false, `<a href="${escapar(u)}" target="_blank" rel="noreferrer">${escapar(u)}</a>`);
    } else if (url.tipo === "imagem") document.execCommand("insertImage", false, u);
    else document.execCommand("insertHTML", false, `<a href="${escapar(u)}" target="_blank" rel="noreferrer">▶︎ vídeo</a>`);
    setUrl(null);
    faixaUrl.current = null;
  };
  const salvar = () => aoSalvar(anotacao ? limparHtml(corpoRef.current?.innerHTML ?? "") : "");

  /* centro no trecho, preso dentro da folha (sem transform: a animação de entrada usa transform) */
  const largura = Math.min(anotacao ? (ed.largura ?? TAMANHO_ANOTACAO.w) : 290, larguraArea - 24);
  const left = Math.max(12, Math.min(larguraArea - largura - 12, ed.left - largura / 2));
  const corP = COR_NOTA[ed.cor].ponto;

  /* ---------- Vista (anotação aberta, ou modo leitura) ---------- */
  if (ed.ver && nota) {
    return (
      <div
        ref={caixaRef}
        className="nao-imprime vidro-casa-espesso entra absolute z-20 flex scroll-my-24 flex-col rounded-painel-lg"
        style={{ top: ed.top, left, width: largura }}
        onKeyDown={(e) => e.key === "Escape" && (e.stopPropagation(), fechar())}
        role="dialog"
        aria-label={anotacao ? nota.titulo || "Anotação" : "Comentário"}
      >
        <div className="flex cursor-grab items-center gap-2.5 px-5 pt-3.5 pb-3 active:cursor-grabbing" onPointerDown={arrastar}>
          <span style={{ color: corP }} className="flex">
            {anotacao ? <IconeTraco d={ICONE_ANOTAR} tamanho={15} /> : <MessageSquare size={15} aria-hidden />}
          </span>
          <strong className="flex-1 text-[14.5px] font-semibold text-foreground">{anotacao ? nota.titulo || "Anotação" : "Comentário"}</strong>
          <button type="button" className={btn.iconeSm} title="Fechar" aria-label="Fechar" onClick={fechar}>
            <X size={14} aria-hidden />
          </button>
        </div>
        <div className="mx-5 h-px bg-linha-sutil" />
        {anotacao ? (
          <div
            className="nota-corpo leitura-charlie overflow-y-auto px-5 py-4 text-[14.5px] leading-relaxed text-ink-body"
            style={{ maxHeight: ed.altura ?? 380 }}
            dangerouslySetInnerHTML={{ __html: nota.html ? limparHtml(nota.html) : "<p style='opacity:.5'>Sem conteúdo.</p>" }}
          />
        ) : (
          <div className="leitura-charlie overflow-y-auto px-5 py-4 text-[14.5px] leading-relaxed whitespace-pre-wrap text-ink-body" style={{ maxHeight: 380 }}>
            {nota.texto.trim() ? nota.texto : <span className="opacity-50">Sem conteúdo.</span>}
          </div>
        )}
        <div className="flex justify-end gap-2 px-5 pt-1 pb-4">
          {podeEditar && (
            <button type="button" className={cn(btn.secundario, btn.sm, "min-w-[5.75rem]")} onClick={() => setEd((p) => p && { ...p, ver: false })}>
              Editar
            </button>
          )}
          <button type="button" className={cn(btn.primario, btn.sm, "min-w-[5.75rem]")} onClick={fechar}>
            OK
          </button>
        </div>
      </div>
    );
  }

  /* ---------- Edição ---------- */
  const restam = MAX_COMENTARIO - ed.texto.length;
  return (
    <div
      ref={caixaRef}
      className="nao-imprime vidro-casa-espesso entra absolute z-20 flex scroll-my-24 flex-col gap-2.5 rounded-painel-lg p-3.5"
      style={{
        top: ed.top,
        left,
        width: largura,
        ...(anotacao ? {} : { backgroundColor: `color-mix(in srgb, ${corP} 12%, var(--card))` }),
      }}
      onKeyDown={(e) => e.key === "Escape" && (e.stopPropagation(), fechar())}
      role="dialog"
      aria-label={anotacao ? "Anotação" : "Comentário"}
    >
      {anotacao && (
        <span className="absolute right-1.5 bottom-1.5 z-10 flex size-5 cursor-nwse-resize items-center justify-center text-muted-foreground opacity-60 hover:opacity-100" title="Ajustar tamanho" onPointerDown={redimensionar} aria-hidden>
          <svg width="10" height="10" viewBox="0 0 10 10">
            <path d="M9 1 1 9M9 5 5 9" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
          </svg>
        </span>
      )}
      {/* alto arrastável */}
      <div className="-mx-3.5 -mt-3.5 cursor-grab touch-none rounded-t-painel-lg px-3.5 pt-2 select-none active:cursor-grabbing" onPointerDown={arrastar}>
        <div className="mx-auto mb-2 h-1 w-9 rounded-full bg-linha-sutil" aria-hidden />
        <div className="flex items-center gap-1">
          <strong className="t-rotulo flex-1 tracking-[0.05em] uppercase">{anotacao ? "Anotação" : "Comentário"}</strong>
          {anotacao && <Amostras cor={ed.cor} aoEscolher={(cor) => setEd((p) => p && { ...p, cor })} />}
          {anotacao && <span className="mx-1 h-3.5 w-px bg-linha-sutil" aria-hidden />}
          <button type="button" className={btn.iconeSm} title="Fechar sem salvar" aria-label="Fechar sem salvar" onClick={fechar}>
            <X size={14} aria-hidden />
          </button>
        </div>
      </div>

      {citacao && !ed.id && (
        <p className="leitura-charlie line-clamp-2 border-l-2 border-linha-sutil pl-2.5 text-[13px] leading-snug text-muted-foreground italic">“{citacao}”</p>
      )}
      {anotacao ? (
        <>
          <input
            autoFocus
            value={ed.titulo}
            maxLength={48}
            onChange={(e) => setEd((p) => p && { ...p, titulo: e.target.value })}
            placeholder="Título curto (vira a lombada na margem)"
            data-sem-anel
            className="h-9 w-full rounded-controle border border-linha-sutil bg-card px-3 text-[13px] text-foreground outline-none placeholder:text-muted-foreground focus:border-destaque"
          />
          <div className="flex flex-wrap items-center gap-0.5 rounded-controle border border-linha-sutil bg-card px-1.5 py-0.5" onMouseDown={(e) => e.preventDefault()}>
            {[1, 2, 3].map((n) => (
              <button key={`h${n}`} type="button" className={cn(btn.iconeSm, "leitura-charlie font-semibold")} style={{ fontSize: 12.5 - (n - 1) * 0.5 }} title={`Título nível ${n}`} onClick={() => document.execCommand("formatBlock", false, `h${n}`)}>
                H<sup className="text-[8px]">{n}</sup>
              </button>
            ))}
            <span className="mx-1 h-3.5 w-px bg-linha-sutil" aria-hidden />
            {[1, 2, 3].map((n) => (
              <button
                key={`c${n}`}
                type="button"
                className={cn(btn.iconeSm, "leitura-charlie")}
                style={{ fontSize: 12.5 - (n - 1) * 0.5 }}
                title={`Corpo nível ${n}`}
                onClick={() => {
                  document.execCommand("formatBlock", false, "p");
                  let el: Node | null | undefined = document.getSelection()?.anchorNode;
                  while (el && el !== corpoRef.current && !(el instanceof HTMLElement && /^(P|H1|H2|H3)$/.test(el.tagName))) el = el.parentNode;
                  if (el instanceof HTMLElement && el !== corpoRef.current) el.className = n === 3 ? "" : `c${n}`;
                }}
              >
                C<sup className="text-[8px]">{n}</sup>
              </button>
            ))}
            <span className="mx-1 h-3.5 w-px bg-linha-sutil" aria-hidden />
            <button type="button" className={btn.iconeSm} title="Negrito" aria-label="Negrito" onClick={() => document.execCommand("bold")}>
              <Bold size={14} aria-hidden />
            </button>
            <button type="button" className={btn.iconeSm} title="Itálico" aria-label="Itálico" onClick={() => document.execCommand("italic")}>
              <Italic size={14} aria-hidden />
            </button>
            <button type="button" className={btn.iconeSm} title="Sublinhado" aria-label="Sublinhado" onClick={() => document.execCommand("underline")}>
              <Underline size={14} aria-hidden />
            </button>
            <span className="mx-1 h-3.5 w-px bg-linha-sutil" aria-hidden />
            <button type="button" className={btn.iconeSm} title="Adicionar link" aria-label="Adicionar link" onMouseDown={guardarFaixa} onClick={() => setUrl({ tipo: "link", valor: "" })}>
              <Link2 size={14} aria-hidden />
            </button>
            <button type="button" className={btn.iconeSm} title="Adicionar imagem (URL)" aria-label="Adicionar imagem (URL)" onMouseDown={guardarFaixa} onClick={() => setUrl({ tipo: "imagem", valor: "" })}>
              <IconeTraco d={ICONE_IMAGEM} tamanho={14} />
            </button>
            <button type="button" className={btn.iconeSm} title="Adicionar vídeo (URL)" aria-label="Adicionar vídeo (URL)" onMouseDown={guardarFaixa} onClick={() => setUrl({ tipo: "video", valor: "" })}>
              <IconeTraco d={ICONE_VIDEO} tamanho={14} />
            </button>
          </div>
          {url && (
            <div className="flex items-center gap-1.5 rounded-controle border border-linha-sutil bg-card p-1.5" onMouseDown={(e) => e.target instanceof HTMLInputElement || e.preventDefault()}>
              <input
                autoFocus
                value={url.valor}
                onChange={(e) => setUrl({ ...url, valor: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === "Enter") aplicarUrl();
                  if (e.key === "Escape") (e.stopPropagation(), setUrl(null));
                }}
                placeholder={url.tipo === "link" ? "https://…" : url.tipo === "imagem" ? "URL da imagem" : "URL do vídeo"}
                className="h-8 min-w-0 flex-1 rounded-md bg-transparent px-2 text-[13px] text-foreground outline-none placeholder:text-muted-foreground"
              />
              <button type="button" className={cn(btn.secundario, "h-8 px-2.5 text-[12.5px] text-destaque")} onClick={aplicarUrl}>
                Aplicar
              </button>
              <button type="button" className={cn(btn.fantasma, "h-8 px-2.5 text-[12.5px]")} onClick={() => setUrl(null)}>
                Cancelar
              </button>
            </div>
          )}
          <div
            ref={corpoRef}
            className="nota-corpo leitura-charlie overflow-y-auto rounded-controle border border-linha-sutil bg-card px-4 py-3 text-[13.5px] leading-relaxed text-foreground outline-none focus:border-destaque"
            style={ed.altura ? { height: ed.altura } : { minHeight: TAMANHO_ANOTACAO.min, maxHeight: TAMANHO_ANOTACAO.max }}
            contentEditable
            suppressContentEditableWarning
            role="textbox"
            aria-multiline
            aria-label="Texto da anotação"
            data-sem-anel
            onPaste={(e) => {
              const h = e.clipboardData?.getData("text/html");
              if (h) {
                e.preventDefault();
                document.execCommand("insertHTML", false, limparHtml(h));
              }
            }}
          />
        </>
      ) : (
        <>
          <textarea
            autoFocus
            value={ed.texto}
            onChange={(e) => setEd((p) => p && { ...p, texto: e.target.value.slice(0, MAX_COMENTARIO) })}
            onKeyDown={(e) => e.key === "Enter" && (e.ctrlKey || e.metaKey) && ed.texto.trim() && salvar()}
            placeholder="Curto e direto…"
            data-sem-anel
            className="h-[74px] w-full resize-none rounded-controle border border-linha-sutil bg-card px-2.5 py-2 text-[13px] leading-snug text-foreground outline-none placeholder:text-muted-foreground focus:border-destaque"
          />
          <div className="flex items-center gap-1.5">
            <Amostras cor={ed.cor} aoEscolher={(cor) => setEd((p) => p && { ...p, cor })} />
            <span className={cn("num ml-auto text-[11px]", restam <= 0 ? "font-semibold text-destructive" : "text-muted-foreground")}>
              restam {Math.max(0, restam)}/{MAX_COMENTARIO}
            </span>
          </div>
        </>
      )}

      <div className={cn("flex justify-end gap-2", anotacao && "pr-4")}>
        {podeEditar && ed.id && (
          <button type="button" className={cn(btn.fantasma, btn.sm, "mr-auto min-w-[5.25rem] text-destructive hover:text-destructive")} onClick={() => aoRemover(ed.id!)}>
            Remover
          </button>
        )}
        <button type="button" className={cn(btn.secundario, btn.sm, "min-w-[5.25rem]")} onClick={fechar}>
          Cancelar
        </button>
        {podeEditar && (
          <button type="button" className={cn(btn.primario, btn.sm, "min-w-[5.25rem]")} onClick={salvar} disabled={!anotacao && !ed.texto.trim()}>
            OK
          </button>
        )}
      </div>
    </div>
  );
}

function Amostras({ cor, aoEscolher }: { cor: Cor; aoEscolher: (c: Cor) => void }) {
  return (
    <span className="flex items-center gap-1" onMouseDown={(e) => e.preventDefault()} role="radiogroup" aria-label="Cor">
      {CORES_NOTA.map((c) => (
        <button
          key={c}
          type="button"
          role="radio"
          aria-checked={cor === c}
          title={COR_NOTA[c].nome}
          aria-label={COR_NOTA[c].nome}
          onClick={() => aoEscolher(c)}
          className="alvo inline-flex size-6 items-center justify-center rounded-full"
        >
          <span className={cn("size-3.5 rounded-full transition-transform", cor === c && "scale-110 ring-2 ring-card ring-offset-1")} style={{ background: COR_NOTA[c].ponto, ["--tw-ring-offset-color" as string]: COR_NOTA[c].ponto }} />
        </button>
      ))}
    </span>
  );
}

/* ---------- Margem: cartões (comentário) e lombadas (anotação) presos à altura do trecho ---------- */
export function MargemNotas({
  doc,
  notas,
  versao,
  aoAbrir,
  aoApagar,
  aoForma,
}: {
  doc: HTMLElement | null;
  notas: Notas;
  versao: number; // muda quando o texto, a aba, o zoom ou a fonte mudam
  aoAbrir: (id: string) => void;
  aoApagar: (id: string) => void;
  aoForma: (id: string, f: Forma) => void;
}) {
  const raizRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ id: string; top: number }[]>([]);

  const posicionar = () => {
    const raiz = raizRef.current;
    if (!doc || !raiz) return;
    const base = raiz.getBoundingClientRect().top;
    const lista: { id: string; top: number }[] = [];
    doc.querySelectorAll<HTMLElement>(".cmt[data-cid], .ann[data-aid]").forEach((el) => {
      const id = el.dataset.cid ?? el.dataset.aid!;
      if (!notas[id] || lista.some((p) => p.id === id)) return;
      lista.push({ id, top: el.getBoundingClientRect().top - base });
    });
    lista.sort((a, b) => a.top - b.top);
    let piso = 0;
    for (const p of lista) {
      p.top = Math.max(p.top - 4, piso);
      const card = raiz.querySelector<HTMLElement>(`[data-nid="${p.id}"]`);
      const n = notas[p.id];
      piso = p.top + (card?.offsetHeight ?? (n.tipo === "comentario" ? 34 + Math.ceil(Math.max(1, n.texto.length) / 26) * 17 : 31)) + 10;
    }
    setPos((antes) => (JSON.stringify(antes) === JSON.stringify(lista) ? antes : lista));
  };
  const posRef = useRef(posicionar);
  posRef.current = posicionar;

  useLayoutEffect(() => {
    posRef.current();
    const r = requestAnimationFrame(() => posRef.current());
    return () => cancelAnimationFrame(r);
  }, [notas, versao, doc]);
  useEffect(() => {
    if (!doc || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => posRef.current());
    ro.observe(doc);
    const f = () => posRef.current();
    window.addEventListener("resize", f);
    document.fonts?.ready.then(f);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", f);
    };
  }, [doc]);

  const realcar = (id: string, on: boolean) => {
    const c = COR_NOTA[notas[id]?.cor ?? "amarelo"].ponto;
    ancorasDe(doc, id).forEach((el) => (el.style.backgroundColor = on ? `color-mix(in srgb, ${c} 20%, transparent)` : ""));
  };

  return (
    <div ref={raizRef} className="relative h-full" aria-label="Notas de margem">
      {pos.map(({ id, top }) => {
        const n = notas[id];
        if (!n) return null;
        const c = COR_NOTA[n.cor];
        if (n.tipo === "comentario")
          return (
            <div
              key={id}
              data-nid={id}
              data-forma={n.forma ?? "arrow"}
              className="nota-cartao group/nota absolute inset-x-0"
              style={{ top }}
              onMouseEnter={() => realcar(id, true)}
              onMouseLeave={() => realcar(id, false)}
            >
              <button
                type="button"
                onClick={() => aoAbrir(id)}
                className="nota-cartao-in block w-full text-left text-[12.5px] leading-[1.45] text-(--doc-tinta)"
                style={{ background: `color-mix(in srgb, ${c.ponto} 20%, var(--doc-fundo))` }}
                aria-label={`Comentário: ${n.texto}`}
              >
                {n.texto}
              </button>
              <button type="button" className="nota-x" title="Apagar comentário" aria-label="Apagar comentário" onClick={() => (realcar(id, false), aoApagar(id))}>
                ×
              </button>
              <div className="nota-formas" onMouseDown={(e) => e.stopPropagation()}>
                {FORMAS.map((f) => (
                  <button key={f.id} type="button" title={f.nome} aria-label={`Forma: ${f.nome}`} aria-pressed={(n.forma ?? "arrow") === f.id} onClick={() => aoForma(id, f.id)}>
                    <svg width="23" height="13" viewBox="0 0 23 12" aria-hidden>
                      <path d={f.d} fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
                    </svg>
                  </button>
                ))}
              </div>
            </div>
          );
        return (
          <div key={id} data-nid={id} className="nota-lombada-envolve group/nota absolute left-0" style={{ top }} onMouseEnter={() => realcar(id, true)} onMouseLeave={() => realcar(id, false)}>
            <button type="button" className="nota-lombada" style={{ borderLeftColor: c.ponto }} title={n.titulo || "Anotação"} onClick={() => aoAbrir(id)}>
              <span style={{ color: c.ponto }} className="flex shrink-0">
                <IconeTraco d={ICONE_ANOTAR} tamanho={13} />
              </span>
              <span className="min-w-0 flex-1 truncate text-left">{n.titulo || "Anotação"}</span>
            </button>
            <button type="button" className="nota-x" title="Apagar anotação" aria-label="Apagar anotação" onClick={() => (realcar(id, false), aoApagar(id))}>
              ×
            </button>
          </div>
        );
      })}
    </div>
  );
}
