"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  ArrowLeft,
  Brush,
  ChevronsDownUp,
  Download,
  FileJson,
  FileText,
  ImageDown,
  Link2,
  LinkIcon,
  Minus,
  MoreHorizontal,
  Pencil,
  Plus,
  Redo2,
  Share2,
  Smile,
  Spline,
  StickyNote,
  Trash2,
  Undo2,
  Upload,
  Wand2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { baixar, descendentes, filhos, importarMapa, jsonDoMapa, novoIdNo, raizInicial, rgbDo, travessaoNoCampo, type No, type Tom } from "./modelo";
import { caminho, caminhoLigacao, corLivre, CORES_RAMO, espessura, estimar, ladosDosRamos, layoutMapa, limites, markdownDoMapa, NOME_COR, normalizar, raizDe, svgDoMapaNovo, type Caixa, type Lado, type Medida } from "./arvore";
import { BalaoMidia, BalaoNota, IconeImagem, IconeVideo, SeletorVista, type TipoMidia, type VistaEstudo } from "./pecas";
import { Topicos } from "./Topicos";
import { SeloSalvo } from "../SeloSalvo";
import { itemMenu, vidroMenu } from "../ui";
import "./mapa.css";

/* Editor de mapa mental do Charlie no jeito do MindMeister (§146; especificação P1 em
   modulos/charlie/referencias/2026-10-14-mindmeister-engenharia-reversa.md). Substitui a porta literal do `Tm` do zip
   (T-024, lote G, item 7), que a direção achou confusa ("não está grudando as coisas automaticamente").
   - Tela cheia com quatro ilhas nos cantos: voltar, título e ⋯ (em cima à esquerda); desfazer, refazer, salvo,
     exportar e compartilhar (em cima à direita); vista e zoom (embaixo à direita). Nada de cabeçalho nem rodapé.
   - Organização automática sempre ligada (./arvore, `layoutMapa`): criar, apagar, mover, recolher ou só digitar
     recalcula o mapa, com uma transição curta (sem ela em `prefers-reduced-motion`).
   - Raiz em destaque, nível 1 em pílula da cor do ramo, do nível 2 em diante só o texto sobre o sublinhado do ramo.
   - Selecionar mostra uma barra flutuante enxuta (estilo, ícone, nota, ligação, ⋯) e um (+) só, para o subtópico.
   - Atalhos: Tab/Insert subtópico, Enter irmão abaixo, Shift+Enter irmão acima, Delete/Backspace apaga, setas
     navegam, Espaço, F2, Ctrl+Enter ou duplo clique editam (e digitar começa a editar), Esc sai, Ctrl+Z/Ctrl+Y,
     Ctrl+↑/↓ reordena, + − 0 (ou com Ctrl) zoom, F6 centraliza, Ctrl+Shift+H cabe na tela, Alt+1/2/9/0 níveis,
     Alt+Shift+N nota.
   - Arrastar um tópico leva o ramo inteiro: sobre outro tópico vira filho dele, entre irmãos reordena, com o
     indicador de onde vai cair.
   `soLeitura` (o celular: tela até 820 px e toque, o critério do editor): ler, navegar e a edição simples (texto,
   subtópico, apagar e recolher); sem arrastar tópicos (arrastar move o mapa). */

type Edicao = { id: string; value: string; novo?: boolean };
type Vista = { x: number; y: number; z: number };
export type Geracao = { state: "idle" | "loading" | "error"; msg: string };
/** Resultado de "Gerar do texto": os nós prontos ou a mensagem de erro do zip. */
export type GerarMapa = (sinal: AbortSignal) => Promise<No[]>;
type Alvo = { tipo: "dentro" | "antes" | "depois"; id: string; lado?: Lado };
type Arrasto = { id: string; sx: number; sy: number; alvo: Alvo | null };
export type Voltar = { rotulo: string; href?: string; aoClicar?: () => void; fechar?: boolean };
export type ItemExtra = { rotulo: string; href?: string; aoClicar?: () => void };

const ZMIN = 0.3,
  ZMAX = 2.2;
const zoomLimitado = (z: number) => Math.min(ZMAX, Math.max(ZMIN, z));
const EMOJIS = ["⭐", "✅", "❌", "❓", "❗", "💡", "📌", "🎯", "📚", "🧠", "🔥", "⚠️", "💰", "📈", "⏳", "🗓️", "1️⃣", "2️⃣", "3️⃣", "❤️"];

export function MapaMental({
  titulo,
  inicial,
  aoMudar,
  gerar,
  lerTexto,
  aoGerar,
  soLeitura = false,
  seloGerar,
  vista: vistaAtual = "mapa",
  aoVista,
  voltar,
  extras = [],
  chavesSalvo = [],
  gerarAoAbrir = false,
  acaoIlha,
}: {
  titulo: string;
  inicial: No[] | null;
  aoMudar: (nos: No[]) => void;
  gerar?: GerarMapa;
  /** O texto do estudo, para a conferência do zip antes de gerar (pelo menos 80 caracteres). */
  lerTexto?: () => string;
  /** Depois de gerar (o aviso da I.A de exemplo). */
  aoGerar?: () => void;
  soLeitura?: boolean;
  /** Selo ao lado de "Gerar do texto" (a I.A de exemplo). */
  seloGerar?: React.ReactNode;
  vista?: Exclude<VistaEstudo, "linha">;
  aoVista?: (v: VistaEstudo) => void;
  voltar?: Voltar;
  /** Itens a mais no ⋯ do título (ex.: "Abrir o estudo"). */
  extras?: ItemExtra[];
  /** As chaves do auto-save (o selo da ilha de cima). */
  chavesSalvo?: string[];
  /** Mapa ainda vazio: começa a gerar do texto assim que abre (T-025, tarefa 7: o "Mapa mental" do editor transforma o
      documento em mapa). Cancelar deixa o mapa em branco, com o "Gerar do texto" de sempre. */
  gerarAoAbrir?: boolean;
  /** Um botão a mais na ilha do título, depois do ⋯ (no editor: "Meus mapas"). */
  acaoIlha?: React.ReactNode;
}) {
  const [nos, setNos] = useState<No[]>(() => normalizar(inicial && inicial.length ? inicial : raizInicial(titulo)));
  const [sel, setSel] = useState<string | null>("root");
  const [ed, setEd] = useState<Edicao | null>(null);
  const [vista, setVista] = useState<Vista>({ x: 0, y: 0, z: 1 });
  const [ger, setGer] = useState<Geracao>({ state: "idle", msg: "" });
  const [aviso, setAviso] = useState("");
  const [balaoNota, setBalaoNota] = useState<string | null>(null);
  const [balaoMidia, setBalaoMidia] = useState<{ id: string; kind: TipoMidia } | null>(null);
  const [ligando, setLigando] = useState<string | null>(null);
  const [arrasto, setArrasto] = useState<Arrasto | null>(null);
  const [medidas, setMedidas] = useState<Record<string, Medida>>({});
  const [pronto, setPronto] = useState(false);
  const [semDica, setSemDica] = useState(false);
  const [tela, setTela] = useState({ w: 0, h: 0 });
  const abortar = useRef<AbortController | null>(null);
  const cancelado = useRef(false);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(""), 6000);
    return () => clearTimeout(t);
  }, [aviso]);

  const painelRef = useRef<HTMLDivElement>(null);
  const telaRef = useRef<HTMLDivElement>(null);
  const arquivoRef = useRef<HTMLInputElement>(null);
  const nosRef = useRef(nos);
  nosRef.current = nos;
  const edRef = useRef(ed);
  edRef.current = ed;
  const vistaRef = useRef(vista);
  vistaRef.current = vista;
  const salvarNotaRef = useRef<(() => void) | null>(null);
  const pinca = useRef(false);
  const ultimaEdicao = useRef(0);

  /* ---------- Histórico: até 60 passos ---------- */
  const hist = useRef<{ pilha: string[]; i: number } | null>(null);
  if (!hist.current) hist.current = { pilha: [JSON.stringify(nos)], i: 0 };
  const commit = (n: No[]) => {
    setNos(n);
    aoMudar(n);
    const h = hist.current!;
    h.pilha = h.pilha.slice(0, h.i + 1);
    h.pilha.push(JSON.stringify(n));
    if (h.pilha.length > 60) h.pilha.shift();
    h.i = h.pilha.length - 1;
  };
  const voltarAoHistorico = (passo: number) => {
    const h = hist.current!;
    const i = h.i + passo;
    if (i < 0 || i > h.pilha.length - 1) return;
    h.i = i;
    const n = JSON.parse(h.pilha[h.i]) as No[];
    setNos(n);
    aoMudar(n);
    setEd(null);
    if (sel && !n.some((x) => x.id === sel)) setSel("root");
  };
  const desfazer = () => voltarAoHistorico(-1);
  const refazer = () => voltarAoHistorico(1);
  const podeDesfazer = hist.current.i > 0,
    podeRefazer = hist.current.i < hist.current.pilha.length - 1;
  const no = (id: string | null, l = nos) => (id ? l.find((n) => n.id === id) : undefined);
  const raiz = raizDe(nos);

  /* ---------- Layout automático ---------- */
  const caixas = useMemo(() => layoutMapa(nos, (n, nivel) => medidas[n.id] ?? estimar(n, nivel)), [nos, medidas]);
  /* mede cada tópico depois de desenhar; se a medida mudou, o layout se refaz (o tamanho não depende da posição) */
  useLayoutEffect(() => {
    const el = telaRef.current;
    if (!el) return;
    let mudou = false;
    const novas: Record<string, Medida> = {};
    el.querySelectorAll<HTMLElement>("[data-mmid]").forEach((d) => {
      const id = d.dataset.mmid!;
      const m = { w: d.offsetWidth, h: d.offsetHeight };
      novas[id] = m;
      const a = medidas[id];
      if (!a || Math.abs(a.w - m.w) > 0.5 || Math.abs(a.h - m.h) > 0.5) mudou = true;
    });
    if (mudou) setMedidas((a) => ({ ...a, ...novas }));
    else if (!pronto && Object.keys(novas).length) {
      setPronto(true);
      /* na abertura, um mapa maior que a tela já entra inteiro */
      const { x0, y0, x1, y1 } = limites(caixas);
      const W = el.clientWidth,
        H = el.clientHeight;
      if (x1 - x0 + 120 > W || y1 - y0 + 160 > H) {
        /* na tela pequena, caber inteiro deixaria o texto ilegível: abre a no mínimo 60%, centrado na raiz */
        const v = caber(W, H);
        const c = raiz && caixas[raiz.id];
        setVista(v.z >= 0.6 || !c ? v : { z: 0.6, x: -0.6 * (c.x + c.w / 2), y: -0.6 * (c.y + c.h / 2) });
      }
    }
  });
  useEffect(() => {
    const el = telaRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setTela({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const caber = (W = tela.w, H = tela.h): Vista => {
    const { x0, y0, x1, y1 } = limites(caixas);
    const z = zoomLimitado(Math.min(1.1, (W - 140) / Math.max(1, x1 - x0), (H - 190) / Math.max(1, y1 - y0)));
    return { z, x: -z * ((x0 + x1) / 2), y: -z * ((y0 + y1) / 2) + 10 };
  };
  const centralizar = () => {
    const c = raiz && caixas[raiz.id];
    const z = vistaRef.current.z;
    setVista(c ? { z, x: -z * (c.x + c.w / 2), y: -z * (c.y + c.h / 2) } : { x: 0, y: 0, z });
  };
  const zoomEm = (z: number) => setVista((v) => ({ ...v, z: zoomLimitado(z), x: (v.x * zoomLimitado(z)) / v.z, y: (v.y * zoomLimitado(z)) / v.z }));
  /** Traz o tópico para dentro da tela (seleção pelo teclado). */
  const mostrar = (id: string) => {
    const c = caixas[id];
    if (!c || !tela.w) return;
    const v = vistaRef.current;
    const sx = tela.w / 2 + v.x + c.x * v.z,
      sy = tela.h / 2 + v.y + c.y * v.z;
    const M = 70;
    let dx = 0,
      dy = 0;
    if (sx < M) dx = M - sx;
    else if (sx + c.w * v.z > tela.w - M) dx = tela.w - M - (sx + c.w * v.z);
    if (sy < M + 10) dy = M + 10 - sy;
    else if (sy + c.h * v.z > tela.h - M) dy = tela.h - M - (sy + c.h * v.z);
    if (dx || dy) setVista({ ...v, x: v.x + dx, y: v.y + dy });
  };

  const focar = () =>
    window.setTimeout(() => {
      if (!edRef.current) painelRef.current?.focus({ preventScroll: true });
    }, 0);
  const selecionar = (id: string | null, mover = false) => {
    setSel(id);
    if (id && mover) requestAnimationFrame(() => mostrar(id));
  };

  /* ---------- Edição do texto ---------- */
  const editar = (id: string, valor?: string) => {
    const n = no(id);
    if (!n) return;
    setBalaoMidia(null);
    setEd({ id, value: valor ?? n.text });
  };
  const comTexto = (l: No[], e: Edicao) => l.map((n) => (n.id !== e.id ? n : { ...n, text: e.value.replace(/\s+$/g, "").trim() || (e.novo ? "Novo tópico" : n.text) }));
  const confirmar = (depois?: (l: No[]) => void) => {
    const e = edRef.current;
    if (!e) return;
    const l = comTexto(nosRef.current, e);
    setEd(null);
    ultimaEdicao.current = Date.now();
    if (depois) depois(l);
    else {
      commit(l);
      focar();
    }
  };
  const cancelarEdicao = () => {
    const e = edRef.current;
    setEd(null);
    if (e?.novo) {
      /* o tópico recém-criado e ainda sem texto some: volta ao último passo do histórico */
      const h = hist.current!;
      const n = JSON.parse(h.pilha[h.i]) as No[];
      setNos(n);
      setSel(no(e.id)?.parentId ?? "root");
    }
    focar();
  };

  /* ---------- Criar e apagar ---------- */
  /** Cria o subtópico (ainda sem passo no histórico: o passo é dado ao confirmar o texto). */
  const criarFilho = (id: string, base = nosRef.current) => {
    const p = no(id, base);
    if (!p) return;
    const f = filhos(base, id);
    const nid = novoIdNo();
    let lado: Lado | undefined;
    let cor: Tom | undefined;
    if (raiz && id === raiz.id) {
      cor = corLivre(base, id);
      const lados = ladosDosRamos(base, id);
      const tam = (cid: string) => 1 + descendentes(base, cid).size;
      const d = f.filter((c) => lados[c.id] === 1).reduce((s, c) => s + tam(c.id), 0),
        e = f.filter((c) => lados[c.id] === -1).reduce((s, c) => s + tam(c.id), 0);
      lado = d <= e ? 1 : -1;
    }
    const novo: No = { id: nid, parentId: id, order: f.length ? Math.max(...f.map((c) => c.order || 0)) + 1 : 0, collapsed: false, text: "", x: 0, y: 0, color: "t0", sourceRef: null, ...(lado ? { lado } : {}), ...(cor ? { cor } : {}) };
    /* vindo de uma edição confirmada (Tab no campo), o texto vira um passo do histórico antes do subtópico novo */
    if (base !== nosRef.current) commit(base);
    setNos(base.map((n) => (n.id === id ? { ...n, collapsed: false } : n)).concat(novo));
    setSel(nid);
    setEd({ id: nid, value: "", novo: true });
    setSemDica(true);
  };
  const criarIrmao = (id: string, dir: 1 | -1 = 1, base = nosRef.current) => {
    const n = no(id, base);
    if (!n) return;
    if (!n.parentId) return criarFilho(n.id, base);
    const irmaos = filhos(base, n.parentId);
    const i = irmaos.findIndex((c) => c.id === n.id);
    const viz = dir === 1 ? irmaos[i + 1] : irmaos[i - 1];
    const order = viz ? ((n.order || 0) + (viz.order || 0)) / 2 : (n.order || 0) + dir;
    const nid = novoIdNo();
    if (base !== nosRef.current) commit(base);
    const cor = raiz && n.parentId === raiz.id ? corLivre(base, raiz.id) : undefined;
    setNos(base.concat({ id: nid, parentId: n.parentId, order, collapsed: false, text: "", x: 0, y: 0, color: "t0", sourceRef: null, ...(n.lado ? { lado: n.lado } : {}), ...(cor ? { cor } : {}) }));
    setSel(nid);
    setEd({ id: nid, value: "", novo: true });
  };
  const excluir = (id: string) => {
    const n = no(id);
    if (!n || n.id === raiz?.id) return;
    const s = descendentes(nos, id);
    s.add(id);
    const irmaos = n.parentId ? filhos(nos, n.parentId) : [];
    const i = irmaos.findIndex((c) => c.id === id);
    const prox = irmaos[i + 1] ?? irmaos[i - 1];
    commit(nos.filter((x) => !s.has(x.id)).map((x) => (x.ligacoes?.some((l) => s.has(l)) ? { ...x, ligacoes: x.ligacoes.filter((l) => !s.has(l)) } : x)));
    selecionar(prox?.id ?? n.parentId ?? raiz?.id ?? null);
    setBalaoNota(null);
    focar();
  };
  const recolher = (id: string, valor?: boolean) => {
    const n = no(id);
    if (!n || !filhos(nos, id).length) return;
    commit(nos.map((x) => (x.id === id ? { ...x, collapsed: valor ?? !x.collapsed } : x)));
  };
  const mexer = (id: string, p: Partial<No>) => commit(nos.map((n) => (n.id === id ? { ...n, ...p } : n)));
  /** O tópico de nível 1 de um ramo (onde mora a cor do ramo). */
  const ramoDe = (id: string) => {
    let n = no(id);
    while (n && n.parentId && n.parentId !== raiz?.id) n = no(n.parentId);
    return n && n.parentId ? n : null;
  };
  /** null = a cor do tema (a da paleta pela posição do ramo). */
  const pintarRamo = (id: string, cor: Tom | null) => {
    const r = ramoDe(id);
    if (!r || !raiz) return;
    const i = filhos(nos, raiz.id).findIndex((c) => c.id === r.id);
    mexer(r.id, { cor: cor ?? CORES_RAMO[Math.max(0, i) % CORES_RAMO.length] });
  };
  /** Ctrl+↑/↓: troca de lugar com o irmão. */
  const reordenar = (id: string, dir: 1 | -1) => {
    const n = no(id);
    if (!n?.parentId) return;
    const irmaos = filhos(nos, n.parentId);
    const i = irmaos.findIndex((c) => c.id === id);
    const outro = irmaos[i + dir];
    if (!outro) return;
    commit(nos.map((x) => (x.id === id ? { ...x, order: outro.order } : x.id === outro.id ? { ...x, order: n.order } : x)));
  };
  /** Alt+1/2/9/0: mostra só até o nível pedido (9 e 0 mostram tudo). */
  const mostrarNiveis = (ate: number) => {
    const prof: Record<string, number> = {};
    const medir = (id: string, d: number) => filhos(nos, id).forEach((c) => ((prof[c.id] = d), medir(c.id, d + 1)));
    if (raiz) medir(raiz.id, 1);
    commit(nos.map((n) => (filhos(nos, n.id).length ? { ...n, collapsed: ate < 9 && (n.id === raiz?.id ? false : (prof[n.id] ?? 0) >= ate) } : n)));
  };
  const ligar = (de: string, para: string) => {
    const n = no(de);
    if (!n || de === para || n.ligacoes?.includes(para)) return;
    mexer(de, { ligacoes: [...(n.ligacoes ?? []), para] });
  };

  /* ---------- Gerar do texto ---------- */
  const gerarDoTexto = async () => {
    if (lerTexto && lerTexto().trim().length < 80)
      return setGer({ state: "error", msg: "O mapa é gerado a partir do texto do estudo — escreva pelo menos alguns parágrafos no estudo antes de usar “Gerar do texto”." });
    if (!gerar) return setGer({ state: "error", msg: "O Mapa Mental por I.A. não está ativo nesta demonstração do Charlie." });
    const ac = new AbortController();
    abortar.current = ac;
    cancelado.current = false;
    setGer({ state: "loading", msg: "" });
    try {
      const n = normalizar(await gerar(ac.signal));
      commit(n);
      setPronto(false);
      setSel(raizDe(n)?.id ?? null);
      setGer({ state: "idle", msg: "" });
      setSemDica(true);
      aoGerar?.();
      focar();
    } catch (e) {
      const err = e as Error;
      if (err?.name === "AbortError") setGer(cancelado.current ? { state: "idle", msg: "" } : { state: "error", msg: "A geração passou do tempo máximo de espera e foi encerrada. Tente de novo — ou com um documento menor." });
      else setGer({ state: "error", msg: err?.message || "Falha na geração." });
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
  /* (num tique: a montagem dupla do modo estrito desmonta e cancela a primeira) */
  useEffect(() => {
    if (!gerarAoAbrir || !gerar || soLeitura || (inicial && inicial.length)) return;
    const t = setTimeout(() => void gerarDoTexto(), 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------- Exportar e importar ---------- */
  const nomeArquivo = (raiz?.text || "mapa-mental").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "mapa-mental";
  const exportarJson = () => baixar(`${nomeArquivo}.json`, "application/json", jsonDoMapa(nos, titulo));
  const exportarSvg = () => baixar(`${nomeArquivo}.svg`, "image/svg+xml", svgDoMapaNovo(nos, caixas));
  const exportarMd = () => baixar(`${nomeArquivo}.md`, "text/markdown", markdownDoMapa(nos));
  const importar = (f: File) => {
    const r = new FileReader();
    r.onload = () => {
      try {
        commit(normalizar(importarMapa(String(r.result))));
        setPronto(false);
        setSel("root");
        setGer({ state: "idle", msg: "" });
      } catch (e) {
        setGer({ state: "error", msg: `Importação: ${(e as Error).message}` });
      }
    };
    r.readAsText(f);
  };
  const copiarLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast("Link copiado.", { description: "O mapa fica guardado neste navegador: o link abre aqui." }); /* texto proposto */
    } catch {
      toast("Não deu para copiar o link."); /* texto proposto */
    }
  };

  /* ---------- Teclado ---------- */
  const navegar = (k: string, atual: No) => {
    const c = caixas[atual.id];
    const vis = (id: string) => filhos(nos, id).filter((f) => caixas[f.id]);
    if (!c) return;
    const ehRaiz = atual.id === raiz?.id;
    const paraFora = (lado: Lado) => {
      if (ehRaiz) return vis(atual.id).find((f) => caixas[f.id].lado === lado)?.id;
      if (c.lado === lado) {
        const f = vis(atual.id);
        return f[Math.floor((f.length - 1) / 2)]?.id;
      }
      return atual.parentId ?? undefined;
    };
    if (k === "ArrowRight") return paraFora(1);
    if (k === "ArrowLeft") return paraFora(-1);
    if (ehRaiz) return;
    const irmaos = atual.parentId ? vis(atual.parentId).filter((f) => caixas[f.id].lado === c.lado) : [];
    const i = irmaos.findIndex((x) => x.id === atual.id);
    const viz = k === "ArrowUp" ? irmaos[i - 1] : irmaos[i + 1];
    if (viz) return viz.id;
    /* sem irmão: o tópico mais próximo do mesmo nível e do mesmo lado, acima ou abaixo */
    const meio = c.y + c.h / 2;
    const cand = Object.entries(caixas)
      .filter(([id, b]) => id !== atual.id && b.nivel === c.nivel && b.lado === c.lado && (k === "ArrowUp" ? b.y + b.h / 2 < meio : b.y + b.h / 2 > meio))
      .sort((a, b) => Math.abs(a[1].y - c.y) - Math.abs(b[1].y - c.y));
    return cand[0]?.[0];
  };
  const teclado = (e: React.KeyboardEvent) => {
    const alvo = e.target as HTMLElement;
    if (ed || (alvo !== painelRef.current && alvo.closest('input, textarea, [contenteditable="true"], .mmhud, [role="menu"]'))) return;
    if (["Enter", "Tab", "Delete", "Backspace"].includes(e.key) && Date.now() - ultimaEdicao.current < 120) return void e.preventDefault();
    const k = e.key,
      mod = e.metaKey || e.ctrlKey;
    if (mod && k.toLowerCase() === "z") return void (e.preventDefault(), e.shiftKey ? refazer() : desfazer());
    if (mod && k.toLowerCase() === "y") return void (e.preventDefault(), refazer());
    if ((mod && (k === "=" || k === "+")) || (!mod && !e.altKey && k === "+")) return void (e.preventDefault(), zoomEm(vista.z * 1.2));
    if ((mod && k === "-") || (!mod && !e.altKey && k === "-")) return void (e.preventDefault(), zoomEm(vista.z / 1.2));
    if ((mod && k === "0") || (!mod && !e.altKey && k === "0")) return void (e.preventDefault(), zoomEm(1));
    if (k === "F6") return void (e.preventDefault(), centralizar());
    if (mod && e.shiftKey && k.toLowerCase() === "h") return void (e.preventDefault(), setVista(caber()));
    if (e.altKey && !mod && ["1", "2", "9", "0"].includes(e.code.replace("Digit", ""))) {
      e.preventDefault();
      const d = Number(e.code.replace("Digit", ""));
      return mostrarNiveis(d === 0 ? 9 : d);
    }
    if (k === "Escape") {
      if (ligando) return setLigando(null);
      return selecionar(null);
    }
    if (!sel) {
      if (k === "Tab" || k.startsWith("Arrow") || k === "Enter") (e.preventDefault(), selecionar(raiz?.id ?? null));
      return;
    }
    const atual = no(sel);
    if (!atual) return;
    if (mod && (k === "ArrowUp" || k === "ArrowDown")) return void (e.preventDefault(), reordenar(sel, k === "ArrowUp" ? -1 : 1));
    if (k === "Tab" || k === "Insert") return void (e.preventDefault(), criarFilho(sel));
    if (k === "Enter" && mod) return void (e.preventDefault(), editar(sel));
    if (k === "Enter") return void (e.preventDefault(), criarIrmao(sel, e.shiftKey ? -1 : 1));
    if (k === "Delete" || k === "Backspace") return void (e.preventDefault(), excluir(sel));
    if (k === "F2" || k === " ") return void (e.preventDefault(), editar(sel));
    if (e.altKey && e.shiftKey && e.code === "KeyN") return void (e.preventDefault(), setBalaoNota(sel));
    if (k.startsWith("Arrow")) {
      e.preventDefault();
      const prox = navegar(k, atual);
      if (prox) selecionar(prox, true);
      return;
    }
    /* digitar com um tópico selecionado começa a editar, trocando o texto (decisão nossa: não confirmado no MindMeister) */
    if (k.length === 1 && !mod && !e.altKey && /\S/.test(k)) {
      e.preventDefault();
      editar(sel, k);
    }
  };

  /* ---------- Arrastar o fundo: move o mapa ---------- */
  const fecharBaloes = () => {
    if (balaoNota) salvarNotaRef.current?.();
    if (balaoMidia) setBalaoMidia(null);
  };
  const noFundo = (e: React.PointerEvent) => {
    const alvo = e.target as HTMLElement;
    if (alvo.closest(".mmhud, .mmilha, .mmcirc, .mmmais, .mmbadge")) return;
    if (!soLeitura && alvo.closest(".mmt")) return;
    if (!alvo.closest(".mmt")) {
      fecharBaloes();
      if (edRef.current) confirmar();
      setSel(null);
      setLigando(null);
    }
    const t = telaRef.current!;
    const ini = { x: e.clientX, y: e.clientY, vx: vistaRef.current.x, vy: vistaRef.current.y, lx: e.clientX, ly: e.clientY };
    try {
      t.setPointerCapture(e.pointerId);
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
        t.releasePointerCapture(e.pointerId);
      } catch {}
      t.removeEventListener("pointermove", mover);
      t.removeEventListener("pointerup", soltar);
      t.removeEventListener("pointercancel", soltar);
      t.removeEventListener("lostpointercapture", soltar);
      focar();
    };
    t.addEventListener("pointermove", mover);
    t.addEventListener("pointerup", soltar);
    t.addEventListener("pointercancel", soltar);
    t.addEventListener("lostpointercapture", soltar);
  };

  /* ---------- Arrastar o tópico: reordenar ou trocar de pai ---------- */
  const paraMundo = (sx: number, sy: number) => {
    const v = vistaRef.current;
    return { x: (sx - tela.w / 2 - v.x) / v.z, y: (sy - tela.h / 2 - v.y) / v.z };
  };
  const alvoDaSoltura = (id: string, sx: number, sy: number): Alvo | null => {
    const fora = descendentes(nosRef.current, id);
    fora.add(id);
    const p = paraMundo(sx, sy);
    const lista = Object.entries(caixas).filter(([cid]) => !fora.has(cid));
    const dentro = lista.find(([, c]) => p.x >= c.x - 8 && p.x <= c.x + c.w + 8 && p.y >= c.y - 4 && p.y <= c.y + c.h + 4);
    if (dentro) return { tipo: "dentro", id: dentro[0], lado: dentro[0] === raiz?.id ? (p.x >= 0 ? 1 : -1) : undefined };
    let melhor: { id: string; d: number; c: Caixa } | null = null;
    for (const [cid, c] of lista) {
      if (cid === raiz?.id) continue;
      if (p.x < c.x - 40 || p.x > c.x + c.w + 40) continue;
      const d = Math.abs(p.y - (c.y + c.h / 2));
      if (d < 70 && (!melhor || d < melhor.d)) melhor = { id: cid, d, c };
    }
    if (melhor) return { tipo: p.y < melhor.c.y + melhor.c.h / 2 ? "antes" : "depois", id: melhor.id };
    return null;
  };
  const soltarEm = (id: string, a: Alvo) => {
    const l = nosRef.current;
    const n = no(id, l);
    const t = no(a.id, l);
    if (!n || !t) return;
    let parentId: string, order: number;
    let lado: Lado | undefined;
    if (a.tipo === "dentro") {
      parentId = t.id;
      const f = filhos(l, t.id).filter((c) => c.id !== id && (t.id !== raiz?.id || (ladosDosRamos(l, t.id)[c.id] ?? 1) === a.lado));
      order = f.length ? Math.max(...filhos(l, t.id).filter((c) => c.id !== id).map((c) => c.order || 0)) + 1 : 0;
      if (t.id === raiz?.id) lado = a.lado ?? 1;
    } else {
      if (!t.parentId) return;
      parentId = t.parentId;
      const irmaos = filhos(l, parentId).filter((c) => c.id !== id);
      const i = irmaos.findIndex((c) => c.id === t.id);
      const viz = a.tipo === "antes" ? irmaos[i - 1] : irmaos[i + 1];
      order = viz ? ((t.order || 0) + (viz.order || 0)) / 2 : (t.order || 0) + (a.tipo === "antes" ? -1 : 1);
      if (parentId === raiz?.id) lado = caixas[t.id]?.lado ?? 1;
    }
    commit(
      l.map((x) => {
        if (x.id === id) {
          const r: No = { ...x, parentId, order };
          if (lado) r.lado = lado;
          else delete r.lado;
          if (parentId !== raiz?.id) delete r.cor;
          else if (!r.cor) r.cor = corLivre(l, parentId);
          return r;
        }
        return x.id === parentId && x.collapsed ? { ...x, collapsed: false } : x;
      }),
    );
  };
  const noTopico = (id: string) => (e: React.PointerEvent<HTMLDivElement>) => {
    if (edRef.current?.id === id) return;
    if (ligando) {
      e.stopPropagation();
      ligar(ligando, id);
      setLigando(null);
      setSel(id);
      return;
    }
    if (soLeitura) {
      setSel(id);
      return;
    }
    if (e.button !== 0) return;
    e.stopPropagation();
    if (balaoNota && balaoNota !== id) salvarNotaRef.current?.();
    if (balaoMidia && balaoMidia.id !== id) setBalaoMidia(null);
    if (edRef.current && edRef.current.id !== id) confirmar();
    setSel(id);
    const el = e.currentTarget;
    const r = telaRef.current!.getBoundingClientRect();
    const h = { x: e.clientX, y: e.clientY, moveu: false };
    const ehRaiz = id === raiz?.id;
    try {
      el.setPointerCapture(e.pointerId);
    } catch {}
    let raf = 0;
    let ultimo: Arrasto | null = null;
    const mover = (ev: PointerEvent) => {
      if (pinca.current || ehRaiz) return;
      if (!h.moveu && Math.abs(ev.clientX - h.x) + Math.abs(ev.clientY - h.y) < 6) return;
      h.moveu = true;
      const sx = ev.clientX - r.left,
        sy = ev.clientY - r.top;
      ultimo = { id, sx, sy, alvo: alvoDaSoltura(id, sx, sy) };
      if (!raf)
        raf = requestAnimationFrame(() => {
          raf = 0;
          setArrasto(ultimo);
        });
    };
    const soltar = () => {
      try {
        el.releasePointerCapture(e.pointerId);
      } catch {}
      el.removeEventListener("pointermove", mover);
      el.removeEventListener("pointerup", soltar);
      el.removeEventListener("pointercancel", soltar);
      el.removeEventListener("lostpointercapture", soltar);
      if (raf) cancelAnimationFrame(raf);
      setArrasto(null);
      if (h.moveu && ultimo?.alvo) soltarEm(id, ultimo.alvo);
      focar();
    };
    el.addEventListener("pointermove", mover);
    el.addEventListener("pointerup", soltar);
    el.addEventListener("pointercancel", soltar);
    el.addEventListener("lostpointercapture", soltar);
  };

  /* ---------- Zoom: Ctrl + roda e pinça; a roda sozinha move o mapa ---------- */
  useEffect(() => {
    const t = telaRef.current;
    if (!t) return;
    const dedos = new Map<number, { x: number; y: number }>();
    let antes = 0;
    const baixo = (e: PointerEvent) => {
      dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (dedos.size === 2) {
        pinca.current = true;
        antes = 0;
      }
    };
    const aproximar = (f: number, px: number, py: number) => {
      const r = t.getBoundingClientRect(),
        cx = px - r.left - r.width / 2,
        cy = py - r.top - r.height / 2;
      setVista((v) => {
        const z = zoomLimitado(v.z * f),
          k = z / v.z;
        return { z, x: cx - (cx - v.x) * k, y: cy - (cy - v.y) * k };
      });
    };
    const mover = (e: PointerEvent) => {
      if (!dedos.has(e.pointerId)) return;
      dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (dedos.size !== 2) return;
      const [a, b] = [...dedos.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (antes) aproximar(d / antes, (a.x + b.x) / 2, (a.y + b.y) / 2);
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
      if ((e.target as HTMLElement).closest(".mmnotepop, .mmhud")) return;
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) aproximar(Math.pow(1.0025, -e.deltaY), e.clientX, e.clientY);
      else {
        const dx = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX,
          dy = e.shiftKey && !e.deltaX ? 0 : e.deltaY;
        setVista((v) => ({ ...v, x: v.x - dx, y: v.y - dy }));
      }
    };
    t.addEventListener("pointerdown", baixo, true);
    t.addEventListener("pointermove", mover, true);
    t.addEventListener("pointerup", cima, true);
    t.addEventListener("pointercancel", cima, true);
    t.addEventListener("wheel", roda, { passive: false });
    return () => {
      t.removeEventListener("pointerdown", baixo, true);
      t.removeEventListener("pointermove", mover, true);
      t.removeEventListener("pointerup", cima, true);
      t.removeEventListener("pointercancel", cima, true);
      t.removeEventListener("wheel", roda);
    };
  }, []);
  useEffect(() => {
    if (!soLeitura && vistaAtual === "mapa") focar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vistaAtual]);

  /* ---------- Onde ficam a barra e os balões do tópico selecionado (na tela) ---------- */
  const naTela = (c: Caixa) => ({ x: tela.w / 2 + vista.x + c.x * vista.z, y: tela.h / 2 + vista.y + c.y * vista.z, w: c.w * vista.z, h: c.h * vista.z });
  const atual = sel ? no(sel) : undefined;
  const caixaSel = sel && caixas[sel] ? naTela(caixas[sel]) : null;
  const posBalao = (id: string) => {
    const c = caixas[id];
    if (!c) return null;
    const s = naTela(c);
    /* o balão (até 525 px, centrado no tópico) não sai pelos lados da tela */
    const meio = Math.min(525, tela.w - 24) / 2;
    return { left: Math.max(12 + meio, Math.min(tela.w - 12 - meio, s.x + s.w / 2)), top: Math.max(70, Math.min(tela.h - 220, s.y + s.h + 14)) };
  };
  const soRaiz = nos.length === 1;
  /** canvas estreito (celular, painel do editor do estudo): refazer e compartilhar vão para dentro dos menus */
  const estreito = tela.w > 0 && tela.w < 640;
  const ocultosArrasto = useMemo(() => {
    if (!arrasto) return null;
    const s = descendentes(nos, arrasto.id);
    s.add(arrasto.id);
    return s;
  }, [arrasto, nos]);


  /* ---------- Ilhas ---------- */
  const ilhaTitulo = (
    <div className="mmilha mmilha-titulo">
      {voltar &&
        (voltar.href ? (
          <Link href={voltar.href} className="mmib" title={voltar.rotulo} aria-label={voltar.rotulo}>
            {voltar.fechar ? <X size={18} aria-hidden /> : <ArrowLeft size={18} aria-hidden />}
          </Link>
        ) : (
          <button type="button" className="mmib" title={voltar.rotulo} aria-label={voltar.rotulo} onClick={voltar.aoClicar}>
            {voltar.fechar ? <X size={18} aria-hidden /> : <ArrowLeft size={18} aria-hidden />}
          </button>
        ))}
      <button
        type="button"
        className="mmtitulo-mapa"
        title={soLeitura ? raiz?.text : "Renomear: o título é o tópico central"}
        onClick={() => {
          if (!raiz) return;
          selecionar(raiz.id, true);
          if (vistaAtual === "mapa") editar(raiz.id);
        }}
      >
        {raiz?.text || titulo}
      </button>
      {(!soLeitura || extras.length > 0) && (
        <DropdownMenu>
          <DropdownMenuTrigger className="mmib" aria-label="Opções do mapa" title="Opções do mapa">
            <MoreHorizontal size={18} aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" sideOffset={8} className={vidroMenu} onCloseAutoFocus={(e) => (e.preventDefault(), focar())}>
            {gerar && !soLeitura && (
              <DropdownMenuItem className={itemMenu} onSelect={() => void gerarDoTexto()} disabled={ger.state === "loading"}>
                <Wand2 size={16} aria-hidden /> Gerar do texto do estudo {/* texto proposto (especificação §6.2, item 15) */}
              </DropdownMenuItem>
            )}
            {!soLeitura && (
              <DropdownMenuItem className={itemMenu} onSelect={() => arquivoRef.current?.click()}>
                <Upload size={16} aria-hidden /> Importar JSON
              </DropdownMenuItem>
            )}
            {!soLeitura && (
              <DropdownMenuItem className={itemMenu} onSelect={() => mostrarNiveis(9)}>
                <ChevronsDownUp size={16} aria-hidden /> Expandir todos os ramos {/* texto proposto */}
              </DropdownMenuItem>
            )}
            {extras.length > 0 && <DropdownMenuSeparator className="mx-1 bg-linha-sutil" />}
            {extras.map((x) =>
              x.href ? (
                <DropdownMenuItem key={x.rotulo} className={itemMenu} asChild>
                  <Link href={x.href}>{x.rotulo}</Link>
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem key={x.rotulo} className={itemMenu} onSelect={x.aoClicar}>
                  {x.rotulo}
                </DropdownMenuItem>
              ),
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      {acaoIlha}
    </div>
  );

  const ilhaAcoes = (
    <div className="mmilha mmilha-acoes">
      <button type="button" className="mmib" title="Desfazer (Ctrl+Z)" aria-label="Desfazer" disabled={!podeDesfazer} onClick={desfazer}>
        <Undo2 size={18} aria-hidden />
      </button>
      {!estreito && (
        <button type="button" className="mmib" title="Refazer (Ctrl+Y)" aria-label="Refazer" disabled={!podeRefazer} onClick={refazer}>
          <Redo2 size={18} aria-hidden />
        </button>
      )}
      {chavesSalvo.length > 0 && (
        <span className="mmselo-salvo">
          <SeloSalvo chaves={chavesSalvo} curto soLeitura={false} />
        </span>
      )}
      <span className="mmilha-sep" aria-hidden />
      <DropdownMenu>
        <DropdownMenuTrigger className="mmib" aria-label="Exportar" title="Exportar">
          <Download size={18} aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" sideOffset={8} className={vidroMenu} onCloseAutoFocus={(e) => (e.preventDefault(), focar())}>
          <DropdownMenuLabel className="t-rotulo px-2.5">Exportar{/* texto proposto */}</DropdownMenuLabel>
          <DropdownMenuItem className={itemMenu} onSelect={exportarSvg}>
            <ImageDown size={16} aria-hidden /> Imagem (SVG)
          </DropdownMenuItem>
          <DropdownMenuItem className={itemMenu} onSelect={exportarMd}>
            <FileText size={16} aria-hidden /> Lista em Markdown
          </DropdownMenuItem>
          <DropdownMenuItem className={itemMenu} onSelect={exportarJson}>
            <FileJson size={16} aria-hidden /> JSON
          </DropdownMenuItem>
          {estreito && (
            <>
              <DropdownMenuItem className={itemMenu} disabled={!podeRefazer} onSelect={refazer}>
                <Redo2 size={16} aria-hidden /> Refazer <span className="ml-auto text-muted-foreground">Ctrl+Y</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="mx-1 bg-linha-sutil" />
              <DropdownMenuItem className={itemMenu} onSelect={() => void copiarLink()}>
                <LinkIcon size={16} aria-hidden /> Copiar link
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {!estreito && (
      <DropdownMenu>
        <DropdownMenuTrigger className="mmcompartilhar" aria-label="Compartilhar">
          <Share2 size={16} aria-hidden /> Compartilhar
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" sideOffset={8} className={cn(vidroMenu, "max-w-72")} onCloseAutoFocus={(e) => (e.preventDefault(), focar())}>
          <DropdownMenuItem className={itemMenu} onSelect={() => void copiarLink()}>
            <LinkIcon size={16} aria-hidden /> Copiar link
          </DropdownMenuItem>
          <p className="t-legenda px-2.5 pt-1 pb-1.5 text-[12.5px]">Convidar pessoas para editar junto chega com as contas (slot).{/* texto proposto */}</p>
        </DropdownMenuContent>
      </DropdownMenu>
      )}
    </div>
  );

  const ilhaVista = (
    <div className="mmilha mmilha-vista">
      {aoVista && <SeletorVista vista={vistaAtual} aoMudar={aoVista} />}
      {vistaAtual === "mapa" && (
        <>
          {aoVista && <span className="mmilha-sep" aria-hidden />}
          <button type="button" className="mmib" title="Afastar (−)" aria-label="Afastar" onClick={() => zoomEm(vista.z / 1.2)}>
            <Minus size={16} aria-hidden />
          </button>
          <DropdownMenu>
            <DropdownMenuTrigger className="mmzoom-num" aria-label={`Zoom ${Math.round(vista.z * 100)}%: centralizar ou caber na tela`}>
              {Math.round(vista.z * 100)}%
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" side="top" sideOffset={8} className={vidroMenu} onCloseAutoFocus={(e) => (e.preventDefault(), focar())}>
              <DropdownMenuItem className={itemMenu} onSelect={centralizar}>
                Centralizar <span className="ml-auto text-muted-foreground">F6</span>
              </DropdownMenuItem>
              <DropdownMenuItem className={itemMenu} onSelect={() => setVista(caber())}>
                Caber na tela <span className="ml-auto text-muted-foreground">Ctrl+Shift+H</span>
              </DropdownMenuItem>
              <DropdownMenuItem className={itemMenu} onSelect={() => zoomEm(1)}>
                100% <span className="ml-auto text-muted-foreground">0</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <button type="button" className="mmib" title="Aproximar (+)" aria-label="Aproximar" onClick={() => zoomEm(vista.z * 1.2)}>
            <Plus size={16} aria-hidden />
          </button>
        </>
      )}
    </div>
  );

  const avisos = (
    <>
      {aviso && (
        <div className="mmaviso" role="status" aria-live="polite">
          {aviso}
        </div>
      )}
      {ger.state === "loading" && (
        <div className="mmaviso" role="status">
          <Girando /> Lendo o estudo e construindo a árvore…
          <button type="button" className="mmacao" onClick={() => ((cancelado.current = true), abortar.current?.abort())}>
            Cancelar
          </button>
        </div>
      )}
      {ger.state === "error" && (
        <div className="mmaviso mmaviso-erro" role="alert">
          {ger.msg}
          {gerar && !ger.msg.startsWith("Importação") && (
            <button type="button" className="mmacao" onClick={() => void gerarDoTexto()}>
              Tentar de novo
            </button>
          )}
          <button type="button" className="mbtn" aria-label="Fechar o aviso" onClick={() => setGer({ state: "idle", msg: "" })}>
            <X size={14} aria-hidden />
          </button>
        </div>
      )}
      {ligando && (
        <div className="mmaviso" role="status">
          Clique no tópico de destino da ligação · Esc cancela{/* texto proposto */}
        </div>
      )}
    </>
  );

  const arquivo = (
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
  );

  /* ---------- Vista Tópicos (lista editável) ---------- */
  if (vistaAtual === "topicos") {
    return (
      <div ref={painelRef} className="mmpanel" data-so-leitura={soLeitura || undefined} aria-label="Mapa mental: tópicos">
        <div ref={telaRef} className="mmcanvas mmcanvas-lista">
          <Topicos nos={nos} commit={commit} setNos={setNos} desfazer={desfazer} refazer={refazer} selecionado={sel} aoSelecionar={setSel} />
          {ilhaTitulo}
          {ilhaAcoes}
          {ilhaVista}
          {avisos}
        </div>
        {arquivo}
      </div>
    );
  }

  /* ---------- Vista Mapa ---------- */
  /** metade da largura da barra flutuante (para ela não sair da tela) */
  const meiaBarra = ((soLeitura ? 3 : 5) * 46 + 8) / 2;
  const corDe = (id: string) => rgbDo(caixas[id]?.cor);
  const temNota = (n: No) => !!(n.note || n.sourceRef);
  return (
    <div
      ref={painelRef}
      className={cn("mmpanel", pronto && "mm-anima", arrasto && "mm-arrastando")}
      tabIndex={0}
      data-sem-anel
      onKeyDown={teclado}
      data-so-leitura={soLeitura || undefined}
      role="tree"
      aria-label={`Mapa mental: ${raiz?.text ?? titulo}`}
      aria-activedescendant={sel && caixas[sel] ? `mmt-${sel}` : undefined}
    >
      <div
        ref={telaRef}
        className={cn("mmcanvas", ligando && "mm-ligando")}
        onPointerDown={noFundo}
        onScroll={(e) => {
          e.currentTarget.scrollTop = 0;
          e.currentTarget.scrollLeft = 0;
        }}
        style={{ backgroundSize: `${26 * vista.z}px ${26 * vista.z}px`, backgroundPosition: `calc(50% + ${vista.x}px) calc(50% + ${vista.y}px)` }}
      >
        <div className="mmworld" style={{ transform: `translate(${vista.x}px, ${vista.y}px) scale(${vista.z})` }}>
          <svg className="mmedges" width="1" height="1" aria-hidden>
            <defs>
              <marker id="mmseta" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0 0L10 5L0 10z" fill="var(--destaque)" />
              </marker>
            </defs>
            {nos.map((n) => {
              const c = caixas[n.id];
              const p = n.parentId ? caixas[n.parentId] : null;
              if (!c || !p) return null;
              return (
                <path
                  key={n.id}
                  className={cn("mmlinha", ocultosArrasto?.has(n.id) && "mm-fantasma")}
                  d={caminho(p, c)}
                  /* o `d` também como CSS, para a linha acompanhar a transição do tópico (onde houver suporte) */
                  style={{ d: `path("${caminho(p, c)}")` } as React.CSSProperties}
                  stroke={`rgb(${rgbDo(c.cor)})`}
                  strokeWidth={espessura(c.nivel)}
                  fill="none"
                  strokeLinecap="round"
                />
              );
            })}
            {nos.flatMap((n) =>
              (n.ligacoes ?? []).map((l) => {
                const a = caixas[n.id],
                  b = caixas[l];
                if (!a || !b) return null;
                return <path key={`${n.id}>${l}`} className="mmligacao" d={caminhoLigacao(a, b)} fill="none" markerEnd="url(#mmseta)" />;
              }),
            )}
          </svg>

          {nos.map((n) => {
            const c = caixas[n.id];
            if (!c) return null;
            const rgb = rgbDo(c.cor),
              qtos = filhos(nos, n.id).length,
              on = sel === n.id,
              editando = ed?.id === n.id,
              ehRaiz = c.nivel === 0;
            return (
              <div
                key={n.id}
                id={`mmt-${n.id}`}
                data-mmid={n.id}
                role="treeitem"
                aria-level={c.nivel + 1}
                aria-selected={on}
                aria-expanded={qtos ? !n.collapsed : undefined}
                className={cn("mmt", `mmt-n${Math.min(c.nivel, 2)}`, c.lado === -1 && "mmt-esq", on && "mmsel", n.img && "mmt-img", ocultosArrasto?.has(n.id) && "mm-fantasma", arrasto?.alvo?.tipo === "dentro" && arrasto.alvo.id === n.id && "mm-alvo")}
                style={{ transform: `translate(${c.x}px, ${c.y}px)`, ["--ramo" as string]: rgb }}
                onPointerDown={noTopico(n.id)}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  editar(n.id);
                }}
              >
                {n.img && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={n.img} alt="" className="mmt-foto" draggable={false} onError={(e) => ((e.target as HTMLImageElement).style.display = "none")} />
                )}
                <span className="mmt-linha">
                  {n.emoji && <span className="mmt-emoji">{n.emoji}</span>}
                  {editando ? (
                    <span className="mmt-campo">
                      <span className="mmt-medida" aria-hidden>
                        {(ed.value || "Novo tópico") + "​"}
                      </span>
                      <textarea
                        autoFocus
                        value={ed.value}
                        placeholder="Novo tópico"
                        className="mmedit"
                        rows={1}
                        data-sem-anel
                        aria-label="Texto do tópico"
                        onFocus={(e) => {
                          /* editar põe o cursor no fim do texto (digitar com o tópico selecionado já trocou o texto) */
                          const t = e.target;
                          t.setSelectionRange(t.value.length, t.value.length);
                        }}
                        onChange={(e) => setEd((x) => x && { ...x, value: e.target.value })}
                        onKeyDown={(e) => {
                          e.stopPropagation();
                          if (travessaoNoCampo(e, (v) => setEd((x) => x && { ...x, value: v }))) return;
                          if (e.key === "Enter" && e.shiftKey) return;
                          if (e.key === "Enter") return void (e.preventDefault(), confirmar());
                          if (e.key === "Tab") {
                            e.preventDefault();
                            const id = n.id;
                            return confirmar((l) => criarFilho(id, l));
                          }
                          if (e.key === "Escape") return void (e.preventDefault(), cancelarEdicao());
                        }}
                        onBlur={() => edRef.current?.id === n.id && confirmar()}
                        onPointerDown={(e) => e.stopPropagation()}
                      />
                    </span>
                  ) : (
                    <span className={cn("mmt-texto", !n.text && "mmt-vazio")}>{n.text || "Novo tópico"}</span>
                  )}
                  {(temNota(n) || n.link || n.video) && !editando && (
                    <span className="mmbadges" onPointerDown={(e) => e.stopPropagation()}>
                      {temNota(n) && (
                        <button type="button" className="mmbadge" title="Nota (Alt+Shift+N)" aria-label="Abrir a nota" onClick={(e) => (e.stopPropagation(), setSel(n.id), setBalaoNota(n.id))}>
                          <StickyNote size={13} aria-hidden />
                        </button>
                      )}
                      {n.video && (
                        <a className="mmbadge" title="Abrir vídeo em nova aba" aria-label="Abrir vídeo em nova aba" href={n.video} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
                          <IconeVideo />
                        </a>
                      )}
                      {n.link && (
                        <a className="mmbadge" title={`${n.link} — abre em nova aba`} aria-label={`${n.link} — abre em nova aba`} href={n.link} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
                          <Link2 size={13} aria-hidden />
                        </a>
                      )}
                    </span>
                  )}
                </span>
                {qtos > 0 && !ehRaiz && (
                  <button
                    type="button"
                    className="mmcirc"
                    data-recolhido={n.collapsed || undefined}
                    title={n.collapsed ? "Expandir ramo" : "Recolher ramo"}
                    aria-label={n.collapsed ? `Expandir ramo (${qtos})` : "Recolher ramo"}
                    onPointerDown={(e) => e.stopPropagation()}
                    onDoubleClick={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      recolher(n.id);
                    }}
                  >
                    {n.collapsed ? qtos : null}
                  </button>
                )}
                {on && !editando && !arrasto && (
                  <button
                    type="button"
                    className="mmmais"
                    title="Subtópico (Tab)"
                    aria-label="Criar subtópico"
                    onPointerDown={(e) => e.stopPropagation()}
                    onDoubleClick={(e) => e.stopPropagation()}
                    onClick={(e) => (e.stopPropagation(), criarFilho(n.id))}
                  >
                    <Plus size={16} strokeWidth={2.2} aria-hidden />
                  </button>
                )}
              </div>
            );
          })}

          {/* onde o tópico arrastado vai cair */}
          {arrasto?.alvo &&
            (() => {
              const c = caixas[arrasto.alvo.id];
              if (!c) return null;
              if (arrasto.alvo.tipo === "dentro") {
                const ehRaiz = c.nivel === 0;
                const x = ehRaiz ? (arrasto.alvo.lado === -1 ? c.x - 46 : c.x + c.w + 10) : c.lado === 1 ? c.x + c.w + 10 : c.x - 46;
                return (
                  <span className="mmcai mmcai-filho" style={{ transform: `translate(${x}px, ${c.y + c.h / 2 - 9}px)` }} aria-hidden>
                    <i />
                  </span>
                );
              }
              return <span className="mmcai mmcai-irmao" style={{ transform: `translate(${c.x}px, ${arrasto.alvo.tipo === "antes" ? c.y - 7 : c.y + c.h + 4}px)`, width: c.w }} aria-hidden />;
            })()}
        </div>

        {/* o tópico arrastado, sob o ponteiro */}
        {arrasto && (
          <div className="mmfantasma" style={{ left: arrasto.sx, top: arrasto.sy, ["--ramo" as string]: corDe(arrasto.id) }} aria-hidden>
            {no(arrasto.id)?.text}
          </div>
        )}

        {soRaiz && !semDica && ger.state !== "loading" && pronto && (
          <div className="mmdica">
            <p>
              <kbd className="kbd-casa">Tab</kbd> cria um subtópico · <kbd className="kbd-casa">Enter</kbd> cria um irmão {/* texto do MindMeister (S20), traduzido */}
            </p>
            {!soLeitura && (
              <div className="mmdica-botoes">
                {gerar && (
                  <button type="button" className="mmacao mmacao-forte" onClick={() => void gerarDoTexto()}>
                    <Wand2 size={15} aria-hidden /> Gerar do texto do estudo
                  </button>
                )}
                {gerar && seloGerar}
                <button
                  type="button"
                  className="mmacao"
                  onClick={() => {
                    setSemDica(true);
                    if (raiz) criarFilho(raiz.id);
                  }}
                >
                  Começar do zero {/* texto proposto (especificação §7, item 9) */}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Barra flutuante do tópico selecionado */}
        {caixaSel && atual && !ed && !arrasto && !ligando && (
          <div
            className="mmhud mmbarra"
            style={{
              left: Math.max(8 + meiaBarra, Math.min(tela.w - 8 - meiaBarra, caixaSel.x + caixaSel.w / 2)),
              top: caixaSel.y > 120 ? caixaSel.y - 12 : caixaSel.y + caixaSel.h + 12,
              transform: caixaSel.y > 120 ? "translate(-50%, -100%)" : "translate(-50%, 0)",
            }}
            onPointerDown={(e) => e.stopPropagation()}
            role="toolbar"
            aria-label="Tópico"
          >
            {soLeitura ? (
              <>
                <button type="button" className="mmib" title="Editar o texto" aria-label="Editar o texto" onClick={() => editar(atual.id)}>
                  <Pencil size={18} aria-hidden />
                </button>
                {temNota(atual) && (
                  <button type="button" className="mmib" title="Nota" aria-label="Abrir a nota" onClick={() => setBalaoNota(atual.id)}>
                    <StickyNote size={18} aria-hidden />
                  </button>
                )}
                {atual.id !== raiz?.id && (
                  <button type="button" className="mmib mmib-perigo" title="Apagar o tópico" aria-label="Apagar o tópico e os subtópicos" onClick={() => excluir(atual.id)}>
                    <Trash2 size={18} aria-hidden />
                  </button>
                )}
              </>
            ) : (
              <>
                <Popover>
                  <PopoverTrigger className="mmib" title="Estilo: cor do ramo" aria-label="Estilo: cor do ramo" disabled={atual.id === raiz?.id}>
                    <Brush size={18} aria-hidden />
                  </PopoverTrigger>
                  <PopoverContent sideOffset={10} className={cn(vidroMenu, "w-auto p-3")} onCloseAutoFocus={(e) => (e.preventDefault(), focar())}>
                    <p className="t-rotulo mb-2">Cor do ramo{/* texto proposto */}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {CORES_RAMO.map((t) => (
                        <button
                          key={t}
                          type="button"
                          className="mmcor"
                          style={{ background: `rgb(${rgbDo(t)})` }}
                          aria-label={`Cor do ramo: ${NOME_COR[t]}`}
                          title={NOME_COR[t]}
                          aria-pressed={caixas[atual.id]?.cor === t}
                          onClick={() => pintarRamo(atual.id, t)}
                        />
                      ))}
                    </div>
                    <button type="button" className="mmacao mt-2.5 w-full" onClick={() => pintarRamo(atual.id, null)}>
                      Cor do tema {/* texto proposto ("Reset theme", S5) */}
                    </button>
                  </PopoverContent>
                </Popover>
                <Popover>
                  <PopoverTrigger className="mmib" title="Ícone" aria-label="Ícone do tópico">
                    {atual.emoji ? <span className="text-[17px] leading-none">{atual.emoji}</span> : <Smile size={18} aria-hidden />}
                  </PopoverTrigger>
                  <PopoverContent sideOffset={10} className={cn(vidroMenu, "w-auto p-2.5")} onCloseAutoFocus={(e) => (e.preventDefault(), focar())}>
                    <div className="grid grid-cols-5 gap-1">
                      {EMOJIS.map((m) => (
                        <button key={m} type="button" className="mmemoji" aria-label={`Ícone ${m}`} aria-pressed={atual.emoji === m} onClick={() => mexer(atual.id, { emoji: atual.emoji === m ? null : m })}>
                          {m}
                        </button>
                      ))}
                    </div>
                    {atual.emoji && (
                      <button type="button" className="mmacao mt-2 w-full" onClick={() => mexer(atual.id, { emoji: null })}>
                        Sem ícone {/* texto proposto */}
                      </button>
                    )}
                  </PopoverContent>
                </Popover>
                <button type="button" className={cn("mmib", temNota(atual) && "on")} title="Nota (Alt+Shift+N)" aria-label="Nota do tópico" onClick={() => setBalaoNota(atual.id)}>
                  <StickyNote size={18} aria-hidden />
                </button>
                <button type="button" className={cn("mmib", atual.ligacoes?.length && "on")} title="Ligação com outro tópico" aria-label="Ligar a outro tópico" onClick={() => setLigando(atual.id)}>
                  <Spline size={18} aria-hidden />
                </button>
                <DropdownMenu>
                  <DropdownMenuTrigger className="mmib" title="Mais" aria-label="Mais ações do tópico">
                    <MoreHorizontal size={18} aria-hidden />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" sideOffset={10} className={vidroMenu} onCloseAutoFocus={(e) => (e.preventDefault(), focar())}>
                    <DropdownMenuItem className={itemMenu} onSelect={() => editar(atual.id)}>
                      Editar o texto <span className="ml-auto text-muted-foreground">F2</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem className={itemMenu} onSelect={() => setBalaoMidia({ id: atual.id, kind: "link" })}>
                      <Link2 size={16} aria-hidden /> Link
                    </DropdownMenuItem>
                    <DropdownMenuItem className={itemMenu} onSelect={() => setBalaoMidia({ id: atual.id, kind: "image" })}>
                      <IconeImagem /> Imagem
                    </DropdownMenuItem>
                    <DropdownMenuItem className={itemMenu} onSelect={() => setBalaoMidia({ id: atual.id, kind: "video" })}>
                      <IconeVideo /> Vídeo
                    </DropdownMenuItem>
                    {filhos(nos, atual.id).length > 0 && atual.id !== raiz?.id && (
                      <DropdownMenuItem className={itemMenu} onSelect={() => recolher(atual.id)}>
                        {atual.collapsed ? "Expandir ramo" : "Recolher ramo"}
                      </DropdownMenuItem>
                    )}
                    {!!atual.ligacoes?.length && (
                      <DropdownMenuItem className={itemMenu} onSelect={() => mexer(atual.id, { ligacoes: [] })}>
                        Remover ligações ({atual.ligacoes.length}){/* texto proposto */}
                      </DropdownMenuItem>
                    )}
                    {atual.id !== raiz?.id && (
                      <>
                        <DropdownMenuSeparator className="mx-1 bg-linha-sutil" />
                        <DropdownMenuItem className={itemMenu} variant="destructive" onSelect={() => excluir(atual.id)}>
                          <Trash2 size={16} aria-hidden /> Apagar o tópico <span className="ml-auto opacity-70">Del</span>
                        </DropdownMenuItem>
                      </>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            )}
          </div>
        )}

        {balaoMidia &&
          (() => {
            const pos = posBalao(balaoMidia.id);
            if (!pos) return null;
            return (
              <BalaoMidia
                key={`${balaoMidia.id}-${balaoMidia.kind}`}
                pos={pos}
                tipo={balaoMidia.kind}
                rotulos={{ link: "Link do tópico", image: "Imagem do tópico", video: "Vídeo do tópico" }}
                valor={(() => {
                  const n = no(balaoMidia.id);
                  return (balaoMidia.kind === "link" ? n?.link : balaoMidia.kind === "image" ? n?.img : n?.video) || "";
                })()}
                aoAplicar={(v) => {
                  const { id, kind } = balaoMidia;
                  commit(nosRef.current.map((n) => (n.id !== id ? n : kind === "link" ? { ...n, link: v } : kind === "image" ? { ...n, img: v } : { ...n, video: v })));
                  setBalaoMidia(null);
                  focar();
                }}
                aoFechar={() => (setBalaoMidia(null), focar())}
                aoAviso={setAviso}
              />
            );
          })()}
        {balaoNota &&
          (() => {
            const pos = posBalao(balaoNota);
            const n = no(balaoNota);
            if (!pos || !n) return null;
            return (
              <BalaoNota
                key={balaoNota}
                pos={pos}
                html={n.note || ""}
                origem={n.sourceRef}
                soLeitura={soLeitura}
                salvarRef={salvarNotaRef}
                aoSalvar={(h) => {
                  const id = balaoNota;
                  if (h !== null && h !== (no(id)?.note || "")) commit(nosRef.current.map((x) => (x.id === id ? { ...x, note: h || null } : x)));
                  setBalaoNota(null);
                  salvarNotaRef.current = null;
                  focar();
                }}
              />
            );
          })()}

        {ilhaTitulo}
        {ilhaAcoes}
        {ilhaVista}
        {avisos}
      </div>
      {arquivo}
    </div>
  );
}

export function Girando() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" className="block flex-none" aria-hidden>
      <circle cx="12" cy="12" r="9" fill="none" stroke="var(--doc-linha)" strokeWidth="3.4" />
      <path d="M12 3a9 9 0 0 1 9 9" fill="none" stroke="var(--destaque)" strokeWidth="3.4" strokeLinecap="round">
        <animateTransform attributeName="transform" type="rotate" from="0 12 12" to="360 12 12" dur="0.8s" repeatCount="indefinite" />
      </path>
    </svg>
  );
}
