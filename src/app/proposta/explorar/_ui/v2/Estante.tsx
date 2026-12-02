"use client";

/* eslint-disable @next/next/no-img-element */
import { useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Check, Headphones, Play, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { achar, arteDa, capa, curta, dataBR, ehAudio, fracao, hrefDe, metaColecao, relogio, restam, rotuloDe, semNumero, titulo } from "../../../inicio/_dados/catalogo";
import { CapaArte } from "../../../inicio/_ui/CapaArte";
import type { Conteudo } from "../../../inicio/_dados/tipos";
import { useSalvos } from "../../../inicio/_dados/salvos";
import { BotaoSalvar } from "../../../inicio/_ui/BotaoSalvar";
import { useMovimentoReduzido } from "../../../inicio/_ui/movimento";
import { GradeDeSequencias, MetaSequencias, useStories } from "../../../inicio/_ui/stories/Bolinhas";
import { comV2 } from "../../../inicio/_ui/versao";
import { contar, daPrevia, filtrar, normalizar, secoes, termos, type Formato, type SecaoFiltrada } from "../dados";
import { Explorar } from "../Explorar";
import { Feed } from "../feed/Feed";
import { FORMATOS } from "../Indice";
import { Previa } from "../Previa";
import { ListaDeSalvos } from "../../../salvos/_ui/Salvos";
import "../explorar.css";
import "./estante.css";

/* Aulas v2, "A estante que abre" (T-024, #23, pedido 116; pecas/aulas/secoes/01-catalogo/prompt-v1.md e camadas.md).
   Uma prateleira por categoria, uma capa por série com "N aulas · duração"; clicar numa capa abre a gaveta da série logo
   abaixo da linha dela, com as aulas numa lista numerada. A série de uma aula só (e o replay) abre a aula direto.
   A busca e o formato sobem para a linha do título; o índice lateral sai. Nasce ao lado da atual: `?versao=2`.
   Títulos, contagens, durações e descrições são os do catálogo; "Continuar" e "Começar" são texto proposto (§72).
   Pedido 131 (ideia B, "A estante que abre por dentro"): a gaveta é o painel do curso ou da série, um aberto por vez.
   Cabeça com o rótulo do catálogo (rotuloDe), o nome, a barra de progresso e Salvar; cada aula com número, nome,
   duração, estado (concluída, "restam N min"), tocar e Salvar. Fecha pelo X, pelo Esc ou pela capa de novo; ao abrir
   pela capa, o foco vai ao painel, e volta à capa ao fechar. As Sequências (pedido 129) usam a mesma gaveta. */

/** A página: o feed do Figma por padrão (§J81 a §J83, a tela do Explorar desde a junção do §136), com o painel do
    curso por dentro (a Gaveta daqui) e os Salvos; a estante (pedido 127) com `?versao=2`; a de antes com `?versao=1`.
    O parâmetro é lido no cliente, depois da hidratação (export estático): o feed pinta primeiro. */
export function ExplorarComVersao({ semCapa }: { semCapa: string[] }) {
  const [versao, setVersao] = useState<string | null>(null);
  useEffect(() => setVersao(new URLSearchParams(window.location.search).get("versao")), []);
  if (versao === "2") return <ExplorarV2 semCapa={semCapa} />;
  if (versao === "1") return <Explorar semCapa={semCapa} />;
  return <Feed semCapa={semCapa} />;
}

/** Colunas da prateleira (as mesmas classes da grade): 2 · 3 (≥ 640) · 4 (≥ 1024) · 5 (≥ 1280). */
function useColunas() {
  const [n, setN] = useState(5);
  useEffect(() => {
    const qs = [window.matchMedia("(min-width: 80rem)"), window.matchMedia("(min-width: 64rem)"), window.matchMedia("(min-width: 40rem)")];
    const ver = () => setN(qs[0]!.matches ? 5 : qs[1]!.matches ? 4 : qs[2]!.matches ? 3 : 2);
    ver();
    qs.forEach((q) => q.addEventListener("change", ver));
    return () => qs.forEach((q) => q.removeEventListener("change", ver));
  }, []);
  return n;
}

export type CapaDaEstante = {
  id: string;
  item: Conteudo;
  /** as aulas da gaveta (todas as da série) */
  aulas: Conteudo[];
  /** as aulas que casam com a busca (marcadas na gaveta) */
  marcadas: Set<string> | null;
  /** tem gaveta (2 aulas ou mais); senão, a capa leva direto à aula */
  abre: boolean;
};

/** As aulas de dentro da série que casam com o termo (mesmo quando a série inteira casa pela descrição). */
function aulasQueCasam(aulas: Conteudo[], q: string) {
  const t = termos(q);
  if (!t.length) return null;
  const ids = aulas.filter((a) => {
    const txt = normalizar([titulo(a), a.nome, a.descricao ?? ""].join(" "));
    return t.every((x) => txt.includes(x));
  });
  return ids.length ? new Set(ids.map((a) => a.id)) : null;
}

function capasDa(s: SecaoFiltrada, q: string): CapaDaEstante[] {
  const series = s.filtradas.map((f) => {
    const aulas = f.serie.filhos ?? [];
    const marcadas = f.inteira ? aulasQueCasam(aulas, q) : new Set(f.itens.map((i) => i.id));
    return { id: f.serie.id, item: f.serie, aulas, marcadas, abre: aulas.length > 1 };
  });
  const soltos = s.soltos.map((t) => ({ id: t.id, item: t, aulas: [], marcadas: null, abre: false }));
  return [...series, ...soltos];
}

/* ---------- Abas (pedidos 130 a 132): Todas · Em andamento · Salvos ---------- */

type Aba = "todas" | "andamento" | "salvos";
/* texto proposto (§72) */
const ABAS: { id: Aba; nome: string }[] = [
  { id: "todas", nome: "Todas" },
  { id: "andamento", nome: "Em andamento" },
  { id: "salvos", nome: "Salvos" },
];
const ehAba = (s: string | null): s is Aba => ABAS.some((a) => a.id === s);

/** Em andamento: começada e não terminada (uma aula com posição, ou parte das aulas concluída). */
function andando(c: Conteudo) {
  const fs = c.filhos?.length ? c.filhos : [c];
  const k = fs.filter((f) => f.progresso?.concluida).length;
  return fs.some((f) => fracao(f) > 0 && fracao(f) < 1) || (k > 0 && k < fs.length);
}
function emAndamento(lista: SecaoFiltrada[]): SecaoFiltrada[] {
  return lista
    .map((s) => {
      const filtradas = s.filtradas.filter((f) => andando(f.serie));
      return { ...s, filtradas, series: filtradas.map((f) => f.serie), soltos: s.soltos.filter(andando) };
    })
    .filter((s) => s.filtradas.length || s.soltos.length);
}

function Abas({ aba, escolher, salvos }: { aba: Aba; escolher: (a: Aba) => void; salvos: number }) {
  const lista = useRef<HTMLDivElement>(null);
  const mover = (e: React.KeyboardEvent) => {
    const i = ABAS.findIndex((a) => a.id === aba);
    const j = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? ABAS.length - 1 : null;
    if (j === null) return;
    e.preventDefault();
    const nova = ABAS[(j + ABAS.length) % ABAS.length]!.id;
    escolher(nova);
    lista.current?.querySelector<HTMLElement>(`#est-aba-${nova}`)?.focus();
  };
  return (
    <div ref={lista} role="tablist" aria-label="Aulas" onKeyDown={mover} className="-mt-2 flex items-center gap-1 border-b border-linha-sutil lg:-mt-4">
      {ABAS.map((a) => {
        const on = a.id === aba;
        return (
          <button
            key={a.id}
            id={`est-aba-${a.id}`}
            type="button"
            role="tab"
            aria-selected={on}
            aria-controls="est-aba-painel"
            tabIndex={on ? 0 : -1}
            onClick={() => escolher(a.id)}
            className={cn(
              "alvo relative inline-flex h-11 items-center gap-1.5 rounded-t-[10px] px-3 text-[14.5px] transition-colors",
              on ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {a.nome}
            {a.id === "salvos" && salvos > 0 && <span className="num text-[12.5px] text-muted-foreground">{salvos}</span>}
            <span aria-hidden className={cn("absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-primary transition-opacity", on ? "opacity-100" : "opacity-0")} />
          </button>
        );
      })}
    </div>
  );
}

export function ExplorarV2({ semCapa }: { semCapa: string[] }) {
  const capasQueFaltam = useMemo(() => new Set(semCapa), [semCapa]);
  const todas = useMemo(() => secoes(), []);
  const slides = useMemo(() => daPrevia(), []);
  const [q, setQ] = useState("");
  const [formato, setFormato] = useState<Formato>("todos");
  const busca = useDeferredValue(q);
  const [aba, setAba] = useState<Aba>("todas");
  const filtradas = useMemo(() => filtrar(todas, busca, formato), [todas, busca, formato]);
  const lista = useMemo(() => (aba === "andamento" ? emAndamento(filtradas) : filtradas), [aba, filtradas]);
  const filtrando = aba !== "salvos" && (busca.trim() !== "" || formato !== "todos");
  const { ids: salvos } = useSalvos();
  const nSalvos = salvos.filter((id) => achar(id)).length;
  const [aberta, setAberta] = useState<string | null>(null);
  /** a capa pediu o painel: o foco vai para ele quando abrir (não na busca nem no endereço) */
  const focar = useRef(false);
  const cols = useColunas();
  const reduzido = useMovimentoReduzido();

  /* O endereço guarda a busca e a série aberta (?q=, ?serie=), para voltar e compartilhar. */
  const leu = useRef(false);
  useEffect(() => {
    const u = new URLSearchParams(window.location.search);
    setQ(u.get("q") ?? "");
    const a = u.get("aba");
    if (ehAba(a)) setAba(a);
    const s = u.get("serie");
    if (s) setAberta(s);
    leu.current = true;
  }, []);
  useEffect(() => {
    if (!leu.current) return;
    const u = new URLSearchParams(window.location.search);
    if (busca.trim()) u.set("q", busca.trim());
    else u.delete("q");
    if (aberta) u.set("serie", aberta);
    else u.delete("serie");
    if (aba !== "todas") u.set("aba", aba);
    else u.delete("aba");
    const qs = u.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}${window.location.hash}`);
  }, [busca, aberta, aba]);

  /* A busca abre sozinha a gaveta da primeira série em que o termo casa com uma aula de dentro; a série aberta que
     saiu do resultado fecha. */
  const buscaAnterior = useRef(busca);
  useEffect(() => {
    const mudou = buscaAnterior.current !== busca;
    buscaAnterior.current = busca;
    const capas = lista.flatMap((x) => capasDa(x, busca));
    if (mudou && busca.trim()) {
      const achada = capas.find((c) => c.abre && c.marcadas);
      if (achada) {
        setAberta(achada.id);
        return;
      }
    }
    setAberta((a) => (a && !capas.some((c) => c.id === a && c.abre) ? null : a));
  }, [lista, busca]);

  return (
    <div className="flex flex-col gap-10 lg:gap-12">
      <Previa slides={slides} />

      <div className="conteudo-casa flex min-w-0 flex-col gap-8 lg:gap-10">
        <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between lg:gap-8">
          {/* texto proposto (§70) */}
          <h1 className="t-display text-foreground lg:text-[3.5rem] lg:leading-none lg:font-light">Aulas</h1>
          {/* a busca e o formato valem para a estante; na aba Salvos, saem */}
          <div className={cn("flex flex-col gap-3 sm:flex-row sm:items-center lg:pb-1", aba === "salvos" && "invisible max-lg:hidden")}>
            <CampoBusca valor={q} mudar={setQ} />
            <div role="group" aria-label="Formato" className="flex items-center gap-1.5">
              {FORMATOS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFormato(f.id)}
                  aria-pressed={formato === f.id}
                  className={cn(
                    "alvo inline-flex h-8 items-center rounded-full px-3.5 text-[13.5px] transition-colors",
                    formato === f.id ? "bg-controle-sec text-foreground" : "text-muted-foreground hover:bg-item-hover hover:text-foreground",
                  )}
                >
                  {f.nome}
                </button>
              ))}
            </div>
          </div>
        </header>

        <Abas aba={aba} escolher={setAba} salvos={nSalvos} />

        {filtrando && (
          <p className="t-legenda num -mt-4 lg:-mt-6" aria-live="polite">
            {/* texto proposto (§70) */}
            {contar(lista)} {contar(lista) === 1 ? "resultado" : "resultados"}
            {busca.trim() && <> para “{busca.trim()}”</>}
          </p>
        )}

        <div id="est-aba-painel" role="tabpanel" aria-labelledby={`est-aba-${aba}`} className="min-w-0">
        {aba === "salvos" ? (
          <ListaDeSalvos origem="casa" semCapa={capasQueFaltam} />
        ) : lista.length ? (
          <div className="flex flex-col">
            {lista.map((s, i) => (
              <Prateleira
                key={s.id}
                secao={s}
                busca={busca}
                primeira={i === 0}
                cols={cols}
                aberta={aberta}
                abrir={setAberta}
                focar={focar}
                reduzido={reduzido}
                semCapa={capasQueFaltam}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-start gap-4 py-10" aria-live="polite">
            {/* texto proposto (§70); "Nada em andamento." é texto proposto (§72) */}
            <p className="t-subtitulo text-foreground">
              {busca.trim() ? <>Nada encontrado para “{busca.trim()}”.</> : aba === "andamento" ? "Nada em andamento." : "Nada encontrado."}
            </p>
            {(busca.trim() || formato !== "todos") && (
            <button
              type="button"
              onClick={() => {
                setQ("");
                setFormato("todos");
              }}
              className="alvo pressionar inline-flex h-9 items-center rounded-full bg-controle-sec px-4 text-[14px] text-foreground transition-colors hover:bg-controle-sec-hover"
            >
              Limpar a busca
            </button>
            )}
          </div>
        )}
        </div>
      </div>
    </div>
  );
}

/* ---------- Busca (a mesma do Explorar, no tamanho da linha do título) ---------- */

function CampoBusca({ valor, mudar }: { valor: string; mudar: (v: string) => void }) {
  const campo = useRef<HTMLInputElement>(null);
  return (
    <div role="search" className="relative w-full sm:w-[19rem]">
      {/* texto proposto (§70) */}
      <label htmlFor="est-busca" className="sr-only">
        Buscar nas Aulas
      </label>
      <Search size={17} strokeWidth={1.75} aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted-foreground" />
      <input
        ref={campo}
        id="est-busca"
        type="search"
        value={valor}
        onChange={(e) => mudar(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && valor) {
            e.preventDefault();
            e.stopPropagation();
            mudar("");
          }
        }}
        placeholder="Buscar em tudo" /* texto proposto (§70) */
        autoComplete="off"
        spellCheck={false}
        className="h-11 w-full rounded-controle-lg bg-muted pr-10 pl-10 text-[15px] text-foreground transition-colors outline-none placeholder:text-muted-foreground hover:bg-controle-sec-hover focus-visible:bg-controle-sec-hover sm:h-10 [&::-webkit-search-cancel-button]:hidden"
      />
      {valor && (
        <button
          type="button"
          onClick={() => {
            mudar("");
            campo.current?.focus();
          }}
          aria-label="Limpar a busca" /* texto proposto (§70) */
          className="alvo absolute top-1/2 right-1 grid size-8 -translate-y-1/2 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-item-hover hover:text-foreground"
        >
          <X size={15} strokeWidth={1.75} aria-hidden />
        </button>
      )}
    </div>
  );
}

/* ---------- Prateleira ---------- */

type Gav = { serie: string; linha: number };

function Prateleira({
  secao,
  busca,
  primeira,
  cols,
  aberta,
  abrir,
  focar,
  reduzido,
  semCapa,
}: {
  secao: SecaoFiltrada;
  busca: string;
  primeira: boolean;
  cols: number;
  aberta: string | null;
  abrir: (id: string | null) => void;
  focar: React.RefObject<boolean>;
  reduzido: boolean;
  semCapa: Set<string>;
}) {
  const capas = useMemo(() => capasDa(secao, busca), [secao, busca]);
  const idx = capas.findIndex((c) => c.id === aberta && c.abre);
  const atual: Gav | null = idx >= 0 ? { serie: capas[idx]!.id, linha: Math.floor(idx / cols) } : null;
  const tId = `est-${secao.id}-t`;
  const gavetaId = `est-gaveta-${secao.id}`;

  /* A gaveta que sai: fecha em 320 ms enquanto a nova abre (outra linha, outra prateleira ou fechar). */
  const anterior = useRef<Gav | null>(null);
  const [saindo, setSaindo] = useState<Gav | null>(null);
  useLayoutEffect(() => {
    const a = anterior.current;
    anterior.current = atual;
    if (reduzido || !a) return;
    if (!atual || atual.linha !== a.linha) {
      setSaindo(a);
      const t = window.setTimeout(() => setSaindo(null), 330);
      return () => window.clearTimeout(t);
    }
  }, [atual?.serie, atual?.linha, reduzido]); // eslint-disable-line react-hooks/exhaustive-deps

  const fimDaLinha = (linha: number) => Math.min(capas.length - 1, linha * cols + cols - 1);

  const filhos: React.ReactNode[] = [];
  capas.forEach((c, i) => {
    filhos.push(
      <CapaSerie
        key={c.id}
        capa={c}
        aberta={c.id === aberta}
        apagada={!!atual && c.id !== atual.serie}
        controla={c.id === aberta ? gavetaId : undefined}
        aoAbrir={() => {
          focar.current = c.id !== aberta;
          abrir(c.id === aberta ? null : c.id);
        }}
        semCapa={semCapa}
        i={i}
      />,
    );
    if (saindo && i === fimDaLinha(saindo.linha) && (!atual || atual.linha !== saindo.linha)) {
      const c2 = capas.find((x) => x.id === saindo.serie);
      if (c2) filhos.push(<Gaveta key={`saindo-${saindo.linha}`} capa={c2} coluna={capas.indexOf(c2) % cols} cols={cols} fase="fechando" reduzido={reduzido} semCapa={semCapa} />);
    }
    if (atual && i === fimDaLinha(atual.linha)) {
      filhos.push(
        <Gaveta
          key={`linha-${atual.linha}`}
          id={gavetaId}
          capa={capas[idx]!}
          coluna={idx % cols}
          cols={cols}
          fase="aberta"
          reduzido={reduzido}
          semCapa={semCapa}
          focar={focar}
          fechar={() => abrir(null)}
        />,
      );
    }
  });

  return (
    <section aria-labelledby={tId} className={cn("entra ex-ancora flex flex-col gap-5 lg:gap-6", !primeira && "mt-8 border-t border-linha-sutil pt-8 lg:mt-10 lg:pt-10")}>
      <h2 id={tId} className="font-display text-[1.375rem] leading-tight font-normal tracking-[-0.015em] text-foreground [font-variation-settings:'SOFT'_50] lg:text-[1.625rem]">
        {secao.nome}
      </h2>
      <ul className="est-grade grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">{filhos}</ul>
    </section>
  );
}

/* ---------- Capa ---------- */

/** O progresso da capa: a parte concluída da série (um fio, se só começou); na folha, a posição. */
function progressoDa(c: CapaDaEstante) {
  if (!c.aulas.length) return fracao(c.item);
  const feitas = c.aulas.filter((a) => a.progresso?.concluida).length / c.aulas.length;
  return feitas || (c.aulas.some((a) => fracao(a) > 0) ? 0.04 : 0);
}

function CapaSerie({
  capa: c,
  aberta,
  apagada,
  controla,
  aoAbrir,
  semCapa,
  i,
}: {
  capa: CapaDaEstante;
  aberta: boolean;
  apagada: boolean;
  controla?: string;
  aoAbrir: () => void;
  semCapa: Set<string>;
  i: number;
}) {
  const { item } = c;
  const audio = ehAudio(item);
  const transmissao = item.tipo === "transmissao";
  const meta = transmissao ? (item.agendadaEm ? `Replay · gravada em ${dataBR(item.agendadaEm)}` : null) : metaColecao(item);
  const progresso = progressoDa(c);
  const nome = titulo(item);

  const miolo = (
    <>
      <span className="est-capa relative block aspect-video overflow-hidden rounded-[10px] bg-card">
        {arteDa(item) ? (
          <CapaArte arte={arteDa(item)!.src} titulo={arteDa(item)!.titulo} sobre={arteDa(item)!.sobre} />
        ) : semCapa.has(item.id) ? (
          <span className="absolute inset-0 grid place-items-center bg-[repeating-linear-gradient(135deg,rgb(255_255_255/0.035)_0_10px,transparent_10px_20px)]">
            <span className="rounded-full bg-black/50 px-2.5 py-1 text-[11px] text-white/80">capa a definir</span>
          </span>
        ) : (
          <img src={capa(item)} alt="" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" />
        )}
        {audio && (
          <span className="absolute top-2 left-2 inline-flex h-6 items-center gap-1 rounded-full bg-black/60 px-2 text-[11px] font-semibold tracking-[0.04em] text-white backdrop-blur-md">
            <Headphones size={12} strokeWidth={2} aria-hidden />
            ÁUDIO
          </span>
        )}
        {transmissao && item.duracaoS ? (
          <span className={cn("num absolute right-2 bottom-2 inline-flex items-center rounded-md bg-black/72 font-medium text-white", item.semCapa ? "h-7 px-2.5 text-[13px]" : "h-5 px-1.5 text-[11.5px]")}>
            {relogio(item.duracaoS)}
          </span>
        ) : null}
        {progresso > 0 && (
          <span className="absolute inset-x-0 bottom-0 h-[3px] bg-white/18" aria-hidden>
            <span className="block h-full bg-primary" style={{ width: `${Math.max(3, progresso * 100)}%` }} />
          </span>
        )}
        {!c.abre && (
          <span aria-hidden className="est-play absolute inset-0 grid place-items-center">
            <span className="grid size-11 place-items-center rounded-full bg-white/14 text-white shadow-[inset_0_0_0_1px_rgb(255_255_255/0.35)] backdrop-blur-md">
              <Play size={17} fill="currentColor" strokeWidth={0} className="translate-x-px" />
            </span>
          </span>
        )}
      </span>
      <span className="flex min-w-0 flex-col gap-0.5 pr-1 text-left">
        <span className="t-card line-clamp-2 text-[14px] text-foreground">{nome}</span>
        {item.tipo === "sequencia" ? (
          <span className="t-legenda num">
            <MetaSequencias serie={item} />
          </span>
        ) : (
          meta && <span className="t-legenda num">{meta}</span>
        )}
      </span>
    </>
  );

  const cls = "est-alvo group/capa flex w-full min-w-0 flex-col gap-2.5 rounded-[12px] text-left outline-offset-4";
  return (
    <li className="est-item entra min-w-0" data-aberta={aberta || undefined} data-apagada={apagada || undefined} style={{ animationDelay: `${Math.min(i, 6) * 40}ms` }}>
      {c.abre ? (
        <button type="button" data-capa-serie={item.id} aria-expanded={aberta} aria-controls={controla} onClick={aoAbrir} className={cls}>
          {miolo}
        </button>
      ) : (
        <Link href={comV2(hrefDe(item))} data-capa-serie={item.id} className={cls}>
          {miolo}
        </Link>
      )}
    </li>
  );
}

/* ---------- Gaveta (o painel do curso ou da série) ---------- */

/** O título da gaveta: o mesmo nas duas (coleção e stories). */
const TITULO_GAVETA =
  "font-display text-[1.375rem] leading-[1.15] font-normal tracking-[-0.015em] text-balance text-foreground [font-variation-settings:'SOFT'_50] sm:text-[1.5rem] xl:text-[1.75rem]";
const BOTAO_PRINCIPAL =
  "alvo pressionar inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-controle-lg bg-primary px-5 text-[14.5px] font-semibold text-primary-foreground shadow-botao transition-colors hover:bg-primary-hover sm:flex-none";

/** O painel do curso ou da série (pedido 131). Também abre no feed do Explorar (feed/Feed.tsx, junção do §136). */
export function Gaveta({
  id,
  capa: c,
  coluna,
  cols,
  fase,
  reduzido,
  semCapa,
  focar,
  fechar,
}: {
  id?: string;
  capa: CapaDaEstante;
  coluna: number;
  cols: number;
  fase: "aberta" | "fechando";
  reduzido: boolean;
  semCapa: Set<string>;
  focar?: React.RefObject<boolean>;
  fechar?: () => void;
}) {
  const { item: serie, aulas, marcadas } = c;
  const lista = useRef<HTMLOListElement>(null);
  const raiz = useRef<HTMLLIElement>(null);
  const painel = useRef<HTMLElement>(null);
  /* colunas da lista: 2 a partir de 1280 e 1 abaixo (cada linha leva o Salvar na ponta e o nome precisa caber), e nunca
     mais do que as aulas pedem (4 linhas por coluna) */
  const colsLista = Math.max(1, Math.min(cols >= 5 ? 2 : 1, Math.ceil(aulas.length / 4)));
  const linhas = Math.ceil(aulas.length / colsLista);
  const comecou = aulas.some((a) => fracao(a) > 0);
  const tId = id ? `${id}-t` : undefined;
  const oculta = fase === "fechando";

  /* Aberta pela capa: o foco entra no painel (sem rolar; a rolagem é a de baixo). */
  useEffect(() => {
    if (fase !== "aberta" || !focar?.current) return;
    focar.current = false;
    painel.current?.focus({ preventScroll: true });
  }, [serie.id, fase, focar]);

  /* A lista rola até a aula marcada pela busca ou a aula em andamento; a página traz a gaveta para a tela. */
  const alvo = useMemo(() => {
    if (marcadas) return aulas.find((a) => marcadas.has(a.id)) ?? null;
    return aulas.find((a) => fracao(a) > 0 && fracao(a) < 1) ?? null;
  }, [aulas, marcadas]);
  useEffect(() => {
    if (fase !== "aberta") return;
    const t = window.setTimeout(
      () => {
        const ol = lista.current;
        const li = alvo && ol?.querySelector<HTMLElement>(`[data-aula="${alvo.id}"]`);
        /* só rola se a aula não está à vista, e sempre numa linha inteira (as colunas andam juntas) */
        if (ol && li && ol.scrollHeight > ol.clientHeight) {
          const topo = li.offsetTop - ol.offsetTop;
          if (topo < ol.scrollTop || topo + li.offsetHeight > ol.scrollTop + ol.clientHeight) ol.scrollTo({ top: topo, behavior: reduzido ? "auto" : "smooth" });
        }
        const r = raiz.current?.getBoundingClientRect();
        if (r && (r.bottom > window.innerHeight || r.top < 64)) raiz.current?.scrollIntoView({ block: "nearest", behavior: reduzido ? "auto" : "smooth" });
      },
      reduzido ? 0 : 340,
    );
    return () => window.clearTimeout(t);
  }, [serie.id, fase, alvo, reduzido]);

  /* Esc (e o X) fecham e devolvem o foco à capa (fora do campo de busca, onde o Esc limpa). */
  const fecharFocando = useCallback(() => {
    fechar?.();
    document.querySelector<HTMLElement>(`[data-capa-serie="${serie.id}"]`)?.focus();
  }, [fechar, serie.id]);
  useEffect(() => {
    if (fase !== "aberta") return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      const el = e.target as HTMLElement | null;
      if (el?.closest("input, textarea, [role=dialog]")) return;
      fecharFocando();
    };
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  }, [fase, fecharFocando]);

  return (
    <li
      ref={raiz}
      data-gaveta
      data-aberta={fase === "aberta" || undefined}
      data-fase={fase}
      className="est-gaveta col-span-full min-w-0"
      style={{ "--c": coluna, "--cols": cols } as React.CSSProperties}
      aria-hidden={oculta || undefined}
    >
      <div aria-hidden className="est-faixa relative h-5">
        <span className="est-indicador" />
        <span className="est-entalhe" />
      </div>
      <div className="est-corpo">
        <div className="min-h-0 overflow-hidden">
          <section ref={painel} id={id} aria-labelledby={tId} tabIndex={-1} className="relative rounded-painel-lg bg-card">
            {serie.tipo === "sequencia" ? (
              <GavetaStories key={serie.id} serie={serie} tId={tId} oculta={oculta} />
            ) : (
              <div key={serie.id} className="est-troca grid gap-6 p-5 sm:p-7 lg:grid-cols-[minmax(0,32%)_1px_minmax(0,1fr)] lg:gap-7 lg:pr-16 xl:grid-cols-[minmax(0,28%)_1px_minmax(0,1fr)]">
                <div className="flex min-w-0 flex-col items-start gap-2 max-lg:pr-12">
                  {/* o rótulo do catálogo (rotuloDe): "Curso · 9 aulas", "Série em áudio · 18 episódios" */}
                  <p className="t-rotulo num">{rotuloDe(serie).texto}</p>
                  <h3 id={tId} className={TITULO_GAVETA}>
                    {titulo(serie)}
                  </h3>
                  <Progresso capa={c} />
                  {serie.descricao && <p className="t-corpo mt-1 line-clamp-3 text-[14px] leading-relaxed">{serie.descricao}</p>}
                  <div className="mt-3 flex w-full items-center gap-2 sm:w-auto">
                    <Link href={comV2(hrefDe(serie))} tabIndex={oculta ? -1 : undefined} className={BOTAO_PRINCIPAL}>
                      <Play size={15} fill="currentColor" strokeWidth={0} aria-hidden />
                      {/* texto proposto (§72), a aprovar */}
                      {comecou ? "Continuar" : "Começar"}
                    </Link>
                    <BotaoSalvar id={serie.id} nome={titulo(serie)} grande oculta={oculta} />
                  </div>
                </div>
                <span aria-hidden className="hidden bg-linha-sutil lg:block" />
                <ol
                  ref={lista}
                  aria-label={`Aulas de ${titulo(serie)}`}
                  className="est-lista grid min-w-0 gap-x-3"
                  style={{ "--linhas": linhas, "--colunas": colsLista } as React.CSSProperties}
                >
                  {aulas.map((a, k) => (
                    <LinhaAula key={a.id} aula={a} n={k + 1} k={k} marcada={!!marcadas?.has(a.id)} audio={ehAudio(serie)} semCapa={semCapa} oculta={oculta} />
                  ))}
                </ol>
              </div>
            )}
            {fechar && (
              <button
                type="button"
                onClick={fecharFocando}
                tabIndex={oculta ? -1 : undefined}
                aria-label={`Fechar ${titulo(serie)}`} /* texto proposto (§72) */
                title="Fechar"
                className="alvo absolute top-3 right-3 z-10 grid size-11 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-item-hover hover:text-foreground"
              >
                <X size={18} strokeWidth={1.75} aria-hidden />
              </button>
            )}
          </section>
        </div>
      </div>
    </li>
  );
}

/** A barra de progresso da cabeça: a parte concluída (a mesma da capa) e, ao lado, "N de M concluídas" ou a duração. */
function Progresso({ capa: c }: { capa: CapaDaEstante }) {
  const p = progressoDa(c);
  const texto = metaColecao(c.item).split(" · ")[1];
  return (
    <div className="flex items-center gap-3">
      <span aria-hidden className="h-1 w-28 shrink-0 overflow-hidden rounded-full bg-controle-sec-hover sm:w-36">
        <span className="block h-full rounded-full bg-primary" style={{ width: `${p * 100}%` }} />
      </span>
      {texto && <span className="t-legenda num shrink-0">{texto}</span>}
    </div>
  );
}

/* As Sequências Proibidas na gaveta (pedido 129): são stories, então a lista vira as bolinhas do app atual, e o botão
   abre o visor na primeira não vista ("Continuar: …", literal do app). */
function GavetaStories({ serie, tId, oculta }: { serie: Conteudo; tId?: string; oculta: boolean }) {
  const { seqs, vistos, vistas, continuar, abrir, visor } = useStories(serie);
  return (
    <div className="est-troca grid gap-6 p-5 sm:p-7 lg:grid-cols-[minmax(0,28%)_1px_minmax(0,1fr)] lg:gap-7 lg:pr-16 xl:grid-cols-[minmax(0,24%)_1px_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col items-start gap-2 max-lg:pr-12">
        <h3 id={tId} className={TITULO_GAVETA}>
          {titulo(serie)}
        </h3>
        <p className="t-legenda num">
          <MetaSequencias serie={serie} />
        </p>
        {serie.descricao && <p className="t-corpo mt-1 line-clamp-4 text-[14px] leading-relaxed">{serie.descricao}</p>}
        <div className="mt-3 flex w-full items-center gap-2 sm:w-auto">
          {continuar && (
            <button type="button" aria-haspopup="dialog" tabIndex={oculta ? -1 : undefined} onClick={() => abrir(continuar.indice)} className={BOTAO_PRINCIPAL}>
              <Play size={15} fill="currentColor" strokeWidth={0} aria-hidden />
              {continuar.texto}
            </button>
          )}
          <BotaoSalvar id={serie.id} nome={titulo(serie)} grande oculta={oculta} />
        </div>
      </div>
      <span aria-hidden className="hidden bg-linha-sutil lg:block" />
      <div className="min-w-0" inert={oculta || undefined}>
        <GradeDeSequencias seqs={seqs} vistos={vistos} vistas={vistas} abrir={abrir} modo="gaveta" nivel="h4" />
      </div>
      {visor}
    </div>
  );
}

/** O estado de uma aula pelo progresso: concluída, em andamento ("restam N min", o texto do produto) ou nada. */
function estadoDa(aula: Conteudo): { tipo: "concluida" | "andamento"; texto: string } | null {
  if (aula.progresso?.concluida) return { tipo: "concluida", texto: "Concluída" };
  const r = restam(aula);
  return r ? { tipo: "andamento", texto: r } : null;
}

function LinhaAula({ aula, n, k, marcada, audio, semCapa, oculta }: { aula: Conteudo; n: number; k: number; marcada: boolean; audio: boolean; semCapa: Set<string>; oculta: boolean }) {
  const p = fracao(aula);
  const estado = estadoDa(aula);
  const nome = semNumero(aula.nome) || titulo(aula);
  return (
    <li data-aula={aula.id} className="est-linha group/linha grid min-w-0 grid-cols-[minmax(0,1fr)_2.75rem] items-center gap-1" style={{ animationDelay: `${120 + Math.min(k, 12) * 30}ms` }}>
      {/* tocar: a linha inteira leva à aula; no hover e no foco, o número vira o play */}
      <Link
        href={comV2(hrefDe(aula))}
        tabIndex={oculta ? -1 : undefined}
        data-marcada={marcada || undefined}
        className="grid h-14 min-w-0 grid-cols-[1.5rem_4.5rem_minmax(0,1fr)] items-center gap-3 rounded-[10px] px-2 transition-colors hover:bg-muted data-marcada:bg-muted"
      >
        <span className="relative grid h-full place-items-center">
          <span className="num text-[12.5px] text-muted-foreground transition-opacity group-hover/linha:opacity-0 group-has-[a:focus-visible]/linha:opacity-0">{n}</span>
          <Play size={13} fill="currentColor" strokeWidth={0} aria-hidden className="absolute text-foreground opacity-0 transition-opacity group-hover/linha:opacity-100 group-has-[a:focus-visible]/linha:opacity-100" />
        </span>
        <span className="relative block aspect-video overflow-hidden rounded-[6px] bg-muted">
          {/* a 72 px, a arte da série fica sem título (o nome está ao lado; CapaArte esconde abaixo de 180 px) */}
          {arteDa(aula) ? (
            <CapaArte arte={arteDa(aula)!.src} titulo={arteDa(aula)!.titulo} />
          ) : (
            !semCapa.has(aula.id) && <img src={capa(aula)} alt="" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" />
          )}
          {audio && <Headphones size={11} strokeWidth={2.25} aria-hidden className="absolute top-1 left-1 text-white/85 drop-shadow" />}
          {p > 0 && (
            <span className="absolute inset-x-0 bottom-0 h-[2px] bg-white/18" aria-hidden>
              <span className="block h-full bg-primary" style={{ width: `${Math.max(4, p * 100)}%` }} />
            </span>
          )}
        </span>
        {/* o nome ganha a linha inteira; a duração e o estado vão embaixo */}
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-[14px] leading-snug text-foreground" title={nome}>
            {nome}
          </span>
          <span className="t-legenda num flex min-w-0 items-center gap-1 text-[12px] leading-tight">
            {aula.duracaoS ? <span className="shrink-0">{curta(aula.duracaoS)}</span> : null}
            {estado && (
              <>
                {aula.duracaoS ? <span aria-hidden>·</span> : null}
                <span className={cn("inline-flex min-w-0 items-center gap-1 truncate", estado.tipo === "concluida" && "text-foreground/80")}>
                  {estado.tipo === "concluida" && <Check size={12} strokeWidth={2.5} aria-hidden className="shrink-0 text-primary" />}
                  {estado.texto}
                </span>
              </>
            )}
          </span>
        </span>
      </Link>
      <BotaoSalvar id={aula.id} nome={nome} oculta={oculta} />
    </li>
  );
}
