"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertTriangle,
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowLeft,
  Bold,
  ChevronDown,
  ChevronUp,
  Download,
  Eraser,
  Eye,
  FileCode2,
  FileText,
  Focus,
  LayoutGrid,
  ImageIcon,
  Italic,
  List,
  ListOrdered,
  Maximize2,
  MessagesSquare,
  MessageCircle,
  Minimize2,
  Minus,
  MoreHorizontal,
  Network,
  PencilLine,
  Plus,
  Redo2,
  Save,
  Search,
  SeparatorHorizontal,
  Settings2,
  Sparkles,
  Strikethrough,
  Superscript,
  Table,
  Type,
  Underline,
  Undo2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { IconeVivo } from "@/components/casa";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectSeparator, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { PONTES } from "../../_casca/rotas";
import { idNoForum, porId } from "../_dados/biblioteca";
import { guardarEstudo, importadoPorId, novoId } from "../_dados/importados";
import { ABA, assinar, esquecer, gravarAgora, guardar, ler, marcarConflito, marcarPendente, registroDe, type Registro } from "../_dados/guardado";
import { chaveDaPosicao, chaveDoEstudo, type EstudoSalvo, type PosicaoLeitura } from "../_dados/estudos";
import { chaveDaLinha, chaveDoMapa, metaDe } from "../_dados/mapas";
import { SeloSalvo } from "./SeloSalvo";
import { btn, itemMenu, vidroMenu } from "./ui";
import {
  aplicarEstudio,
  blocoDoAlvo,
  EstudioImagem,
  HTML_DIVISOR,
  HTML_IMAGEM_VAZIA,
  HTML_VIDEO_VAZIO,
  htmlTabela,
  htmlVideoCheio,
  imagemDoColar,
  lerImagem,
  lerVideo,
  MenuBloco,
  PainelVideo,
  posicaoAoLado,
  preencherVideo,
  tocarVideo,
  type Bloco,
  type Estudio,
} from "./editor/blocos";
import { htmlRespostaIA, respostaMockIA } from "./editor/ia";
import { htmlChamada, irPara as irParaNota, novoIdRodape, sincronizarRodape } from "./editor/rodape";
import { ancorar, ancorasDe, BarraSelecao, desancorar, IconeTraco, MargemNotas, notasDaMargem, novoIdNota, PopoverNota, TOM_DA_COR, type EdicaoNota, type EstadoBolha, type Notas } from "./editor/notas";
import { ALTURA_BARRA_TOQUE, BarraToque, BotaoSheet, GrupoToque, LinhaSheet, seguirTeclado, SheetToque, useCelularComToque } from "./editor/toque";
import { FerramentaDoEstudo } from "./mapa/Ferramenta";
import { MeusMapas } from "./mapa/MeusMapas";
import type { VistaEstudo } from "./mapa/pecas";

/* Editor do Charlie (proposta T-011). Funções do editor atual, todas mantidas:
   documento editável, abas de documentos, sumário, busca no texto, desfazer/refazer, exportar (.html e
   PDF), salvar, tela cheia, temas, serifa/sem serifa, zoom, métricas (palavras, páginas, laudas,
   caracteres), status de sincronização, tempo de leitura, rail de ferramentas (Editar, Modo leitura,
   Deep focus, Mapa mental, Expansão I.A), estilos editoriais (H1–H3, C1–C3, citação, Boxe, Faixa,
   Aparte, Epígrafe), marca-texto, alinhamentos, listas, divisor, vídeo, imagem, tabela, notas de margem.
   As barras seguem o desenho do original (T-025, 04b): a barra do app (título, histórico, exportar, salvar, tela cheia,
   temas), a de composição (família, H1–H3, C1–C3, destaques de bloco, caractere, alinhamentos, listas, inserções) e as
   abas numa linha própria; nossos: a fonte, os ícones e as cores. O modo leitura tem saída clara (Esc e "Voltar a editar"). */

export type Modo = "editar" | "leitura" | "foco";
type Painel = "ia" | "mapa" | null;
type Tema = "papel" | "sepia" | "escuro";
type Familia = "serifa" | "sem-serifa";
/** `nova`: texto criado aqui ("Novo texto"); o título sai do primeiro título ou da primeira linha. */
type Aba = { id: string; titulo: string; html: string; notas: Notas; nova?: boolean };

/* Métricas de produção (lote G, item 6): o padrão do zip, ajustável ("O mercado não tem padrão único de lauda —
   defina o seu."). A escolha fica no navegador. */
type AjustesMetricas = { charsPorLauda: number; palavrasPorPagina: number };
const METRICAS_PADRAO: AjustesMetricas = { charsPorLauda: 1400, palavrasPorPagina: 340 };
const CHAVE_METRICAS = "charlie.metricas";
const ZOOM = [0.85, 0.92, 1, 1.08, 1.16, 1.25, 1.4];

/* Auto-save (lote G, item 9): cada estudo guarda o seu texto e as suas notas em `estudo:<id>`; a posição de
   leitura em `pos:estudo:<id>` (o `readPos` do zip); as abas abertas e o último painel, no editor. */
type AbasSalvas = { ids: string[]; ativa: string };
const CHAVE_ABAS = "editor:abas";
const CHAVE_PAINEL = "editor:painel";
/** Abas lembradas: as mais recentes (decisão nossa; o zip não tinha abas). */
const MAX_ABAS = 6;
const ESPERA_SALVAR = 800;

const CLASSES_BLOCO = ["c1", "c3", "boxe", "faixa", "aparte", "epi"];
/** Ctrl+Alt+1–6 (o original): títulos H1–H3 e corpo C1–C3, pela tecla física. */
const ATALHO_ESTILO: Record<string, string> = { Digit1: "h1", Digit2: "h2", Digit3: "h3", Digit4: "c1", Digit5: "p", Digit6: "c3" };
/** Destaques de bloco do original (os ícones de traço dele, no nosso traço). */
const EDITORIAIS: { id: string; rotulo: string; d: string[] }[] = [
  { id: "boxe", rotulo: "Boxe — trecho em card destacado", d: ["M5 5h14a1.5 1.5 0 0 1 1.5 1.5v11A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5v-11A1.5 1.5 0 0 1 5 5Z", "M7.5 10h9", "M7.5 14h6"] },
  { id: "faixa", rotulo: "Faixa — destaque com fundo e filete", d: ["M5 8v8", "M9 9h11", "M9 12.5h11", "M9 16h7"] },
  { id: "aparte", rotulo: "Aparte — nota menor entre fios", d: ["M4 5.5h16", "M4 18.5h16", "M6.5 10h11", "M6.5 13.5h8"] },
  { id: "epi", rotulo: "Epígrafe — centrado, itálico, em serifa", d: ["M7 8h10", "M5.5 12h13", "M8.5 17h7"] },
];
const ICONE_DIVISOR = ["M3 12h4", "M10 12h4", "M17 12h4", "M12 5v2", "M12 17v2"];
/** Os três temas do documento, com os nomes do original. */
const TEMAS: { id: Tema; nome: string; fundo: string; tinta: string }[] = [
  { id: "papel", nome: "Claro", fundo: "#fffdf9", tinta: "#1f1828" },
  { id: "sepia", nome: "Sépia", fundo: "#f3e9d6", tinta: "#33271a" },
  { id: "escuro", nome: "Escuro", fundo: "#17131c", tinta: "#f2eee7" },
];
/** O botão das barras do original: 32 px, raio 8, 13 px. */
const btnBarra =
  "pressionar alvo inline-flex h-8 min-w-8 shrink-0 items-center justify-center rounded-[8px] px-0 text-[13px] whitespace-nowrap text-ink-body transition-colors hover:bg-item-hover hover:text-foreground disabled:pointer-events-none disabled:opacity-40 data-[state=open]:bg-item-ativo data-[state=open]:text-foreground";

const FERRAMENTAS = [
  { id: "editar", nome: "Editar", icone: PencilLine },
  { id: "leitura", nome: "Modo leitura", icone: Eye },
  { id: "foco", nome: "Deep focus — só o texto (Esc sai)", curto: "Deep focus", icone: Focus },
  { id: "mapa", nome: "Mapa mental — o texto em árvore", curto: "Mapa mental", icone: Network },
  { id: "ia", nome: "Expansão I.A", icone: Sparkles },
] as const;

function abaDe(id: string): Aba | null {
  const c = porId(id);
  /* conflito sem escolha: a versão desta aba, guardada à parte, é a que abre */
  const s = ler<EstudoSalvo>(`conflito:${id}`) ?? ler<EstudoSalvo>(chaveDoEstudo(id));
  if (!c && s?.nova) return { id, titulo: s.titulo || "Sem título", html: s.html, notas: s.notas ?? {}, nova: true };
  if (!c || c.tipo === "video") return null;
  if (s) return { id: c.id, titulo: s.titulo || c.titulo, html: s.html, notas: s.notas ?? {}, nova: s.nova };
  return { id: c.id, titulo: c.titulo, html: c.conteudo, notas: notasDaMargem(c.margem) };
}
/** Passou do limite: sai a mais antiga (a da esquerda), nunca a que se está abrindo. */
function limitarAbas(l: Aba[], manter: string) {
  let r = l;
  while (r.length > MAX_ABAS) {
    const i = r.findIndex((a) => a.id !== manter);
    r = [...r.slice(0, i), ...r.slice(i + 1)];
  }
  return r;
}
const abaNova = (): Aba => ({ id: novoId("txt"), titulo: "Sem título", html: "", notas: {}, nova: true });

export function Editor({
  idInicial,
  novo,
  modoInicial,
  painelInicial,
  vistaInicial = "mapa",
  iaComErro,
}: {
  idInicial: string | null;
  novo: boolean;
  modoInicial: Modo;
  painelInicial: Painel;
  /** No painel "Mapa": o mapa mental ou a linha do tempo (lote G, item 7). */
  vistaInicial?: VistaEstudo;
  iaComErro: boolean;
}) {
  const router = useRouter();
  const docRef = useRef<HTMLDivElement>(null);
  const raizRef = useRef<HTMLDivElement>(null);
  const buscaRef = useRef<HTMLInputElement>(null);
  const selecaoRef = useRef<Range | null>(null);

  /* Vídeo da biblioteca abre no caderno de vídeo. */
  const doItem = idInicial ? porId(idInicial) : null;
  useEffect(() => {
    if (doItem?.tipo === "video") router.replace(`/proposta/charlie/videos/${doItem.id}`);
  }, [doItem, router]);

  /* Abas: as que estavam abertas da última vez (o editor monta depois da carga do armazenamento, ver EditorDaUrl). */
  const [inicio] = useState(() => {
    const salvas = ler<AbasSalvas>(CHAVE_ABAS);
    const lembradas = (salvas?.ids ?? []).map(abaDe).filter((a): a is Aba => !!a);
    if (novo) {
      const n = abaNova();
      return { abas: limitarAbas([...lembradas, n], n.id), ativa: n.id };
    }
    if (!idInicial && lembradas.length) return { abas: lembradas, ativa: lembradas.some((a) => a.id === salvas?.ativa) ? salvas!.ativa : lembradas[0].id };
    const primeira = abaDe(idInicial ?? "c01") ?? abaDe("c01")!;
    if (lembradas.length) {
      const l = lembradas.some((a) => a.id === primeira.id) ? lembradas : [...lembradas, primeira];
      return { abas: limitarAbas(l, primeira.id), ativa: primeira.id };
    }
    const segunda = abaDe(primeira.id === "c08" ? "c01" : "c08");
    return { abas: segunda ? [primeira, segunda] : [primeira], ativa: primeira.id };
  });
  const [abas, setAbas] = useState<Aba[]>(inicio.abas);
  const [ativa, setAtiva] = useState(inicio.ativa);
  const aba = abas.find((a) => a.id === ativa) ?? abas[0];
  /* "Ver PDF original" (o zip): estudo convertido de um PDF guarda o original (lote G, item 4). */
  const pdfOriginal = porId(aba.id)?.pdfUrl ?? null;

  const [modo, setModo] = useState<Modo>(modoInicial);
  /* O último painel aberto volta quando a URL não diz nenhum (volta onde parou). */
  const painelSalvo = painelInicial || modoInicial === "foco" ? null : ler<{ painel: Painel; vista: VistaEstudo }>(CHAVE_PAINEL);
  const [painel, setPainel] = useState<Painel>(painelInicial ?? painelSalvo?.painel ?? null);
  const [vistaMapa, setVistaMapa] = useState<VistaEstudo>(painelSalvo?.painel === "mapa" ? painelSalvo.vista : vistaInicial);
  /* O mapa mental mora no editor (T-025, tarefa 7: saiu do menu do Charlie). O painel abre o mapa deste texto; "Meus
     mapas" (pastas, modelos e os outros mapas) abre no mesmo painel, e o mapa escolhido lá também. */
  const [mapaAberto, setMapaAberto] = useState<string | null>(null);
  const [meusMapas, setMeusMapas] = useState(false);
  useEffect(() => {
    setMapaAberto(null);
    setMeusMapas(false);
  }, [painel, ativa]);
  const [tema, setTema] = useState<Tema>("papel");
  const [familia, setFamilia] = useState<Familia>("serifa");
  const [zoom, setZoom] = useState(2);
  const [metricas, setMetricas] = useState({ palavras: 0, chars: 0 });
  const [ajustes, setAjustes] = useState<AjustesMetricas>(METRICAS_PADRAO);
  useEffect(() => {
    try {
      const g = JSON.parse(localStorage.getItem(CHAVE_METRICAS) ?? "null");
      if (g && g.charsPorLauda > 0 && g.palavrasPorPagina > 0) setAjustes({ charsPorLauda: +g.charsPorLauda, palavrasPorPagina: +g.palavrasPorPagina });
    } catch {}
  }, []);
  const mudarAjustes = (p: Partial<AjustesMetricas>) =>
    setAjustes((a) => {
      const n = { ...a, ...p };
      try {
        localStorage.setItem(CHAVE_METRICAS, JSON.stringify(n));
      } catch {}
      return n;
    });
  const [sumario, setSumario] = useState<{ nivel: number; texto: string; i: number }[]>([]);
  const [estilo, setEstilo] = useState("p");
  /* o estado do caractere e do parágrafo na seleção, para acender os botões da barra (o "fmtState" do original) */
  const [estadoFmt, setEstadoFmt] = useState<{ b: boolean; i: boolean; u: boolean; s: boolean; ul: boolean; ol: boolean; al: string }>({ b: false, i: false, u: false, s: false, ul: false, ol: false, al: "left" });
  /* a altura das barras do alto (varia: a barra de composição quebra em telas menores e some no mapa) */
  const barraRef = useRef<HTMLDivElement>(null);
  const barraH = useRef(130);
  useEffect(() => {
    const el = barraRef.current;
    const raiz = raizRef.current;
    if (!el || !raiz || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      barraH.current = el.offsetHeight;
      raiz.style.setProperty("--barra-h", `${el.offsetHeight}px`);
    });
    ro.observe(el);
    return () => ro.disconnect();
  });
  const [busca, setBusca] = useState("");
  const [achados, setAchados] = useState<{ total: number; atual: number }>({ total: 0, atual: 0 });
  const [buscaMovel, setBuscaMovel] = useState(false);
  const [telaCheia, setTelaCheia] = useState(false);
  const [trecho, setTrecho] = useState("");
  /* Celular com toque (T-040, A1-a…A6-a; antes, o lote G item 3 forçava só leitura até 820 px e mandava "abrir no
     computador"). Agora o celular edita com as mesmas ferramentas: a composição vira a barra presa ao teclado, o rail e
     o resto moram no sheet "Aa", e o "+" abre as inserções. O computador e o tablet seguem com o desenho de sempre. */
  const toque = useCelularComToque();
  const toqueRef = useRef(toque);
  toqueRef.current = toque;
  const [sheetToque, setSheetToque] = useState<"texto" | "inserir" | null>(null);
  const editavel = modo === "editar";
  const editavelRef = useRef(editavel);
  editavelRef.current = editavel;
  /* O cursor fica à vista acima da barra e do teclado (A1-a, pesquisa §10): a cada tecla e a cada mudança do teclado,
     se o cursor saiu da parte visível, a página (ou a raiz, no foco) rola o mínimo para ele voltar. */
  const manterCursorVisivel = useCallback(() => {
    if (!toqueRef.current || !editavelRef.current) return;
    const doc = docRef.current;
    const sel = document.getSelection();
    if (!doc || !sel?.rangeCount || !sel.isCollapsed) return;
    const r = sel.getRangeAt(0);
    if (!doc.contains(r.startContainer)) return;
    let caixa = r.getBoundingClientRect();
    if (!caixa.height) {
      const el = r.startContainer.nodeType === 3 ? r.startContainer.parentElement : (r.startContainer as HTMLElement);
      if (!el) return;
      caixa = el.getBoundingClientRect();
    }
    const v = window.visualViewport;
    const topo = v?.offsetTop ?? 0;
    const altura = v?.height ?? window.innerHeight;
    const limiteBaixo = topo + altura - ALTURA_BARRA_TOQUE - 24;
    const limiteCima = topo + (modoRef.current === "foco" ? 16 : barraH.current) + 16;
    const delta = caixa.bottom > limiteBaixo ? caixa.bottom - limiteBaixo : caixa.top < limiteCima ? caixa.top - limiteCima : 0;
    if (!delta) return;
    const raiz = modoRef.current === "foco" ? raizRef.current : null;
    if (raiz) raiz.scrollBy({ top: delta, behavior: "instant" });
    else window.scrollBy({ top: delta, behavior: "instant" });
  }, []);
  useEffect(() => {
    const raiz = raizRef.current;
    if (!toque || !raiz) return;
    const fora = seguirTeclado(raiz, () => requestAnimationFrame(manterCursorVisivel));
    const aoSelecionar = () => requestAnimationFrame(manterCursorVisivel);
    document.addEventListener("selectionchange", aoSelecionar);
    return () => {
      fora();
      document.removeEventListener("selectionchange", aoSelecionar);
    };
  }, [toque, manterCursorVisivel]);
  /* Abrir um sheet fecha o teclado (o texto perde o foco; a seleção fica guardada em selecaoRef); a ação escolhida
     devolve o cursor pelo restaurar(). */
  const abrirSheet = (qual: "texto" | "inserir") => {
    if (sheetToque === qual) return setSheetToque(null);
    (document.activeElement as HTMLElement | null)?.blur?.();
    setSheetToque(qual);
  };
  const noSheet = (f: () => void) => () => {
    setSheetToque(null);
    f();
  };

  /* Área do documento: referência dos popovers e barras que flutuam sobre a folha (comentário, anotação…). */
  const areaRef = useRef<HTMLDivElement>(null);
  const [versao, setVersao] = useState(0); // texto, aba, zoom ou fonte mudaram: a margem se reposiciona
  const [barraSel, setBarraSel] = useState<EstadoBolha | null>(null);
  /** As marcas que a bolha acabou de pintar: a seleção sai (a cor aparece) e a bolha fica, para trocar a cor, apagar,
      comentar ou anotar o mesmo trecho; o próximo clique fora dela, ou uma tecla, a solta. */
  const marcasRef = useRef<HTMLElement[]>([]);
  const bolhaFixa = useRef(false);
  const [edNota, setEdNota] = useState<EdicaoNota | null>(null);
  const faixaNova = useRef<Range | null>(null);
  const notas = aba.notas;
  const setNotas = (f: (n: Notas) => Notas) => setAbas((l) => l.map((a) => (a.id === ativa ? { ...a, notas: f(a.notas) } : a)));

  /* ---------- URL: modo e painel ficam no endereço (dá para mandar o link) ---------- */
  useEffect(() => {
    const u = new URL(window.location.href);
    if (modo === "editar") u.searchParams.delete("modo");
    else u.searchParams.set("modo", modo);
    if (painel) u.searchParams.set("painel", painel);
    else u.searchParams.delete("painel");
    if (painel === "mapa" && vistaMapa !== "mapa") u.searchParams.set("vista", vistaMapa);
    else u.searchParams.delete("vista");
    window.history.replaceState(null, "", u.pathname + (u.search ? u.search : ""));
  }, [modo, painel, vistaMapa]);

  /* ---------- Documento ---------- */
  const medir = useCallback(() => {
    const el = docRef.current;
    if (!el) return;
    const texto = el.innerText.replace(/\s+/g, " ").trim();
    setMetricas({ palavras: texto ? texto.split(" ").length : 0, chars: texto.length });
    setSumario(
      [...el.querySelectorAll("h1, h2, h3")].map((h, i) => ({ nivel: Number(h.tagName[1]), texto: (h.textContent ?? "").trim(), i })).filter((h) => h.texto),
    );
    setVersao((v) => v + 1);
  }, []);

  /* ---------- Auto-save (lote G, item 9): o texto e as notas de cada estudo, com a versão-base do zip ---------- */
  const abasRef = useRef(abas);
  abasRef.current = abas;
  const ativaRef = useRef(ativa);
  ativaRef.current = ativa;
  const modoRef = useRef(modo);
  modoRef.current = modo;
  /** a versão-base de cada estudo (a `baseVersion` do zip): gravar por cima de outra mais nova é conflito */
  const bases = useRef<Record<string, number>>({});
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const salvando = useRef(new Set<string>());
  const notasVistas = useRef<Record<string, Notas>>({});
  const [conflitos, setConflitos] = useState<Record<string, Registro<EstudoSalvo>>>(() => {
    /* conflito que ficou aberto (a página fechou antes da escolha): a versão daqui continua guardada e o aviso volta */
    const c: Record<string, Registro<EstudoSalvo>> = {};
    for (const a of inicio.abas) {
      const r = registroDe<EstudoSalvo>(chaveDoEstudo(a.id));
      if (ler(`conflito:${a.id}`) && r) c[a.id] = r;
    }
    return c;
  });
  const conflitosRef = useRef(conflitos);
  conflitosRef.current = conflitos;
  /** a lista da Biblioteca de onde veio o "Novo texto" (`?lista=`) */
  const listaDoNovo = useRef<string | null>(null);
  useEffect(() => {
    listaDoNovo.current = new URLSearchParams(window.location.search).get("lista");
  }, []);
  for (const a of abas) {
    if (!(a.id in bases.current)) bases.current[a.id] = registroDe(chaveDoEstudo(a.id))?.rev ?? 0;
  }
  const htmlDe = (id: string) => (id === ativaRef.current && docRef.current ? docRef.current.innerHTML : (abasRef.current.find((a) => a.id === id)?.html ?? ""));
  const vazio = (html: string) => !html.replace(/<(?!img|iframe|video)[^>]*>|&nbsp;|\s/g, "");

  /** Texto novo com conteúdo vira estudo da Biblioteca (em "Sem coleção" ou na lista de onde veio) e a URL passa a
      apontar para ele: recarregar reabre o mesmo texto, não um em branco. */
  const registrarNovo = (a: Aba, html: string) => {
    const ja = importadoPorId(a.id);
    guardarEstudo({
      ...(ja ?? { id: a.id, descricao: null, grupo: listaDoNovo.current, progresso: 0, capa: null, publicavel: false, tipo: "texto" as const, margem: [] }),
      titulo: a.titulo,
      conteudo: html,
      notas: Object.keys(a.notas).length,
    });
    if (a.id !== ativaRef.current) return;
    const u = new URL(window.location.href);
    if (u.searchParams.get("id") === a.id) return;
    u.searchParams.delete("novo");
    u.searchParams.delete("lista");
    u.searchParams.set("id", a.id);
    window.history.replaceState(null, "", u.pathname + u.search);
  };

  const salvarEstudo = async (id: string): Promise<"ok" | "conflito" | "nada" | "erro"> => {
    clearTimeout(timers.current[id]);
    delete timers.current[id];
    if (conflitosRef.current[id]) return "conflito";
    const a = abasRef.current.find((x) => x.id === id);
    if (!a) return "nada";
    const html = htmlDe(id);
    if (a.nova && vazio(html) && !registroDe(chaveDoEstudo(id))) return "nada";
    const valor: EstudoSalvo = { html, notas: a.notas, ...(a.nova ? { titulo: a.titulo, nova: true, grupo: listaDoNovo.current } : {}) };
    salvando.current.add(id);
    const r = await gravarAgora(chaveDoEstudo(id), valor, { base: bases.current[id] ?? 0 });
    salvando.current.delete(id);
    if (r.ok) {
      bases.current[id] = r.rev;
      if (a.nova) registrarNovo(a, html);
      return "ok";
    }
    if ("conflito" in r) {
      entrarEmConflito(id, r.conflito, valor);
      return "conflito";
    }
    return "erro";
  };
  const agendarSalvar = (id = ativaRef.current) => {
    if (conflitosRef.current[id]) return;
    const a = abasRef.current.find((x) => x.id === id);
    if (a?.nova && vazio(htmlDe(id)) && !registroDe(chaveDoEstudo(id))) return;
    marcarPendente(chaveDoEstudo(id));
    clearTimeout(timers.current[id]);
    timers.current[id] = setTimeout(() => void salvarEstudo(id), ESPERA_SALVAR);
  };
  const salvarPendentes = () => Object.keys(timers.current).forEach((id) => void salvarEstudo(id));
  /* Sair da página ou do editor: grava o que falta */
  useEffect(() => {
    const sair = () => salvarPendentes();
    const oculta = () => document.visibilityState === "hidden" && salvarPendentes();
    window.addEventListener("pagehide", sair);
    document.addEventListener("visibilitychange", oculta);
    return () => {
      window.removeEventListener("pagehide", sair);
      document.removeEventListener("visibilitychange", oculta);
      salvarPendentes();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  /* Comentário, anotação ou cor de nota mudou: também é edição */
  useEffect(() => {
    const antes = notasVistas.current[ativa];
    notasVistas.current[ativa] = aba.notas;
    if (antes && antes !== aba.notas) agendarSalvar(ativa);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aba.notas, ativa]);

  /* ---------- Conflito entre sessões (o zip): a "outra sessão" é a outra aba deste navegador ---------- */
  function entrarEmConflito(id: string, remoto: Registro<EstudoSalvo>, meu?: EstudoSalvo) {
    clearTimeout(timers.current[id]);
    delete timers.current[id];
    const a = abasRef.current.find((x) => x.id === id);
    /* "Sua versão continua protegida neste dispositivo": guardada à parte até a escolha */
    guardar(`conflito:${id}`, meu ?? { html: htmlDe(id), notas: a?.notas ?? {} });
    setConflitos((c) => ({ ...c, [id]: remoto }));
    marcarConflito(chaveDoEstudo(id), true);
  }
  const sairDoConflito = (id: string) => {
    setConflitos((c) => {
      const { [id]: _, ...resto } = c;
      return resto;
    });
    conflitosRef.current = { ...conflitosRef.current };
    delete conflitosRef.current[id];
    esquecerConflito(id);
  };
  const esquecerConflito = (id: string) => esquecer(`conflito:${id}`);
  /** Troca o texto da aba pela versão gravada na outra aba. */
  const adotar = (id: string, r: Registro<EstudoSalvo>) => {
    clearTimeout(timers.current[id]);
    delete timers.current[id];
    bases.current[id] = r.rev;
    const notasRemotas = r.v.notas ?? {};
    notasVistas.current[id] = notasRemotas;
    setAbas((l) => l.map((a) => (a.id === id ? { ...a, html: r.v.html, notas: notasRemotas, ...(a.nova && r.v.titulo ? { titulo: r.v.titulo } : {}) } : a)));
    if (id === ativaRef.current && docRef.current) {
      docRef.current.innerHTML = r.v.html;
      ajustarEditaveis();
      medir();
    }
    marcarConflito(chaveDoEstudo(id), false);
  };
  const idsAbertos = abas.map((a) => a.id).join(" ");
  useEffect(() => {
    const fora = idsAbertos.split(" ").map((id) =>
      assinar(chaveDoEstudo(id), (remoto) => {
        if (!remoto) return;
        const r = registroDe<EstudoSalvo>(chaveDoEstudo(id));
        if (!r || r.aba === ABA || r.rev <= (bases.current[id] ?? 0)) return;
        if (conflitosRef.current[id]) return void setConflitos((c) => ({ ...c, [id]: r }));
        /* com edição por gravar, nada é sobrescrito: aviso; sem, a aba acompanha a outra */
        if (timers.current[id] || salvando.current.has(id)) entrarEmConflito(id, r);
        else adotar(id, r);
      }),
    );
    return () => fora.forEach((f) => f());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsAbertos]);
  const conflito = conflitos[ativa] ?? null;
  /* o selo olha o texto e, com o painel do mapa aberto, também o mapa e a linha do tempo */
  const chavesDoSelo = [chaveDoEstudo(ativa), ...(painel === "mapa" ? [chaveDoMapa(ativa), chaveDaLinha(ativa)] : [])];
  const baixarMinhaVersao = () => {
    const html = htmlDe(ativa);
    const t = aba.titulo || "caderno";
    const nome = `${t.replace(/[^\p{L}\p{N}\-_ ]/gu, "").trim() || "caderno"}-minha-versao.html`;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>${t}</title><body><h1>${t}</h1>${html}</body></html>`], { type: "text/html;charset=utf-8" }));
    a.download = nome;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast("Sua versão foi baixada");
  };
  const salvarComoCopia = async () => {
    const r = conflitosRef.current[ativa];
    if (!r) return;
    const html = htmlDe(ativa);
    const id = novoId("txt");
    const titulo = `${String(aba.titulo || "Sem título").slice(0, 82)} (cópia de conflito)`;
    const copia: Aba = { id, titulo, html, notas: aba.notas };
    const g = await gravarAgora(chaveDoEstudo(id), { html, notas: aba.notas, titulo } satisfies EstudoSalvo, { base: 0 });
    if (!g.ok) return void toast("Não foi possível criar a cópia agora");
    bases.current[id] = g.rev;
    const original = ativa;
    adotar(original, r);
    sairDoConflito(original);
    guardarEstudo({ id, titulo, descricao: null, grupo: porId(original)?.grupo ?? null, progresso: 0, capa: null, publicavel: false, tipo: "texto", notas: Object.keys(aba.notas).length, conteudo: html, margem: [] });
    setAbas((l) => limitarAbas([...l, copia], id));
    setAtiva(id);
    toast("Sua versão foi salva como uma cópia");
  };
  /* Adaptação: no zip, "Usar versão do servidor"; aqui o servidor é o navegador e a outra versão veio da outra aba. */
  const usarVersaoDaOutraAba = () => {
    const r = conflitosRef.current[ativa];
    if (!r) return;
    (document.activeElement as HTMLElement | null)?.blur?.();
    adotar(ativa, r);
    sairDoConflito(ativa);
    toast("Versão da outra aba carregada"); // adaptação de "Versão do servidor carregada"
  };

  /* ---------- Posição de leitura (o `readPos` do zip): a fração rolada e o bloco do topo ---------- */
  const rolador = () => (modoRef.current === "foco" ? raizRef.current : null);
  /** a linha logo abaixo das barras fixas (a barra do documento; sem o topo da casa desde a T-025, tarefa 4) */
  const linhaDeLeitura = () => (modoRef.current === "foco" ? 16 : barraH.current + 8);
  const lerPosicao = (): PosicaoLeitura | null => {
    const doc = docRef.current;
    if (!doc) return null;
    const r = rolador();
    const topo = r ? r.scrollTop : window.scrollY;
    const max = r ? r.scrollHeight - r.clientHeight : document.documentElement.scrollHeight - window.innerHeight;
    const linha = linhaDeLeitura() + (r ? r.getBoundingClientRect().top : 0);
    const filhos = [...doc.children];
    const i = filhos.findIndex((el) => el.getBoundingClientRect().bottom > linha);
    const bloco = i < 0 ? filhos.length - 1 : i;
    const desvio = bloco >= 0 ? linha - filhos[bloco].getBoundingClientRect().top : 0;
    return { pos: max > 0 ? Math.min(1, Math.max(0, topo / max)) : 0, bloco, desvio: Math.round(desvio) };
  };
  const irParaPosicao = (p: PosicaoLeitura) => {
    const doc = docRef.current;
    if (!doc) return;
    const r = rolador();
    const el = doc.children[p.bloco];
    const atual = r ? r.scrollTop : window.scrollY;
    let alvo: number;
    if (el && p.bloco >= 0) alvo = atual + el.getBoundingClientRect().top - (linhaDeLeitura() + (r ? r.getBoundingClientRect().top : 0)) + p.desvio;
    else alvo = p.pos * (r ? r.scrollHeight - r.clientHeight : document.documentElement.scrollHeight - window.innerHeight);
    if (r) r.scrollTop = Math.max(0, alvo);
    else window.scrollTo({ top: Math.max(0, alvo), behavior: "instant" });
  };
  const guardarPosicao = (id = ativaRef.current) => {
    const p = lerPosicao();
    if (!p) return;
    const antes = ler<PosicaoLeitura>(chaveDaPosicao(id));
    if (antes && antes.bloco === p.bloco && antes.desvio === p.desvio) return;
    if (!antes && p.bloco <= 0 && p.desvio <= 0) return;
    guardar(chaveDaPosicao(id), p);
  };
  const posTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const restaurando = useRef(false);
  useEffect(() => {
    const rolou = () => {
      if (restaurando.current) return;
      clearTimeout(posTimer.current);
      posTimer.current = setTimeout(() => guardarPosicao(), 500);
    };
    const r = raizRef.current;
    window.addEventListener("scroll", rolou, { passive: true });
    r?.addEventListener("scroll", rolou, { passive: true });
    return () => {
      window.removeEventListener("scroll", rolou);
      r?.removeEventListener("scroll", rolou);
      clearTimeout(posTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Troca de aba: guarda o HTML da que sai, carrega o da que entra e volta ao ponto onde se parou nela. */
  useEffect(() => {
    const el = docRef.current;
    if (!el) return;
    el.innerHTML = aba.html;
    ajustarEditaveis();
    medir();
    setBusca("");
    const p = ler<PosicaoLeitura>(chaveDaPosicao(ativa));
    restaurando.current = true;
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (p) irParaPosicao(p);
        else if (rolador()) rolador()!.scrollTop = 0;
        setTimeout(() => (restaurando.current = false), 120);
      }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ativa]);
  /* As abas abertas e o painel ficam para a próxima vez */
  useEffect(() => {
    guardar(CHAVE_ABAS, { ids: abas.map((a) => a.id), ativa } satisfies AbasSalvas);
  }, [idsAbertos, ativa]);
  useEffect(() => {
    guardar(CHAVE_PAINEL, { painel, vista: vistaMapa });
  }, [painel, vistaMapa]);

  const guardarAtual = () => {
    const html = docRef.current?.innerHTML ?? "";
    setAbas((l) => l.map((a) => (a.id === ativa ? { ...a, html } : a)));
  };
  const deixarAba = () => {
    guardarPosicao(ativa);
    if (timers.current[ativa]) void salvarEstudo(ativa);
    guardarAtual();
    setEdNota(null);
    setBarraSel(null);
  };
  const trocarAba = (id: string) => {
    if (id === ativa) return;
    deixarAba();
    setAtiva(id);
  };
  const novaAba = () => {
    deixarAba();
    const n = abaNova();
    setAbas((l) => limitarAbas([...l, n], n.id));
    setAtiva(n.id);
    setModo("editar");
    requestAnimationFrame(() => docRef.current?.focus());
  };
  const fecharAba = (id: string) => {
    if (abas.length === 1) return;
    if (timers.current[id]) void salvarEstudo(id);
    const i = abas.findIndex((a) => a.id === id);
    const resto = abas.filter((a) => a.id !== id);
    if (id === ativa) {
      guardarPosicao(id);
      setAtiva(resto[Math.max(0, i - 1)].id);
    }
    setAbas(resto);
  };

  const aoEditar = () => {
    if (docRef.current) sincronizarRodape(docRef.current, editavelRef.current);
    medir();
    const el = docRef.current;
    if (el && aba.nova) {
      const t = (el.querySelector("h1")?.textContent || el.innerText.split("\n")[0] || "").trim().slice(0, 60);
      setAbas((l) => l.map((a) => (a.id === ativa ? { ...a, titulo: t || "Sem título" } : a)));
    }
    agendarSalvar();
  };
  /* "Salvar" (Ctrl+S): não é obrigatório, o auto-save já grava; aqui grava na hora. */
  const salvar = () => {
    guardarAtual();
    void salvarEstudo(ativa).then((r) => {
      if (r === "ok" || r === "nada") toast("Salvo"); // proposta de texto ("Salvo")
      else if (r === "conflito") toast("Conflito entre sessões — escolha uma versão");
    });
  };

  /* ---------- Seleção: guardada para a barra (Radix tira o foco) e para a Expansão I.A ---------- */
  useEffect(() => {
    const aoSelecionar = () => {
      const sel = document.getSelection();
      const el = docRef.current;
      if (!sel || !el) return;
      if (sel.rangeCount === 0) return void (!bolhaFixa.current && setBarraSel(null));
      const r = sel.getRangeAt(0);
      if (!el.contains(r.commonAncestorContainer)) return void (!bolhaFixa.current && setBarraSel(null));
      selecaoRef.current = r.cloneRange();
      setTrecho(sel.toString().trim());
      setEstilo(estiloDoBloco(blocoDe(r.startContainer, el)));
      const q = (c: string) => {
        try {
          return document.queryCommandState(c);
        } catch {
          return false;
        }
      };
      setEstadoFmt({
        b: q("bold"),
        i: q("italic"),
        u: q("underline"),
        s: q("strikeThrough"),
        ul: q("insertUnorderedList"),
        ol: q("insertOrderedList"),
        al: q("justifyCenter") ? "center" : q("justifyRight") ? "right" : q("justifyFull") ? "justify" : "left",
      });
      if (bolhaFixa.current && sel.isCollapsed) return;
      /* A bolha sobre a seleção (só editando): marca-texto em duas fileiras, Comentar e Anotar. O duplo clique numa
         palavra a seleciona (o navegador), e a bolha abre do mesmo jeito (T-025, tarefa 6). */
      const caixa = r.getBoundingClientRect();
      const area = areaRef.current?.getBoundingClientRect();
      const emMidia = (r.startContainer.nodeType === 3 ? r.startContainer.parentElement : (r.startContainer as HTMLElement))?.closest?.(".ed-media");
      if (editavelRef.current && !sel.isCollapsed && sel.toString().trim() && area && caixa.width && !emMidia) {
        bolhaFixa.current = false;
        marcasRef.current = [];
        const cores = new Set<string>();
        el.querySelectorAll<HTMLElement>("mark[data-hl]").forEach((m) => r.intersectsNode(m) && cores.add(`${m.dataset.hl}${m.dataset.hls === "s" ? ":s" : ""}`));
        const [unica] = cores.size === 1 ? [...cores] : [null];
        setBarraSel({
          top: caixa.top - area.top,
          bottom: caixa.bottom - area.top,
          left: caixa.left + caixa.width / 2 - area.left,
          ativa: unica ? unica.split(":")[0] : null,
          suave: !!unica?.endsWith(":s"),
          podeLimpar: cores.size > 0,
        });
      } else setBarraSel(null);
    };
    /* bolha fixa (depois de pintar): o clique fora dela ou uma tecla a soltam */
    const soltar = (e: Event) => {
      if (!bolhaFixa.current || (e.target as HTMLElement | null)?.closest?.("[data-bolha-selecao]")) return;
      bolhaFixa.current = false;
      marcasRef.current = [];
      setBarraSel(null);
    };
    document.addEventListener("selectionchange", aoSelecionar);
    document.addEventListener("pointerdown", soltar, true);
    document.addEventListener("keydown", soltar, true);
    return () => {
      document.removeEventListener("selectionchange", aoSelecionar);
      document.removeEventListener("pointerdown", soltar, true);
      document.removeEventListener("keydown", soltar, true);
    };
  }, []);
  const restaurar = () => {
    const el = docRef.current;
    const r = selecaoRef.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    if (r) {
      const sel = document.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(r);
    }
  };
  const cmd = (nome: string, valor?: string) => {
    if (!editavel) return;
    restaurar();
    document.execCommand(nome, false, valor);
    aoEditar();
  };
  const aplicarEstilo = (id: string) => {
    if (!editavel) return;
    restaurar();
    const el = docRef.current!;
    const tag = ["h1", "h2", "h3", "blockquote"].includes(id) ? id : "p";
    document.execCommand("formatBlock", false, tag);
    const sel = document.getSelection();
    if (sel?.rangeCount) {
      const b = blocoDe(sel.getRangeAt(0).startContainer, el);
      if (b) {
        b.classList.remove(...CLASSES_BLOCO);
        if (CLASSES_BLOCO.includes(id)) b.classList.add(id);
      }
    }
    setEstilo(id);
    aoEditar();
  };
  /** Marca-texto (T-025, tarefa 6; o `applyHl` do original): a cor de cima (forte) ou a de baixo (pastel, `data-hls`).
      Pinta pela seleção com o truque da cor-marca (atravessa parágrafos sem quebrar o texto); trecho já marcado só troca
      de cor. Depois, a seleção sai para a cor aparecer e a bolha fica para trocar, apagar, comentar ou anotar. */
  /** Título, citação e destaques de bloco: clicar no que já está aplicado volta ao corpo (como no original). */
  const alternarEstilo = (id: string) => aplicarEstilo(estilo === id ? "p" : id);
  const grifar = (hl: string, suave: boolean) => {
    const doc = docRef.current;
    if (!editavel || !doc) return;
    const tingir = (m: HTMLElement) => {
      m.dataset.hl = hl;
      if (suave) m.dataset.hls = "s";
      else delete m.dataset.hls;
    };
    const vivas = marcasRef.current.filter((m) => m.isConnected);
    if (vivas.length) {
      vivas.forEach(tingir);
      setBarraSel((b) => b && { ...b, ativa: hl, suave, podeLimpar: true });
      return void aoEditar();
    }
    restaurar();
    const sel = document.getSelection();
    if (!sel?.rangeCount || sel.isCollapsed) return void toast("Selecione um trecho para marcar."); // proposta de texto
    const r = sel.getRangeAt(0);
    const marcaDe = (n: Node) => (n.nodeType === 3 ? n.parentElement : (n as HTMLElement))?.closest<HTMLElement>("mark[data-hl]") ?? null;
    const m0 = marcaDe(r.startContainer);
    let marcas: HTMLElement[] = [];
    if (m0 && m0 === marcaDe(r.endContainer) && doc.contains(m0) && r.toString().trim() === (m0.textContent ?? "").trim()) marcas = [m0];
    else {
      const MARCA = "rgb(1, 2, 4)";
      document.execCommand("styleWithCSS", false, "true");
      document.execCommand("hiliteColor", false, MARCA);
      document.execCommand("styleWithCSS", false, "false");
      doc.querySelectorAll<HTMLElement>("[style]").forEach((el) => {
        if (el.style.backgroundColor !== MARCA) return;
        el.style.backgroundColor = "";
        if (!el.getAttribute("style")?.trim()) el.removeAttribute("style");
        if (el.matches("mark[data-hl]")) return void marcas.push(el);
        const mk = document.createElement("mark");
        while (el.firstChild) mk.appendChild(el.firstChild);
        if (el.tagName === "SPAN" && el.attributes.length === 0) el.replaceWith(mk);
        else el.appendChild(mk);
        marcas.push(mk);
      });
    }
    marcas.forEach(tingir);
    /* a marca nova dentro de uma antiga do mesmo trecho: fica uma só */
    marcas.forEach((mk) => {
      const pai = mk.parentElement?.closest<HTMLElement>("mark[data-hl]");
      if (pai && pai !== mk && pai.textContent === mk.textContent) pai.replaceWith(mk);
    });
    marcasRef.current = marcas.filter((m) => m.isConnected);
    bolhaFixa.current = marcasRef.current.length > 0;
    sel.removeAllRanges();
    setBarraSel((b) => b && { ...b, ativa: hl, suave, podeLimpar: true });
    aoEditar();
  };
  /** A borracha: tira as marcas do trecho (as que a bolha acabou de pintar, ou as que a seleção toca). */
  const limparMarca = () => {
    const doc = docRef.current;
    if (!editavel || !doc) return;
    let alvo = marcasRef.current.filter((m) => m.isConnected);
    const r = selecaoRef.current;
    if (!alvo.length && r && !r.collapsed) alvo = [...doc.querySelectorAll<HTMLElement>("mark[data-hl]")].filter((m) => r.intersectsNode(m));
    alvo.forEach((m) => m.replaceWith(...m.childNodes));
    marcasRef.current = [];
    bolhaFixa.current = false;
    document.getSelection()?.removeAllRanges();
    setBarraSel(null);
    aoEditar();
  };
  /* ---------- Blocos: divisor, tabela, vídeo e imagem (lote G, item 2; o zip) ---------- */
  const [bloco, setBloco] = useState<Bloco | null>(null);
  const timerBloco = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [painelVideo, setPainelVideo] = useState<{ el: HTMLElement; top: number } | null>(null);
  const [estudio, setEstudio] = useState<Estudio | null>(null);
  const ficarNoBloco = () => clearTimeout(timerBloco.current);
  const sairDoBloco = () => {
    clearTimeout(timerBloco.current);
    timerBloco.current = setTimeout(() => setBloco(null), 600);
  };
  const sobreBloco = (alvo: EventTarget | null) => {
    if (!editavel || !docRef.current || !areaRef.current) return;
    const b = blocoDoAlvo(alvo, docRef.current, areaRef.current);
    if (!b) return sairDoBloco();
    ficarNoBloco();
    setBloco((p) => (p?.el === b.el && p.top === b.top && p.right === b.right ? p : b));
  };
  /* Os editáveis de dentro dos blocos (texto ao lado da imagem, notas de rodapé) seguem o modo. */
  const ajustarEditaveis = () =>
    docRef.current?.querySelectorAll(".mside, .nr-texto").forEach((el) => el.setAttribute("contenteditable", editavelRef.current ? "true" : "false"));
  useEffect(() => {
    ajustarEditaveis();
    if (!editavel) {
      setBloco(null);
      setEstudio(null);
      setPainelVideo(null);
    }
  }, [editavel]);
  /* Bloco não fica dentro de célula, item de lista ou texto de imagem: o cursor sai para depois do bloco de topo. */
  const sairDeDentro = () => {
    const doc = docRef.current;
    const sel = document.getSelection();
    if (!doc || !sel?.rangeCount) return;
    let n: Node | null = sel.anchorNode;
    if (n?.nodeType === 3) n = n.parentElement;
    const dentro = (n as HTMLElement | null)?.closest?.("td, th, li, .mside, .nr-texto, .rodape-notas");
    const topo = dentro && doc.contains(dentro) ? blocoDe(dentro, doc) : null;
    if (!topo) return;
    const r = document.createRange();
    r.setStartAfter(topo);
    r.collapse(true);
    sel.removeAllRanges();
    sel.addRange(r);
  };
  const garantirParagrafos = () => {
    const doc = docRef.current;
    if (!doc) return;
    const solto = (el: Element | null) => !!el && (el.getAttribute("contenteditable") === "false" || el.tagName === "TABLE");
    if (solto(doc.firstElementChild) && !doc.firstElementChild?.classList.contains("rodape-notas")) doc.insertAdjacentHTML("afterbegin", "<p><br></p>");
    const fim = doc.lastElementChild?.classList.contains("rodape-notas") ? doc.lastElementChild.previousElementSibling : doc.lastElementChild;
    if (solto(fim)) fim!.insertAdjacentHTML("afterend", "<p><br></p>");
  };
  /** Insere o HTML no cursor e devolve o primeiro elemento inserido. */
  const inserirHtml = (html: string): HTMLElement | null => {
    const marca = `b${Date.now().toString(36)}`;
    document.execCommand("insertHTML", false, html.replace(/^<(\w+)/, `<$1 data-novo="${marca}"`));
    const el = docRef.current?.querySelector<HTMLElement>(`[data-novo="${marca}"]`) ?? null;
    el?.removeAttribute("data-novo");
    garantirParagrafos();
    aoEditar();
    return el;
  };
  const topoDe = (el: HTMLElement) => {
    const a = areaRef.current?.getBoundingClientRect();
    return a ? el.getBoundingClientRect().top - a.top + 12 : 80;
  };
  const abrirEstudio = (el: HTMLElement, src?: string) => {
    const area = areaRef.current;
    if (!area) return;
    const base = { el, ...posicaoAoLado(el, area), url: "", corte: null, natW: 0, natH: 0 };
    setBloco(null);
    if (src) setEstudio({ ...base, etapa: "ajuste", src, origem: "colada da área de transferência (Ctrl+V)", layout: "center", tamanho: 60, texto: "", max: 280, novo: true, doColar: true });
    else if (el.dataset.state === "empty") setEstudio({ ...base, etapa: "fonte", src: "", layout: "center", tamanho: 60, texto: "", max: 280, novo: true });
    else {
      const lado = el.querySelector<HTMLElement>(".mside");
      setEstudio({
        ...base,
        etapa: "ajuste",
        src: el.querySelector("img")?.getAttribute("src") ?? "",
        origem: "imagem do documento",
        layout: el.dataset.layout === "side" ? "side" : el.dataset.align === "left" ? "left" : "center",
        tamanho: parseInt(el.dataset.size ?? "100", 10),
        texto: lado?.innerText ?? "",
        max: parseInt(lado?.dataset.max ?? "280", 10),
        novo: false,
      });
    }
  };
  const aplicarImagem = async () => {
    const e = estudio;
    if (!e) return;
    if (e.etapa !== "ajuste" || !e.src) return cancelarImagem();
    setEstudio(null);
    await aplicarEstudio(e);
    ajustarEditaveis();
    garantirParagrafos();
    aoEditar();
  };
  const cancelarImagem = () => {
    const e = estudio;
    if (e?.novo && (e.doColar || e.el.dataset.state === "empty")) {
      const prox = e.el.nextElementSibling;
      e.el.remove();
      if (prox?.tagName === "P" && !prox.textContent?.trim()) prox.remove();
      aoEditar();
    }
    setEstudio(null);
  };
  const removerBloco = (el: HTMLElement) => {
    const ids = [...el.querySelectorAll<HTMLElement>("[data-cid], [data-aid]")].map((x) => x.dataset.cid ?? x.dataset.aid!);
    if (ids.length)
      setNotas((ns) => {
        const r = { ...ns };
        ids.forEach((id) => delete r[id]);
        return r;
      });
    el.remove();
    setBloco(null);
    garantirParagrafos();
    aoEditar();
  };
  const inserir = (tipo: "divisor" | "video" | "imagem" | "tabela") => {
    if (!editavel) return;
    restaurar();
    sairDeDentro();
    const el = inserirHtml({ divisor: HTML_DIVISOR, video: HTML_VIDEO_VAZIO, imagem: HTML_IMAGEM_VAZIA, tabela: htmlTabela() }[tipo]);
    if (!el) return;
    if (tipo === "video") requestAnimationFrame(() => setPainelVideo({ el, top: topoDe(el) }));
    if (tipo === "imagem") requestAnimationFrame(() => abrirEstudio(el));
  };
  /* Colar: imagem vira boxe de imagem no estúdio; link sozinho do YouTube/Vimeo vira boxe de vídeo (como no zip). */
  const colar = (e: React.ClipboardEvent) => {
    if (!editavel) return;
    const f = imagemDoColar(e);
    if (f) {
      e.preventDefault();
      toast("Preparando a imagem…");
      void lerImagem(f).then((src) => {
        if (!src) return;
        const el = inserirHtml('<div class="ed-media" data-kind="image" data-state="empty" contenteditable="false"><span>＋&ensp;Imagem colada — configurando…</span></div><p><br></p>');
        if (el) abrirEstudio(el, src);
      });
      return;
    }
    const txt = (e.clipboardData.getData("text/plain") || "").trim();
    const v = txt && !/\s/.test(txt) ? lerVideo(txt) : null;
    if (v) {
      e.preventDefault();
      inserirHtml(htmlVideoCheio(v));
    }
  };
  /* Convenções de escrita do original (T-025, tarefa 5): "--" vira travessão; "# ", "## " e "### " no começo de um
     parágrafo vazio viram H1–H3; Enter no fim de uma citação sai para um parágrafo depois dela. */
  const teclaNoDoc = (e: React.KeyboardEvent) => {
    if (!editavel || e.nativeEvent.isComposing || e.metaKey || e.ctrlKey || e.altKey) return;
    const doc = docRef.current;
    const sel = document.getSelection();
    if (!doc || !sel?.rangeCount || !sel.isCollapsed || !sel.anchorNode) return;
    const no = sel.anchorNode;
    const o = sel.anchorOffset;
    if (e.key === "-" && no.nodeType === 3 && o > 0 && no.textContent?.[o - 1] === "-") {
      e.preventDefault();
      const r = document.createRange();
      r.setStart(no, o - 1);
      r.setEnd(no, o);
      sel.removeAllRanges();
      sel.addRange(r);
      document.execCommand("insertText", false, "—");
      return;
    }
    if (e.key === " ") {
      /* o bloco do cursor; a primeira linha de um texto novo é um texto solto na folha, sem <p> */
      const solto = no.nodeType === 3 && no.parentNode === doc;
      const b = solto ? null : blocoDe(no, doc);
      const t = (solto ? no.textContent : b?.textContent) ?? "";
      if ((solto || b?.tagName === "P" || b?.tagName === "DIV") && /^#{1,3}$/.test(t) && no.nodeType === 3 && o === (no.textContent ?? "").length) {
        e.preventDefault();
        const alvo = b ?? document.createElement("p");
        alvo.innerHTML = "<br>";
        if (!b) (no as ChildNode).replaceWith(alvo);
        const r = document.createRange();
        r.setStart(alvo, 0);
        r.collapse(true);
        sel.removeAllRanges();
        sel.addRange(r);
        document.execCommand("formatBlock", false, `h${t.length}`);
        setEstilo(`h${t.length}`);
        aoEditar();
      }
      return;
    }
    if (e.key === "Enter" && !e.shiftKey) {
      const el = no.nodeType === 3 ? no.parentElement : (no as HTMLElement);
      const bq = el?.closest("blockquote");
      if (!bq || !doc.contains(bq)) return;
      const r = sel.getRangeAt(0).cloneRange();
      r.selectNodeContents(bq);
      r.setStart(no, o);
      if (r.toString().replace(/[\u200b\u00a0\s]/g, "").length) return;
      e.preventDefault();
      const host = blocoDe(bq, doc) ?? bq;
      const p = document.createElement("p");
      p.innerHTML = "<br>";
      host.after(p);
      const c = document.createRange();
      c.setStart(p, 0);
      c.collapse(true);
      sel.removeAllRanges();
      sel.addRange(c);
      aoEditar();
    }
  };

  /* Enter cria <p>, o bloco do documento (o padrão do navegador é <div>) */
  useEffect(() => {
    document.execCommand("defaultParagraphSeparator", false, "p");
  }, []);

  /* Texto ao lado da imagem: limite e "restam N/max" (o zip) */
  const contarLado = (alvo: EventTarget) => {
    const lado = (alvo as HTMLElement).closest?.<HTMLElement>(".mside");
    if (!lado) return;
    const max = parseInt(lado.dataset.max ?? "280", 10);
    if (lado.innerText.length > max) {
      lado.textContent = lado.innerText.slice(0, max);
      const r = document.createRange();
      r.selectNodeContents(lado);
      r.collapse(false);
      document.getSelection()?.removeAllRanges();
      document.getSelection()?.addRange(r);
    }
    const resta = max - lado.innerText.length;
    const cont = lado.parentElement?.querySelector<HTMLElement>(".mcount");
    if (cont) {
      cont.textContent = `restam ${resta}/${max}`;
      cont.classList.toggle("warn", resta > 0 && resta <= 20);
      cont.classList.toggle("zero", resta <= 0);
    }
  };

  /* ---------- Comentários e anotações (lote G, item 1) ---------- */
  const posDe = (caixa: DOMRect) => {
    const a = areaRef.current?.getBoundingClientRect();
    return a ? { top: caixa.bottom - a.top + 10, left: caixa.left + caixa.width / 2 - a.left } : { top: 80, left: 300 };
  };
  const abrirNovaNota = (tipo: EdicaoNota["tipo"]) => {
    let r = selecaoRef.current;
    /* depois de pintar, a seleção saiu: o trecho é o das marcas que a bolha acabou de pintar */
    const vivas = marcasRef.current.filter((m) => m.isConnected);
    if ((!r || r.collapsed) && vivas.length) {
      r = document.createRange();
      r.setStartBefore(vivas[0]);
      r.setEndAfter(vivas[vivas.length - 1]);
    }
    marcasRef.current = [];
    bolhaFixa.current = false;
    if (!editavel || !r || r.collapsed) return;
    faixaNova.current = r.cloneRange();
    setBarraSel(null);
    setEdNota({ tipo, id: null, ver: false, ...posDe(r.getBoundingClientRect()), texto: "", cor: "amarelo", titulo: "" });
  };
  const abrirNota = (id: string) => {
    const n = notas[id];
    if (!n) return;
    const el = ancorasDe(docRef.current, id)[0];
    setBarraSel(null);
    setEdNota({ tipo: n.tipo, id, ver: !editavel || n.tipo === "anotacao", ...(el ? posDe(el.getBoundingClientRect()) : { top: 80, left: 300 }), texto: n.texto, cor: n.cor, titulo: n.titulo });
  };
  const salvarNota = (html: string) => {
    const e = edNota;
    const doc = docRef.current;
    if (!e || !doc) return;
    if (e.id) {
      const id = e.id;
      setNotas((ns) => ({ ...ns, [id]: { ...ns[id], texto: e.texto.trim(), cor: e.cor, titulo: e.titulo.trim(), html: e.tipo === "anotacao" ? html : "" } }));
      ancorasDe(doc, id).forEach((el) => (el.dataset.c = TOM_DA_COR[e.cor]));
    } else {
      const id = novoIdNota();
      if (!faixaNova.current || !ancorar(doc, faixaNova.current, e.tipo, id, TOM_DA_COR[e.cor])) return void toast("O trecho de ancoragem se perdeu — selecione novamente");
      setNotas((ns) => ({
        ...ns,
        [id]: { id, tipo: e.tipo, cor: e.cor, titulo: e.titulo.trim(), texto: e.tipo === "comentario" ? e.texto.slice(0, 140).trim() : "", html: e.tipo === "anotacao" ? html : "" },
      }));
    }
    faixaNova.current = null;
    setEdNota(null);
    aoEditar();
  };
  const removerNota = (id: string) => {
    desancorar(docRef.current, id);
    setNotas((ns) => {
      const resto = { ...ns };
      delete resto[id];
      return resto;
    });
    setEdNota(null);
    aoEditar();
  };
  /* Notas de rodapé (lote G, item 5): chamada no cursor, nota no pé, numeração automática. */
  const inserirNotaRodape = () => {
    if (!editavel) return;
    restaurar();
    const no = document.getSelection()?.anchorNode;
    const el = no?.nodeType === 3 ? no.parentElement : (no as HTMLElement | null);
    if (!el || !docRef.current?.contains(el) || el.closest(".rodape-notas, .ed-media, .ia-caixa"))
      return void toast("Coloque o cursor no texto para inserir a nota."); // proposta de texto
    const id = novoIdRodape();
    document.execCommand("insertHTML", false, htmlChamada(id));
    aoEditar();
    const li = docRef.current.querySelector<HTMLElement>(`#nota-${id}`);
    irParaNota(li);
    /* o cursor vai para a nota (depois que o menu fecha e devolve o foco) */
    setTimeout(() => {
      const t = li?.querySelector<HTMLElement>(".nr-texto");
      if (!t) return;
      t.focus({ preventScroll: true });
      const r = document.createRange();
      r.selectNodeContents(t);
      r.collapse(false);
      document.getSelection()?.removeAllRanges();
      document.getSelection()?.addRange(r);
    }, 60);
  };

  /* Resposta da I.A dentro do texto (lote G, item 4): a caixa entra abaixo do parágrafo do trecho. */
  const inserirRespostaIA = (acao: string) => {
    const doc = docRef.current;
    const r = selecaoRef.current;
    if (!doc || !r || !trecho) return void toast("Selecione um trecho para explicar, resumir ou expandir."); // proposta de texto
    const topo = blocoDe(r.endContainer, doc);
    const molde = document.createElement("div");
    molde.innerHTML = htmlRespostaIA(acao, trecho);
    const caixa = molde.firstElementChild as HTMLElement;
    if (topo) topo.after(caixa);
    else doc.append(caixa);
    garantirParagrafos();
    aoEditar();
    caixa.scrollIntoView({ block: "nearest", behavior: "smooth" });
    caixa.classList.add("piscar");
    caixa.addEventListener("animationend", () => caixa.classList.remove("piscar"), { once: true });
    toast("Inserido abaixo do trecho");
  };
  const cliqueNoDoc = (e: React.MouseEvent) => {
    const alvo = e.target as HTMLElement;
    const chamada = alvo.closest<HTMLAnchorElement>(".nr-ref a[data-nr]");
    if (chamada) {
      e.preventDefault();
      const li = docRef.current?.querySelector<HTMLElement>(`#nota-${chamada.dataset.nr}`) ?? null;
      if (editavel) li?.querySelector<HTMLElement>(".nr-texto")?.focus({ preventScroll: true });
      return irParaNota(li);
    }
    const volta = alvo.closest<HTMLAnchorElement>(".nr-volta");
    if (volta) {
      e.preventDefault();
      return irParaNota(docRef.current?.querySelector<HTMLElement>(`#ref-${volta.closest("li")?.dataset.nr}`)?.closest("sup") ?? null);
    }
    const tirarIA = alvo.closest(".ia-remover");
    if (tirarIA) {
      tirarIA.closest(".ia-caixa")?.remove();
      garantirParagrafos();
      aoEditar();
      return;
    }
    const m = alvo.closest<HTMLElement>(".ed-media");
    if (m && docRef.current?.contains(m) && !alvo.closest(".mside")) {
      if (m.dataset.kind === "video" && m.dataset.state === "filled") {
        if (alvo.closest(".vplay") || !editavel) tocarVideo(m);
      } else if (editavel && m.dataset.state === "empty") {
        if (m.dataset.kind === "image") abrirEstudio(m);
        else setPainelVideo({ el: m, top: topoDe(m) });
      }
      return;
    }
    if (!document.getSelection()?.isCollapsed) return;
    const a = alvo.closest<HTMLElement>(".cmt[data-cid], .ann[data-aid]");
    if (a && docRef.current?.contains(a)) abrirNota(a.dataset.cid ?? a.dataset.aid!);
  };
  useEffect(() => setVersao((v) => v + 1), [zoom, familia, modo]);

  /* ---------- Busca no texto (Highlight API, sem mexer no DOM) ---------- */
  const faixas = useRef<Range[]>([]);
  useEffect(() => {
    const el = docRef.current;
    const css = (globalThis as { CSS?: { highlights?: Map<string, unknown> } }).CSS;
    const H = (globalThis as { Highlight?: new (...r: Range[]) => unknown }).Highlight;
    const termo = busca.trim().toLowerCase();
    faixas.current = [];
    if (el && termo.length > 1) {
      const andar = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let n: Node | null;
      while ((n = andar.nextNode())) {
        const t = (n.textContent ?? "").toLowerCase();
        let i = t.indexOf(termo);
        while (i >= 0) {
          const r = document.createRange();
          r.setStart(n, i);
          r.setEnd(n, i + termo.length);
          faixas.current.push(r);
          i = t.indexOf(termo, i + termo.length);
        }
      }
    }
    if (css?.highlights && H) {
      if (!document.getElementById("charlie-busca-estilo")) {
        const estilo = document.createElement("style");
        estilo.id = "charlie-busca-estilo";
        estilo.textContent = "::highlight(charlie-busca) { background-color: rgb(250 214 92 / 0.85); color: #1b1720; }";
        document.head.appendChild(estilo);
      }
      if (faixas.current.length) css.highlights.set("charlie-busca", new H(...faixas.current));
      else css.highlights.delete("charlie-busca");
    }
    setAchados({ total: faixas.current.length, atual: faixas.current.length ? 1 : 0 });
    if (faixas.current[0]) irPara(faixas.current[0]);
  }, [busca, ativa]);
  const irPara = (r: Range) => {
    const alvo = r.startContainer.parentElement;
    alvo?.scrollIntoView({ block: "center", behavior: "smooth" });
  };
  const proximo = (d: 1 | -1) => {
    const t = faixas.current.length;
    if (!t) return;
    const atual = ((achados.atual - 1 + d + t) % t) + 1;
    setAchados({ total: t, atual });
    irPara(faixas.current[atual - 1]);
  };

  /* ---------- Teclado: Esc sai do foco/leitura, ⌘F busca, ⌘S salva ---------- */
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (e.key === "Escape") {
        if (document.querySelector("[data-slot$='-content'][data-state='open']")) return;
        if ((e.target as HTMLElement | null)?.closest?.(".mmpanel")) return; // no mapa, o Esc tira a seleção (zip)
        if (edNota) return void setEdNota(null);
        if (sheetToque) return void setSheetToque(null);
        if (modo !== "editar") {
          e.preventDefault();
          setModo("editar");
        } else if (painel) setPainel(null);
        else {
          /* Folha em branco (T-025, tarefa 4): sem nada aberto, o Esc é a saída do editor. Escrevendo, o primeiro Esc
             só tira o cursor do texto (e a seleção); o segundo volta à Biblioteca. Em campo (busca, nota), não sai. */
          const alvo = e.target as HTMLElement | null;
          const doc = docRef.current;
          if (alvo?.closest?.("input, textarea, select")) return;
          if (alvo?.isContentEditable && !doc?.contains(alvo)) return;
          const sel = document.getSelection();
          if (doc && (doc.contains(document.activeElement) || (sel && !sel.isCollapsed && doc.contains(sel.anchorNode)))) {
            sel?.removeAllRanges();
            (document.activeElement as HTMLElement | null)?.blur?.();
            setBarraSel(null);
            return;
          }
          e.preventDefault();
          voltar();
        }
      } else if (mod && e.altKey && ATALHO_ESTILO[e.code]) {
        /* Ctrl+Alt+1–3 títulos, 4–6 corpo (o original; pela posição da tecla, que no ABNT2 o Ctrl+Alt vira AltGr) */
        if (!editavel) return;
        e.preventDefault();
        aplicarEstilo(ATALHO_ESTILO[e.code]);
      } else if (mod && !e.altKey && e.key === "\\") {
        if (!editavel) return;
        e.preventDefault();
        cmd("removeFormat");
      } else if (mod && e.altKey && e.key.toLowerCase() === "f") {
        e.preventDefault();
        inserirNotaRodape();
      } else if (mod && e.key.toLowerCase() === "f") {
        e.preventDefault();
        setBuscaMovel(true);
        requestAnimationFrame(() => buscaRef.current?.focus());
      } else if (mod && e.key.toLowerCase() === "s") {
        e.preventDefault();
        salvar();
      }
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  });

  /** A saída do editor (o "Biblioteca" do alto e o Esc): grava o que falta e volta à Biblioteca. */
  const voltar = () => {
    salvarPendentes();
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    router.push("/proposta/charlie");
  };

  /* ---------- Tela cheia ---------- */
  useEffect(() => {
    const f = () => setTelaCheia(document.fullscreenElement === raizRef.current);
    document.addEventListener("fullscreenchange", f);
    return () => document.removeEventListener("fullscreenchange", f);
  }, []);
  const alternarTelaCheia = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else raizRef.current?.requestFullscreen?.().catch(() => toast("Tela cheia indisponível neste ambiente"));
  };

  /* ---------- Exportar ---------- */
  const baixarHtml = () => {
    const corpo = docRef.current?.innerHTML ?? "";
    const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${aba.titulo}</title></head><body>${corpo}</body></html>`;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([html], { type: "text/html" }));
    a.download = `${aba.titulo.replace(/[\\/:*?"<>|]/g, "").slice(0, 80) || "estudo"}.html`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const ferramenta = (id: (typeof FERRAMENTAS)[number]["id"]) => {
    if (id === "editar" || id === "leitura" || id === "foco") {
      setModo(id);
      if (id === "foco") setPainel(null);
    } else setPainel((p) => (p === id ? null : id));
  };
  const ativoNoRail = (id: string) => (id === "ia" || id === "mapa" ? painel === id : modo === id);

  /* as contas do zip: laudas arredondadas, páginas para cima (mínimo 1 com texto) */
  const paginas = Math.max(metricas.palavras > 0 ? 1 : 0, Math.ceil(metricas.palavras / ajustes.palavrasPorPagina));
  const laudas = Math.max(0, Math.round(metricas.chars / ajustes.charsPorLauda));
  const minutos = Math.max(1, Math.round(metricas.palavras / 200));
  const fmt = (n: number) => n.toLocaleString("pt-BR");
  const foco = modo === "foco";

  return (
    <div
      ref={raizRef}
      className={cn("editor-charlie flex min-h-dvh flex-col", foco && "fixed inset-0 z-50 overflow-y-auto bg-background")}
      data-modo={modo}
      data-tema={tema}
      style={{ ["--barra-h" as string]: "130px" }}
    >
      {/* ---------- Barra do documento (some no foco) ----------
          T-025 (#24, tarefa 4 da call de 14/10): o editor abre em tela cheia, sem a casca do app (topo, logo, menu,
          perfil e a barra do Charlie). Ficam esta barra, a folha e o "Biblioteca" como saída (o Esc também sai). */}
      {!foco && (
        <div ref={barraRef} className="nao-imprime vidro-casa-fino sticky top-0 z-30 flex flex-col shadow-[inset_0_-1px_0_var(--linha-sutil)]">
          {/* ===== Barra do app (o "appbar" do original): título, histórico, exportar, salvar, tela cheia e os temas ===== */}
          <div className="flex h-12 items-center gap-2.5 px-(--gutter) md:px-3">
            <Dica rotulo="Voltar à Biblioteca (Esc)">
              <Link
                href="/proposta/charlie"
                onClick={() => salvarPendentes()}
                className={cn(btn.secundario, "size-11 px-0 sm:h-8 sm:w-auto sm:gap-1.5 sm:rounded-[8px] sm:pr-3 sm:pl-2 sm:text-[13px]")}
                aria-label="Voltar à Biblioteca"
              >
                <IconeVivo icone={ArrowLeft} tamanho={16} anim="voltar" />
                <span className="hidden font-medium sm:inline">Biblioteca</span>
              </Link>
            </Dica>
            {/* Celular (T-040, A6-a): o ponto do auto-save ao lado da seta, com o texto no title e para o leitor de tela; no
                computador o selo inteiro fica no rodapé. */}
            <SeloSalvo chaves={chavesDoSelo} curto className="-ml-1 md:hidden" />

            {/* O título do documento (no celular, o menu dos documentos abertos) */}
            <h1 className="hidden min-w-14 flex-1 truncate text-[13.5px] leading-[1.3] font-semibold text-foreground md:block" title={aba.titulo || "Sem título"}>
              {aba.titulo || "Sem título"}
            </h1>
            <DropdownMenu>
              <DropdownMenuTrigger className={cn(btn.fantasma, "min-w-0 flex-1 justify-start px-2 md:hidden")}>
                <span className="truncate font-medium text-foreground">{aba.titulo}</span>
                <ChevronDown size={15} className="shrink-0 text-muted-foreground" aria-hidden />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className={cn(vidroMenu, "max-w-[calc(100vw-2rem)]")}>
                <DropdownMenuLabel className="t-rotulo px-2.5">Documentos abertos</DropdownMenuLabel>
                {abas.map((a) => (
                  <DropdownMenuItem key={a.id} className={cn(itemMenu, a.id === ativa && "bg-item-ativo")} onSelect={() => trocarAba(a.id)}>
                    <FileText size={15} aria-hidden /> <span className="truncate">{a.titulo}</span>
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator className="bg-linha-sutil" />
                <DropdownMenuItem className={itemMenu} onSelect={novaAba}>
                  <Plus size={15} aria-hidden /> Nova aba
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <div className="flex shrink-0 items-center gap-0.5">
              <Dica rotulo="Desfazer (Ctrl+Z)">
                <button type="button" className={cn(btnBarra, "max-md:hidden")} onMouseDown={(e) => e.preventDefault()} onClick={() => cmd("undo")} disabled={!editavel} aria-label="Desfazer">
                  <IconeVivo icone={Undo2} tamanho={16} anim="voltar" />
                </button>
              </Dica>
              <Dica rotulo="Refazer (Ctrl+Shift+Z)">
                <button type="button" className={cn(btnBarra, "max-md:hidden")} onMouseDown={(e) => e.preventDefault()} onClick={() => cmd("redo")} disabled={!editavel} aria-label="Refazer">
                  <IconeVivo icone={Redo2} tamanho={16} anim="deslocar" />
                </button>
              </Dica>
              <span className="mx-1.5 h-[22px] w-px bg-linha-sutil max-md:hidden" aria-hidden />
              <Dica rotulo="Buscar no texto (Ctrl F)">
                <button
                  type="button"
                  className={cn(btn.icone, "md:hidden")}
                  aria-label="Buscar no texto"
                  aria-pressed={buscaMovel}
                  onClick={() => {
                    setBuscaMovel((b) => !b);
                    requestAnimationFrame(() => buscaRef.current?.focus());
                  }}
                >
                  <IconeVivo icone={Search} tamanho={18} />
                </button>
              </Dica>
              {/* No celular, tema, fonte e tamanho num menu só (no computador, os temas ficam à vista e a fonte na barra de composição) */}
              <span className="md:hidden">
                <Aparencia tema={tema} setTema={setTema} familia={familia} setFamilia={setFamilia} zoom={zoom} setZoom={setZoom} />
              </span>
              <DropdownMenu>
                <Dica rotulo="Exportar">
                  <DropdownMenuTrigger className={cn(btnBarra, "max-md:hidden")} aria-label="Exportar">
                    <IconeVivo icone={Download} tamanho={16} anim="subir" />
                  </DropdownMenuTrigger>
                </Dica>
                <DropdownMenuContent align="start" className={vidroMenu}>
                  <DropdownMenuItem className={itemMenu} onSelect={baixarHtml}>
                    <FileCode2 size={15} aria-hidden /> Baixar .html
                  </DropdownMenuItem>
                  <DropdownMenuItem className={itemMenu} onSelect={() => window.print()}>
                    <FileText size={15} aria-hidden /> Salvar PDF
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              {/* Ponte para o Fórum (log §23): abre "Publicar um estudo" com este texto já escolhido */}
              <Link href={PONTES.publicarEstudo(idNoForum(aba.id))} className={cn(btnBarra, "gap-1.5 px-2 max-lg:hidden")}>
                <IconeVivo icone={MessagesSquare} tamanho={16} /> Publicar no Fórum
              </Link>
              <Dica rotulo="Salvar (Ctrl+S)">
                <button
                  type="button"
                  onClick={salvar}
                  className={cn(btnBarra, "ml-1 gap-[7px] border border-linha-sutil bg-card px-3 text-foreground max-md:hidden")}
                  aria-label="Salvar"
                >
                  <IconeVivo icone={Save} tamanho={16} anim="subir" />
                  <span>Salvar</span>
                </button>
              </Dica>
              <Dica rotulo={telaCheia ? "Sair da tela cheia" : "Tela cheia"}>
                <button type="button" className={cn(btnBarra, "max-md:hidden")} onClick={alternarTelaCheia} aria-label={telaCheia ? "Sair da tela cheia" : "Tela cheia"}>
                  <IconeVivo icone={telaCheia ? Minimize2 : Maximize2} tamanho={16} />
                </button>
              </Dica>
              {/* Temas: cada pastilha é a amostra do próprio modo (o original) */}
              <div className="ml-1 flex items-center gap-[7px] rounded-full border border-linha-sutil bg-card px-[9px] py-[5px] max-md:hidden" role="radiogroup" aria-label="Tema">
                {TEMAS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="radio"
                    aria-checked={tema === t.id}
                    title={t.nome}
                    aria-label={t.nome}
                    onClick={() => setTema(t.id)}
                    className={cn(
                      "size-[15px] rounded-full shadow-[0_1px_3px_rgb(0_0_0/0.25)] transition-shadow duration-200",
                      tema === t.id && "shadow-[0_0_0_2px_var(--card),0_0_0_3.5px_var(--foreground)]",
                    )}
                    style={{ background: t.fundo }}
                  />
                ))}
              </div>
              {/* Celular: o que não cabe vai para "Mais" */}
              <DropdownMenu>
                <DropdownMenuTrigger className={cn(btn.icone, "md:hidden")} aria-label="Mais ações">
                  <MoreHorizontal size={18} aria-hidden />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className={vidroMenu}>
                  <DropdownMenuItem className={itemMenu} disabled={!editavel} onSelect={() => cmd("undo")}>
                    <Undo2 size={15} aria-hidden /> Desfazer
                  </DropdownMenuItem>
                  <DropdownMenuItem className={itemMenu} disabled={!editavel} onSelect={() => cmd("redo")}>
                    <Redo2 size={15} aria-hidden /> Refazer
                  </DropdownMenuItem>
                  <DropdownMenuItem className={itemMenu} onSelect={salvar}>
                    <Save size={15} aria-hidden /> Salvar
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-linha-sutil" />
                  <DropdownMenuItem className={itemMenu} onSelect={baixarHtml}>
                    <FileCode2 size={15} aria-hidden /> Baixar .html
                  </DropdownMenuItem>
                  <DropdownMenuItem className={itemMenu} onSelect={() => window.print()}>
                    <FileText size={15} aria-hidden /> Salvar PDF
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-linha-sutil" />
                  <DropdownMenuItem className={itemMenu} onSelect={alternarTelaCheia}>
                    <Maximize2 size={15} aria-hidden /> Tela cheia
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-linha-sutil" />
                  <DropdownMenuItem className={itemMenu} asChild>
                    <Link href={PONTES.publicarEstudo(idNoForum(aba.id))}>
                      <MessagesSquare size={15} aria-hidden /> Publicar no Fórum
                    </Link>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {/* ===== Barra de composição (a "combar" do original), da estrutura ao objeto: família → escala de voz →
              destaques de bloco → caractere → parágrafo → listas → inserções. Desativada no modo leitura; some no mapa. ===== */}
          {!toque && painel !== "mapa" && (
            <div
              role="toolbar"
              aria-label="Composição"
              className="flex flex-wrap items-center justify-center gap-[2px] border-t border-linha-sutil px-3 py-[5px]"
              onMouseDown={(e) => {
                if (!(e.target as HTMLElement).closest("input, select, [role='combobox']")) e.preventDefault();
              }}
            >
              <Select value={familia} onValueChange={(v) => setFamilia(v as Familia)}>
                <SelectTrigger aria-label="Família tipográfica" title="Família tipográfica" className="h-8 w-[6rem] shrink-0 rounded-[8px] border-linha-sutil bg-card px-2.5 text-[13px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className={vidroMenu} position="popper" align="start">
                  <SelectItem value="sem-serifa" className={itemMenu}>
                    Sem Serifa
                  </SelectItem>
                  <SelectItem value="serifa" className={cn(itemMenu, "leitura-charlie")}>
                    Serifa
                  </SelectItem>
                </SelectContent>
              </Select>
              <Divisor />
              {(["h1", "h2", "h3"] as const).map((id, i) => (
                <BotaoEstilo key={id} rotulo={`Título nível ${i + 1} (Ctrl+Alt+${i + 1})`} on={estilo === id} disabled={!editavel} onClick={() => alternarEstilo(id)}>
                  <span className="leitura-charlie font-semibold" style={{ fontSize: 14.5 - i }}>
                    H<sup className="text-[9px]">{i + 1}</sup>
                  </span>
                </BotaoEstilo>
              ))}
              <span className="mx-0.5 h-4 w-px shrink-0 bg-linha-sutil opacity-60" aria-hidden />
              {(["c1", "p", "c3"] as const).map((id, i) => (
                <BotaoEstilo
                  key={id}
                  rotulo={`Corpo nível ${i + 1}${id === "c3" ? " — texto de trabalho" : ""} (Ctrl+Alt+${i + 4})`}
                  on={estilo === id}
                  disabled={!editavel}
                  onClick={() => aplicarEstilo(id)}
                >
                  <span className="leitura-charlie" style={{ fontSize: 14.5 - i }}>
                    C<sup className="text-[9px]">{i + 1}</sup>
                  </span>
                </BotaoEstilo>
              ))}
              <Divisor />
              <BotaoEstilo rotulo="Citação" on={estilo === "blockquote"} disabled={!editavel} onClick={() => alternarEstilo("blockquote")}>
                <span className="leitura-charlie text-[16px] leading-none">❝</span>
              </BotaoEstilo>
              {EDITORIAIS.map((x) => (
                <BotaoEstilo key={x.id} rotulo={x.rotulo} on={estilo === x.id} disabled={!editavel} onClick={() => alternarEstilo(x.id)}>
                  <IconeTraco d={x.d} tamanho={16} />
                </BotaoEstilo>
              ))}
              <Divisor />
              <BotaoBarra rotulo="Negrito (Ctrl+B)" icone={Bold} on={estadoFmt.b} disabled={!editavel} onClick={() => cmd("bold")} />
              <BotaoBarra rotulo="Itálico (Ctrl+I)" icone={Italic} on={estadoFmt.i} disabled={!editavel} onClick={() => cmd("italic")} />
              <BotaoBarra rotulo="Sublinhado (Ctrl+U)" icone={Underline} on={estadoFmt.u} disabled={!editavel} onClick={() => cmd("underline")} />
              <BotaoBarra rotulo="Tachado" icone={Strikethrough} on={estadoFmt.s} disabled={!editavel} onClick={() => cmd("strikeThrough")} />
              <BotaoBarra rotulo="Limpar formatação (Ctrl+\)" icone={Eraser} disabled={!editavel} onClick={() => cmd("removeFormat")} />
              <Divisor />
              <BotaoBarra rotulo="Alinhar à esquerda" icone={AlignLeft} on={estadoFmt.al === "left"} disabled={!editavel} onClick={() => cmd("justifyLeft")} />
              <BotaoBarra rotulo="Centralizar" icone={AlignCenter} on={estadoFmt.al === "center"} disabled={!editavel} onClick={() => cmd("justifyCenter")} />
              <BotaoBarra rotulo="Alinhar à direita" icone={AlignRight} on={estadoFmt.al === "right"} disabled={!editavel} onClick={() => cmd("justifyRight")} />
              <BotaoBarra rotulo="Justificar" icone={AlignJustify} on={estadoFmt.al === "justify"} disabled={!editavel} onClick={() => cmd("justifyFull")} />
              <Divisor />
              <BotaoBarra rotulo="Lista com marcadores" icone={List} on={estadoFmt.ul} disabled={!editavel} onClick={() => cmd("insertUnorderedList")} />
              <BotaoBarra rotulo="Lista numerada" icone={ListOrdered} on={estadoFmt.ol} disabled={!editavel} onClick={() => cmd("insertOrderedList")} />
              <Divisor />
              {/* Inserções de objeto, à vista como no original (T-025, tarefa 5: "está faltando até botão do YouTube"). Um
                  grupo só: quando a barra quebra (abaixo de ~1100 px), as cinco descem juntas, sem botão solto. */}
              <span className="flex items-center gap-[2px]">
              <BotaoEstilo rotulo="Divisor de páginas — passe o mouse sobre ele para trocar o estilo" disabled={!editavel} onClick={() => inserir("divisor")}>
                <IconeTraco d={ICONE_DIVISOR} tamanho={16} />
              </BotaoEstilo>
              <BotaoEstilo rotulo="Boxe de vídeo — YouTube ou Vimeo" aria="Vídeo do YouTube ou Vimeo" disabled={!editavel} onClick={() => inserir("video")}>
                <IconeYouTube />
              </BotaoEstilo>
              <BotaoBarra rotulo="Boxe de imagem — URL, arquivo ou Ctrl+V" icone={ImageIcon} disabled={!editavel} onClick={() => inserir("imagem")} />
              <BotaoBarra rotulo="Inserir tabela (3×3)" icone={Table} disabled={!editavel} onClick={() => inserir("tabela")} />
              <BotaoBarra rotulo="Nota de rodapé (Ctrl+Alt+F)" icone={Superscript} disabled={!editavel} onClick={inserirNotaRodape} />
              </span>
            </div>
          )}

          {/* ===== Abas (o "tabsbar" do original): os documentos abertos, numa linha própria ===== */}
          <div role="tablist" aria-label="Documentos abertos" className="hidden items-stretch overflow-x-auto border-t border-linha-sutil md:flex">
            {abas.map((a) => {
              const on = a.id === ativa;
              return (
                <div
                  key={a.id}
                  className={cn(
                    "group/aba flex h-10 max-w-60 shrink-0 items-center gap-2 border-r border-linha-sutil pr-2.5 pl-3.5 text-[13px] transition-colors",
                    on ? "bg-card text-foreground shadow-[inset_0_-2px_0_var(--foreground)]" : "text-muted-foreground hover:bg-item-hover hover:text-foreground",
                  )}
                >
                  <button type="button" role="tab" aria-selected={on} onClick={() => trocarAba(a.id)} className="flex h-full min-w-0 items-center gap-2" title={a.titulo}>
                    <FileText size={14} strokeWidth={1.75} className="shrink-0 opacity-70" aria-hidden />
                    <span className="truncate">{a.titulo}</span>
                  </button>
                  {abas.length > 1 && (
                    <button
                      type="button"
                      onClick={() => fecharAba(a.id)}
                      aria-label={`Fechar ${a.titulo}`}
                      title="Fechar"
                      className={cn(
                        "inline-flex size-[18px] shrink-0 items-center justify-center rounded-[5px] text-muted-foreground transition-opacity hover:bg-[color-mix(in_srgb,var(--destructive)_14%,transparent)] hover:text-destructive focus-visible:opacity-100",
                        on ? "opacity-100" : "opacity-0 group-hover/aba:opacity-100",
                      )}
                    >
                      <X size={12} aria-hidden />
                    </button>
                  )}
                </div>
              );
            })}
            <Dica rotulo="Nova aba">
              <button type="button" onClick={novaAba} className="inline-flex h-10 w-10 shrink-0 items-center justify-center text-muted-foreground transition-colors hover:bg-item-hover hover:text-foreground" aria-label="Nova aba">
                <Plus size={16} aria-hidden />
              </button>
            </Dica>
          </div>

          {/* Conflito entre sessões (o aviso do zip, textos literais; "Usar versão do servidor" adaptado para a outra aba) */}
          {conflito && (
            <div
              role="alert"
              data-conflito
              className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-amber-600/25 bg-[color-mix(in_srgb,#f59e0b_14%,var(--background))] px-(--gutter) py-2.5 text-[13px] leading-[1.55] text-amber-950 dark:text-amber-100"
            >
              <AlertTriangle size={17} className="shrink-0 text-amber-700 dark:text-amber-400" aria-hidden />
              <p className="min-w-0 flex-[1_1_260px]">
                <strong className="font-bold">Este caderno foi alterado em outra sessão.</strong> Sua versão continua protegida neste dispositivo. Escolha o que deseja manter; nada será sobrescrito automaticamente.
              </p>
              <div className="flex min-w-0 flex-wrap gap-2 max-sm:w-full">
                {(
                  [
                    ["Baixar minha versão", baixarMinhaVersao],
                    ["Salvar minha versão como cópia", () => void salvarComoCopia()],
                    ["Usar versão da outra aba", usarVersaoDaOutraAba],
                  ] as const
                ).map(([rotulo, f]) => (
                  <button
                    key={rotulo}
                    type="button"
                    onClick={f}
                    className="pressionar alvo inline-flex min-h-8 items-center rounded-controle border border-amber-600/30 bg-background/80 px-3 py-1 text-left text-[12.5px] font-semibold text-amber-950 hover:bg-background dark:text-amber-100"
                  >
                    {rotulo}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ---------- Área de trabalho: rail · sumário · folha · notas · painel ---------- */}
      <div
        ref={areaRef}
        className={cn(
          "doc-charlie relative flex flex-1 flex-col md:flex-row",
          foco && "min-h-dvh",
        )}
        data-tema={tema}
        style={{ ["--doc-zoom" as string]: ZOOM[zoom] }}
      >
        {/* Rail de ferramentas (no celular com toque, as mesmas ferramentas moram no sheet "Aa", seção Documento) */}
        {!foco && !toque && (
          <nav
            aria-label="Ferramentas do editor"
            className="nao-imprime flex shrink-0 gap-1 overflow-x-auto border-b border-(--doc-linha) p-2 md:sticky md:top-(--barra-h) md:h-fit md:flex-col md:border-b-0 md:p-3"
          >
            {FERRAMENTAS.map((f) => {
              const on = ativoNoRail(f.id);
              return (
                <Dica key={f.id} rotulo={f.nome} lado="right">
                  <button
                    type="button"
                    onClick={() => ferramenta(f.id)}
                    aria-pressed={on}
                    aria-label={"curto" in f ? f.curto : f.nome}
                    className={cn(
                      "alvo inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-controle px-3 text-[13px] transition-colors md:size-10 md:px-0",
                      on ? "bg-[color-mix(in_srgb,var(--doc-tinta)_9%,transparent)] text-(--doc-tinta)" : "text-(--doc-suave) hover:bg-[color-mix(in_srgb,var(--doc-tinta)_5%,transparent)] hover:text-(--doc-tinta)",
                    )}
                  >
                    <IconeVivo icone={f.icone} tamanho={18} className={on ? "text-destaque" : undefined} />
                    <span className={cn("md:sr-only", !on && "max-md:sr-only")}>{"curto" in f ? f.curto : f.nome}</span>
                  </button>
                </Dica>
              );
            })}
            <span className="mx-1 h-6 w-px shrink-0 self-center bg-(--doc-linha) md:mx-auto md:my-1 md:h-px md:w-6" aria-hidden />
            <AjustesDeMetricas ajustes={ajustes} mudar={mudarAjustes} />
          </nav>
        )}

        {/* Sumário (telas largas) */}
        {!foco && painel !== "mapa" && sumario.length > 1 && (
          <aside aria-label="Sumário" className="nao-imprime hidden w-52 shrink-0 pt-20 xl:block">
            <div className="sticky top-[calc(var(--barra-h)+1rem)] flex flex-col gap-0.5">
              <p className="t-rotulo mb-2 px-2 text-(--doc-suave)">Sumário</p>
              {sumario.map((h) => (
                <button
                  key={h.i}
                  type="button"
                  onClick={() => docRef.current?.querySelectorAll("h1, h2, h3")[h.i]?.scrollIntoView({ behavior: "smooth", block: "start" })}
                  className={cn(
                    "truncate rounded-[8px] px-2 py-1 text-left text-[12.5px] leading-snug text-(--doc-suave) transition-colors hover:bg-[color-mix(in_srgb,var(--doc-tinta)_5%,transparent)] hover:text-(--doc-tinta)",
                    h.nivel === 1 && "font-medium text-(--doc-tinta)",
                    h.nivel === 3 && "pl-5",
                  )}
                  title={h.texto}
                >
                  {h.texto}
                </button>
              ))}
            </div>
          </aside>
        )}

        {/* Folha */}
        <div className={cn("relative min-w-0 flex-1 px-5 pt-6 pb-24 sm:px-8 md:pt-8 lg:px-12", painel === "mapa" && !foco && "hidden", toque && editavel && "pb-40")}>
          {foco && (
            <div className="nao-imprime sticky top-4 z-10 flex justify-end">
              <button type="button" onClick={() => setModo("editar")} className={cn(btn.secundario, "h-9 bg-[color-mix(in_srgb,var(--doc-tinta)_7%,transparent)] text-(--doc-tinta)")}>
                Sair do foco <kbd className="kbd-casa">Esc</kbd>
              </button>
            </div>
          )}
          {!foco && (
            <div className={cn("nao-imprime mx-auto mb-8 flex max-w-md flex-col items-center gap-3", !buscaMovel && "max-md:hidden")}>
              <label className="flex h-10 w-full items-center gap-2 rounded-full bg-[color-mix(in_srgb,var(--doc-tinta)_5%,transparent)] px-4 text-(--doc-suave) focus-within:bg-[color-mix(in_srgb,var(--doc-tinta)_7%,transparent)]">
                <Search size={16} strokeWidth={1.75} aria-hidden />
                <input
                  ref={buscaRef}
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") proximo(e.shiftKey ? -1 : 1);
                    if (e.key === "Escape") {
                      e.stopPropagation();
                      setBusca("");
                      setBuscaMovel(false);
                    }
                  }}
                  placeholder="Buscar no texto…"
                  className="h-full min-w-0 flex-1 bg-transparent text-[14px] text-(--doc-tinta) outline-none placeholder:text-(--doc-suave)"
                  data-sem-anel
                />
                {busca.trim().length > 1 && (
                  <>
                    <span className="t-rotulo num shrink-0 text-(--doc-suave)" aria-live="polite">
                      {achados.total ? `${achados.atual} de ${achados.total}` : "nada"}
                    </span>
                    <button type="button" onClick={() => proximo(-1)} aria-label="Anterior" className="inline-flex size-7 items-center justify-center rounded-full hover:text-(--doc-tinta)">
                      <ChevronUp size={15} aria-hidden />
                    </button>
                    <button type="button" onClick={() => proximo(1)} aria-label="Próximo" className="inline-flex size-7 items-center justify-center rounded-full hover:text-(--doc-tinta)">
                      <ChevronDown size={15} aria-hidden />
                    </button>
                    <button type="button" onClick={() => setBusca("")} title="Limpar busca" aria-label="Limpar busca" className="inline-flex size-7 items-center justify-center rounded-full hover:text-(--doc-tinta)">
                      <X size={14} aria-hidden />
                    </button>
                  </>
                )}
              </label>
            </div>
          )}
          {modo === "leitura" && (
            <div className="nao-imprime mx-auto -mt-4 mb-8 flex w-fit max-w-full flex-wrap items-center justify-center gap-x-3 gap-y-2 rounded-full bg-[color-mix(in_srgb,var(--doc-tinta)_5%,transparent)] py-1.5 pr-1.5 pl-4 text-[13px] text-(--doc-suave)">
              <span className="inline-flex items-center gap-2">
                <Eye size={15} aria-hidden /> Modo leitura — edição desativada
              </span>
              <button type="button" onClick={() => setModo("editar")} className={cn(btn.primario, "h-8 rounded-full px-3 text-[13px]")}>
                <PencilLine size={14} aria-hidden /> Voltar a editar {/* proposta de texto */}
                <kbd className={cn("kbd-casa bg-white/15 text-current", toque && "hidden")}>Esc</kbd>
              </button>
            </div>
          )}
          {pdfOriginal && !foco && (
            <div className="nao-imprime mx-auto mb-6 flex max-w-[34em]">
              <a
                href={pdfOriginal}
                target="_blank"
                rel="noopener noreferrer"
                title="Abrir o PDF original em uma nova aba"
                className="inline-flex h-8 items-center gap-2 rounded-full border border-(--doc-linha) px-3 text-[12.5px] font-medium text-(--doc-suave) transition-colors hover:border-[color-mix(in_srgb,var(--doc-tinta)_25%,transparent)] hover:text-(--doc-tinta)"
              >
                <FileText size={14} strokeWidth={1.9} aria-hidden /> Ver PDF original
              </a>
            </div>
          )}

          <div
            ref={docRef}
            className="doc-texto mx-auto max-w-[34em]"
            data-familia={familia}
            data-vazio="Comece a escrever…"
            data-sem-anel
            contentEditable={editavel}
            suppressContentEditableWarning
            spellCheck={editavel}
            autoCapitalize="sentences"
            enterKeyHint="enter"
            role="textbox"
            aria-multiline
            aria-label={`Documento: ${aba.titulo}`}
            aria-readonly={!editavel}
            onInput={(e) => {
              contarLado(e.target);
              aoEditar();
            }}
            onClick={cliqueNoDoc}
            onDoubleClick={(e) => {
              const m = (e.target as HTMLElement).closest<HTMLElement>('.ed-media[data-kind="image"][data-state="filled"]');
              if (editavel && m && !(e.target as HTMLElement).closest(".mside")) abrirEstudio(m);
            }}
            onPaste={colar}
            onKeyDown={teclaNoDoc}
            onMouseOver={(e) => sobreBloco(e.target)}
            onMouseLeave={sairDoBloco}
            onPointerUp={(e) => e.pointerType === "touch" && sobreBloco(e.target)}
          />

          {/* Celular: métricas no pé do documento */}
          {!foco && (
            <p className="nao-imprime t-rotulo num mx-auto mt-12 flex max-w-[34em] flex-wrap gap-x-3 gap-y-1 text-(--doc-suave) md:hidden">
              <span>{fmt(metricas.palavras)} palavras</span>
              <span>{fmt(paginas)} pág.</span>
              <span>{fmt(laudas)} laudas</span>
              <span>{fmt(metricas.chars)} caracteres</span>
              <SeloSalvo chaves={chavesDoSelo} className="w-full [&>span:last-child]:whitespace-normal" />
            </p>
          )}
        </div>

        {/* Notas de margem: cartões (comentário) e lombadas (anotação) na altura do trecho; ficam no Deep focus */}
        {Object.keys(notas).length > 0 && painel === null && (
          <aside aria-label="Notas de margem" className="nao-imprime hidden w-72 shrink-0 pr-6 min-[75rem]:block">
            <MargemNotas
              doc={docRef.current}
              notas={notas}
              versao={versao}
              aoAbrir={abrirNota}
              aoApagar={removerNota}
              aoForma={(id, forma) => setNotas((ns) => ({ ...ns, [id]: { ...ns[id], forma } }))}
            />
          </aside>
        )}

        {/* Flutuantes sobre a folha */}
        {barraSel && editavel && !edNota && (
          <BarraSelecao
            estado={barraSel}
            abaixo={toque}
            larguraArea={areaRef.current?.clientWidth ?? 800}
            aoMarcar={grifar}
            aoLimpar={limparMarca}
            aoComentar={() => abrirNovaNota("comentario")}
            aoAnotar={() => abrirNovaNota("anotacao")}
          />
        )}
        {bloco && editavel && bloco.el.isConnected && (
          <MenuBloco
            bloco={bloco}
            aoEntrar={ficarNoBloco}
            aoSair={sairDoBloco}
            aoMudar={() => {
              aoEditar();
              setBloco((b) => (b && docRef.current && areaRef.current ? blocoDoAlvo(b.el, docRef.current, areaRef.current) : null));
            }}
            aoRemover={removerBloco}
            aoAjustarImagem={(el) => abrirEstudio(el)}
            aoTrocarVideo={(el) => (setBloco(null), setPainelVideo({ el, top: topoDe(el) }))}
          />
        )}
        {painelVideo && (
          <PainelVideo
            top={painelVideo.top}
            aoInserir={(v) => {
              preencherVideo(painelVideo.el, v);
              setPainelVideo(null);
              aoEditar();
            }}
            aoCancelar={() => setPainelVideo(null)}
          />
        )}
        {estudio && <EstudioImagem estudio={estudio} setEstudio={setEstudio} aoAplicar={() => void aplicarImagem()} aoCancelar={cancelarImagem} />}
        {edNota && (
          <PopoverNota
            ed={edNota}
            setEd={setEdNota}
            nota={edNota.id ? notas[edNota.id] : undefined}
            podeEditar={editavel}
            larguraArea={areaRef.current?.clientWidth ?? 800}
            citacao={toque ? trecho : undefined}
            aoSalvar={salvarNota}
            aoRemover={removerNota}
          />
        )}

        {/* Mapa mental e linha do tempo (lote G, item 7): como no zip, cobrem a folha; o texto segue aberto por baixo.
            T-025 (tarefa 7): como no original, o mapa vazio abre com o "Gerar do texto" (o documento vira mapa num clique);
            a seta da ilha volta ao texto; "Meus mapas" (o painel de mapas que saiu do menu do Charlie) abre aqui mesmo. */}
        {painel === "mapa" && !foco && (
          <div
            className={cn(
              "nao-imprime h-[calc(100dvh-var(--barra-h)-2.25rem)] min-h-[24rem] min-w-0 flex-1 max-md:h-[calc(100dvh-var(--barra-h)-3.5rem)] max-md:flex-none border-(--doc-linha) md:border-l",
              meusMapas ? "overflow-y-auto overscroll-contain bg-background" : "overflow-hidden",
            )}
          >
            {meusMapas ? (
              <MeusMapas
                pastaInicial={null}
                noEditor={{
                  aoAbrir: (id) => {
                    setMapaAberto(id === aba.id ? null : id);
                    setMeusMapas(false);
                  },
                  aoVoltar: () => setPainel(null),
                  rotuloVoltar: "Voltar ao texto",
                }}
              />
            ) : (
              (() => {
                const id = mapaAberto ?? aba.id;
                const doTexto = id === aba.id;
                const meta = doTexto ? null : metaDe(id);
                const estudo = meta?.estudoId ? porId(meta.estudoId) : null;
                const lerHtml = doTexto
                  ? () => docRef.current?.innerHTML ?? aba.html
                  : estudo
                    ? () => ler<EstudoSalvo>(chaveDoEstudo(estudo.id))?.html ?? estudo.conteudo
                    : undefined;
                return (
                  <FerramentaDoEstudo
                    key={id}
                    id={id}
                    titulo={doTexto ? aba.titulo : (meta?.titulo ?? "Mapa sem título")}
                    lerHtml={lerHtml}
                    vista={vistaMapa}
                    aoVista={setVistaMapa}
                    voltar={{ rotulo: "Voltar ao texto", aoClicar: () => setPainel(null) }}
                    extras={doTexto ? [] : [{ rotulo: "Mapa deste texto", aoClicar: () => setMapaAberto(null) }]}
                    acaoIlha={
                      <button type="button" className="mmib" title="Meus mapas" aria-label="Meus mapas" onClick={() => setMeusMapas(true)}>
                        <LayoutGrid size={17} aria-hidden />
                      </button>
                    }
                  />
                );
              })()
            )}
          </div>
        )}

        {/* Painel lateral: Expansão I.A (desktop) */}
        {painel === "ia" && !foco && (
          <aside className="nao-imprime hidden w-[22rem] shrink-0 border-l border-(--doc-linha) md:block">
            <div className="sticky top-(--barra-h) p-5">
              <PainelIA trecho={trecho} comErro={iaComErro} aoFechar={() => setPainel(null)} aoInserir={inserirRespostaIA} />
            </div>
          </aside>
        )}
      </div>

      {/* Painel no celular: folha de baixo */}
      <Sheet modal={false} open={painel === "ia" && !foco && soCelular()} onOpenChange={(a) => !a && setPainel(null)}>
        <SheetContent side="bottom" showCloseButton={false} className="vidro-casa-espesso max-h-[55dvh] gap-0 overflow-y-auto rounded-t-painel-lg p-5 md:hidden"
          onOpenAutoFocus={(e) => e.preventDefault()}
          onInteractOutside={(e) => e.preventDefault()}
        >
          <SheetTitle className="sr-only">Expansão I.A</SheetTitle>
          <SheetDescription className="sr-only">Painel do editor</SheetDescription>
          <PainelIA trecho={trecho} comErro={iaComErro} aoFechar={() => setPainel(null)} aoInserir={inserirRespostaIA} />
        </SheetContent>
      </Sheet>

      {/* ---------- Celular com toque (T-040, A1-a/A2-a/A4-a/A8): a barra presa ao teclado e os sheets "Aa" e "+".
          As mesmas ações da barra de composição e do rail do computador, na mesma ordem; nada disto existe ≥ 768 px. ---------- */}
      {toque && editavel && painel !== "mapa" && (
        <>
          <BarraToque
            escondida={sheetToque !== null}
            estado={{ b: estadoFmt.b, i: estadoFmt.i, u: estadoFmt.u, ul: estadoFmt.ul, textoAberto: sheetToque === "texto", inserirAberto: sheetToque === "inserir" }}
            acoes={{
              desfazer: () => cmd("undo"),
              refazer: () => cmd("redo"),
              texto: () => abrirSheet("texto"),
              negrito: () => cmd("bold"),
              italico: () => cmd("italic"),
              sublinhado: () => cmd("underline"),
              lista: () => cmd("insertUnorderedList"),
              inserir: () => abrirSheet("inserir"),
            }}
          />
          <SheetToque aberto={sheetToque === "texto"} aoFechar={() => setSheetToque(null)} titulo="Estilo do texto">
            <div className="flex flex-col gap-4">
              <GrupoToque rotulo="Família">
                <BotaoSheet rotulo="Serifa" on={familia === "serifa"} onClick={noSheet(() => setFamilia("serifa"))}>
                  <span className="leitura-charlie text-[17px]">Aa</span>
                </BotaoSheet>
                <BotaoSheet rotulo="Sem serifa" on={familia === "sem-serifa"} onClick={noSheet(() => setFamilia("sem-serifa"))}>
                  <span className="text-[16px]">Aa</span>
                </BotaoSheet>
              </GrupoToque>
              <GrupoToque rotulo="Títulos">
                {(["h1", "h2", "h3"] as const).map((id, i) => (
                  <BotaoSheet key={id} rotulo={`Título ${i + 1}`} on={estilo === id} onClick={noSheet(() => alternarEstilo(id))}>
                    <span className="leitura-charlie font-semibold" style={{ fontSize: 16.5 - i }}>
                      H<sup className="text-[9px]">{i + 1}</sup>
                    </span>
                  </BotaoSheet>
                ))}
              </GrupoToque>
              <GrupoToque rotulo="Corpo">
                {(["c1", "p", "c3"] as const).map((id, i) => (
                  <BotaoSheet key={id} rotulo={`Corpo ${i + 1}`} on={estilo === id} onClick={noSheet(() => aplicarEstilo(id))}>
                    <span className="leitura-charlie" style={{ fontSize: 16.5 - i }}>
                      C<sup className="text-[9px]">{i + 1}</sup>
                    </span>
                  </BotaoSheet>
                ))}
              </GrupoToque>
              <GrupoToque rotulo="Destaques de bloco">
                <BotaoSheet rotulo="Citação" on={estilo === "blockquote"} onClick={noSheet(() => alternarEstilo("blockquote"))}>
                  <span className="leitura-charlie text-[18px] leading-none">❝</span>
                </BotaoSheet>
                {EDITORIAIS.map((x) => (
                  <BotaoSheet key={x.id} rotulo={x.rotulo.split(" — ")[0]} on={estilo === x.id} onClick={noSheet(() => alternarEstilo(x.id))} icone={<IconeTraco d={x.d} tamanho={18} />} />
                ))}
              </GrupoToque>
              <GrupoToque rotulo="Caractere">
                <BotaoSheet rotulo="Negrito" on={estadoFmt.b} onClick={noSheet(() => cmd("bold"))} icone={<Bold size={18} strokeWidth={1.75} />} />
                <BotaoSheet rotulo="Itálico" on={estadoFmt.i} onClick={noSheet(() => cmd("italic"))} icone={<Italic size={18} strokeWidth={1.75} />} />
                <BotaoSheet rotulo="Sublinhado" on={estadoFmt.u} onClick={noSheet(() => cmd("underline"))} icone={<Underline size={18} strokeWidth={1.75} />} />
                <BotaoSheet rotulo="Tachado" on={estadoFmt.s} onClick={noSheet(() => cmd("strikeThrough"))} icone={<Strikethrough size={18} strokeWidth={1.75} />} />
                <BotaoSheet rotulo="Limpar" onClick={noSheet(() => cmd("removeFormat"))} icone={<Eraser size={18} strokeWidth={1.75} />} />
              </GrupoToque>
              <GrupoToque rotulo="Alinhamento">
                <BotaoSheet rotulo="Esquerda" on={estadoFmt.al === "left"} onClick={noSheet(() => cmd("justifyLeft"))} icone={<AlignLeft size={18} strokeWidth={1.75} />} />
                <BotaoSheet rotulo="Centro" on={estadoFmt.al === "center"} onClick={noSheet(() => cmd("justifyCenter"))} icone={<AlignCenter size={18} strokeWidth={1.75} />} />
                <BotaoSheet rotulo="Direita" on={estadoFmt.al === "right"} onClick={noSheet(() => cmd("justifyRight"))} icone={<AlignRight size={18} strokeWidth={1.75} />} />
                <BotaoSheet rotulo="Justificar" on={estadoFmt.al === "justify"} onClick={noSheet(() => cmd("justifyFull"))} icone={<AlignJustify size={18} strokeWidth={1.75} />} />
              </GrupoToque>
              <GrupoToque rotulo="Listas">
                <BotaoSheet rotulo="Marcadores" on={estadoFmt.ul} onClick={noSheet(() => cmd("insertUnorderedList"))} icone={<List size={18} strokeWidth={1.75} />} />
                <BotaoSheet rotulo="Numerada" on={estadoFmt.ol} onClick={noSheet(() => cmd("insertOrderedList"))} icone={<ListOrdered size={18} strokeWidth={1.75} />} />
              </GrupoToque>
              <GrupoToque rotulo="Inserir">
                <BotaoSheet rotulo="Divisor" onClick={noSheet(() => inserir("divisor"))} icone={<IconeTraco d={ICONE_DIVISOR} tamanho={18} />} />
                <BotaoSheet rotulo="Vídeo" onClick={noSheet(() => inserir("video"))} icone={<IconeYouTube />} />
                <BotaoSheet rotulo="Imagem" onClick={noSheet(() => inserir("imagem"))} icone={<ImageIcon size={18} strokeWidth={1.75} />} />
                <BotaoSheet rotulo="Tabela" onClick={noSheet(() => inserir("tabela"))} icone={<Table size={18} strokeWidth={1.75} />} />
                <BotaoSheet rotulo="Nota de rodapé" onClick={noSheet(inserirNotaRodape)} icone={<Superscript size={18} strokeWidth={1.75} />} />
              </GrupoToque>
              <GrupoToque rotulo="Documento">
                {FERRAMENTAS.map((f) => (
                  <BotaoSheet key={f.id} rotulo={"curto" in f ? f.curto : f.nome} on={ativoNoRail(f.id)} onClick={noSheet(() => ferramenta(f.id))} icone={<f.icone size={18} strokeWidth={1.75} />} />
                ))}
              </GrupoToque>
              <div role="group" aria-label="Métricas de produção" className="flex flex-col gap-2">
                <p className="t-rotulo px-1">Métricas de produção</p>
                <p className="t-legenda max-w-[30ch] px-1 [text-wrap:balance]">O mercado não tem padrão único de lauda — defina o seu.</p>
                {(
                  [
                    ["Caracteres por lauda", "charsPorLauda", 600, 3000],
                    ["Palavras por página", "palavrasPorPagina", 100, 800],
                  ] as const
                ).map(([rotulo, chave, min, max]) => (
                  <label key={chave} className="flex h-11 items-center justify-between gap-3 px-1 text-[14px] text-foreground">
                    {rotulo}
                    <input
                      type="number"
                      inputMode="numeric"
                      min={min}
                      max={max}
                      value={ajustes[chave]}
                      onChange={(e) => mudarAjustes({ [chave]: Math.max(1, +e.target.value || METRICAS_PADRAO[chave]) })}
                      className="num h-10 w-24 rounded-controle border border-linha-sutil bg-card px-2 text-right text-[15px] text-foreground outline-none focus:border-destaque"
                      data-sem-anel
                    />
                  </label>
                ))}
              </div>
            </div>
          </SheetToque>
          <SheetToque aberto={sheetToque === "inserir"} aoFechar={() => setSheetToque(null)} titulo="Inserir bloco">
            <p className="t-rotulo mb-1 px-1">Inserir</p>
            <div className="flex flex-col gap-0.5">
              <LinhaSheet rotulo="Divisor de páginas" icone={<IconeTraco d={ICONE_DIVISOR} tamanho={18} />} onClick={noSheet(() => inserir("divisor"))} />
              <LinhaSheet rotulo="Vídeo" descricao="YouTube ou Vimeo" icone={<IconeYouTube />} onClick={noSheet(() => inserir("video"))} />
              <LinhaSheet rotulo="Imagem" descricao="URL, arquivo ou colar" icone={<ImageIcon size={18} strokeWidth={1.75} />} onClick={noSheet(() => inserir("imagem"))} />
              <LinhaSheet rotulo="Tabela" descricao="3 × 3" icone={<Table size={18} strokeWidth={1.75} />} onClick={noSheet(() => inserir("tabela"))} />
              <LinhaSheet rotulo="Nota de rodapé" icone={<Superscript size={18} strokeWidth={1.75} />} onClick={noSheet(inserirNotaRodape)} />
            </div>
          </SheetToque>
        </>
      )}

      {/* ---------- Rodapé: métricas e status (desktop) ---------- */}
      {!foco && (
        <footer className="nao-imprime vidro-casa-fino fixed inset-x-0 bottom-0 z-30 hidden h-9 items-center gap-5 px-(--gutter) text-[12px] text-muted-foreground shadow-[inset_0_1px_0_var(--linha-sutil)] md:flex">
          <span className="num">
            <b className="font-semibold text-foreground">{fmt(metricas.palavras)}</b> palavras
          </span>
          <span className="num">
            <b className="font-semibold text-foreground">{fmt(paginas)}</b> pág.
          </span>
          <span className="num">
            <b className="font-semibold text-foreground">{fmt(laudas)}</b> laudas
          </span>
          <span className="num">{fmt(metricas.chars)} caracteres</span>
          <SeloSalvo chaves={chavesDoSelo} />
          <span className="ml-auto max-lg:hidden">tempo de leitura ~{minutos} min</span>
          <span className="inline-flex items-center gap-0.5 max-lg:ml-auto">
            <button type="button" onClick={() => setZoom((z) => Math.max(0, z - 1))} disabled={zoom === 0} title="Diminuir o texto (zoom)" aria-label="Diminuir o texto (zoom)" className="inline-flex size-7 items-center justify-center rounded-full hover:bg-item-hover hover:text-foreground disabled:opacity-40">
              <Minus size={13} aria-hidden />
            </button>
            <button type="button" onClick={() => setZoom(2)} className="num w-11 rounded-full py-0.5 text-center hover:bg-item-hover hover:text-foreground" aria-label="Voltar o zoom a 100%">
              {Math.round(ZOOM[zoom] * 100)}%
            </button>
            <button type="button" onClick={() => setZoom((z) => Math.min(ZOOM.length - 1, z + 1))} disabled={zoom === ZOOM.length - 1} title="Aumentar o texto (zoom)" aria-label="Aumentar o texto (zoom)" className="inline-flex size-7 items-center justify-center rounded-full hover:bg-item-hover hover:text-foreground disabled:opacity-40">
              <Plus size={13} aria-hidden />
            </button>
          </span>
        </footer>
      )}

    </div>
  );
}

/* ---------- Peças ---------- */

function Dica({ rotulo, lado = "bottom", children }: { rotulo: string; lado?: "bottom" | "right" | "top"; children: React.ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side={lado}>{rotulo}</TooltipContent>
    </Tooltip>
  );
}

function BotaoBarra({
  rotulo,
  icone: Icone,
  onClick,
  on,
  disabled,
  className,
}: {
  rotulo: string;
  icone: typeof Bold;
  onClick: () => void;
  on?: boolean;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <Dica rotulo={rotulo}>
      <button
        type="button"
        className={cn(btnBarra, "min-w-[30px]", on && "bg-item-ativo text-foreground", className)}
        aria-label={rotulo}
        aria-pressed={on}
        disabled={disabled}
        onMouseDown={(e) => e.preventDefault()}
        onClick={onClick}
      >
        <Icone size={16} strokeWidth={1.75} aria-hidden />
      </button>
    </Dica>
  );
}

/** Botão da barra com conteúdo próprio (H¹, C¹, ❝, ícones de traço). */
function BotaoEstilo({ rotulo, aria, on, disabled, onClick, children }: { rotulo: string; aria?: string; on?: boolean; disabled?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <Dica rotulo={rotulo}>
      <button
        type="button"
        className={cn(btnBarra, "min-w-[30px] px-1.5", on && "bg-item-ativo text-foreground")}
        aria-label={aria ?? rotulo}
        aria-pressed={on}
        disabled={disabled}
        onMouseDown={(e) => e.preventDefault()}
        onClick={onClick}
      >
        {children}
      </button>
    </Dica>
  );
}

function IconeYouTube() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
      <rect x="2.5" y="5" width="19" height="14" rx="4" fill="#e1463c" />
      <path d="M10.2 8.7l5.8 3.3-5.8 3.3Z" fill="#fff" />
    </svg>
  );
}

function Divisor() {
  /* vãos encurtados (04b): a barra de composição cabe numa linha a partir de ~1100 px; abaixo, quebra como no original */
  return <span className="mx-1 h-[18px] w-px shrink-0 bg-linha-sutil" aria-hidden />;
}

function Aparencia(p: {
  tema: Tema;
  setTema: (t: Tema) => void;
  familia: Familia;
  setFamilia: (f: Familia) => void;
  zoom: number;
  setZoom: (z: number) => void;
}) {
  const temas: { id: Tema; nome: string; fundo: string; tinta: string }[] = [
    { id: "papel", nome: "Claro", fundo: "#fffdf9", tinta: "#1f1828" },
    { id: "sepia", nome: "Sépia", fundo: "#f3e9d6", tinta: "#33271a" },
    { id: "escuro", nome: "Escuro", fundo: "#17131c", tinta: "#f2eee7" },
  ];
  return (
    <Popover>
      <Dica rotulo="Aparência">
        <PopoverTrigger className={btn.icone} aria-label="Aparência do documento">
          <IconeVivo icone={Type} tamanho={18} />
        </PopoverTrigger>
      </Dica>
      <PopoverContent align="end" className={cn(vidroMenu, "flex w-72 flex-col gap-4 p-4")}>
        <div className="flex flex-col gap-2">
          <p className="t-rotulo">Tema</p>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Tema">
            {temas.map((t) => (
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={p.tema === t.id}
                onClick={() => p.setTema(t.id)}
                className={cn(
                  "flex flex-col items-center gap-1.5 rounded-controle-lg p-1.5 text-[12.5px] transition-colors",
                  p.tema === t.id ? "bg-item-ativo text-foreground" : "text-ink-body hover:bg-item-hover",
                )}
              >
                <span
                  className="flex h-10 w-full items-center justify-center rounded-[8px] font-display text-[17px] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)]"
                  style={{ background: t.fundo, color: t.tinta }}
                  aria-hidden
                >
                  Aa
                </span>
                {t.nome}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <p className="t-rotulo">Fonte</p>
          <div className="grid grid-cols-2 gap-1 rounded-controle bg-controle-sec p-0.5" role="radiogroup" aria-label="Fonte">
            {(
              [
                ["serifa", "Serifa"],
                ["sem-serifa", "Sem Serifa"],
              ] as const
            ).map(([id, nome]) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={p.familia === id}
                onClick={() => p.setFamilia(id)}
                className={cn(
                  "h-8 rounded-[8px] text-[13px] transition-[background-color,box-shadow]",
                  id === "serifa" && "leitura-charlie text-[14px]",
                  p.familia === id ? "bg-card text-foreground shadow-suave" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {nome}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-between gap-2">
          <p className="t-rotulo">Tamanho</p>
          <span className="inline-flex items-center gap-1">
            <button type="button" className={btn.iconeSm} onClick={() => p.setZoom(Math.max(0, p.zoom - 1))} disabled={p.zoom === 0} aria-label="Diminuir o texto (zoom)">
              <Minus size={14} aria-hidden />
            </button>
            <span className="num w-12 text-center text-[13px]">{Math.round(ZOOM[p.zoom] * 100)}%</span>
            <button type="button" className={btn.iconeSm} onClick={() => p.setZoom(Math.min(ZOOM.length - 1, p.zoom + 1))} disabled={p.zoom === ZOOM.length - 1} aria-label="Aumentar o texto (zoom)">
              <Plus size={14} aria-hidden />
            </button>
          </span>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function AjustesDeMetricas({ ajustes, mudar }: { ajustes: AjustesMetricas; mudar: (p: Partial<AjustesMetricas>) => void }) {
  const campo = "num h-8 w-20 rounded-controle border border-linha-sutil bg-card px-2 text-right text-[13px] text-foreground outline-none focus:border-destaque";
  return (
    <Popover>
      <Dica rotulo="Ajustes de métricas" lado="right">
        <PopoverTrigger
          aria-label="Ajustes de métricas"
          className="alvo inline-flex h-10 shrink-0 items-center justify-center rounded-controle px-3 text-(--doc-suave) transition-colors hover:bg-[color-mix(in_srgb,var(--doc-tinta)_5%,transparent)] hover:text-(--doc-tinta) data-[state=open]:bg-[color-mix(in_srgb,var(--doc-tinta)_9%,transparent)] data-[state=open]:text-(--doc-tinta) md:size-10 md:px-0"
        >
          <IconeVivo icone={Settings2} tamanho={18} />
        </PopoverTrigger>
      </Dica>
      <PopoverContent side="right" align="end" className={cn(vidroMenu, "flex w-72 flex-col gap-3 p-4")}>
        <div>
          <p className="t-subtitulo text-[14px]">Métricas de produção</p>
          <p className="t-legenda mt-1">O mercado não tem padrão único de lauda — defina o seu.</p>
        </div>
        <label className="flex items-center justify-between gap-3 text-[13px] text-foreground">
          Caracteres por lauda
          <input
            type="number"
            min={600}
            max={3000}
            value={ajustes.charsPorLauda}
            onChange={(e) => mudar({ charsPorLauda: Math.max(1, +e.target.value || METRICAS_PADRAO.charsPorLauda) })}
            className={campo}
            data-sem-anel
          />
        </label>
        <label className="flex items-center justify-between gap-3 text-[13px] text-foreground">
          Palavras por página
          <input
            type="number"
            min={100}
            max={800}
            value={ajustes.palavrasPorPagina}
            onChange={(e) => mudar({ palavrasPorPagina: Math.max(1, +e.target.value || METRICAS_PADRAO.palavrasPorPagina) })}
            className={campo}
            data-sem-anel
          />
        </label>
      </PopoverContent>
    </Popover>
  );
}

function PainelIA({ trecho, comErro, aoFechar, aoInserir }: { trecho: string; comErro: boolean; aoFechar: () => void; aoInserir: (acao: string) => void }) {
  const [estado, setEstado] = useState<{ fase: "nada" | "pensando" | "pronto" | "erro"; acao?: string }>({ fase: "nada" });
  const pedir = (acao: string) => {
    setEstado({ fase: "pensando", acao });
    setTimeout(() => setEstado({ fase: comErro ? "erro" : "pronto", acao }), 1600);
  };
  const curto = trecho.length > 280 ? `${trecho.slice(0, 280)}…` : trecho;
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-3">
        <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-controle bg-destaque-suave text-destaque">
          <Sparkles size={17} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="t-subtitulo">Expansão I.A</h2>
          <p className="t-legenda mt-1">Selecione um trecho para explicar, resumir ou expandir. A I.A pensa antes de escrever — cada ação leva de alguns segundos a ~1 minuto.</p>
        </div>
        <button type="button" onClick={aoFechar} className={btn.iconeSm} aria-label="Fechar painel">
          <X size={16} aria-hidden />
        </button>
      </div>
      {curto ? (
        <blockquote className="leitura-charlie rounded-controle-lg bg-controle-sec px-3.5 py-3 text-[14.5px] leading-relaxed text-foreground italic">“{curto}”</blockquote>
      ) : (
        <p className="t-legenda rounded-controle-lg border border-dashed border-linha-sutil px-3.5 py-4 text-center">
          Nenhum trecho selecionado. {/* proposta de texto */}
        </p>
      )}
      <div className="grid grid-cols-3 gap-2">
        {["Explicar", "Resumir", "Expandir"].map((a) => (
          <button key={a} type="button" disabled={!curto || estado.fase === "pensando"} onClick={() => pedir(a)} className={cn(btn.secundario, "h-9 px-2 text-[13px]", estado.acao === a && estado.fase !== "nada" && "bg-item-ativo")}>
            {a}
          </button>
        ))}
      </div>
      {estado.fase === "pensando" && (
        <div className="flex flex-col gap-2" aria-live="polite">
          <p className="t-rotulo">Pensando… {/* proposta de texto */}</p>
          <span className="h-3 w-full animate-pulse rounded-full bg-controle-sec" />
          <span className="h-3 w-4/5 animate-pulse rounded-full bg-controle-sec" />
          <span className="h-3 w-3/5 animate-pulse rounded-full bg-controle-sec" />
        </div>
      )}
      {estado.fase === "pronto" && (
        <div className="entra flex flex-col gap-2 rounded-painel bg-card p-4" aria-live="polite">
          <p className="t-rotulo">
            {estado.acao} <span data-rotulo-exemplo>· resposta de exemplo</span>
          </p>
          {respostaMockIA(estado.acao ?? "", trecho).map((p) => (
            <p key={p} className="leitura-charlie text-[15px] leading-relaxed text-ink-body">{p}</p>
          ))}
          <div className="mt-1 flex gap-2">
            <button type="button" className={cn(btn.secundario, "h-8 px-3 text-[13px]")} onClick={() => estado.acao && aoInserir(estado.acao)}>
              Inserir no texto {/* proposta de texto */}
            </button>
            <button type="button" className={cn(btn.fantasma, "h-8 px-3 text-[13px]")} onClick={() => toast("Copiado")}>
              Copiar
            </button>
          </div>
        </div>
      )}
      {estado.fase === "erro" && (
        <div className="entra flex flex-col items-start gap-3 rounded-painel bg-[color-mix(in_srgb,var(--destructive)_7%,transparent)] p-4" role="alert">
          <p className="text-[14px] text-foreground">Não foi possível consultar a I.A agora.</p>
          <button type="button" className={cn(btn.secundario, "h-8 px-3 text-[13px]")} onClick={() => estado.acao && pedir(estado.acao)}>
            Tentar de novo {/* proposta de texto */}
          </button>
        </div>
      )}
    </div>
  );
}

/* ---------- utilidades de DOM ---------- */

function blocoDe(no: Node, raiz: HTMLElement): HTMLElement | null {
  let n: Node | null = no;
  while (n && n.parentNode !== raiz) n = n.parentNode;
  return n instanceof HTMLElement ? n : null;
}
function estiloDoBloco(b: HTMLElement | null) {
  if (!b) return "p";
  const tag = b.tagName.toLowerCase();
  if (["h1", "h2", "h3", "blockquote"].includes(tag)) return tag;
  return CLASSES_BLOCO.find((c) => b.classList.contains(c)) ?? "p";
}
function soCelular() {
  return typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches;
}

