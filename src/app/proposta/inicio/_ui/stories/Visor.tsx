"use client";

/* eslint-disable @next/next/no-img-element */
import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Download, MessageCircle, Pause, Play, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { autor } from "../../../forum/_ui/formato";
import { EU_ID } from "../../../forum/_dados/forum";
import { COMENTARIOS_EXEMPLO } from "../../_dados/comentarios";
import { MS_POR_PAGINA, MS_SEGURAR, type Sequencia } from "../../_dados/sequencias";
import { useMovimentoReduzido } from "../movimento";

/* O visor de stories das Sequências Proibidas (T-024, #23, pedido 129), como no app atual (print
   modulos/home/referencias/2026-10-14-sequencias-story.png e o bundle salvo): barras de progresso por página, autor,
   "12 de 29", a série e a sequência, pausa (botão, espaço, segurar), ← → e as setas trocam a página, as vizinhas nos
   lados (desktop), arrastar troca a sequência e puxar para baixo fecha (celular), Esc ou X fecha, "Baixar PDF" e
   "Comentários" no pé, e a dica de teclado embaixo. Sem movimento (prefers-reduced-motion): não avança sozinho.
   Rótulos literais do app atual; as páginas sem imagem e o PDF são slots; os comentários são exemplo. */

const AVATAR = "/casa/proposta/inicio/rostos/icaro.webp";

/* ---------- Estado ---------- */

type Estado = {
  totais: number[];
  seq: number;
  pag: number;
  /** ms já corridos da página (quando parou) */
  acumulado: number;
  /** quando a página voltou a correr (null: parada) */
  desde: number | null;
  pausado: boolean;
  segurando: boolean;
  menu: boolean;
  oculto: boolean;
  auto: boolean;
  fim: boolean;
  passo: number;
};
type Acao =
  | { tipo: "avancar" | "voltar" | "proxima" | "anterior" | "tempo" | "alternarPausa" | "segurar" | "soltar" | "abrirMenu" | "fecharMenu" | "ocultar" | "mostrar"; agora: number }
  | { tipo: "auto"; auto: boolean; agora: number };

const corre = (e: Estado) => e.auto && !e.fim && !e.pausado && !e.segurando && !e.menu && !e.oculto;
const decorrido = (e: Estado, t: number) => Math.min(MS_POR_PAGINA, e.acumulado + (e.desde != null ? Math.max(0, t - e.desde) : 0));
function sincronizar(e: Estado, t: number): Estado {
  const c = corre(e);
  if (c && e.desde == null) return { ...e, desde: t };
  if (!c && e.desde != null) return { ...e, acumulado: decorrido(e, t), desde: null };
  return e;
}
function ir(e: Estado, seq: number, pag: number, t: number): Estado {
  if (seq >= e.totais.length) return sincronizar({ ...e, fim: true, segurando: false, passo: e.passo + 1 }, t);
  const s = Math.max(0, seq);
  const p = Math.min(Math.max(0, pag), e.totais[s]! - 1);
  return sincronizar({ ...e, seq: s, pag: p, fim: false, acumulado: 0, desde: null, passo: e.passo + 1 }, t);
}
function reduzir(e: Estado, a: Acao): Estado {
  const t = a.agora;
  switch (a.tipo) {
    case "avancar":
      if (e.fim) return e;
      return e.pag + 1 < e.totais[e.seq]! ? ir(e, e.seq, e.pag + 1, t) : ir(e, e.seq + 1, 0, t);
    case "voltar":
      if (e.fim) return ir(e, e.totais.length - 1, e.totais[e.totais.length - 1]! - 1, t);
      if (e.pag > 0) return ir(e, e.seq, e.pag - 1, t);
      return e.seq > 0 ? ir(e, e.seq - 1, 0, t) : ir(e, 0, 0, t);
    case "proxima":
      return e.fim ? e : ir(e, e.seq + 1, 0, t);
    case "anterior":
      if (e.fim) return ir(e, e.totais.length - 1, 0, t);
      return ir(e, Math.max(0, e.seq - 1), 0, t);
    case "tempo":
      return corre(e) && decorrido(e, t) >= MS_POR_PAGINA ? reduzir(e, { tipo: "avancar", agora: t }) : e;
    case "alternarPausa":
      return sincronizar({ ...e, pausado: !e.pausado }, t);
    case "segurar":
      return sincronizar({ ...e, segurando: true }, t);
    case "soltar":
      return sincronizar({ ...e, segurando: false }, t);
    case "abrirMenu":
      return sincronizar({ ...e, menu: true, segurando: false }, t);
    case "fecharMenu":
      return sincronizar({ ...e, menu: false }, t);
    case "ocultar":
      return sincronizar({ ...e, oculto: true }, t);
    case "mostrar":
      return sincronizar({ ...e, oculto: false }, t);
    case "auto":
      return sincronizar({ ...e, auto: a.auto }, t);
  }
}

/* ---------- Visor ---------- */

export function VisorStories({
  serie,
  seqs,
  inicio,
  pagina,
  marcar,
  fechar,
}: {
  /** "Sequências Proibidas" */
  serie: string;
  seqs: Sequencia[];
  inicio: number;
  pagina: number;
  marcar: (id: string, pag: number) => void;
  fechar: (ultimaId: string | null) => void;
}) {
  const reduzido = useMovimentoReduzido();
  const [e, enviar0] = useReducer(reduzir, null, () =>
    sincronizar(
      {
        totais: seqs.map((s) => s.total),
        seq: Math.min(Math.max(0, inicio), seqs.length - 1),
        pag: Math.min(Math.max(0, pagina), (seqs[inicio]?.total ?? 1) - 1),
        acumulado: 0,
        desde: null,
        pausado: false,
        segurando: false,
        menu: false,
        oculto: false,
        auto: typeof window !== "undefined" ? !window.matchMedia("(prefers-reduced-motion: reduce)").matches : true,
        fim: false,
        passo: 0,
      },
      Date.now(),
    ),
  );
  const enviar = useCallback((tipo: Exclude<Acao["tipo"], "auto">) => enviar0({ tipo, agora: Date.now() } as Acao), []);
  const raiz = useRef<HTMLDivElement>(null);
  const pausa = useRef<HTMLButtonElement>(null);
  const verTodas = useRef<HTMLButtonElement>(null);
  const cmtBotao = useRef<HTMLButtonElement>(null);
  const estado = useRef(e);
  estado.current = e;
  const s = seqs[e.seq]!;
  const atualId = useRef<string | null>(s.id);
  atualId.current = e.fim ? null : s.id;
  const fecharRef = useRef(fechar);
  fecharRef.current = fechar;
  const sair = useCallback(() => fecharRef.current(atualId.current), []);
  const [aviso, setAviso] = useState<string | null>(null);

  /* sem movimento: não avança sozinho (e volta a avançar se a preferência mudar) */
  useEffect(() => {
    enviar0({ tipo: "auto", auto: !reduzido, agora: Date.now() });
  }, [reduzido]);

  /* a aba some: pausa; volta: segue */
  useEffect(() => {
    const ver = () => enviar(document.visibilityState === "hidden" ? "ocultar" : "mostrar");
    document.addEventListener("visibilitychange", ver);
    return () => document.removeEventListener("visibilitychange", ver);
  }, [enviar]);

  /* o relógio da página */
  const correndo = corre(e);
  useEffect(() => {
    if (!correndo) return;
    const t = window.setTimeout(() => enviar("tempo"), Math.max(0, MS_POR_PAGINA - decorrido(estado.current, Date.now())) + 16);
    return () => window.clearTimeout(t);
  }, [correndo, e.passo, enviar]);

  /* a página que passa pela tela fica vista */
  useEffect(() => {
    if (!e.fim) marcar(s.id, e.pag);
  }, [s.id, e.pag, e.fim, marcar]);

  /* no fim, o foco vai para "Ver todas as sequências" */
  useEffect(() => {
    if (e.fim) verTodas.current?.focus({ preventScroll: true });
  }, [e.fim]);

  /* modal: o resto da página fica inerte, a rolagem trava, o teclado fica aqui dentro */
  useLayoutEffect(() => {
    const el = raiz.current!;
    const antes = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const inertes: Element[] = [];
    for (const f of Array.from(document.body.children)) {
      if (f === el.parentElement || f === el || f.hasAttribute("inert") || /^(SCRIPT|STYLE|LINK|TEMPLATE)$/.test(f.tagName)) continue;
      f.setAttribute("inert", "");
      inertes.push(f);
    }
    const rolagem = [document.documentElement.style.overflow, document.body.style.overflow];
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    pausa.current?.focus({ preventScroll: true });

    const tecla = (ev: KeyboardEvent) => {
      const alvo = ev.target as HTMLElement | null;
      const noCampo = !!alvo?.closest("input, textarea");
      if (ev.key === "Escape") {
        ev.preventDefault();
        ev.stopPropagation();
        if (estado.current.menu) {
          enviar("fecharMenu");
          cmtBotao.current?.focus({ preventScroll: true });
        } else sair();
        return;
      }
      if (noCampo) return;
      if (ev.key === "ArrowRight" || ev.key === "ArrowLeft") {
        ev.preventDefault();
        enviar(ev.key === "ArrowRight" ? "avancar" : "voltar");
        return;
      }
      if ((ev.key === " " || ev.key === "Spacebar") && !alvo?.closest("button, a")) {
        ev.preventDefault();
        if (!estado.current.fim) enviar("alternarPausa");
        return;
      }
      if (ev.key !== "Tab") return;
      const focaveis = Array.from(el.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])')).filter(
        (x) => !x.closest("[hidden], [inert]") && x.getClientRects().length > 0,
      );
      if (!focaveis.length) return;
      const i = focaveis.indexOf(document.activeElement as HTMLElement);
      if (ev.shiftKey && i <= 0) {
        ev.preventDefault();
        focaveis[focaveis.length - 1]!.focus();
      } else if (!ev.shiftKey && (i === -1 || i === focaveis.length - 1)) {
        ev.preventDefault();
        focaveis[0]!.focus();
      }
    };
    document.addEventListener("keydown", tecla, true);
    return () => {
      document.removeEventListener("keydown", tecla, true);
      inertes.forEach((f) => f.removeAttribute("inert"));
      [document.documentElement.style.overflow, document.body.style.overflow] = rolagem;
      const id = atualId.current;
      const bolinha = id ? document.querySelector<HTMLElement>(`[data-seq="${id}"]`) : null;
      (bolinha ?? (antes?.isConnected ? antes : null))?.focus({ preventScroll: true });
    };
  }, [enviar, sair]);

  /* a próxima imagem já vem carregando */
  const proximaImg = e.pag + 1 < s.total ? s.paginas[e.pag + 1] : seqs[e.seq + 1]?.paginas[0] ?? seqs[e.seq + 1]?.capa;
  useEffect(() => {
    if (!proximaImg || e.fim) return;
    const i = new Image();
    i.decoding = "async";
    i.src = proximaImg;
  }, [proximaImg, e.fim]);

  /* ---------- toque: tocar troca a página, segurar pausa, arrastar troca a sequência, puxar para baixo fecha ---------- */
  const gesto = useRef<{ x: number; y: number; segurou: boolean; timer: number } | null>(null);
  const cartao = useRef<HTMLDivElement>(null);
  const moverCartao = (dx: number, dy: number) => {
    const c = cartao.current;
    if (!c || reduzido) return;
    c.style.transform = dx || dy ? `translate(${dx * 0.35}px, ${Math.max(0, dy) * 0.5}px)` : "";
  };
  const baixar = (ev: React.PointerEvent<HTMLDivElement>) => {
    if (ev.isPrimary === false || (ev.button != null && ev.button !== 0)) return;
    try {
      ev.currentTarget.setPointerCapture(ev.pointerId);
    } catch {}
    const g = { x: ev.clientX, y: ev.clientY, segurou: false, timer: 0 };
    g.timer = window.setTimeout(() => {
      g.segurou = true;
      enviar("segurar");
    }, MS_SEGURAR);
    gesto.current = g;
  };
  const mover = (ev: React.PointerEvent<HTMLDivElement>) => {
    const g = gesto.current;
    if (!g) return;
    const dx = ev.clientX - g.x;
    const dy = ev.clientY - g.y;
    if (Math.abs(dx) > 8 || Math.abs(dy) > 8) moverCartao(dx, dy);
  };
  const soltar = (ev: React.PointerEvent<HTMLDivElement>) => {
    const g = gesto.current;
    gesto.current = null;
    if (!g) return;
    window.clearTimeout(g.timer);
    moverCartao(0, 0);
    if (g.segurou) enviar("soltar");
    const dx = ev.clientX - g.x;
    const dy = ev.clientY - g.y;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) return enviar(dx < 0 ? "proxima" : "anterior");
    if (dy > 90 && dy > Math.abs(dx)) return sair();
    if (g.segurou || Math.abs(dx) > 10 || Math.abs(dy) > 10) return;
    const r = ev.currentTarget.getBoundingClientRect();
    enviar(ev.clientX - r.left < r.width / 3 ? "voltar" : "avancar");
  };
  const cancelar = () => {
    const g = gesto.current;
    gesto.current = null;
    moverCartao(0, 0);
    if (!g) return;
    window.clearTimeout(g.timer);
    if (g.segurou) enviar("soltar");
  };

  /* ---------- a troca de sequência entra pelo lado certo ---------- */
  const troca = useRef({ seq: e.seq, classe: "" });
  if (troca.current.seq !== e.seq) troca.current = { seq: e.seq, classe: reduzido ? "" : e.seq > troca.current.seq ? "sq-entra" : "sq-entra-volta" };

  const n = seqs.length;
  const img = s.paginas[e.pag];
  const vizinhas = [
    { d: -1, v: seqs[e.seq - 1], rotulo: "Sequência anterior", acao: "anterior" as const },
    { d: 1, v: seqs[e.seq + 1], rotulo: "Próxima sequência", acao: "proxima" as const },
  ];
  const vizinha = ({ d, v, rotulo, acao }: (typeof vizinhas)[number]) => (
    <button
      key={d}
      type="button"
      className="sq-viz"
      hidden={!v || e.fim}
      aria-label={v ? `${rotulo}: ${v.nomeCompleto}` : rotulo}
      onClick={() => enviar(acao)}
    >
      {v && <img src={v.capa} alt="" draggable={false} />}
      <b>{v?.nomeCompleto ?? ""}</b>
    </button>
  );

  const pdf = (cls: string) =>
    s.pdf ? (
      <a className={cls} href={s.pdf} download={`${s.nomeCompleto}.pdf`}>
        <Download size={16} strokeWidth={1.75} aria-hidden />
        <span>Baixar PDF</span>
      </a>
    ) : (
      <button
        type="button"
        className={cn(cls, "sq-slot-acao")}
        aria-label="Baixar PDF (slot: o PDF desta sequência ainda não está na proposta)"
        onClick={() => {
          setAviso("slot · o PDF desta sequência ainda não está na proposta");
          window.setTimeout(() => setAviso(null), 2800);
        }}
      >
        <Download size={16} strokeWidth={1.75} aria-hidden />
        <span>Baixar PDF</span>
      </button>
    );

  const classes = cn("sq-visor ui-casa", e.pausado && !e.fim && "pausado", e.segurando && "segurando", e.fim && "fim", e.menu && "com-cmt", reduzido && "sem-movimento");

  return createPortal(
    <div ref={raiz} className={classes} role="dialog" aria-modal="true" aria-label={`${serie} em stories`} data-seq-atual={s.id} data-pagina={e.pag}>
      <button type="button" className="sq-fechar" aria-label="Fechar (Esc)" onClick={sair}>
        <X size={22} strokeWidth={1.75} aria-hidden />
      </button>

      <div className="sq-palco">
        {vizinha(vizinhas[0]!)}
        <button type="button" className="sq-seta" aria-label="Página anterior (←)" onClick={() => enviar("voltar")}>
          <ChevronLeft size={22} strokeWidth={1.75} aria-hidden />
        </button>

        <div ref={cartao} className="sq-cartao">
          <div key={e.seq} className={cn("sq-pagina", troca.current.classe)}>
            {img ? (
              <img src={img} alt={`Página ${e.pag + 1} de ${s.total} de ${s.nomeCompleto}`} draggable={false} />
            ) : (
              <SlotPagina s={s} pag={e.pag} />
            )}
          </div>

          <div className="sq-zonas" data-testid="sq-zonas" onPointerDown={baixar} onPointerMove={mover} onPointerUp={soltar} onPointerCancel={cancelar} onContextMenu={(ev) => ev.preventDefault()} />

          <div className="sq-topo">
            <Barras total={s.total} atual={e.pag} e={e} reduzido={reduzido} />
            <div className="sq-cab">
              <img className="sq-av" src={AVATAR} alt="" />
              <span className="sq-tit">
                <span className="sq-l1">
                  <b>icarode.carvalho</b>
                  <Verificado />
                  <em className="num">
                    {e.seq + 1} de {n}
                  </em>
                </span>
                <small>
                  {serie} · {s.nomeCompleto}
                </small>
              </span>
              <button
                ref={pausa}
                type="button"
                className="sq-ic"
                aria-label={e.pausado ? "Tocar (espaço)" : "Pausar (espaço)"}
                aria-pressed={e.pausado}
                disabled={e.fim}
                onClick={() => enviar("alternarPausa")}
              >
                {e.pausado ? <Play size={20} fill="currentColor" strokeWidth={0} aria-hidden /> : <Pause size={20} fill="currentColor" strokeWidth={0} aria-hidden />}
              </button>
              <button type="button" className="sq-ic sq-so-cel" aria-label="Fechar" onClick={sair}>
                <X size={22} strokeWidth={1.75} aria-hidden />
              </button>
            </div>
          </div>

          <p className="sq-pausa" aria-hidden>
            Pausado
          </p>

          {e.fim && (
            <div className="sq-fim">
              <img className="sq-fim-av" src={AVATAR} alt="" />
              <b>Você viu todas as sequências</b>
              <small className="num">
                {n} de {n} · {serie}
              </small>
              <button ref={verTodas} type="button" className="sq-btn sq-btn-claro" onClick={sair}>
                Ver todas as sequências
              </button>
            </div>
          )}

          {!e.fim && (
            <div className="sq-pe">
              {pdf("sq-acao")}
              <button
                ref={cmtBotao}
                type="button"
                className="sq-acao"
                aria-haspopup="dialog"
                aria-expanded={e.menu}
                onClick={() => enviar(e.menu ? "fecharMenu" : "abrirMenu")}
              >
                <MessageCircle size={16} strokeWidth={1.75} aria-hidden />
                <span>Comentários</span>
              </button>
            </div>
          )}

          {aviso && (
            <p className="sq-aviso" role="status">
              {aviso}
            </p>
          )}

          {e.menu && !e.fim && (
            <Comentarios
              fechar={() => {
                enviar("fecharMenu");
                cmtBotao.current?.focus({ preventScroll: true });
              }}
            />
          )}
        </div>

        <button type="button" className="sq-seta" aria-label="Próxima página (→)" onClick={() => enviar("avancar")}>
          <ChevronRight size={22} strokeWidth={1.75} aria-hidden />
        </button>
        {vizinha(vizinhas[1]!)}
      </div>

      <p className="sq-dica" aria-hidden>
        ← → trocam a página · espaço pausa · segure para pausar · Esc fecha
      </p>
      <span className="sr-only" aria-live="polite">
        {e.fim ? "Você viu todas as sequências" : `${s.nomeCompleto}, página ${e.pag + 1} de ${s.total}${e.pausado ? ", pausado" : ""}`}
      </span>
    </div>,
    document.body,
  );
}

/* ---------- Peças ---------- */

function Barras({ total, atual, e, reduzido }: { total: number; atual: number; e: Estado; reduzido: boolean }) {
  const c = corre(e);
  return (
    <div className="sq-barras" aria-hidden>
      {Array.from({ length: total }, (_, i) => {
        let fill: React.ReactNode;
        if (e.fim || i < atual) fill = <b style={{ transform: "scaleX(1)" }} />;
        else if (i > atual) fill = <b style={{ transform: "scaleX(0)" }} />;
        else if (c) fill = <b key={`${e.passo}-${e.desde}`} className="sq-corre" style={{ animationDuration: `${MS_POR_PAGINA}ms`, animationDelay: `-${Math.round(e.acumulado)}ms` }} />;
        /* parada: o quanto já correu; sem movimento, a página atual aparece cheia (para se ver onde está) */
        else fill = <b style={{ transform: `scaleX(${reduzido ? 1 : decorrido(e, Date.now()) / MS_POR_PAGINA})` }} />;
        return <i key={i}>{fill}</i>;
      })}
    </div>
  );
}

/** A página que ainda não chegou: a capa da sequência e o rótulo do slot (o pacote traz a contagem, não a imagem). */
function SlotPagina({ s, pag }: { s: Sequencia; pag: number }) {
  return (
    <div className="sq-slot">
      <img src={s.capa} alt={`Capa de ${s.nomeCompleto}`} draggable={false} />
      <p className="num">
        Página {pag + 1} de {s.total}
      </p>
      <span>slot · a imagem desta página do story ainda não está na proposta</span>
    </div>
  );
}

function Verificado() {
  return (
    <svg className="sq-ver" viewBox="0 0 40 40" role="img" aria-label="Verificado">
      <path
        fill="#0095f6"
        d="M19.998 3.094 14.638 0l-2.972 5.15H5.432v6.354L0 14.64 3.094 20 0 25.359l5.432 3.137v5.905h5.975L14.638 40l5.36-3.094L25.358 40l3.232-5.6h6.162v-6.01L40 25.359 36.905 20 40 14.641l-5.248-3.03v-6.46h-6.419L25.358 0l-5.36 3.094Z"
      />
      <path fill="#fff" d="m17.2 26.5-5.5-5.5 2.1-2.1 3.4 3.4 8.9-8.9 2.1 2.1Z" />
    </svg>
  );
}

/* Comentários da sequência: EXEMPLO (os mesmos da aula, inicio/_dados/comentarios.ts, só os que cabem num story).
   O campo é o do app no iPhone ("Adicione um comentário..."); publicar só acrescenta aqui, na proposta. */
const CMT_STORY = COMENTARIOS_EXEMPLO.filter((c) => c.id === "c2" || c.id === "c4");

function Comentarios({ fechar }: { fechar: () => void }) {
  const [lista, setLista] = useState(CMT_STORY.map((c) => ({ id: c.id, autorId: c.autorId, texto: c.texto })));
  const [texto, setTexto] = useState("");
  const titulo = useRef<HTMLHeadingElement>(null);
  useEffect(() => titulo.current?.focus({ preventScroll: true }), []);
  return (
    <section className="sq-cmt" aria-labelledby="sq-cmt-t">
      <header>
        <h2 id="sq-cmt-t" ref={titulo} tabIndex={-1}>
          Comentários <span>exemplo</span>
        </h2>
        <button type="button" className="sq-ic" aria-label="Fechar os comentários" onClick={fechar}>
          <X size={20} strokeWidth={1.75} aria-hidden />
        </button>
      </header>
      <ul>
        {lista.map((c) => (
          <li key={c.id}>
            <b>{autor(c.autorId).nome}</b>
            <p>{c.texto}</p>
          </li>
        ))}
      </ul>
      <form
        onSubmit={(ev) => {
          ev.preventDefault();
          const t = texto.trim();
          if (!t) return;
          setLista((l) => [...l, { id: `meu-${Date.now()}`, autorId: EU_ID, texto: t }]);
          setTexto("");
        }}
      >
        <label htmlFor="sq-cmt-campo" className="sr-only">
          Adicione um comentário...
        </label>
        <input id="sq-cmt-campo" value={texto} onChange={(ev) => setTexto(ev.target.value)} placeholder="Adicione um comentário..." autoComplete="off" />
        <button type="submit" className="sq-btn" disabled={!texto.trim()}>
          Publicar
        </button>
      </form>
    </section>
  );
}
