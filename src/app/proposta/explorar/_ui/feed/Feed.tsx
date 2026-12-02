"use client";

/* eslint-disable @next/next/no-img-element */
import { useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowDownWideNarrow, Bookmark, ChevronDown, ChevronLeft, ChevronRight, Layers, Search, Tag, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { SimboloCasa } from "@/components/casa";
import { achar, arteDa, fracao, hrefDe, previa } from "../../../inicio/_dados/catalogo";
import { CapaArte } from "../../../inicio/_ui/CapaArte";
import { useSalvos } from "../../../inicio/_dados/salvos";
import { ListaDeSalvos } from "../../../salvos/_ui/Salvos";
import { Gaveta, type CapaDaEstante } from "../v2/Estante";
import { Thumb } from "../../../inicio/_ui/Thumb";
import { useMovimentoReduzido } from "../../../inicio/_ui/movimento";
import { CATEGORIAS, FORMATOS, ORDENS, type Filtros, type Formato, type IdCat, type Ordem } from "../catalogo/dados";
import { aulas as todasAsAulas, colecoes, contagemDaColecao, cursos as todosOsCursos, filtrar, ordenar, type Aula, type Colecao, type Curso } from "./dados";
import { GradeDeSequencias, MetaSequencias, useStories } from "../../../inicio/_ui/stories/Bolinhas";
import type { Conteudo } from "../../../inicio/_dados/tipos";
import { TogglesVidro } from "./TogglesVidro";
import "./feed.css";

/* Explorar, "cursos em cima e o feed" (Figma, §J81 a §J83; (imagem-conceito),
   com as capas em 16:9 exato e o título pequeno). De cima para baixo: o título, a fileira dos cursos (as séries com
   mais de uma aula, capa grande e o nome num vidro escuro), a linha de controle (busca à esquerda; à direita a
   contagem e os três seletores fundidos na gosma do menu do topo) e o feed: todas as aulas soltas numa grade só, sem
   divisória nem agrupamento, 20 de cada vez. Os filtros ficam no endereço (?q, ?formato, ?categoria, ?ordem), lidos só
   no cliente (export estático), como no catálogo anterior, de onde vêm as listas e as regras.
   Junção na dev (§136): a capa de um curso abre o painel do curso por dentro (§131, a Gaveta da estante) logo abaixo
   da fileira, e as Sequências abrem as nossas bolinhas e o visor (§129); os Salvos (§132) entram como mais um seletor
   no vidro (?aba=salvos), com a lista dos Salvos da Minha Casa no lugar do feed; mexer num filtro ou na busca volta ao
   feed. A marca d'água das capas dos cursos é o símbolo da casa nosso.
   Por coleção (§148, no lugar do bento de vidro do §145, desfeito): sem busca nem filtro, a grade se quebra por
   coleção, com um título pequeno (h3) e as aulas dela logo abaixo, nos mesmos cards; com busca ou filtro, a grade
   única de sempre. */

const PADRAO: Filtros = { q: "", formato: "todos", cat: "todas", ordem: "recentes" };
const ehFormato = (s: string | null): s is Formato => FORMATOS.some((f) => f.id === s);
const ehCat = (s: string | null): s is IdCat => CATEGORIAS.some((c) => c.id === s);
const ehOrdem = (s: string | null): s is Ordem => ORDENS.some((o) => o.id === s);
const LOTE = 20;

type Seletor = "formato" | "cat" | "ordem";

export function Feed({ semCapa }: { semCapa: string[] }) {
  const capasQueFaltam = useMemo(() => new Set(semCapa), [semCapa]);
  const cursos = useMemo(() => todosOsCursos(), []);
  const todas = useMemo(() => todasAsAulas(), []);
  const [q, setQ] = useState(PADRAO.q);
  const [formato, setFormato] = useState<Formato>(PADRAO.formato);
  const [cat, setCat] = useState<IdCat | "todas">(PADRAO.cat);
  const [ordem, setOrdem] = useState<Ordem>(PADRAO.ordem);
  const busca = useDeferredValue(q);
  /* os Salvos (§132): um modo; qualquer filtro ou busca volta ao feed */
  const [salvos, setSalvos] = useState(false);
  const { ids: idsSalvos } = useSalvos();
  const nSalvos = idsSalvos.filter((id) => achar(id)).length;
  const noFeed =
    <T,>(f: (v: T) => void) =>
    (v: T) => {
      setSalvos(false);
      f(v);
    };
  const filtros: Filtros = { q: busca, formato, cat, ordem };
  const lista = useMemo(() => ordenar(filtrar(todas, { q: busca, formato, cat, ordem }), ordem), [todas, busca, formato, cat, ordem]);
  /* sem busca nem filtro, a grade quebrada por coleção (§148); com busca ou filtro, a grade única */
  const porColecao = !busca.trim() && formato === "todos" && cat === "todas";

  /* O endereço guarda os filtros (voltar e compartilhar). Lê uma vez ao montar; depois só escreve. */
  const leu = useRef(false);
  useEffect(() => {
    const u = new URLSearchParams(window.location.search);
    if (!leu.current) {
      leu.current = true;
      setQ(u.get("q") ?? "");
      const f = u.get("formato");
      const c = u.get("categoria");
      const o = u.get("ordem");
      if (ehFormato(f)) setFormato(f);
      if (ehCat(c)) setCat(c);
      if (ehOrdem(o)) setOrdem(o);
      if (u.get("aba") === "salvos") setSalvos(true);
      return;
    }
    const por = (k: string, v: string, padrao: string) => (v && v !== padrao ? u.set(k, v) : u.delete(k));
    por("q", busca.trim(), "");
    por("formato", formato, PADRAO.formato);
    por("categoria", cat, PADRAO.cat);
    por("ordem", ordem, PADRAO.ordem);
    por("aba", salvos ? "salvos" : "", "");
    const qs = u.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}${window.location.hash}`);
  }, [busca, formato, cat, ordem, salvos]);

  const limpar = () => {
    setQ("");
    setFormato("todos");
    setCat("todas");
  };

  return (
    <div className="feed flex flex-col">
      <h1 className="feed-titulo text-foreground">
        Explore a <em>sua</em> casa
      </h1>

      <Cursos cursos={cursos} semCapa={capasQueFaltam} />

      <Controles
        q={q}
        setQ={noFeed(setQ)}
        filtros={filtros}
        todas={todas}
        total={lista.length}
        setFormato={noFeed(setFormato)}
        setCat={noFeed(setCat)}
        setOrdem={noFeed(setOrdem)}
        salvos={{ on: salvos, n: nSalvos, alternar: () => setSalvos((v) => !v) }}
      />

      {salvos ? (
        <div className="feed-troca mt-5 lg:mt-6">
          <ListaDeSalvos origem="casa" semCapa={capasQueFaltam} />
        </div>
      ) : lista.length === 0 ? (
        <Vazio limpar={limpar} />
      ) : porColecao ? (
        <Colecoes key={ordem} lista={lista} ordem={ordem} semCapa={capasQueFaltam} />
      ) : (
        <Grade key={`${busca}|${formato}|${cat}|${ordem}`} lista={lista} semCapa={capasQueFaltam} />
      )}
    </div>
  );
}

/* ---------- Cursos ---------- */

function Cursos({ cursos, semCapa }: { cursos: Curso[]; semCapa: Set<string> }) {
  const faixa = useRef<HTMLUListElement>(null);
  const reduzido = useMovimentoReduzido();
  /* o painel do curso por dentro (§131): um aberto por vez, logo abaixo da fileira; o foco entra nele ao abrir */
  const [aberto, setAberto] = useState<string | null>(null);
  const focar = useRef(false);
  const atual = cursos.find((c) => c.item.id === aberto);
  const capaDoPainel: CapaDaEstante | null = atual
    ? { id: atual.item.id, item: atual.item, aulas: atual.item.filhos ?? [], marcadas: null, abre: true }
    : null;
  const rolar = (dir: 1 | -1) => {
    const el = faixa.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: reduzido ? "auto" : "smooth" });
  };
  return (
    <section aria-labelledby="feed-cursos-t" className="group/fileira mt-3 flex flex-col gap-3 lg:mt-3.5">
      <div className="flex items-end justify-between gap-4">
        <h2 id="feed-cursos-t" className="t-subtitulo flex items-center gap-2.5 text-foreground">
          <span aria-hidden className="size-[7px] shrink-0 rotate-45 bg-detalhe" />
          Cursos
        </h2>
        <div className="hidden items-center gap-1 opacity-0 transition-opacity duration-200 group-focus-within/fileira:opacity-100 group-hover/fileira:opacity-100 lg:flex">
          <button type="button" onClick={() => rolar(-1)} aria-label="Voltar a fileira" className="grid size-8 place-items-center rounded-full bg-controle-sec text-ink-body hover:bg-controle-sec-hover hover:text-foreground">
            <ChevronLeft size={16} strokeWidth={1.75} aria-hidden />
          </button>
          <button type="button" onClick={() => rolar(1)} aria-label="Avançar a fileira" className="grid size-8 place-items-center rounded-full bg-controle-sec text-ink-body hover:bg-controle-sec-hover hover:text-foreground">
            <ChevronRight size={16} strokeWidth={1.75} aria-hidden />
          </button>
        </div>
      </div>
      <ul
        ref={faixa}
        className="feed-fileira -mx-(--gutter) flex snap-x snap-mandatory scroll-px-(--gutter) gap-3 overflow-x-auto px-(--gutter) pb-1 sm:gap-4"
      >
        {cursos.map((c) => (
          <li key={c.item.id} className="shrink-0 snap-start" style={{ width: "var(--w-curso)" }}>
            <CartaoCurso
              c={c}
              aberto={c.item.id === aberto}
              controla={c.item.id === aberto ? "feed-painel" : undefined}
              aoAbrir={() => {
                focar.current = c.item.id !== aberto;
                setAberto((a) => (a === c.item.id ? null : c.item.id));
              }}
            />
          </li>
        ))}
      </ul>
      {capaDoPainel && (
        <ul className="feed-painel est-grade grid grid-cols-1">
          <Gaveta
            key={capaDoPainel.id}
            id="feed-painel"
            capa={capaDoPainel}
            coluna={0}
            cols={1}
            fase="aberta"
            reduzido={reduzido}
            semCapa={semCapa}
            focar={focar}
            fechar={() => setAberto(null)}
          />
        </ul>
      )}
    </section>
  );
}

/** A capa de um curso: abre o painel dele (§131); Ctrl/⌘-clique segue para a página do curso. */
function CartaoCurso({ c, aberto, controla, aoAbrir }: { c: Curso; aberto: boolean; controla?: string; aoAbrir: () => void }) {
  const arte = arteDa(c.item);
  return (
    <Link
      href={hrefDe(c.item)}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
        e.preventDefault();
        aoAbrir();
      }}
      role="button"
      aria-expanded={aberto}
      aria-controls={controla}
      data-capa-serie={c.item.id}
      data-aberto={aberto || undefined}
      className="feed-curso feed-foco relative block overflow-hidden outline-none"
      style={{ aspectRatio: "16 / 9" }}
    >
      {arte ? (
        /* a arte sem texto com o título em CSS (§140): o nome e a meta moram na própria capa, sem o vidro de baixo */
        <CapaArte arte={arte.src} titulo={arte.titulo} sobre={arte.sobre} imgClassName="feed-curso-img">
          <span className="num truncate text-[12px] text-white/75 sm:text-[13px]">{c.meta}</span>
        </CapaArte>
      ) : (
        <>
          <img src={c.capa} alt="" decoding="async" className="feed-curso-img absolute inset-0 size-full object-cover" />
          <span className="feed-curso-vidro absolute inset-x-0 bottom-0 flex flex-col gap-0.5 px-3.5 pt-2.5 pb-3 sm:gap-1 sm:px-5 sm:pt-3.5 sm:pb-4">
            <span className="feed-curso-nome line-clamp-2 text-[17px] leading-[1.15] text-white sm:text-[21px]">{c.titulo}</span>
            <span className="num truncate text-[12px] text-white/70 sm:text-[13px]">{c.meta}</span>
          </span>
        </>
      )}
      <SimboloCasa tamanho={20} className="absolute top-3.5 right-4 text-white/25" />
    </Link>
  );
}

/* ---------- Controles ---------- */

function Controles({
  q,
  setQ,
  filtros,
  todas,
  total,
  setFormato,
  setCat,
  setOrdem,
  salvos,
}: {
  q: string;
  setQ: (v: string) => void;
  filtros: Filtros;
  todas: Aula[];
  total: number;
  setFormato: (f: Formato) => void;
  setCat: (c: IdCat | "todas") => void;
  setOrdem: (o: Ordem) => void;
  salvos: { on: boolean; n: number; alternar: () => void };
}) {
  const caixa = useRef<HTMLDivElement>(null);
  const [aberto, setAberto] = useState<{ qual: Seletor; botao: HTMLButtonElement } | null>(null);
  const contagem = (
    <p className="num shrink-0 text-[13px] whitespace-nowrap text-muted-foreground" aria-live="polite">
      {salvos.on ? (
        <>
          {salvos.n} {salvos.n === 1 ? "salvo" : "salvos"}
        </>
      ) : (
        <>
          {total} {total === 1 ? "aula" : "aulas"}
        </>
      )}
    </p>
  );

  /* contagem de cada opção: os outros filtros valendo, o deste seletor solto */
  const porFormato = useMemo(() => {
    const base = filtrar(todas, filtros, "formato");
    return Object.fromEntries(FORMATOS.map((f) => [f.id, f.id === "todos" ? base.length : base.filter((i) => i.formato === f.id).length]));
  }, [todas, filtros.q, filtros.cat]); // eslint-disable-line react-hooks/exhaustive-deps
  const porCat = useMemo(() => {
    const base = filtrar(todas, filtros, "cat");
    return Object.fromEntries([["todas", base.length], ...CATEGORIAS.map((c) => [c.id, base.filter((i) => i.cat === c.id).length])]);
  }, [todas, filtros.q, filtros.formato]); // eslint-disable-line react-hooks/exhaustive-deps

  const abrir = (qual: Seletor) => (e: React.MouseEvent<HTMLButtonElement>) => {
    const botao = e.currentTarget;
    setAberto((a) => (a?.qual === qual ? null : { qual, botao }));
  };
  const fechar = useCallback(
    (foco = false) => {
      if (foco) aberto?.botao.focus();
      setAberto(null);
    },
    [aberto],
  );

  const nomeFormato = FORMATOS.find((f) => f.id === filtros.formato)!.nome;
  const nomeCat = CATEGORIAS.find((c) => c.id === filtros.cat)?.nome;
  const nomeOrdem = ORDENS.find((o) => o.id === filtros.ordem)!.nome;

  return (
    <div ref={caixa} className="relative mt-7 flex flex-col gap-3 lg:mt-8 xl:flex-row xl:items-center xl:justify-between xl:gap-6">
      <CampoBusca valor={q} mudar={setQ} />
      <div className="flex min-w-0 flex-col gap-2 xl:flex-row xl:items-center xl:gap-5">
        <span className="hidden xl:block">{contagem}</span>
        <div className="tv-rolo -mx-(--gutter) overflow-x-auto px-(--gutter) xl:mx-0 xl:overflow-visible xl:px-0">
          <TogglesVidro rotulo="Filtros" className="w-max">
            <Segmento
              icone={<Layers size={17} strokeWidth={1.75} aria-hidden />}
              rotulo={filtros.formato === "todos" ? "Formatos" : nomeFormato}
              descricao="Formato"
              ativo={filtros.formato !== "todos"}
              aberto={aberto?.qual === "formato"}
              onClick={abrir("formato")}
              limpar={() => setFormato("todos")}
            />
            <Segmento
              icone={<Tag size={17} strokeWidth={1.75} aria-hidden />}
              rotulo={nomeCat ?? "Categorias"}
              descricao="Categoria"
              ativo={filtros.cat !== "todas"}
              aberto={aberto?.qual === "cat"}
              onClick={abrir("cat")}
              limpar={() => setCat("todas")}
            />
            <Segmento
              icone={<ArrowDownWideNarrow size={17} strokeWidth={1.75} aria-hidden />}
              rotulo={nomeOrdem}
              descricao="Ordem"
              aberto={aberto?.qual === "ordem"}
              onClick={abrir("ordem")}
            />
            {/* os Salvos (§132), mais um seletor no mesmo vidro: liga e desliga (texto do produto) */}
            <div data-segmento data-ativo={salvos.on ? "" : undefined} className="tv-seg relative flex items-center">
              <button
                type="button"
                aria-pressed={salvos.on}
                onClick={salvos.alternar}
                className="tv-botao feed-foco inline-flex items-center gap-2 pr-3 pl-3.5 text-foreground outline-none sm:pr-3.5"
              >
                <span className="tv-icone">
                  <Bookmark size={17} strokeWidth={1.75} fill={salvos.on ? "currentColor" : "none"} aria-hidden />
                </span>
                <span className="whitespace-nowrap">Salvos</span>
                {salvos.n > 0 && <span className="num text-[12.5px] text-muted-foreground">{salvos.n}</span>}
              </button>
            </div>
          </TogglesVidro>
        </div>
        <span className="xl:hidden">{contagem}</span>
      </div>

      {aberto && (
        <Menu
          key={aberto.qual}
          caixa={caixa}
          botao={aberto.botao}
          fechar={fechar}
          rotulo={aberto.qual === "formato" ? "Formatos" : aberto.qual === "cat" ? "Categorias" : "Ordem"}
          opcoes={
            aberto.qual === "formato"
              ? FORMATOS.map((f) => ({ id: f.id, nome: f.nome, n: porFormato[f.id] }))
              : aberto.qual === "cat"
                ? [{ id: "todas", nome: "Todas", n: porCat.todas }, ...CATEGORIAS.map((c) => ({ id: c.id, nome: c.nome, n: porCat[c.id] }))]
                : ORDENS.map((o) => ({ id: o.id, nome: o.nome }))
          }
          ativo={aberto.qual === "formato" ? filtros.formato : aberto.qual === "cat" ? filtros.cat : filtros.ordem}
          escolher={(id) => {
            if (aberto.qual === "formato") setFormato(id as Formato);
            else if (aberto.qual === "cat") setCat(id as IdCat | "todas");
            else setOrdem(id as Ordem);
            fechar(true);
          }}
        />
      )}
    </div>
  );
}

function Segmento({
  icone,
  rotulo,
  descricao,
  ativo,
  aberto,
  onClick,
  limpar,
}: {
  icone: React.ReactNode;
  rotulo: string;
  descricao: string;
  ativo?: boolean;
  aberto: boolean;
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
  limpar?: () => void;
}) {
  return (
    <div data-segmento data-ativo={ativo ? "" : undefined} className="tv-seg relative flex items-center">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={aberto}
        aria-label={`${descricao}: ${rotulo}`}
        onClick={onClick}
        className={cn("tv-botao feed-foco inline-flex items-center gap-2 pl-3.5 text-foreground outline-none", ativo && limpar ? "pr-9" : "pr-3 sm:pr-3.5")}
      >
        <span className="tv-icone">{icone}</span>
        <span className="whitespace-nowrap">{rotulo}</span>
        {!(ativo && limpar) && <ChevronDown size={15} strokeWidth={1.75} aria-hidden className="hidden text-muted-foreground sm:block" />}
      </button>
      {ativo && limpar && (
        <button
          type="button"
          onClick={limpar}
          aria-label={`Limpar ${descricao.toLowerCase()}`}
          className="feed-foco absolute top-1/2 right-[7px] grid size-7 -translate-y-1/2 place-items-center rounded-full text-foreground/80 transition-colors outline-none hover:bg-white/10 hover:text-foreground"
        >
          <X size={14} strokeWidth={2} aria-hidden />
        </button>
      )}
    </div>
  );
}

function Menu({
  caixa,
  botao,
  fechar,
  rotulo,
  opcoes,
  ativo,
  escolher,
}: {
  caixa: React.RefObject<HTMLDivElement | null>;
  botao: HTMLButtonElement;
  fechar: (foco?: boolean) => void;
  rotulo: string;
  opcoes: { id: string; nome: string; n?: number }[];
  ativo: string;
  escolher: (id: string) => void;
}) {
  const menu = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left?: number; right?: number } | null>(null);

  /* debaixo do seletor, alinhado pela borda do lado em que ele está (o da direita não sai da tela) */
  useLayoutEffect(() => {
    const c = caixa.current?.getBoundingClientRect();
    const b = botao.getBoundingClientRect();
    if (!c) return;
    const top = b.bottom - c.top + 10;
    const segmento = botao.parentElement?.getBoundingClientRect() ?? b;
    if (segmento.left + segmento.width / 2 > c.left + c.width / 2) setPos({ top, right: Math.max(0, c.right - segmento.right) });
    else setPos({ top, left: Math.max(0, Math.min(segmento.left - c.left, c.width - 240)) });
  }, [caixa, botao]);

  useEffect(() => {
    const itens = () => [...(menu.current?.querySelectorAll<HTMLButtonElement>("[role=menuitemradio]") ?? [])];
    (itens().find((i) => i.getAttribute("aria-checked") === "true") ?? itens()[0])?.focus({ preventScroll: true });
    const fora = (e: PointerEvent) => {
      const alvo = e.target as Node;
      if (menu.current?.contains(alvo) || botao.contains(alvo)) return;
      fechar();
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        fechar(true);
        return;
      }
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "Home" && e.key !== "End") return;
      const l = itens();
      const i = l.indexOf(document.activeElement as HTMLButtonElement);
      e.preventDefault();
      const prox = e.key === "Home" ? 0 : e.key === "End" ? l.length - 1 : (i + (e.key === "ArrowDown" ? 1 : -1) + l.length) % l.length;
      l[prox]?.focus();
    };
    window.addEventListener("pointerdown", fora);
    window.addEventListener("keydown", tecla);
    return () => {
      window.removeEventListener("pointerdown", fora);
      window.removeEventListener("keydown", tecla);
    };
  }, [botao, fechar]);

  return (
    <div
      ref={menu}
      role="menu"
      aria-label={rotulo}
      className={cn(
        "gota feed-menu absolute z-50 flex w-60 flex-col gap-0.5 rounded-[22px] p-1.5",
        pos?.right !== undefined ? "origin-top-right" : "origin-top-left",
        !pos && "invisible",
      )}
      style={pos ?? undefined}
    >
      {opcoes.map((o) => (
        <button
          key={o.id}
          type="button"
          role="menuitemradio"
          aria-checked={o.id === ativo}
          onClick={() => escolher(o.id)}
          className="feed-opcao gota-item flex h-10 w-full items-center justify-between gap-3 rounded-full px-3.5 text-left text-[14px] text-foreground"
        >
          <span className="truncate">{o.nome}</span>
          {o.n !== undefined && <span className="feed-opcao-n num shrink-0 text-[12.5px] text-muted-foreground">{o.n}</span>}
        </button>
      ))}
    </div>
  );
}

function CampoBusca({ valor, mudar }: { valor: string; mudar: (v: string) => void }) {
  const campo = useRef<HTMLInputElement>(null);
  return (
    <div role="search" className="feed-busca relative h-11 w-full shrink-0 rounded-[14px] sm:max-w-[420px] xl:w-[360px]">
      <label htmlFor="feed-busca" className="sr-only">
        Buscar na Minha Casa
      </label>
      <Search size={18} strokeWidth={1.75} aria-hidden className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted-foreground" />
      <input
        ref={campo}
        id="feed-busca"
        type="search"
        value={valor}
        onChange={(e) => mudar(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && valor) {
            e.preventDefault();
            mudar("");
          }
        }}
        placeholder="Buscar na Minha Casa"
        autoComplete="off"
        spellCheck={false}
        className="h-full w-full rounded-[14px] bg-transparent pr-11 pl-11 text-[15px] text-foreground outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
      />
      {valor && (
        <button
          type="button"
          onClick={() => {
            mudar("");
            campo.current?.focus();
          }}
          aria-label="Limpar a busca"
          className="feed-foco absolute top-1/2 right-1.5 grid size-8 -translate-y-1/2 place-items-center rounded-full text-muted-foreground transition-colors outline-none hover:bg-item-hover hover:text-foreground"
        >
          <X size={16} strokeWidth={1.75} aria-hidden />
        </button>
      )}
    </div>
  );
}

/* ---------- O feed ---------- */

/** Rolagem infinita: o marcador perto do fim entrou na tela, aparecem as capas vazias do próximo lote e, logo depois,
    o lote. O observador renasce a cada lote: se o marcador ainda estiver à vista, o próximo vem em seguida. `passo`: de
    quantos em quantos (aulas na grade única; coleções no feed por coleção). */
function useLote(total: number, passo = LOTE) {
  const [n, setN] = useState(passo);
  const [carregando, setCarregando] = useState(false);
  const fim = useRef<HTMLDivElement>(null);
  const temMais = n < total;
  useEffect(() => {
    const el = fim.current;
    if (!el || !temMais || carregando) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return;
        io.disconnect();
        setCarregando(true);
      },
      { rootMargin: "0px 0px 240px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [n, temMais, carregando]);
  useEffect(() => {
    if (!carregando) return;
    const t = window.setTimeout(() => {
      setN((v) => v + passo);
      setCarregando(false);
    }, 320);
    return () => window.clearTimeout(t);
  }, [carregando, passo]);
  return { n, fim, temMais, esqueletos: carregando ? Math.min(passo, total - n) : 0 };
}

/* A grade dos cards (§150): 2 · 3 · 4 · 5 colunas; entre os cards 12 px no celular e 16 a partir do sm; entre as linhas
   de cards 20 px no celular e 24 no desktop (o texto embaixo da capa pede um pouco mais que o gap de lado). */
const GRADE = "feed-grade grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 sm:gap-x-4 lg:grid-cols-4 lg:gap-y-6 xl:grid-cols-5";

/** As colunas da GRADE na largura atual (os mesmos pontos do Tailwind: sm 40rem, lg 64rem, xl 80rem). */
const PONTOS: [string, number][] = [
  ["(min-width: 80rem)", 5],
  ["(min-width: 64rem)", 4],
  ["(min-width: 40rem)", 3],
];
function colunasAgora() {
  return PONTOS.find(([q]) => window.matchMedia(q).matches)?.[1] ?? 2;
}
function assinarColunas(aviso: () => void) {
  const mqs = PONTOS.map(([q]) => window.matchMedia(q));
  mqs.forEach((m) => m.addEventListener("change", aviso));
  return () => mqs.forEach((m) => m.removeEventListener("change", aviso));
}
function useColunas() {
  return useSyncExternalStore(assinarColunas, colunasAgora, () => 5);
}

function Esqueletos({ n }: { n: number }) {
  return Array.from({ length: n }, (_, i) => (
    <li key={`esq-${i}`} aria-hidden className="flex min-w-0 flex-col gap-3">
      <span className="feed-esqueleto block aspect-video" />
      <span className="flex flex-col gap-1.5">
        <span className="feed-esqueleto block h-3.5 w-3/4 rounded-full" />
        <span className="feed-esqueleto block h-3 w-1/2 rounded-full" />
      </span>
    </li>
  ));
}

function Grade({ lista, semCapa }: { lista: Aula[]; semCapa: Set<string> }) {
  const { n, fim, temMais, esqueletos } = useLote(lista.length);
  return (
    <div className="feed-troca mt-5 lg:mt-6">
      <ul className={GRADE}>
        {lista.slice(0, n).map((a) => (
          <li key={a.id} className="min-w-0">
            <CapaDaAula a={a} semCapa={semCapa} />
          </li>
        ))}
        <Esqueletos n={esqueletos} />
      </ul>
      {temMais && <div ref={fim} aria-hidden className="h-px" />}
    </div>
  );
}

/* ---------- O feed por coleção (§148, §150) ----------
   Sem busca nem filtro, a mesma grade quebrada por coleção: o título da coleção (a serifa dos títulos da página, como
   "Cursos" e as fileiras do Início) com a contagem miúda ao lado e, logo abaixo, as aulas dela nos mesmos cards. Cada
   coleção mostra uma linha de cards (duas se for grande, e sempre duas no celular, de duas colunas) e um "Ver mais N"
   à direita do título, que abre a coleção ali mesmo e vira "Ver menos". As Sequências, nas bolinhas dos stories (§129,
   o anel do §141), que abrem o visor: uma linha e o "Ver mais" no desktop; no celular e no tablet seguem na fileira que
   rola de lado, onde todas já estão ao alcance. Coleções de uma aula só, seguidas, dividem a mesma linha, cada uma com
   o seu título, para não sobrar uma capa sozinha por linha. O lote é por coleção. */

type Bloco = { tipo: "colecao"; c: Colecao } | { tipo: "avulsas"; cs: Colecao[] };

function emBlocos(cs: Colecao[]): Bloco[] {
  const out: Bloco[] = [];
  for (const c of cs) {
    const avulsa = c.aulas.length === 1 && c.raiz?.tipo !== "sequencia";
    const ultimo = out[out.length - 1];
    if (avulsa && ultimo?.tipo === "avulsas") ultimo.cs.push(c);
    else out.push(avulsa ? { tipo: "avulsas", cs: [c] } : { tipo: "colecao", c });
  }
  return out;
}

/** Coleções por lote (as primeiras cabem em pouco mais de uma tela). */
const LOTE_DE_COLECOES = 6;

/** Quantos cards a coleção mostra recolhida: uma linha; duas se ela for grande (mais de três linhas) ou no celular. */
function limiteDe(total: number, cols: number) {
  return cols * (cols <= 2 || total > cols * 3 ? 2 : 1);
}

function Colecoes({ lista, ordem, semCapa }: { lista: Aula[]; ordem: Ordem; semCapa: Set<string> }) {
  const blocos = useMemo(() => emBlocos(colecoes(lista, ordem)), [lista, ordem]);
  const { n, fim, temMais, esqueletos } = useLote(blocos.length, LOTE_DE_COLECOES);
  const cols = useColunas();
  /* as coleções abertas pelo "Ver mais"; sobrevivem aos lotes seguintes */
  const [abertas, setAbertas] = useState<Set<string>>(() => new Set());
  const alternar = (id: string) =>
    setAbertas((s) => {
      const t = new Set(s);
      if (!t.delete(id)) t.add(id);
      return t;
    });
  return (
    <div className="feed-troca fc mt-8 flex flex-col gap-8 lg:mt-10 lg:gap-12">
      {blocos.slice(0, n).map((b) =>
        b.tipo === "avulsas" ? (
          <ul key={b.cs[0]!.id} className={GRADE}>
            {b.cs.map((c) => (
              <li key={c.id} className="fc-avulsa row-span-2 grid min-w-0 grid-rows-subgrid gap-y-0">
                <Cabecalho c={c} quebra />
                <CapaDaAula a={c.aulas[0]!} semCapa={semCapa} naColecao />
              </li>
            ))}
          </ul>
        ) : b.c.raiz?.tipo === "sequencia" ? (
          <ColecaoDeSequencias key={b.c.id} c={b.c} serie={b.c.raiz} aberta={abertas.has(b.c.id)} alternar={() => alternar(b.c.id)} />
        ) : (
          <ColecaoDeAulas
            key={b.c.id}
            c={b.c}
            limite={limiteDe(b.c.aulas.length, cols)}
            aberta={abertas.has(b.c.id)}
            alternar={() => alternar(b.c.id)}
            semCapa={semCapa}
          />
        ),
      )}
      {esqueletos > 0 && (
        <ul className={GRADE}>
          <Esqueletos n={cols} />
        </ul>
      )}
      {temMais && <div ref={fim} aria-hidden className="-mt-8 h-px lg:-mt-12" />}
    </div>
  );
}

function ColecaoDeAulas({
  c,
  limite,
  aberta,
  alternar,
  semCapa,
}: {
  c: Colecao;
  limite: number;
  aberta: boolean;
  alternar: () => void;
  semCapa: Set<string>;
}) {
  const resto = c.aulas.length - limite;
  const visiveis = aberta || resto <= 0 ? c.aulas : c.aulas.slice(0, limite);
  const idGrade = `fc-g-${c.id}`;
  return (
    <section aria-labelledby={`fc-${c.id}`} className="fc-sec flex min-w-0 flex-col">
      <Cabecalho c={c} acao={resto > 0 ? <VerMais nome={c.nome} resto={resto} aberta={aberta} controla={idGrade} alternar={alternar} /> : null} />
      <ul id={idGrade} className={GRADE}>
        {visiveis.map((a) => (
          <li key={a.id} className="min-w-0">
            <CapaDaAula a={a} semCapa={semCapa} naColecao />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** As Sequências em bolinhas: uma linha no desktop (as colunas vêm da própria grade, que se ajusta à largura) e o
    "Ver mais"; abaixo de 64rem, a fileira que rola de lado (feed.css), sem botão. */
function ColecaoDeSequencias({ c, serie, aberta, alternar }: { c: Colecao; serie: Conteudo; aberta: boolean; alternar: () => void }) {
  const caixa = useRef<HTMLDivElement>(null);
  const [cols, setCols] = useState(0);
  useEffect(() => {
    const grade = caixa.current?.querySelector<HTMLElement>(".sq-grade");
    if (!grade) return;
    const largo = window.matchMedia("(min-width: 64rem)");
    const medir = () => setCols(largo.matches ? getComputedStyle(grade).gridTemplateColumns.split(" ").filter(Boolean).length : 0);
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(grade);
    largo.addEventListener("change", medir);
    return () => {
      ro.disconnect();
      largo.removeEventListener("change", medir);
    };
  }, []);
  const resto = cols > 0 ? c.aulas.length - cols : 0;
  const recolhida = resto > 0 && !aberta;
  const idGrade = `fc-g-${c.id}`;
  return (
    <section aria-labelledby={`fc-${c.id}`} className="fc-sec flex min-w-0 flex-col">
      <Cabecalho c={c} acao={resto > 0 ? <VerMais nome={c.nome} resto={resto} aberta={aberta} controla={idGrade} alternar={alternar} /> : null} />
      <div ref={caixa} id={idGrade} className="fc-stories" data-recolhida={recolhida || undefined}>
        {/* recolhida: só a primeira linha; as outras bolinhas saem da tela e do Tab (display: none) */}
        {recolhida && <style>{`#${idGrade}[data-recolhida] .sq-grade > li:nth-child(n + ${cols + 1}) { display: none; }`}</style>}
        <Stories serie={serie} />
      </div>
    </section>
  );
}

/** O título da coleção (h3) com a contagem miúda logo depois do nome e, à direita, o "Ver mais" (como o "Ver tudo"
    das fileiras do Início). `quebra`: na linha das coleções de uma aula, o título fica no pé da sua célula, sem a
    contagem. */
function Cabecalho({ c, acao, quebra }: { c: Colecao; acao?: React.ReactNode; quebra?: boolean }) {
  return (
    <div className={cn("fc-cab flex min-w-0 items-end justify-between gap-x-4", quebra && "self-end")}>
      <h3 id={`fc-${c.id}`} className="fc-titulo t-subtitulo min-w-0 text-foreground">
        {c.nome}
        {/* na coleção de uma aula só, o "1 aula" sobre a capa única é ruído e empurrava o título para três linhas */}
        {!quebra && (
          <span className="fc-contagem num">
            {c.raiz?.tipo === "sequencia" ? <MetaSequencias serie={c.raiz} /> : contagemDaColecao(c)}
          </span>
        )}
      </h3>
      {acao}
    </div>
  );
}

function VerMais({ nome, resto, aberta, controla, alternar }: { nome: string; resto: number; aberta: boolean; controla: string; alternar: () => void }) {
  return (
    <button
      type="button"
      onClick={alternar}
      aria-expanded={aberta}
      aria-controls={controla}
      className="fc-ver feed-foco alvo group/ver -mr-2 inline-flex h-8 shrink-0 items-center gap-1 rounded-full pr-2 pl-3 text-sm font-medium whitespace-nowrap text-ink-body transition-colors outline-none hover:text-foreground"
    >
      {aberta ? "Ver menos" : "Ver mais"}{" "}
      {!aberta && <span className="num text-muted-foreground group-hover/ver:text-ink-body">{resto}</span>}
      <span className="sr-only"> em {nome}</span>
      <ChevronDown
        size={15}
        strokeWidth={1.75}
        aria-hidden
        className={cn("transition-transform duration-200 ease-(--ease-out)", aberta ? "rotate-180" : "group-hover/ver:translate-y-0.5")}
      />
    </button>
  );
}

function Stories({ serie }: { serie: Conteudo }) {
  const { seqs, vistos, vistas, abrir, visor } = useStories(serie);
  return (
    <>
      <GradeDeSequencias seqs={seqs} vistos={vistos} vistas={vistas} abrir={abrir} modo="gaveta" nivel="h4" />
      {visor}
    </>
  );
}

/** O card de uma aula: a capa com a duração no selo, o título (até duas linhas) e, logo embaixo, o subtítulo (uma
    linha). `naColecao`: o subtítulo sem o nome da série, que já está no título da coleção. */
function CapaDaAula({ a, semCapa, naColecao }: { a: Aula; semCapa: Set<string>; naColecao?: boolean }) {
  const { item } = a;
  const meta = (naColecao ? a.metaNaColecao : a.meta) || null;
  const card = "fc-card gap-3";
  if (semCapa.has(item.id)) {
    return (
      <Link href={hrefDe(item)} className={cn("group/thumb feed-foco flex min-w-0 flex-col outline-none", card)}>
        <span className="relative block aspect-video overflow-hidden rounded-[10px] bg-card">
          <span className="absolute inset-0 grid place-items-center bg-[repeating-linear-gradient(135deg,rgb(255_255_255/0.035)_0_10px,transparent_10px_20px)]">
            <span className="rounded-full bg-black/50 px-2.5 py-1 text-[11px] text-white/80">capa a definir</span>
          </span>
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="t-card text-foreground">{a.titulo}</span>
          {meta && <span className="t-legenda num">{meta}</span>}
        </span>
      </Link>
    );
  }
  return (
    <Thumb
      href={hrefDe(item)}
      src={a.capa}
      titulo={a.titulo}
      meta={meta}
      previa={previa(item)}
      audio={a.formato === "audio"}
      duracao={a.duracao ?? undefined}
      cobre={item.semCapa}
      progresso={fracao(item)}
      className={card}
    />
  );
}

/* ---------- Vazio ---------- */

function Vazio({ limpar }: { limpar: () => void }) {
  return (
    <div className="mt-5 flex flex-col items-start gap-4 py-10 lg:mt-6" aria-live="polite">
      <p className="text-[1.0625rem] text-foreground">Nada encontrado</p>
      <button
        type="button"
        onClick={limpar}
        className="feed-foco alvo pressionar inline-flex h-10 items-center rounded-full bg-controle-sec px-4 text-[14px] text-foreground transition-colors outline-none hover:bg-controle-sec-hover"
      >
        Limpar filtros
      </button>
    </div>
  );
}
