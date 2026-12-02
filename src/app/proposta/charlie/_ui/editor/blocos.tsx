"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Lock, LockOpen, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { btn } from "../ui";
import { IconeTraco, urlValida } from "./notas";

/* Blocos do editor (lote G, item 2), fiéis ao zip do Ícaro (Charlie-*.js):
   - divisor em três estilos (Linha, Asteriscos elegantes, Clássica), trocados no menu que aparece ao passar o mouse;
   - tabela editável (coluna e linha −/+, largura travada ou liberada, cor de fundo da célula em 7 tons × 5);
   - boxe de vídeo (YouTube ou Vimeo; a capa do YouTube e o player só ao clicar);
   - boxe de imagem com o "Estúdio da imagem": URL, arquivo ou Ctrl+V; à esquerda, centralizada ou com bloco de texto
     ao lado; tamanho de 10 a 100%; formato 16:9 ou 3:4, arrastando o preview para enquadrar.
   Os blocos são HTML do documento (classes do zip: .ed-divider, .ed-table, .ed-media); os menus flutuam na folha. */

/* ---------- HTML dos blocos ---------- */
export const HTML_DIVISOR = '<div class="ed-divider" data-style="line" contenteditable="false"></div><p><br></p>';
export const HTML_VIDEO_VAZIO =
  '<div class="ed-media" data-kind="video" data-state="empty" contenteditable="false"><span>▶︎&ensp;Clique para adicionar um vídeo — YouTube ou Vimeo</span></div><p><br></p>';
export const HTML_IMAGEM_VAZIA =
  '<div class="ed-media" data-kind="image" data-state="empty" contenteditable="false"><span>＋&ensp;Clique para adicionar uma imagem — URL, arquivo ou Ctrl+V</span></div><p><br></p>';
export const htmlTabela = () => `<table class="ed-table" data-lock="off"><tbody>${`<tr>${"<td><p><br></p></td>".repeat(3)}</tr>`.repeat(3)}</tbody></table><p><br></p>`;

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/* ---------- Vídeo (o "oa" e o "ka" do zip) ---------- */
export type Video = { provedor: "youtube" | "vimeo"; id: string; src: string };
export function lerVideo(t: string): Video | null {
  const n = String(t ?? "").trim();
  if (!n) return null;
  let id: string | null = null;
  const a = n.match(/(?:youtube(?:-nocookie)?\.com\/(?:embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/);
  if (a) id = a[1];
  else if (/youtube(?:-nocookie)?\.com\/watch/.test(n)) id = n.match(/[?&]v=([\w-]{11})/)?.[1] ?? null;
  if (id) return { provedor: "youtube", id, src: `https://www.youtube-nocookie.com/embed/${id}` };
  const v = n.match(/vimeo\.com\/(?:[^/\s?#]+\/)*(\d+)(?:\/([a-zA-Z0-9]+))?\/?(?:[?#]|$)/);
  if (v) return { provedor: "vimeo", id: v[1], src: `https://player.vimeo.com/video/${v[1]}${v[2] ? `?h=${v[2]}` : ""}` };
  return null;
}
export function htmlDoPlayer(v: Video) {
  const nome = v.provedor === "youtube" ? "YouTube" : "Vimeo";
  const capa = v.provedor === "youtube" ? `<img class="vthumb" src="https://i.ytimg.com/vi/${v.id}/hqdefault.jpg" alt="" loading="lazy">` : "";
  return `<div class="vplayer">${capa}<div class="vshade"></div><div class="vplay" role="button" aria-label="Assistir vídeo"></div><div class="vmeta">${nome} · clique para assistir</div></div>`;
}
export const htmlVideoCheio = (v: Video) =>
  `<div class="ed-media" data-kind="video" data-state="filled" data-src="${esc(v.src)}" contenteditable="false">${htmlDoPlayer(v)}</div><p><br></p>`;
export function preencherVideo(el: HTMLElement, v: Video) {
  el.dataset.state = "filled";
  el.dataset.src = v.src;
  delete el.dataset.playing;
  el.innerHTML = htmlDoPlayer(v);
}
/** Clique no play: troca a capa pelo player (o "xm" do zip). */
export function tocarVideo(el: HTMLElement) {
  if (el.dataset.playing === "1") return;
  const v = lerVideo(el.dataset.src ?? "");
  if (!v) return;
  const src = `${v.src}${v.src.includes("?") ? "&" : "?"}${v.provedor === "youtube" ? "autoplay=1&rel=0" : "autoplay=1"}`;
  el.innerHTML = `<div class="vplayer playing"><iframe src="${esc(src)}" title="Vídeo" allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowfullscreen style="position:absolute;inset:0;width:100%;height:100%;border:0"></iframe></div>`;
  el.dataset.playing = "1";
}

/* ---------- Tabela ---------- */
export const PALETA_CELULA = [
  { k: "a", nome: "Areia", tons: ["#FBF3D5", "#F6E8B1", "#EFDA8C", "#E4C65F", "#CFA92F"] },
  { k: "b", nome: "Verde", tons: ["#E8F0E6", "#CFE1CA", "#AECFA6", "#86B87C", "#5C9450"] },
  { k: "c", nome: "Azul", tons: ["#E6ECF6", "#CBD9EE", "#A8C0E2", "#7E9FD1", "#5578B0"] },
  { k: "d", nome: "Vinho", tons: ["#F7E9EC", "#ECCFD6", "#DCADB8", "#C58494", "#A65A6D"] },
  { k: "e", nome: "Laranja", tons: ["#FAEBDD", "#F2D5BB", "#E6B892", "#D49563", "#B4703C"] },
  { k: "f", nome: "Violeta", tons: ["#EFEAF6", "#DCD2EC", "#C3B4DE", "#A08CC7", "#7B64A8"] },
  { k: "g", nome: "Cinza", tons: ["#F2F2F0", "#E0E0DD", "#C6C6C2", "#A5A5A0", "#7E7E79"] },
];
const celulaDoCursor = (t: HTMLTableElement) => {
  let n: Node | null | undefined = document.getSelection()?.anchorNode;
  if (n && n.nodeType === 3) n = n.parentElement;
  const c = (n as HTMLElement | null)?.closest?.("td, th");
  return c && t.contains(c) ? (c as HTMLTableCellElement) : null;
};
const linhaAtual = (t: HTMLTableElement) => {
  const c = celulaDoCursor(t);
  const tr = c?.closest("tr");
  return tr ? [...t.rows].indexOf(tr as HTMLTableRowElement) : t.rows.length - 1;
};
const colunaAtual = (t: HTMLTableElement) => {
  const c = celulaDoCursor(t);
  return c ? [...(c.parentElement as HTMLTableRowElement).cells].indexOf(c) : (t.rows[0]?.cells.length ?? 1) - 1;
};
export const tabela = {
  addLinha(t: HTMLTableElement) {
    const i = linhaAtual(t) + 1;
    const n = t.rows[0]?.cells.length ?? 1;
    const tr = document.createElement("tr");
    for (let j = 0; j < n; j++) tr.appendChild(Object.assign(document.createElement("td"), { innerHTML: "<br>" }));
    const ref = t.rows[i] ?? null;
    (ref?.parentNode ?? t.tBodies[0] ?? t).insertBefore(tr, ref);
  },
  remLinha(t: HTMLTableElement) {
    if (t.rows.length <= 1) return void toast("A tabela precisa de pelo menos 1 linha");
    t.rows[linhaAtual(t)]?.remove();
  },
  addColuna(t: HTMLTableElement) {
    const i = colunaAtual(t) + 1;
    [...t.rows].forEach((tr) => tr.insertBefore(Object.assign(document.createElement("td"), { innerHTML: "<br>" }), tr.cells[i] ?? null));
  },
  remColuna(t: HTMLTableElement) {
    if ((t.rows[0]?.cells.length ?? 0) <= 1) return void toast("A tabela precisa de pelo menos 1 coluna");
    const i = colunaAtual(t);
    [...t.rows].forEach((tr) => tr.cells[i]?.remove());
  },
  /** Cor das células selecionadas (ou da célula do cursor). */
  corDeFundo(t: HTMLTableElement, cor: string | null) {
    const sel = document.getSelection();
    let alvo: HTMLTableCellElement[] = [];
    if (sel?.rangeCount && !sel.isCollapsed) {
      const r = sel.getRangeAt(0);
      alvo = [...t.querySelectorAll<HTMLTableCellElement>("td, th")].filter((c) => r.intersectsNode(c));
    }
    if (!alvo.length) {
      const c = celulaDoCursor(t);
      if (c) alvo = [c];
    }
    if (!alvo.length) return toast("Coloque o cursor numa célula antes de escolher a cor"), false;
    alvo.forEach((c) => (cor ? (c.dataset.bg = cor) : delete c.dataset.bg));
    return true;
  },
  alternarTrava(t: HTMLTableElement) {
    if (t.dataset.lock === "off") delete t.dataset.lock;
    else t.dataset.lock = "off";
  },
};

/* ---------- Menu do bloco (o "blockmenu" do zip) ---------- */
export type Bloco = { el: HTMLElement; tipo: "divisor" | "tabela" | "imagem" | "video"; vazio: boolean; top: number; right: number };
export function blocoDoAlvo(alvo: EventTarget | null, doc: HTMLElement, area: HTMLElement): Bloco | null {
  const el = (alvo as HTMLElement | null)?.closest?.<HTMLElement>(".ed-divider, .ed-media, table");
  if (!el || !doc.contains(el)) return null;
  const r = el.getBoundingClientRect();
  const a = area.getBoundingClientRect();
  const tipo = el.classList.contains("ed-divider") ? "divisor" : el.tagName === "TABLE" ? "tabela" : el.dataset.kind === "video" ? "video" : "imagem";
  return { el, tipo, vazio: el.dataset.state === "empty", top: r.top - a.top, right: r.right - a.left };
}

const ESTILOS_DIVISOR = [
  { id: "line", nome: "Linha", glifo: "—" },
  { id: "stars", nome: "Asteriscos elegantes", glifo: "✳︎" },
  { id: "classic", nome: "Clássica", glifo: "⚜︎" },
];
const IC = {
  sliders: ["M4 8h9", "M17 8h3", "M15 5.5v5", "M4 16h3", "M11 16h9", "M9 13.5v5"],
  restore: ["M3 12a9 9 0 1 0 3-6.7", "M3 4v5h5"],
  imgLeft: ["M4 5h9v9H4Z", "M4 18h16"],
  imgCenter: ["M7.5 5h9v9h-9Z", "M4 18h16"],
  imgSide: ["M4 5.5h9v10H4Z", "M16 7h4.5", "M16 10.5h4.5", "M16 14h4.5"],
  land: ["M3.5 7h17a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1h-17a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z"],
  port: ["M8 2.5h8a1 1 0 0 1 1 1v17a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1v-17a1 1 0 0 1 1-1Z"],
};

const mbtn = cn(btn.iconeSm, "text-[14px]");
const mbtnOn = "bg-[color-mix(in_srgb,var(--destaque)_13%,transparent)] text-destaque hover:text-destaque";
const mbtnPerigo = "hover:bg-[color-mix(in_srgb,#d95757_12%,transparent)] hover:text-[#d95757]";
const Fio = () => <span className="mx-0.5 h-4 w-px shrink-0 bg-linha-sutil" aria-hidden />;

export function MenuBloco({
  bloco,
  aoEntrar,
  aoSair,
  aoMudar,
  aoRemover,
  aoAjustarImagem,
  aoTrocarVideo,
}: {
  bloco: Bloco;
  aoEntrar: () => void;
  aoSair: () => void;
  aoMudar: () => void; // o DOM mudou: medir, salvar, reposicionar
  aoRemover: (el: HTMLElement) => void;
  aoAjustarImagem: (el: HTMLElement) => void;
  aoTrocarVideo: (el: HTMLElement) => void;
}) {
  const [paleta, setPaleta] = useState(false);
  const [, setTick] = useState(0);
  const el = bloco.el;
  const t = el as HTMLTableElement;
  const fazer = (f: () => unknown) => {
    f();
    setTick((x) => x + 1);
    aoMudar();
  };
  const tabelaTravada = el.dataset.lock !== "off";
  const tabelaEl = bloco.tipo === "tabela";
  return (
    <div
      className="nao-imprime absolute z-20"
      style={{ top: tabelaEl ? Math.max(24, bloco.top - 6) : Math.max(24, bloco.top + 4), left: bloco.right - 10, transform: tabelaEl ? "translate(-100%, -100%)" : "translate(-100%, -50%)" }}
      onMouseEnter={aoEntrar}
      onMouseLeave={aoSair}
      onMouseDown={(e) => e.preventDefault()}
    >
      <div className="vidro-casa flex items-center gap-1 rounded-controle-lg p-1" role="toolbar" aria-label="Bloco">
        {bloco.vazio && (
          <button type="button" className={cn(mbtn, mbtnPerigo)} title="Remover" aria-label="Remover" onClick={() => aoRemover(el)}>
            <Trash2 size={14} aria-hidden />
          </button>
        )}
        {!bloco.vazio && bloco.tipo === "divisor" && (
          <>
            {ESTILOS_DIVISOR.map((d) => (
              <button
                key={d.id}
                type="button"
                className={cn(mbtn, (el.dataset.style ?? "line") === d.id && mbtnOn, d.id === "classic" && "leitura-charlie")}
                title={d.nome}
                aria-label={d.nome}
                aria-pressed={(el.dataset.style ?? "line") === d.id}
                onClick={() => fazer(() => (el.dataset.style = d.id))}
              >
                {d.glifo}
              </button>
            ))}
            <Fio />
            <button type="button" className={cn(mbtn, mbtnPerigo)} title="Remover divisor" aria-label="Remover divisor" onClick={() => aoRemover(el)}>
              <Trash2 size={14} aria-hidden />
            </button>
          </>
        )}
        {!bloco.vazio && bloco.tipo === "imagem" && (
          <>
            <button type="button" className={cn(btn.fantasma, "h-8 gap-1.5 px-2.5 text-[12.5px]")} title="Ajustar imagem — layout, tamanho e texto" onClick={() => aoAjustarImagem(el)}>
              <IconeTraco d={IC.sliders} tamanho={15} /> Ajustar
            </button>
            <button type="button" className={cn(mbtn, mbtnPerigo)} title="Remover imagem" aria-label="Remover imagem" onClick={() => aoRemover(el)}>
              <Trash2 size={14} aria-hidden />
            </button>
          </>
        )}
        {!bloco.vazio && bloco.tipo === "video" && (
          <>
            <button type="button" className={mbtn} title="Trocar URL do vídeo" aria-label="Trocar URL do vídeo" onClick={() => aoTrocarVideo(el)}>
              <IconeTraco d={IC.restore} tamanho={14} />
            </button>
            <button type="button" className={cn(mbtn, mbtnPerigo)} title="Remover vídeo" aria-label="Remover vídeo" onClick={() => aoRemover(el)}>
              <Trash2 size={14} aria-hidden />
            </button>
          </>
        )}
        {tabelaEl && (
          <>
            <span className="inline-flex items-center gap-0.5 rounded-controle bg-controle-sec px-1.5">
              <span title="Coluna" aria-hidden className="mr-0.5 inline-flex items-center gap-0.5">
                <span className="h-3.5 w-[3px] rounded-[1px] bg-muted-foreground/40" />
                <span className="h-3.5 w-[3px] rounded-[1px] bg-foreground" />
                <span className="h-3.5 w-[3px] rounded-[1px] bg-muted-foreground/40" />
              </span>
              <button type="button" className={cn(mbtn, "size-7")} title="Remover coluna" aria-label="Remover coluna" onClick={() => fazer(() => tabela.remColuna(t))}>
                −
              </button>
              <button type="button" className={cn(mbtn, "size-7")} title="Adicionar coluna" aria-label="Adicionar coluna" onClick={() => fazer(() => tabela.addColuna(t))}>
                +
              </button>
            </span>
            <span className="inline-flex items-center gap-0.5 rounded-controle bg-controle-sec px-1.5">
              <span title="Linha" aria-hidden className="mr-0.5 inline-flex flex-col gap-0.5">
                <span className="h-[3px] w-3.5 rounded-[1px] bg-muted-foreground/40" />
                <span className="h-[3px] w-3.5 rounded-[1px] bg-foreground" />
                <span className="h-[3px] w-3.5 rounded-[1px] bg-muted-foreground/40" />
              </span>
              <button type="button" className={cn(mbtn, "size-7")} title="Remover linha" aria-label="Remover linha" onClick={() => fazer(() => tabela.remLinha(t))}>
                −
              </button>
              <button type="button" className={cn(mbtn, "size-7")} title="Adicionar linha" aria-label="Adicionar linha" onClick={() => fazer(() => tabela.addLinha(t))}>
                +
              </button>
            </span>
            <Fio />
            <button
              type="button"
              className={cn(mbtn, tabelaTravada && mbtnOn)}
              aria-pressed={tabelaTravada}
              title={tabelaTravada ? "Largura travada — o texto quebra dentro da célula. Clique para liberar." : "Largura liberada — a coluna cresce ao encostar na margem. Clique para travar."}
              aria-label={tabelaTravada ? "Destravar largura da célula" : "Travar largura da célula"}
              onClick={() => fazer(() => tabela.alternarTrava(t))}
            >
              {tabelaTravada ? <Lock size={14} aria-hidden /> : <LockOpen size={14} aria-hidden />}
            </button>
            <span className="relative inline-flex">
              <button type="button" className={cn(mbtn, paleta && mbtnOn)} title="Cor de fundo da célula" aria-label="Cor de fundo da célula" aria-expanded={paleta} onClick={() => setPaleta((p) => !p)}>
                <span className="block size-3.5 rounded-[3px] border border-linha-sutil" style={{ background: "linear-gradient(135deg,#EFDA8C 0 33%,#AECFA6 33% 66%,#A8C0E2 66% 100%)" }} />
              </button>
              {paleta && (
                <div className="vidro-casa-espesso absolute top-[calc(100%+8px)] left-1/2 z-10 -translate-x-1/2 rounded-controle-lg p-2.5">
                  <button type="button" className={cn(btn.fantasma, "mb-2 h-7 w-full justify-center text-[12px]")} onClick={() => fazer(() => tabela.corDeFundo(t, null) && setPaleta(false))}>
                    Sem cor
                  </button>
                  <div className="flex gap-1">
                    {PALETA_CELULA.map(({ k, nome, tons }) => (
                      <div key={k} className="flex flex-col gap-1">
                        {tons.map((c, i) => (
                          <button
                            key={c}
                            type="button"
                            className="size-5 rounded-[4px] border border-black/10 transition-transform hover:scale-110"
                            style={{ background: c }}
                            title={`${nome} ${i + 1}`}
                            aria-label={`${nome} tom ${i + 1}`}
                            onClick={() => fazer(() => tabela.corDeFundo(t, `${k}${i + 1}`) && setPaleta(false))}
                          />
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </span>
            <Fio />
            <button type="button" className={cn(mbtn, mbtnPerigo)} title="Remover tabela" aria-label="Remover tabela" onClick={() => aoRemover(el)}>
              <Trash2 size={14} aria-hidden />
            </button>
          </>
        )}
      </div>
    </div>
  );
}

/* ---------- Vídeo: a URL (popover do zip) ---------- */
export function PainelVideo({ top, aoInserir, aoCancelar }: { top: number; aoInserir: (v: Video) => void; aoCancelar: () => void }) {
  const [url, setUrl] = useState("");
  const inserir = () => {
    const v = lerVideo(url.trim());
    if (!v) return void toast("URL não reconhecida — cole um link do YouTube ou Vimeo");
    aoInserir(v);
  };
  return (
    <div className="nao-imprime absolute left-1/2 z-20 w-[min(340px,calc(100vw-28px))] -translate-x-1/2" style={{ top }}>
      <div className="vidro-casa-espesso entra flex flex-col gap-2.5 rounded-painel-lg p-3.5" role="dialog" aria-label="Vídeo — YouTube ou Vimeo">
        <strong className="text-[12.5px] font-semibold text-foreground">Vídeo — YouTube ou Vimeo</strong>
        <input
          autoFocus
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") inserir();
            if (e.key === "Escape") (e.stopPropagation(), aoCancelar());
          }}
          placeholder="https://youtube.com/watch?v=…"
          data-sem-anel
          className="h-9 w-full rounded-controle border border-linha-sutil bg-card px-3 text-[13px] text-foreground outline-none placeholder:text-muted-foreground focus:border-destaque"
        />
        <div className="flex gap-2">
          <button type="button" className={cn(btn.primario, btn.sm, "flex-1")} onClick={inserir}>
            Inserir
          </button>
          <button type="button" className={cn(btn.secundario, btn.sm)} onClick={aoCancelar}>
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- Estúdio da imagem ---------- */
export type Estudio = {
  el: HTMLElement;
  top: number;
  left: number;
  etapa: "fonte" | "ajuste";
  src: string;
  url: string;
  origem?: string;
  layout: "left" | "center" | "side";
  tamanho: number;
  texto: string;
  max: number;
  novo: boolean;
  doColar?: boolean;
  corte: { formato: "land" | "port"; ox: number; oy: number } | null;
  natW: number;
  natH: number;
};
const LIMITE_IMAGEM = 1_500_000;
const maxTexto = (tam: number) => Math.max(160, Math.min(550, Math.round((550 - ((tam - 10) / 45) * 390) / 10) * 10));
const proporcao = (f: "land" | "port") => (f === "land" ? 16 / 9 : 3 / 4);
/** Imagem mais vertical que 3:4: o zip compõe em vez de cortar (fundo desfocado + a imagem inteira). */
const compoe = (f: "land" | "port", w: number, h: number) => f === "port" && w / h > proporcao(f);

/** Arquivo → dataURL reduzido (até 1400 px, JPEG .82), como o zip guarda no estudo. */
export async function lerImagem(f: File): Promise<string | null> {
  const url = URL.createObjectURL(f);
  try {
    const img = await new Promise<HTMLImageElement>((ok, erro) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = erro;
      i.src = url;
    });
    const k = Math.min(1, 1400 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * k);
    c.height = Math.round(img.naturalHeight * k);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    const dado = c.toDataURL("image/jpeg", 0.82);
    if (dado.length * 0.75 > LIMITE_IMAGEM) return toast("Esta imagem é grande demais para ser guardada no estudo. Escolha uma menor."), null;
    return dado;
  } catch {
    toast("Não foi possível ler esta imagem.");
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}
export function imagemDoColar(e: React.ClipboardEvent | ClipboardEvent): File | null {
  for (const it of [...(e.clipboardData?.items ?? [])]) if (it.type.startsWith("image/")) return it.getAsFile();
  return null;
}

/** Recorta no formato escolhido (ou compõe, se a imagem não cabe em 3:4) e devolve o JPEG. */
function recortar(src: string, corte: NonNullable<Estudio["corte"]>): Promise<string> {
  return new Promise((ok, erro) => {
    const img = new Image();
    if (!src.startsWith("data:")) img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const W = img.naturalWidth;
        const H = img.naturalHeight;
        const p = proporcao(corte.formato);
        const c = document.createElement("canvas");
        const g = c.getContext("2d")!;
        if (compoe(corte.formato, W, H)) {
          c.height = H;
          c.width = Math.round(H * p);
          const k = Math.max(c.width / W, c.height / H) * 1.36;
          g.filter = `blur(${Math.max(28, Math.round(c.width * 0.05))}px) saturate(1.25) brightness(1.06)`;
          g.drawImage(img, (c.width - W * k) / 2, (c.height - H * k) / 2, W * k, H * k);
          g.filter = "none";
          g.fillStyle = "rgba(255,255,255,.14)";
          g.fillRect(0, 0, c.width, c.height);
          const j = Math.min(c.width / W, c.height / H);
          g.drawImage(img, (c.width - W * j) / 2, (c.height - H * j) / 2, W * j, H * j);
        } else {
          let w: number, h: number;
          if (W / H > p) (h = H), (w = h * p);
          else (w = W), (h = w / p);
          c.width = Math.round(w);
          c.height = Math.round(h);
          g.drawImage(img, (W - w) * corte.ox, (H - h) * corte.oy, w, h, 0, 0, c.width, c.height);
        }
        ok(c.toDataURL("image/jpeg", 0.92));
      } catch (e) {
        erro(e);
      }
    };
    img.onerror = erro;
    img.src = src;
  });
}

/** Aplica o estúdio no bloco do documento. */
export async function aplicarEstudio(e: Estudio) {
  let src = e.src;
  if (e.corte && e.natW) {
    try {
      src = await recortar(e.src, e.corte);
    } catch {
      toast("Corte indisponível para esta origem — imagem aplicada sem corte");
    }
  }
  const el = e.el;
  el.dataset.state = "filled";
  el.dataset.size = String(e.tamanho);
  if (e.layout === "side") {
    el.dataset.layout = "side";
    delete el.dataset.align;
    el.innerHTML = `<img src="${esc(src)}" alt=""><div class="msidecol"><div class="mside" contenteditable="true" data-max="${e.max}">${esc(e.texto)}</div><div class="mcount">restam ${e.max - e.texto.length}/${e.max}</div></div>`;
  } else {
    delete el.dataset.layout;
    if (e.layout === "left") el.dataset.align = "left";
    else delete el.dataset.align;
    el.innerHTML = `<img src="${esc(src)}" alt="">`;
  }
}

export function EstudioImagem({
  estudio: o,
  setEstudio,
  aoAplicar,
  aoCancelar,
}: {
  estudio: Estudio;
  setEstudio: (f: (e: Estudio | null) => Estudio | null) => void;
  aoAplicar: () => void;
  aoCancelar: () => void;
}) {
  const caixaRef = useRef<HTMLDivElement>(null);
  const arquivoRef = useRef<HTMLInputElement>(null);
  const set = (p: Partial<Estudio>) => setEstudio((e) => e && { ...e, ...p });
  const paraAjuste = (src: string, origem: string) => set({ etapa: "ajuste", src, origem, corte: null, natW: 0, natH: 0 });

  /* Esc cancela; clique fora aplica (com imagem) ou cancela — como no zip */
  const aplicarRef = useRef(aoAplicar);
  aplicarRef.current = aoAplicar;
  const cancelarRef = useRef(aoCancelar);
  cancelarRef.current = aoCancelar;
  const pronto = o.etapa === "ajuste" && !!o.src;
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && (e.stopPropagation(), cancelarRef.current());
    const fora = (e: MouseEvent) => {
      if (caixaRef.current && !caixaRef.current.contains(e.target as Node)) (pronto ? aplicarRef.current : cancelarRef.current)();
    };
    document.addEventListener("keydown", tecla, true);
    document.addEventListener("mousedown", fora);
    return () => {
      document.removeEventListener("keydown", tecla, true);
      document.removeEventListener("mousedown", fora);
    };
  }, [pronto]);
  useEffect(() => {
    const r = requestAnimationFrame(() => caixaRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
    return () => cancelAnimationFrame(r);
  }, [o.etapa]);

  const carregarUrl = () => {
    const u = o.url.trim();
    if (!u) return;
    const v = urlValida(u);
    if (!v) return void toast("Cole um link http(s) de imagem");
    paraAjuste(v, "URL");
  };
  const deArquivo = async (f: File | undefined, origem: string) => {
    if (!f) return;
    toast("Preparando a imagem…");
    const d = await lerImagem(f);
    if (d) paraAjuste(d, origem);
  };
  const escolherLayout = (layout: Estudio["layout"]) =>
    setEstudio((e) => {
      if (!e) return e;
      const tamanho = layout === "side" && e.tamanho > 55 ? 40 : e.tamanho;
      return { ...e, layout, tamanho, max: layout === "side" ? Math.max(maxTexto(tamanho), e.texto.length) : e.max };
    });
  const escolherTamanho = (tamanho: number) => setEstudio((e) => e && { ...e, tamanho, max: e.layout === "side" ? Math.max(maxTexto(tamanho), e.texto.length) : e.max });
  const alternarCorte = (formato: "land" | "port") => setEstudio((e) => e && { ...e, corte: e.corte?.formato === formato ? null : { formato, ox: 0.5, oy: 0.5 } });

  /* Enquadrar: arrastar o preview */
  const arrastar = (ev: React.PointerEvent<HTMLDivElement>) => {
    if (!o.corte || !o.natW || compoe(o.corte.formato, o.natW, o.natH)) return;
    ev.preventDefault();
    const caixa = ev.currentTarget.getBoundingClientRect();
    const p = proporcao(o.corte.formato);
    const r = o.natW / o.natH;
    const trilhoX = r > p ? caixa.height * r - caixa.width : 0;
    const trilhoY = r > p ? 0 : caixa.width / r - caixa.height;
    const ini = { x: ev.clientX, y: ev.clientY, ox: o.corte.ox, oy: o.corte.oy };
    const mover = (m: PointerEvent) =>
      setEstudio((e) =>
        e && e.corte
          ? {
              ...e,
              corte: {
                ...e.corte,
                ox: trilhoX > 0 ? Math.min(1, Math.max(0, ini.ox - (m.clientX - ini.x) / trilhoX)) : ini.ox,
                oy: trilhoY > 0 ? Math.min(1, Math.max(0, ini.oy - (m.clientY - ini.y) / trilhoY)) : ini.oy,
              },
            }
          : e,
      );
    const soltar = () => {
      document.removeEventListener("pointermove", mover);
      document.removeEventListener("pointerup", soltar);
    };
    document.addEventListener("pointermove", mover);
    document.addEventListener("pointerup", soltar);
  };

  const aoCarregar = (ev: React.SyntheticEvent<HTMLImageElement>) => {
    const i = ev.currentTarget;
    setEstudio((e) => (e && e.natW !== i.naturalWidth ? { ...e, natW: i.naturalWidth, natH: i.naturalHeight } : e));
  };
  const aoFalhar = () => {
    toast("Não foi possível carregar a imagem");
    set({ etapa: "fonte", src: "" });
  };

  const previa = (largura: string) => {
    if (o.corte && o.natW) {
      const p = proporcao(o.corte.formato);
      const r = o.natW / o.natH;
      const ratio = o.corte.formato === "land" ? "16/9" : "3/4";
      if (compoe(o.corte.formato, o.natW, o.natH))
        return (
          <div className="relative shrink-0 overflow-hidden rounded-[7px]" style={{ width: largura, aspectRatio: ratio }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={o.src} alt="" draggable={false} className="absolute -inset-[18%] h-[136%] w-[136%] object-cover" style={{ filter: "blur(42px) saturate(1.25) brightness(1.06)" }} />
            <div className="absolute inset-0 bg-white/15" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={o.src} alt="" draggable={false} className="absolute inset-0 h-full w-full object-contain" style={{ filter: "drop-shadow(0 3px 14px rgba(0,0,0,.28))" }} />
          </div>
        );
      const pos: React.CSSProperties =
        r > p
          ? { height: "100%", width: "auto", maxWidth: "none", transform: `translateX(${-(o.corte.ox * (1 - p / r)) * 100}%)` }
          : { width: "100%", height: "auto", maxWidth: "none", transform: `translateY(${-(o.corte.oy * (1 - r / p)) * 100}%)` };
      return (
        <div onPointerDown={arrastar} className="relative shrink-0 cursor-grab touch-none active:cursor-grabbing" style={{ width: largura, aspectRatio: ratio }} title="Arraste para enquadrar">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={o.src} alt="" draggable={false} className="absolute top-0 left-0 opacity-30" style={pos} />
          <div className="absolute inset-0 overflow-hidden rounded-[7px] shadow-[0_0_0_1px_rgb(255_255_255/0.75),0_3px_14px_rgb(0_0_0/0.18)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={o.src} alt="" draggable={false} className="absolute top-0 left-0" style={pos} />
          </div>
        </div>
      );
    }
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={o.src} alt="" onLoad={aoCarregar} onError={aoFalhar} className="shrink-0 rounded-[7px]" style={{ width: largura }} />;
  };
  const restam = o.max - o.texto.length;

  return (
    <div
      ref={caixaRef}
      className="nao-imprime vidro-casa-espesso entra absolute z-20 flex w-[min(380px,calc(100%-16px))] scroll-my-24 flex-col gap-2.5 rounded-painel-lg p-3.5"
      style={{ top: o.top, left: o.left }}
      onPaste={(e) => {
        const f = imagemDoColar(e);
        if (f) {
          e.preventDefault();
          void deArquivo(f, "colada da área de transferência (Ctrl+V)");
        }
      }}
      role="dialog"
      aria-label="Estúdio da imagem"
    >
      <div className="flex items-baseline justify-between">
        <strong className="text-[13px] font-semibold text-foreground">Estúdio da imagem</strong>
        <span className="text-[10.5px] text-muted-foreground">{o.etapa === "ajuste" ? "clique fora aplica · Esc cancela" : "Esc cancela"}</span>
      </div>
      {o.etapa === "fonte" ? (
        <>
          <input
            autoFocus
            value={o.url}
            onChange={(e) => set({ url: e.target.value })}
            onKeyDown={(e) => e.key === "Enter" && carregarUrl()}
            placeholder="https://…/imagem.jpg"
            data-sem-anel
            className="h-9 w-full rounded-controle border border-linha-sutil bg-card px-3 text-[13px] text-foreground outline-none placeholder:text-muted-foreground focus:border-destaque"
          />
          <div className="flex gap-2">
            <button type="button" className={cn(btn.primario, btn.sm, "flex-1")} onClick={carregarUrl}>
              Carregar URL
            </button>
            <button type="button" className={cn(btn.secundario, btn.sm, "flex-1")} onClick={() => arquivoRef.current?.click()}>
              Arquivo…
            </button>
          </div>
          <span className="text-center text-[11px] text-muted-foreground">ou Ctrl+V com uma imagem copiada</span>
          <input
            ref={arquivoRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) void deArquivo(f, `arquivo: ${f.name.length > 28 ? f.name.slice(0, 25) + "…" : f.name}`);
            }}
          />
        </>
      ) : (
        <>
          <div className="overflow-hidden rounded-controle-lg border border-linha-sutil bg-card p-3.5">
            {o.layout === "side" ? (
              <div className="flex items-start gap-3">
                {previa(`${o.tamanho}%`)}
                <div className="flex flex-1 flex-col gap-1 self-stretch">
                  <textarea
                    value={o.texto}
                    maxLength={o.max}
                    onChange={(e) => set({ texto: e.target.value })}
                    placeholder="Texto que acompanha a imagem…"
                    data-sem-anel
                    className="leitura-charlie min-h-16 flex-1 resize-none border-l-[1.5px] border-linha-sutil bg-transparent py-px pl-2.5 text-[11.5px] leading-[1.55] text-foreground outline-none placeholder:text-muted-foreground"
                  />
                  <span className={cn("num self-end text-[10px]", restam === 0 ? "text-[#d95757]" : restam <= 20 ? "text-[#c98a2e]" : "text-muted-foreground")}>
                    restam {restam}/{o.max}
                  </span>
                </div>
              </div>
            ) : (
              <div className={cn("flex", o.layout === "left" ? "justify-start" : "justify-center")}>{previa(`${o.tamanho}%`)}</div>
            )}
            {o.origem && <div className="mt-2 text-right text-[10px] text-muted-foreground">origem: {o.origem}</div>}
          </div>
          <div className="flex items-center gap-1">
            {(
              [
                ["left", "Imagem à esquerda", IC.imgLeft],
                ["center", "Imagem centralizada", IC.imgCenter],
                ["side", "Imagem à esquerda com bloco de texto à direita", IC.imgSide],
              ] as const
            ).map(([id, nome, d]) => (
              <button key={id} type="button" className={cn(mbtn, o.layout === id && mbtnOn)} title={nome} aria-label={nome} aria-pressed={o.layout === id} onClick={() => escolherLayout(id)}>
                <IconeTraco d={[...d]} tamanho={17} />
              </button>
            ))}
            <input
              type="range"
              className="barra-tamanho ml-1 min-w-0 flex-1"
              min={10}
              max={o.layout === "side" ? 55 : 100}
              step={5}
              value={Math.min(o.tamanho, o.layout === "side" ? 55 : 100)}
              title="Tamanho da imagem"
              aria-label="Tamanho da imagem"
              onChange={(e) => escolherTamanho(+e.target.value)}
            />
            <span className="num w-9 text-center text-[11.5px] text-muted-foreground">{o.tamanho}%</span>
            <Fio />
            <button
              type="button"
              className={cn(mbtn, o.corte?.formato === "land" && mbtnOn)}
              disabled={!o.natW}
              title="Formato horizontal (16:9) — arraste o preview para enquadrar; clique de novo para desfazer"
              aria-label="Formato horizontal (16:9)"
              aria-pressed={o.corte?.formato === "land"}
              onClick={() => alternarCorte("land")}
            >
              <IconeTraco d={IC.land} tamanho={17} />
            </button>
            <button
              type="button"
              className={cn(mbtn, o.corte?.formato === "port" && mbtnOn)}
              disabled={!o.natW}
              title="Formato vertical (3:4) — arraste o preview para enquadrar; clique de novo para desfazer"
              aria-label="Formato vertical (3:4)"
              aria-pressed={o.corte?.formato === "port"}
              onClick={() => alternarCorte("port")}
            >
              <IconeTraco d={IC.port} tamanho={17} />
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" className={cn(btn.secundario, btn.sm, "min-w-[5.75rem]")} onClick={() => set({ etapa: "fonte" })}>
              Trocar
            </button>
            <span className="flex-1" />
            <button type="button" className={cn(btn.secundario, btn.sm, "min-w-[5.75rem]")} onClick={aoCancelar}>
              Cancelar
            </button>
            <button type="button" className={cn(btn.primario, btn.sm, "min-w-[5.75rem]")} onClick={aoAplicar}>
              Aplicar
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/** Posição do estúdio: à direita do bloco, preso na área (o "$r" do zip). */
export function posicaoAoLado(el: HTMLElement, area: HTMLElement) {
  const r = el.getBoundingClientRect();
  const a = area.getBoundingClientRect();
  const w = Math.min(380, area.clientWidth - 16);
  return { top: Math.max(8, r.top - a.top - 4), left: Math.max(8, Math.min(r.right - a.left + 18, area.clientWidth - w - 8)) };
}
