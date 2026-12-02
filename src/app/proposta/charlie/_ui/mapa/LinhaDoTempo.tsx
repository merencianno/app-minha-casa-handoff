"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, CalendarRange, Download, ImageDown, Link2, MessageSquareText, Minus, MoveHorizontal, Plus, Text, Trash2, Upload, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { baixar, NOME_TOM, rgbDo, TONS, travessaoNoCampo, novoIdNo, type Tom } from "./modelo";
import {
  arranjar,
  CARD_A,
  CARD_L,
  campoDaData,
  fimDe,
  jsonDaLinha,
  importarLinha,
  larguraDe,
  lerData,
  linhaVazia,
  marcasDe,
  ordenarEventos,
  SALTO,
  svgDaLinha,
  tempoDe,
  tempoDoX,
  textoDaData,
  trechosDe,
  xDe,
  type Data,
  type Evento,
  type Linha,
  type Periodo,
} from "./linha";
import { BalaoMidia, BalaoTexto, IconeImagem, IconeVideo, type Posicao, type TipoMidia } from "./pecas";
import { Girando, type Geracao } from "./MapaMental";
import "./mapa.css";

/* Linha do tempo do Charlie (T-024, lote G, item 7). A página promete "Timelines"; nem o zip tinha. Desenho nosso, na
   linguagem do mapa mental: eventos com data (ano, mês ou dia; também a.C.), título, nota curta, texto no balão,
   imagem, vídeo e link; períodos em faixas; régua com zoom horizontal (roda, pinça, − e +, "Ajustar") e saltos (≈)
   nos vãos longos; criar à mão (duplo clique na linha, "Novo evento", "Novo período"); exportar JSON e SVG e importar
   JSON; desfazer e refazer. "Gerar linha do tempo do texto" é de exemplo (./linha: as datas escritas no documento).
   Todos os textos de interface que não vêm do mapa do zip são proposta de texto. Em `soLeitura`, só ler e navegar. */

type Alvo = { tipo: "e" | "p"; id: string };
type Edicao = Alvo & { field: "titulo" | "sub"; value: string };
type Vista = { x: number; y: number; k: number };
export type GerarLinha = (sinal: AbortSignal) => Promise<Linha>;

const ROTULOS_MIDIA = { link: "Link do evento", image: "Imagem do evento", video: "Vídeo do evento" }; // proposta de texto
const ROTULOS_MIDIA_P = { link: "Link do período", image: "Imagem do período", video: "Vídeo do período" }; // proposta de texto

export function LinhaDoTempo({
  titulo,
  inicial,
  aoMudar,
  gerar,
  lerTexto,
  aoGerar,
  aoFechar,
  soLeitura = false,
  seloGerar,
  alternador,
  ilhaVista,
}: {
  titulo: string;
  inicial: Linha | null;
  aoMudar: (l: Linha) => void;
  gerar?: GerarLinha;
  lerTexto?: () => string;
  aoGerar?: () => void;
  aoFechar?: () => void;
  soLeitura?: boolean;
  seloGerar?: React.ReactNode;
  alternador?: React.ReactNode;
  /** O seletor de vista do mapa (§146): Mapa · Tópicos · Linha do tempo, na ilha de baixo à direita. */
  ilhaVista?: React.ReactNode;
}) {
  const [linha, setLinha] = useState<Linha>(() => inicial ?? linhaVazia());
  const [sel, setSel] = useState<Alvo | null>(null);
  const [ed, setEd] = useState<Edicao | null>(null);
  const [vista, setVista] = useState<Vista>({ x: 0, y: 0, k: 40 });
  const [kAjuste, setKAjuste] = useState(40);
  const [ger, setGer] = useState<Geracao>({ state: "idle", msg: "" });
  const [aviso, setAviso] = useState("");
  const [balaoTexto, setBalaoTexto] = useState<Alvo | null>(null);
  const [balaoMidia, setBalaoMidia] = useState<(Alvo & { kind: TipoMidia }) | null>(null);
  const [balaoData, setBalaoData] = useState<Alvo | null>(null);
  const [ajustarDepois, setAjustarDepois] = useState(true);
  /** Item que mudou de data: se saiu da tela, a vista vai até ele. */
  const [mostrar, setMostrar] = useState<Alvo | null>(null);
  const abortar = useRef<AbortController | null>(null);
  const cancelado = useRef(false);
  const painelRef = useRef<HTMLDivElement>(null);
  const telaRef = useRef<HTMLDivElement>(null);
  const arquivoRef = useRef<HTMLInputElement>(null);
  const salvarTextoRef = useRef<(() => void) | null>(null);
  const linhaRef = useRef(linha);
  linhaRef.current = linha;
  const vistaRef = useRef(vista);
  vistaRef.current = vista;
  const edRef = useRef(ed);
  edRef.current = ed;
  const pinca = useRef(false);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(""), 6000);
    return () => clearTimeout(t);
  }, [aviso]);

  /* ---------- Histórico ---------- */
  const hist = useRef<{ pilha: string[]; i: number } | null>(null);
  if (!hist.current) hist.current = { pilha: [JSON.stringify(linha)], i: 0 };
  const commit = (l: Linha) => {
    setLinha(l);
    aoMudar(l);
    const h = hist.current!;
    h.pilha = h.pilha.slice(0, h.i + 1);
    h.pilha.push(JSON.stringify(l));
    if (h.pilha.length > 60) h.pilha.shift();
    h.i = h.pilha.length - 1;
  };
  const andar = (d: 1 | -1) => {
    const h = hist.current!;
    if (h.i + d < 0 || h.i + d > h.pilha.length - 1) return;
    h.i += d;
    const l = JSON.parse(h.pilha[h.i]) as Linha;
    setLinha(l);
    aoMudar(l);
    setEd(null);
  };

  /* ---------- Escala ---------- */
  const tr = useMemo(
    () => trechosDe([...linha.eventos.map((e) => tempoDe(e.data)), ...linha.periodos.flatMap((p) => [tempoDe(p.inicio), fimDe(p.fim)])]),
    [linha],
  );
  const ar = useMemo(() => arranjar(linha, tr, vista.k), [linha, tr, vista.k]);
  const largura = () => telaRef.current?.clientWidth ?? 1000;
  const ajustar = () => {
    const W = largura(),
      H = telaRef.current?.clientHeight ?? 600,
      M = 140;
    const L = tr.reduce((s, x) => s + (x.b - x.a), 0);
    let k = L > 0 ? Math.min(50000, Math.max(0.005, (W - 2 * M - (tr.length - 1) * SALTO) / L)) : 40;
    let x0: number | null = null;
    /* tela estreita (celular): em vez de espremer tudo, abre no primeiro evento com folga entre eles e se rola de lado */
    const ts = linhaRef.current.eventos.map((e) => tempoDe(e.data)).sort((a, b) => a - b);
    if (W < 640 && ts.length > 1) {
      const vaos = ts.slice(1).map((t, i) => t - ts[i]).filter((g, i) => g > 0 && tr.some((x) => x.a <= ts[i] && ts[i + 1] <= x.b)).sort((a, b) => a - b);
      const med = vaos[Math.floor(vaos.length / 2)];
      if (med) k = Math.min(50000, Math.max(k, 150 / med));
      x0 = 24 + CARD_L / 2 - xDe(ts[0], tr, k);
    }
    const a = arranjar(linhaRef.current, tr, k);
    const ys = [...Object.values(a.eventos).flatMap((e) => [e.y, e.y + CARD_A]), -20, a.faixa + 30];
    const topo = Math.min(...ys),
      fundo = Math.max(...ys);
    const y = fundo - topo < H - 40 ? -(topo + fundo) / 2 : -H / 2 + 24 - topo;
    setVista({ k, x: x0 ?? (W - larguraDe(tr, k)) / 2, y });
    setKAjuste(k);
  };
  /* Quando os dados mudam a escala (um salto aparece ou some), o meio da tela continua na mesma data. */
  const trAntes = useRef(tr);
  useLayoutEffect(() => {
    const antes = trAntes.current;
    trAntes.current = tr;
    if (antes === tr || ajustarDepois) return;
    const meio = largura() / 2;
    setVista((v) => ({ ...v, x: meio - xDe(tempoDoX(meio - v.x, antes, v.k), tr, v.k) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tr]);
  useEffect(() => {
    if (!ajustarDepois) return;
    setAjustarDepois(false);
    ajustar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ajustarDepois, tr]);

  const precisao = (k: number): ((t: number) => Data) =>
    k / 12 >= 40
      ? (t) => {
          const a = Math.floor(t),
            m = Math.min(12, Math.floor((t - a) * 12) + 1);
          return { ano: a > 0 ? a : a - 1, mes: m };
        }
      : (t) => {
          const a = Math.round(t);
          return { ano: a > 0 ? a : a - 1 };
        };

  const focar = () =>
    window.setTimeout(() => {
      if (!edRef.current) painelRef.current?.focus({ preventScroll: true });
    }, 0);

  useEffect(() => {
    if (!mostrar) return;
    setMostrar(null);
    const W = largura();
    const x = mostrar.tipo === "e" ? ar.eventos[mostrar.id]?.x : ar.periodos[mostrar.id]?.x0;
    if (x == null) return;
    /* depois do ajuste da escala (o efeito acima), por isso pela função */
    setVista((v) => (x + v.x < 120 || x + v.x > W - 120 ? { ...v, x: W / 2 - x } : v));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mostrar, ar]);

  /* ---------- Criar, editar, excluir ---------- */
  const evento = (id: string) => linha.eventos.find((e) => e.id === id);
  const periodo = (id: string) => linha.periodos.find((p) => p.id === id);
  const item = (a: Alvo | null): Evento | Periodo | undefined => (a ? (a.tipo === "e" ? evento(a.id) : periodo(a.id)) : undefined);
  const mudar = (a: Alvo, f: (x: Evento & Periodo) => Partial<Evento & Periodo>) => {
    const l = linhaRef.current;
    commit(
      a.tipo === "e"
        ? { ...l, eventos: l.eventos.map((e) => (e.id === a.id ? { ...e, ...f(e as Evento & Periodo) } : e)) }
        : { ...l, periodos: l.periodos.map((p) => (p.id === a.id ? { ...p, ...f(p as Evento & Periodo) } : p)) },
    );
  };
  const novoEvento = (data: Data) => {
    if (soLeitura) return;
    const id = novoIdNo();
    const l = linhaRef.current;
    commit({ ...l, eventos: [...l.eventos, { id, data, titulo: "Novo evento", color: TONS[(l.eventos.length % 6) + 1] }] }); // proposta de texto
    setSel({ tipo: "e", id });
    setEd({ tipo: "e", id, field: "titulo", value: "" });
  };
  const noCentro = () => tempoDoX(largura() / 2 - vistaRef.current.x, tr, vistaRef.current.k);
  const novoPeriodo = () => {
    if (soLeitura) return;
    const v = vistaRef.current,
      p = precisao(v.k);
    const meio = largura() / 2 - v.x;
    let ini = p(tempoDoX(meio - largura() * 0.15, tr, v.k)),
      fim = p(tempoDoX(meio + largura() * 0.15, tr, v.k));
    if (tempoDe(fim) <= tempoDe(ini)) fim = { ...ini };
    if (tempoDe(fim) < tempoDe(ini)) [ini, fim] = [fim, ini];
    const id = novoIdNo();
    const l = linhaRef.current;
    commit({ ...l, periodos: [...l.periodos, { id, inicio: ini, fim, titulo: "Novo período", color: "t3" }] }); // proposta de texto
    setSel({ tipo: "p", id });
    setEd({ tipo: "p", id, field: "titulo", value: "" });
  };
  const excluir = (a: Alvo | null) => {
    if (!a || soLeitura) return;
    const l = linhaRef.current;
    commit(a.tipo === "e" ? { ...l, eventos: l.eventos.filter((e) => e.id !== a.id) } : { ...l, periodos: l.periodos.filter((p) => p.id !== a.id) });
    setSel(null);
    focar();
  };
  const editar = (a: Alvo, field: Edicao["field"] = "titulo") => {
    if (soLeitura) return;
    const x = item(a);
    if (x) setEd({ ...a, field, value: field === "sub" ? x.subtitle || "" : x.titulo });
  };
  const confirmar = () => {
    const e = edRef.current;
    if (!e) return;
    mudar(e, () => (e.field === "sub" ? { subtitle: e.value.trim().slice(0, 140) || null } : { titulo: e.value.trim() || "…" }));
    setEd(null);
    focar();
  };

  /* ---------- Gerar do texto ---------- */
  const gerarDoTexto = async () => {
    if (lerTexto && lerTexto().trim().length < 80)
      return setGer({ state: "error", msg: 'A linha do tempo é gerada a partir do texto do documento — escreva pelo menos alguns parágrafos no documento antes de usar "Gerar linha do tempo do texto".' }); // proposta de texto (a regra do mapa do zip)
    if (!gerar) return;
    const ac = new AbortController();
    abortar.current = ac;
    cancelado.current = false;
    setGer({ state: "loading", msg: "" });
    try {
      const l = await gerar(ac.signal);
      if (!l.eventos.length && !l.periodos.length)
        return setGer({ state: "error", msg: "Nenhuma data encontrada no texto. A linha do tempo procura anos (1994), meses (julho de 1994), dias (1º de julho de 1994), a.C. e períodos (de 1986 a 1994)." }); // proposta de texto
      commit(l);
      setSel(null);
      setGer({ state: "idle", msg: "" });
      setAjustarDepois(true);
      aoGerar?.();
      focar();
    } catch (e) {
      const err = e as Error;
      setGer(err?.name === "AbortError" ? { state: "idle", msg: "" } : { state: "error", msg: err?.message || "Falha na geração." });
    } finally {
      if (abortar.current === ac) abortar.current = null;
    }
  };
  useEffect(
    () => () => {
      cancelado.current = true;
      abortar.current?.abort();
    },
    [],
  );

  /* ---------- Exportar e importar ---------- */
  const importar = (f: File) => {
    const r = new FileReader();
    r.onload = () => {
      try {
        commit(importarLinha(String(r.result)));
        setSel(null);
        setGer({ state: "idle", msg: "" });
        setAjustarDepois(true);
      } catch (e) {
        setGer({ state: "error", msg: `Importação: ${(e as Error).message}` });
      }
    };
    r.readAsText(f);
  };

  /* ---------- Zoom horizontal ---------- */
  const zoomEm = (cx: number, f: number) =>
    setVista((v) => {
      const k = Math.min(50000, Math.max(0.005, v.k * f));
      const t = tempoDoX(cx - v.x, tr, v.k);
      return { ...v, k, x: cx - xDe(t, tr, k) };
    });
  const trRef = useRef(tr);
  trRef.current = tr;
  useEffect(() => {
    const tela = telaRef.current;
    if (!tela) return;
    const dedos = new Map<number, { x: number; y: number }>();
    let antes = 0;
    const baixo = (e: PointerEvent) => {
      dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (dedos.size === 2) {
        pinca.current = true;
        antes = 0;
      }
    };
    const mover = (e: PointerEvent) => {
      if (!dedos.has(e.pointerId)) return;
      dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (dedos.size !== 2) return;
      const [a, b] = [...dedos.values()];
      const d = Math.abs(a.x - b.x) + 1;
      if (antes) {
        const r = tela.getBoundingClientRect();
        const cx = (a.x + b.x) / 2 - r.left,
          f = d / antes;
        setVista((v) => {
          const k = Math.min(50000, Math.max(0.005, v.k * f));
          const t = tempoDoX(cx - v.x, trRef.current, v.k);
          return { ...v, k, x: cx - xDe(t, trRef.current, k) };
        });
      }
      antes = d;
    };
    const cima = (e: PointerEvent) => {
      dedos.delete(e.pointerId);
      if (dedos.size < 2) {
        antes = 0;
        if (dedos.size === 0) pinca.current = false;
      }
    };
    const roda = (e: WheelEvent) => {
      e.preventDefault();
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) {
        const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        return setVista((v) => ({ ...v, x: v.x - d }));
      }
      const r = tela.getBoundingClientRect(),
        cx = e.clientX - r.left;
      setVista((v) => {
        const k = Math.min(50000, Math.max(0.005, v.k * Math.pow(1.0015, -e.deltaY)));
        const t = tempoDoX(cx - v.x, trRef.current, v.k);
        return { ...v, k, x: cx - xDe(t, trRef.current, k) };
      });
    };
    tela.addEventListener("pointerdown", baixo, true);
    tela.addEventListener("pointermove", mover, true);
    tela.addEventListener("pointerup", cima, true);
    tela.addEventListener("pointercancel", cima, true);
    tela.addEventListener("wheel", roda, { passive: false });
    return () => {
      tela.removeEventListener("pointerdown", baixo, true);
      tela.removeEventListener("pointermove", mover, true);
      tela.removeEventListener("pointerup", cima, true);
      tela.removeEventListener("pointercancel", cima, true);
      tela.removeEventListener("wheel", roda);
    };
  }, []);

  /* ---------- Arrastar o fundo: move a linha ---------- */
  const noFundo = (e: React.PointerEvent) => {
    const alvo = e.target as HTMLElement;
    if (alvo.closest(soLeitura ? ".mmhud, .mmbadge" : ".tlcard, .tlfaixa, .mmhud")) return;
    if (!alvo.closest(".tlcard, .tlfaixa")) {
      if (balaoTexto) salvarTextoRef.current?.();
      setBalaoMidia(null);
      setBalaoData(null);
      if (edRef.current) confirmar();
      setSel(null);
    }
    const tela = telaRef.current!;
    const ini = { x: e.clientX, y: e.clientY, vx: vistaRef.current.x, vy: vistaRef.current.y, lx: e.clientX, ly: e.clientY };
    try {
      tela.setPointerCapture(e.pointerId);
    } catch {}
    let raf = 0;
    const mover = (ev: PointerEvent) => {
      if (pinca.current) return;
      ini.lx = ev.clientX;
      ini.ly = ev.clientY;
      if (!raf)
        raf = requestAnimationFrame(() => {
          raf = 0;
          setVista((v) => ({ ...v, x: ini.vx + (ini.lx - ini.x), y: ini.vy + (ini.ly - ini.y) }));
        });
    };
    const soltar = () => {
      try {
        tela.releasePointerCapture(e.pointerId);
      } catch {}
      tela.removeEventListener("pointermove", mover);
      tela.removeEventListener("pointerup", soltar);
      tela.removeEventListener("pointercancel", soltar);
      focar();
    };
    tela.addEventListener("pointermove", mover);
    tela.addEventListener("pointerup", soltar);
    tela.addEventListener("pointercancel", soltar);
  };
  const escolher = (a: Alvo) => (e: React.PointerEvent) => {
    if (soLeitura) return void setSel(a);
    e.stopPropagation();
    if (balaoTexto && (balaoTexto.id !== a.id || balaoTexto.tipo !== a.tipo)) salvarTextoRef.current?.();
    if (balaoMidia && balaoMidia.id !== a.id) setBalaoMidia(null);
    if (balaoData && balaoData.id !== a.id) setBalaoData(null);
    if (edRef.current && edRef.current.id !== a.id) confirmar();
    setSel(a);
  };

  /* ---------- Teclado ---------- */
  const teclado = (e: React.KeyboardEvent) => {
    const alvo = e.target as HTMLElement;
    if (ed || (alvo !== painelRef.current && alvo.closest('input, textarea, [contenteditable="true"], .mmhud'))) return;
    const k = e.key,
      mod = e.metaKey || e.ctrlKey;
    if (!soLeitura && mod && k.toLowerCase() === "z") return void (e.preventDefault(), andar(e.shiftKey ? 1 : -1));
    if (!soLeitura && mod && k.toLowerCase() === "y") return void (e.preventDefault(), andar(1));
    if (k === "Escape") return setSel(null);
    if (k === "ArrowLeft" || k === "ArrowRight") {
      e.preventDefault();
      const ord = ordenarEventos(linha.eventos);
      if (!ord.length) return;
      const i = sel?.tipo === "e" ? ord.findIndex((x) => x.id === sel.id) : -1;
      const j = i < 0 ? (k === "ArrowRight" ? 0 : ord.length - 1) : Math.min(ord.length - 1, Math.max(0, i + (k === "ArrowRight" ? 1 : -1)));
      setSel({ tipo: "e", id: ord[j].id });
      /* traz o evento para a tela */
      const x = xDe(tempoDe(ord[j].data), tr, vista.k) + vista.x,
        W = largura();
      if (x < 80 || x > W - 80) setVista((v) => ({ ...v, x: W / 2 - xDe(tempoDe(ord[j].data), tr, v.k) }));
      return;
    }
    if (!sel || soLeitura) return;
    if (k === "F2" || k === "Enter") (e.preventDefault(), editar(sel));
    else if (k === "Delete" || k === "Backspace") (e.preventDefault(), excluir(sel));
  };

  /* ---------- Onde ficam a barra e os balões ---------- */
  const [caixa, setCaixa] = useState<{ x: number; cx: number; y: number; h: number } | null>(null);
  useEffect(() => {
    if (!sel || ed) return setCaixa(null);
    const tela = telaRef.current,
      el = tela?.querySelector<HTMLElement>(`[data-tlid="${sel.tipo}-${sel.id}"]`);
    if (!tela || !el) return setCaixa(null);
    const t = tela.getBoundingClientRect(),
      r = el.getBoundingClientRect();
    if (r.right < t.left + 8 || r.left > t.right - 8) return setCaixa(null); // fora da tela: sem barra
    const c = { x: Math.round(r.left - t.left), cx: Math.round(r.left - t.left + r.width / 2), y: Math.round(r.top - t.top), h: Math.round(r.height) };
    setCaixa((a) => (a && a.x === c.x && a.y === c.y && a.h === c.h ? a : c));
  }, [sel, ed, linha, vista]);
  const posBalao: Posicao | null = caixa ? { left: Math.max(170, Math.min(largura() - 170, caixa.cx)), top: caixa.y + caixa.h + 14 } : null;

  const atual = item(sel);
  const vazia = !linha.eventos.length && !linha.periodos.length;
  const W = largura();
  const marcas = marcasDe(tr, vista.k, -vista.x - 60, -vista.x + W + 60);
  const saltos = tr.slice(1).map((_, i) => xDe(tr[i].b, tr, vista.k) + SALTO / 2);

  const campoEdicao = (valor: string, max?: number) => (
    <textarea
      autoFocus
      value={valor}
      className="mmedit tledit"
      rows={1}
      maxLength={max}
      aria-label={ed?.field === "sub" ? "Nota" : "Título"}
      ref={(el) => {
        if (!el) return;
        el.style.height = "auto";
        el.style.height = `${el.scrollHeight}px`;
      }}
      onFocus={(e) => e.target.select()}
      onChange={(e) => setEd((x) => x && { ...x, value: max ? e.target.value.slice(0, max) : e.target.value })}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (travessaoNoCampo(e, (v) => setEd((x) => x && { ...x, value: v }))) return;
        if (e.key === "Enter") (e.preventDefault(), confirmar());
        if (e.key === "Escape") (setEd(null), focar());
      }}
      onBlur={confirmar}
      onPointerDown={(e) => e.stopPropagation()}
    />
  );
  const selos = (x: Evento | Periodo, c: string, a: Alvo) =>
    (x.note || x.link || x.video) && (
      <span className="tlselos" onPointerDown={(e) => e.stopPropagation()}>
        {x.note && (
          <button type="button" className="mmbadge" title={x.noteTitle || "Abrir texto"} aria-label={x.noteTitle || "Abrir texto"} style={{ background: `rgba(${c}, .13)`, color: `rgb(${c})` }} onClick={(e) => (e.stopPropagation(), setSel(a), setBalaoTexto(a))}>
            <MessageSquareText size={12.5} aria-hidden />
          </button>
        )}
        {x.video && (
          <a className="mmbadge" title="Abrir vídeo em nova aba" aria-label="Abrir vídeo em nova aba" style={{ background: `rgba(${c}, .13)`, color: `rgb(${c})` }} href={x.video} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
            <IconeVideo />
          </a>
        )}
        {x.link && (
          <a className="mmbadge" title={`${x.link} — abre em nova aba`} aria-label={`${x.link} — abre em nova aba`} style={{ background: `rgba(${c}, .13)`, color: `rgb(${c})` }} href={x.link} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
            <Link2 size={12.5} aria-hidden />
          </a>
        )}
      </span>
    );

  return (
    <div ref={painelRef} className="mmpanel tlpanel" tabIndex={0} data-sem-anel onKeyDown={teclado} data-so-leitura={soLeitura || undefined} aria-label="Linha do tempo">
      <div className="mmhead">
        {alternador ?? (
          <>
            <MoveHorizontal size={16} strokeWidth={1.6} aria-hidden />
            <strong className="mmtitulo">Linha do tempo</strong>
          </>
        )}
        {(!soLeitura || vazia) &&
          (ger.state === "loading" ? (
            <span className="mmload" role="status">
              <Girando />
              Lendo o documento e marcando as datas… {/* proposta de texto */}
              <button type="button" className="mmacao" onClick={() => ((cancelado.current = true), abortar.current?.abort())}>
                Cancelar
              </button>
            </span>
          ) : (
            gerar && (
              <>
                <button type="button" className="mmacao mmacao-forte" onClick={() => void gerarDoTexto()} title="Gera a linha do tempo a partir das datas do documento">
                  Gerar linha do tempo do texto {/* proposta de texto */}
                </button>
                {seloGerar}
              </>
            )
          ))}
        <div className="flex-1" />
        <button type="button" className="mbtn" title="Exportar JSON" aria-label="Exportar JSON" onClick={() => baixar("linha-do-tempo.json", "application/json", jsonDaLinha(linha, titulo))}>
          <Download size={14} aria-hidden />
        </button>
        {!soLeitura && (
          <button type="button" className="mbtn" title="Importar JSON" aria-label="Importar JSON" onClick={() => arquivoRef.current?.click()}>
            <Upload size={14} aria-hidden />
          </button>
        )}
        <button type="button" className="mbtn" title="Exportar SVG" aria-label="Exportar SVG" onClick={() => baixar("linha-do-tempo.svg", "image/svg+xml", svgDaLinha(linha, tr, vista.k))}>
          <ImageDown size={14} aria-hidden />
        </button>
        <input
          ref={arquivoRef}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) importar(f);
            e.target.value = "";
          }}
        />
        {aoFechar && (
          <>
            <span className="mmsepv" aria-hidden />
            <button type="button" className="mbtn" title="Fechar" aria-label="Fechar a linha do tempo" onClick={aoFechar}>
              <X size={13} aria-hidden />
            </button>
          </>
        )}
      </div>
      {aviso && (
        <div className="mmerr" role="status" aria-live="polite">
          {aviso}
        </div>
      )}
      {ger.state === "error" && (
        <div className="mmerr" role="alert">
          {ger.msg}
          {gerar && !ger.msg.startsWith("Importação") && (
            <button type="button" className="mmacao ml-2.5" onClick={() => void gerarDoTexto()}>
              Tentar de novo
            </button>
          )}
        </div>
      )}

      <div
        ref={telaRef}
        className="mmcanvas tlcanvas"
        onPointerDown={noFundo}
        onDoubleClick={(e) => {
          if (soLeitura || (e.target as HTMLElement).closest(".tlcard, .tlfaixa, .mmhud")) return;
          const r = e.currentTarget.getBoundingClientRect();
          novoEvento(precisao(vista.k)(tempoDoX(e.clientX - r.left - vista.x, tr, vista.k)));
        }}
        onScroll={(e) => {
          e.currentTarget.scrollTop = 0;
          e.currentTarget.scrollLeft = 0;
        }}
      >
        {/* régua */}
        <div className="tlregua" style={{ top: `calc(50% + ${vista.y}px)` }} aria-hidden>
          <div className="tleixo" />
          {saltos.map((x, i) => (
            <span key={i} className="tlsalto" style={{ left: x + vista.x }} title="Salto no tempo">
              ≈
            </span>
          ))}
          {marcas.map((m, i) => (
            <span key={i} className={cn("tlmarca", m.forte && "tlmarca-forte")} style={{ left: m.x + vista.x, paddingTop: ar.faixa + 9 }}>
              <i />
              {m.rotulo}
            </span>
          ))}
        </div>

        <div className="tlworld" style={{ transform: `translate(${vista.x}px, calc(${vista.y}px))` }}>
          {/* períodos: a coluna clara e a faixa */}
          {linha.periodos.map((p) => {
            const a = ar.periodos[p.id];
            if (!a) return null;
            const c = rgbDo(p.color);
            return <div key={`c-${p.id}`} className="tlcoluna" style={{ left: a.x0, width: a.x1 - a.x0, background: `rgba(${c}, .06)` }} aria-hidden />;
          })}
          {linha.eventos.map((e) => {
            const a = ar.eventos[e.id];
            if (!a) return null;
            const c = rgbDo(e.color),
              ponta = a.acima ? a.y + CARD_A : a.y;
            return (
              <span key={`h-${e.id}`} aria-hidden>
                <span className="tlhaste" style={{ left: a.x - 0.75, top: Math.min(0, ponta), height: Math.abs(ponta), background: `rgba(${c}, .55)` }} />
                <span className="tlponto" style={{ left: a.x - 5, background: `rgb(${c})` }} />
              </span>
            );
          })}
          {linha.periodos.map((p) => {
            const a = ar.periodos[p.id];
            if (!a) return null;
            const c = rgbDo(p.color),
              alvo: Alvo = { tipo: "p", id: p.id },
              on = sel?.tipo === "p" && sel.id === p.id,
              editando = ed?.tipo === "p" && ed.id === p.id;
            return (
              <div
                key={p.id}
                data-tlid={`p-${p.id}`}
                className={cn("tlfaixa", on && "tlsel")}
                style={{ left: a.x0, top: a.y, width: Math.max(a.x1 - a.x0, editando ? 160 : 0), borderColor: `rgb(${c})`, background: `color-mix(in srgb, rgb(${c}) 18%, var(--doc-fundo))`, boxShadow: on ? `0 0 0 2.5px rgba(${c}, .2)` : undefined }}
                title={`${p.titulo} · ${textoDaData(p.inicio)} – ${textoDaData(p.fim)}`}
                onPointerDown={escolher(alvo)}
                onDoubleClick={(e) => (e.stopPropagation(), editar(alvo))}
              >
                {editando && ed.field === "titulo" ? campoEdicao(ed.value) : <span className="tlfaixatxt">{p.titulo}</span>}
                {selos(p, c, alvo)}
              </div>
            );
          })}
          {linha.eventos.map((e) => {
            const a = ar.eventos[e.id];
            if (!a) return null;
            const c = rgbDo(e.color),
              alvo: Alvo = { tipo: "e", id: e.id },
              on = sel?.tipo === "e" && sel.id === e.id,
              editando = ed?.tipo === "e" && ed.id === e.id;
            return (
              <div
                key={e.id}
                data-tlid={`e-${e.id}`}
                className={cn("tlcard", e.img && "tlcomimg", (e.subtitle || (editando && ed.field === "sub")) && "tlcomsub", on && "tlsel")}
                style={{ left: a.x - a.w / 2, top: a.y, width: a.w, height: CARD_A, borderColor: `rgb(${c})`, background: `color-mix(in srgb, rgb(${c}) 9%, var(--doc-fundo))`, boxShadow: on ? `0 0 0 2.5px rgba(${c}, .18), 0 3px 10px rgba(0,0,0,.07)` : undefined }}
                onPointerDown={escolher(alvo)}
                onDoubleClick={(ev) => {
                  ev.stopPropagation();
                  const sub = (document.elementFromPoint(ev.clientX, ev.clientY) as HTMLElement | null)?.closest(".tlsub");
                  editar(alvo, sub ? "sub" : "titulo");
                }}
              >
                {e.img && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={e.img} alt="" className="tlthumb" draggable={false} onError={(x) => ((x.target as HTMLImageElement).style.display = "none")} />
                )}
                <div className="tlcorpo">
                  <span className="tldata" style={{ color: `color-mix(in srgb, rgb(${c}) 72%, var(--doc-tinta))` }}>
                    {textoDaData(e.data)}
                    {selos(e, c, alvo)}
                  </span>
                  <div className="tltitulo">{editando && ed.field === "titulo" ? campoEdicao(ed.value) : e.titulo}</div>
                  {(e.subtitle || (editando && ed.field === "sub")) && (
                    <div className="tlsub" title={e.subtitle ?? undefined}>
                      {editando && ed.field === "sub" ? campoEdicao(ed.value, 140) : e.subtitle}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {vazia && ger.state !== "loading" && (
          <div className="mmhint tlhint">
            {soLeitura ? (
              <>Nenhum evento nesta linha do tempo ainda. {/* proposta de texto */}</>
            ) : (
              <>
                Duplo clique na linha cria um evento na data em que você clicar · “Novo período” marca uma faixa
                <br />
                ou <strong>Gerar linha do tempo do texto</strong> lê as datas do documento. {/* proposta de texto */}
              </>
            )}
          </div>
        )}

        {/* Barra do item selecionado */}
        {caixa && atual && sel && !soLeitura && (
          <div className="mmhud mmtoolbar" style={{ left: Math.max(8, Math.min(caixa.x - 22, W - 520)), top: Math.max(46, caixa.y - 12) }} onPointerDown={(e) => e.stopPropagation()} role="toolbar" aria-label={sel.tipo === "e" ? "Evento" : "Período"}>
            {TONS.map((t) => (
              <button key={t} type="button" className={cn("swatch", atual.color === t && "on")} style={{ background: `rgb(${rgbDo(t)})` }} title={`Cor — ${NOME_TOM[t]}`} aria-label={`Cor — ${NOME_TOM[t]}`} aria-pressed={atual.color === t} onClick={() => mudar(sel, () => ({ color: t as Tom }))} />
            ))}
            <span className="mmtsep" aria-hidden />
            <button type="button" className="mbtn" title={sel.tipo === "e" ? "Data do evento" : "Datas do período"} aria-label={sel.tipo === "e" ? "Data do evento" : "Datas do período"} onClick={() => setBalaoData(sel)}>
              {sel.tipo === "e" ? <CalendarDays size={16} aria-hidden /> : <CalendarRange size={16} aria-hidden />}
            </button>
            {sel.tipo === "e" && (
              <button type="button" className={cn("mbtn", atual.subtitle && "on")} title="Nota — bloco curto no card (até 140 caracteres)" aria-label="Nota — bloco curto no card (até 140 caracteres)" onClick={() => editar(sel, "sub")}>
                <Text size={16} aria-hidden />
              </button>
            )}
            <button type="button" className={cn("mbtn", atual.note && "on")} title="Texto — completo, no balão" aria-label="Texto — completo, no balão" onClick={() => setBalaoTexto(sel)}>
              <MessageSquareText size={16} aria-hidden />
            </button>
            {sel.tipo === "e" && (
              <>
                <button type="button" className={cn("mbtn", atual.img && "on")} title="Imagem no evento" aria-label="Imagem no evento" onClick={() => setBalaoMidia({ ...sel, kind: "image" })}>
                  <IconeImagem />
                </button>
                <button type="button" className={cn("mbtn", atual.video && "on")} title="Vídeo no evento" aria-label="Vídeo no evento" onClick={() => setBalaoMidia({ ...sel, kind: "video" })}>
                  <IconeVideo />
                </button>
              </>
            )}
            <button type="button" className={cn("mbtn", atual.link && "on")} title={sel.tipo === "e" ? "Link no evento" : "Link no período"} aria-label={sel.tipo === "e" ? "Link no evento" : "Link no período"} onClick={() => setBalaoMidia({ ...sel, kind: "link" })}>
              <Link2 size={16} aria-hidden />
            </button>
            <span className="mmtsep" aria-hidden />
            <button type="button" className="mbtn mmtrash" title={sel.tipo === "e" ? "Excluir evento" : "Excluir período"} aria-label={sel.tipo === "e" ? "Excluir evento" : "Excluir período"} onClick={() => excluir(sel)}>
              <Trash2 size={16} aria-hidden />
            </button>
          </div>
        )}

        {balaoData && posBalao && item(balaoData) && (
          <BalaoData
            key={`${balaoData.tipo}-${balaoData.id}`}
            pos={posBalao}
            item={item(balaoData)!}
            tipo={balaoData.tipo}
            aoAplicar={(d) => {
              mudar(balaoData, () => d);
              setMostrar(balaoData);
              setBalaoData(null);
              focar();
            }}
            aoFechar={() => (setBalaoData(null), focar())}
          />
        )}
        {balaoMidia && posBalao && (
          <BalaoMidia
            key={`${balaoMidia.id}-${balaoMidia.kind}`}
            pos={posBalao}
            tipo={balaoMidia.kind}
            rotulos={balaoMidia.tipo === "e" ? ROTULOS_MIDIA : ROTULOS_MIDIA_P}
            valor={(() => {
              const x = item(balaoMidia);
              return (balaoMidia.kind === "link" ? x?.link : balaoMidia.kind === "image" ? x?.img : x?.video) || "";
            })()}
            aoAplicar={(v) => {
              const { kind } = balaoMidia;
              mudar(balaoMidia, () => (kind === "link" ? { link: v } : kind === "image" ? { img: v } : { video: v }));
              setBalaoMidia(null);
              focar();
            }}
            aoFechar={() => (setBalaoMidia(null), focar())}
            aoAviso={(m) => setAviso(m.replace("no mapa", "na linha do tempo"))}
          />
        )}
        {balaoTexto && posBalao && (
          <BalaoTexto
            key={`${balaoTexto.tipo}-${balaoTexto.id}`}
            pos={posBalao}
            rotulo={balaoTexto.tipo === "e" ? "Texto do evento" : "Texto do período"}
            titulo={item(balaoTexto)?.noteTitle || ""}
            html={item(balaoTexto)?.note || ""}
            soLeitura={soLeitura}
            salvarRef={salvarTextoRef}
            aoSalvar={(r) => {
              const a = balaoTexto;
              if (r) mudar(a, () => ({ note: r.html || null, noteTitle: r.titulo || null }));
              setBalaoTexto(null);
              salvarTextoRef.current = null;
              focar();
            }}
          />
        )}

        {!soLeitura && (
          <div className="mmhud mmctl">
            <button type="button" className="mbtn" title="Novo evento — no meio da tela" aria-label="Novo evento" onClick={() => novoEvento(precisao(vista.k)(noCentro()))}>
              <CalendarDays size={16} aria-hidden />
            </button>
            <button type="button" className="mbtn" title="Novo período — uma faixa no tempo" aria-label="Novo período" onClick={novoPeriodo}>
              <CalendarRange size={16} aria-hidden />
            </button>
          </div>
        )}

        {ilhaVista && <div className="mmilha mmilha-vista">{ilhaVista}</div>}
        <div className={cn("mmhud mmzoom", ilhaVista && "mmzoom-esq")}>
          <button type="button" className="mbtn" title="Afastar (zoom no tempo)" aria-label="Afastar (zoom no tempo)" onClick={() => zoomEm(W / 2, 1 / 1.4)}>
            <Minus size={13} aria-hidden />
          </button>
          <span className="num">{Math.round((vista.k / kAjuste) * 100)}%</span>
          <button type="button" className="mbtn" title="Aproximar (zoom no tempo)" aria-label="Aproximar (zoom no tempo)" onClick={() => zoomEm(W / 2, 1.4)}>
            <Plus size={13} aria-hidden />
          </button>
          <button type="button" className="mbtn tlajustar" title="Ajustar à tela" aria-label="Ajustar à tela" onClick={ajustar}>
            Ajustar
          </button>
        </div>
      </div>

      <div className="mmfoot">
        {atual?.sourceRef ? (
          <span>
            Trecho de origem: <em className="opacity-85">“{atual.sourceRef}”</em>
          </span>
        ) : soLeitura ? (
          <span className="opacity-65">Modo leitura — pra editar, abra no computador.</span>
        ) : (
          <span className="opacity-65">Duplo clique cria · F2 edita · Delete exclui · ← → navegam · Ctrl+Z desfaz {/* proposta de texto */}</span>
        )}
      </div>
    </div>
  );
}

/** "Data do evento" e "Datas do período": o campo aceita 1994, 07/1994, 01/07/1994, "julho de 1994" e 600 a.C. */
function BalaoData({ pos, item, tipo, aoAplicar, aoFechar }: { pos: Posicao; item: Evento | Periodo; tipo: "e" | "p"; aoAplicar: (d: Partial<Evento & Periodo>) => void; aoFechar: () => void }) {
  const [a, setA] = useState(tipo === "e" ? campoDaData((item as Evento).data) : campoDaData((item as Periodo).inicio));
  const [b, setB] = useState(tipo === "p" ? campoDaData((item as Periodo).fim) : "");
  const [erro, setErro] = useState("");
  const aplicar = () => {
    const da = lerData(a);
    if (!da) return setErro("Data não reconhecida. Use 1994, 07/1994, 01/07/1994 ou 600 a.C."); // proposta de texto
    if (tipo === "e") return aoAplicar({ data: da });
    const db = lerData(b);
    if (!db) return setErro("Data de fim não reconhecida. Use 1994, 07/1994, 01/07/1994 ou 600 a.C."); // proposta de texto
    if (tempoDe(db) < tempoDe(da)) return setErro("O fim vem antes do início."); // proposta de texto
    aoAplicar({ inicio: da, fim: db });
  };
  const tecla = (e: React.KeyboardEvent) => {
    e.stopPropagation();
    if (e.key === "Enter") aplicar();
    if (e.key === "Escape") aoFechar();
  };
  return (
    <div className="mmhud mmnotepop" style={{ left: pos.left, top: pos.top, width: 320 }} onPointerDown={(e) => e.stopPropagation()} role="dialog" aria-label={tipo === "e" ? "Data do evento" : "Datas do período"}>
      <div className="mmnotehead">
        {tipo === "e" ? <CalendarDays size={12} aria-hidden /> : <CalendarRange size={12} aria-hidden />}
        <strong className="mmnoterotulo">{tipo === "e" ? "Data do evento" : "Datas do período"}</strong>
        <button type="button" className="mbtn" title="Fechar sem aplicar" aria-label="Fechar sem aplicar" onClick={aoFechar}>
          <X size={12} aria-hidden />
        </button>
      </div>
      <div className="flex flex-col gap-2 px-[18px] pt-2 pb-1">
        <label className="flex flex-col gap-1 text-[11.5px] text-(--doc-suave)">
          {tipo === "e" ? "Data" : "Início"}
          <input className="mmurlinput" autoFocus value={a} onChange={(e) => (setA(e.target.value), setErro(""))} onKeyDown={tecla} placeholder="1994 · 07/1994 · 01/07/1994 · 600 a.C." data-sem-anel />
        </label>
        {tipo === "p" && (
          <label className="flex flex-col gap-1 text-[11.5px] text-(--doc-suave)">
            Fim
            <input className="mmurlinput" value={b} onChange={(e) => (setB(e.target.value), setErro(""))} onKeyDown={tecla} placeholder="1994 · 07/1994 · 01/07/1994" data-sem-anel />
          </label>
        )}
        <p className={cn("text-[11.5px]", erro ? "text-[#c2453a]" : "text-(--doc-suave)")} role={erro ? "alert" : undefined}>
          {erro || "Ano, mês/ano ou dia/mês/ano; antes de Cristo com a.C."}
        </p>
      </div>
      <div className="mmnotefoot">
        <button type="button" className="mmok" onClick={aplicar}>
          OK
        </button>
      </div>
    </div>
  );
}
