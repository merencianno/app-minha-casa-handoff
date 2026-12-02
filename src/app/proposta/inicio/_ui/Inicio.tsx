"use client";

/* eslint-disable @next/next/no-img-element */
import { cn } from "@/lib/utils";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, BellRing, ChevronRight, X } from "lucide-react";
import {
  achar,
  arteDa,
  capa,
  CATEGORIAS,
  colecoes,
  continuar,
  dataBR,
  destaque,
  ehAudio,
  ehCategoria,
  fracao,
  hrefDe,
  metaColecao,
  metaFolha,
  ordenar,
  partesDoTitulo,
  previa,
  recencia,
  rotuloDe,
  curta,
  relogio,
  replays,
  semNumero,
  titulo,
  vitrineDaCategoria,
  vitrineDoInicio,
  type Categoria,
  type Ordem,
} from "../_dados/catalogo";
import type { Conteudo } from "../_dados/tipos";
import { FiltrosCategoria } from "./Destaque";
import { Ordenacao, Vitrine } from "./Vitrine";
import { DestaqueEpisodios } from "./DestaqueEpisodios";
import { cascata, Fileira } from "./Fileira";
import { SeloFormato, Thumb, type Formato } from "./Thumb";
import { AGENDA, quando } from "../_dados/agenda";
import qrApp from "@/assets/marca/qr-app.svg";
import { aparelhoAtual, DISPENSA_CARTAO, dispensar, estaDispensado, mostraCartao } from "../../_casca/appNativo";
import { foiVista } from "../_dados/sequencias";
import { useStories } from "./stories/Bolinhas";
import "./inicio.css";

/* Início (T-011, log §21: "as categorias focam nessa tela pra cada um"). Uma tela por categoria, com
   foco próprio: o destaque da categoria, o que você começou nela, as coleções dela e as aulas que ela
   puxa; as Mentorias ao vivo fecham todas. Trocar de categoria não recarrega: o endereço muda por
   history.pushState (/proposta/inicio/<categoria>), o destaque faz crossfade e as fileiras entram em
   cascata. Títulos, metadados e textos são os do produto; o que é proposta vem rotulado. */

const caminho = (c: Categoria) => (c === "todos" ? "/proposta/inicio" : `/proposta/inicio/${c}`);

export function Inicio({ inicial }: { inicial: Categoria }) {
  const pathname = usePathname();
  const [cat, setCat] = useState<Categoria>(inicial);
  /* Variante do destaque em teste (T-024, pedido 63, ref 04): ?destaque=episodios. A atual segue o padrão. */
  const [episodios, setEpisodios] = useState(false);
  useEffect(() => {
    setEpisodios(new URLSearchParams(window.location.search).get("destaque") === "episodios");
  }, []);

  /* O endereço manda (voltar/avançar do navegador). */
  useEffect(() => {
    const seg = pathname?.split("/")[3];
    const daUrl: Categoria = ehCategoria(seg) ? seg : "todos";
    setCat(daUrl);
  }, [pathname]);

  const irPara = useCallback(
    (c: Categoria, subir = false) =>
      (e: React.MouseEvent) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
        e.preventDefault();
        if (c !== cat) {
          window.history.pushState(null, "", caminho(c) + window.location.search);
          setCat(c);
        }
        if (subir) {
          const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          window.scrollTo({ top: 0, behavior: reduzido ? "auto" : "smooth" });
        }
      },
    [cat],
  );

  const atual = useMemo(() => destaque(cat), [cat]);
  /* A hero (Figma, §J68 itens 8 e 14): as 4 do Início, ou até 4 da categoria; a ordem só nas categorias. */
  const slides = useMemo(() => (cat === "todos" ? vitrineDoInicio() : vitrineDaCategoria(cat)), [cat]);
  const [ordem, setOrdem] = useState<Ordem>("recentes");
  useEffect(() => setOrdem("recentes"), [cat]);
  const nome = CATEGORIAS.find((c) => c.id === cat)!.nome;
  /* Os filtros vêm depois do "Continue assistindo" (T-024, pedido 63). */
  const filtros = <FiltrosCategoria categoria={cat} irPara={(c) => irPara(c)} />;

  return (
    <div className="flex flex-col">
      <h2 className="sr-only" aria-live="polite">
        {cat === "todos" ? "Início: todas as categorias" : `Início: ${nome}`}
      </h2>
      {episodios ? <DestaqueEpisodios atual={atual} /> : <Vitrine key={`vitrine-${cat}`} slides={slides} />}

      {/* key = categoria: as fileiras remontam e entram em cascata */}
      {/* §331: a hero é a tela cheia; o "Continue assistindo" sobe por cima do pé do vídeo, com a cabeça da fileira e o
          começo das capas à vista na dobra (avisa que a tela rola), como no Início do app de hoje */}
      <div key={cat} className={cn("relative z-10 flex flex-col gap-12 lg:gap-16", episodios ? "mt-2 lg:-mt-6" : "-mt-[150px] lg:-mt-[190px]")}>
        {cat === "todos" ? (
          <>
            <Todos irPara={irPara} />
            <LinhaDupla base={8} />
          </>
        ) : (
          <>
            <DaCategoria cat={cat} filtros={filtros} ordem={ordem} mudarOrdem={setOrdem} />
            <Mentorias cat={cat} base={3} ordem={ordem} />
          </>
        )}
        <AppNoBolso />
      </div>
    </div>
  );
}

/* ---------- Todos ---------- */

/* A Home reúne o catálogo: três categorias acessíveis daqui, coleções, episódios e Stories.
   Cada coleção abre sua página com a lista completa de aulas. */
const PENSANDO_ALTO_ID = "49";
const SEQUENCIAS_ID = "71";

function VerTudo({ href, nome, onClick }: { href: string; nome: string; onClick?: (e: React.MouseEvent) => void }) {
  return (
    <a
      href={href}
      onClick={onClick}
      aria-label={`Ver tudo em ${nome}`}
      className="alvo group/ver inline-flex h-8 items-center gap-0.5 rounded-full pr-2 pl-3 text-[13px] font-medium text-ink-body transition-colors hover:text-foreground"
    >
      Ver tudo
      <ChevronRight size={15} strokeWidth={1.75} aria-hidden className="transition-transform duration-200 group-hover/ver:translate-x-0.5" />
    </a>
  );
}

function Todos({ irPara }: { irPara: (c: Categoria, subir?: boolean) => (e: React.MouseEvent) => void }) {
  const ver = (c: Exclude<Categoria, "todos">, nome: string) => <VerTudo href={caminho(c)} nome={nome} onClick={irPara(c, true)} />;
  /* Essenciais: as séries da casa, sem o Pensando Alto e as Sequências, que têm fileira própria. */
  const essenciais = colecoes("essenciais").filter((c) => c.id !== PENSANDO_ALTO_ID && c.id !== SEQUENCIAS_ID);
  /* Família: os dois cursos e, em seguida, as aulas da Filosofia Familiar (a fileira não fica com duas capas só). */
  const familia = colecoes("familia");
  const aulasFamilia = achar("22")!.item.filhos ?? [];
  const pensandoAlto = achar(PENSANDO_ALTO_ID)!.item;
  const episodios = [...(pensandoAlto.filhos ?? [])].sort((a, b) => recencia(b) - recencia(a));
  const sequencias = achar(SEQUENCIAS_ID)!.item;
  return (
    <>
      <Continue cat="todos" i={0} />
      <FiltrosCategoria categoria="todos" irPara={(c) => irPara(c, true)} mostrarSalvos={false} />
      <Fileira id="fila-essenciais" titulo="Essenciais" largura="16x9-larga" style={cascata(1, 40)} acao={ver("essenciais", "Essenciais")}>
        <Colecoes lista={essenciais} />
      </Fileira>
      <Fileira id="fila-familia" titulo="Família" style={cascata(2, 40)} acao={ver("familia", "Família")}>
        <Colecoes lista={familia} />
        <Aulas lista={aulasFamilia} audio={false} curso="Filosofia Familiar" base={familia.length} />
      </Fileira>
      <Fileira id="fila-investimentos" titulo="Investimentos" style={cascata(3, 40)} acao={ver("investimentos", "Investimentos")}>
        <Colecoes lista={colecoes("investimentos")} />
      </Fileira>
      <Fileira
        id="fila-pensando-alto"
        titulo="Pensando Alto"
        style={cascata(4, 40)}
        acao={<VerTudo href={hrefDe(pensandoAlto)} nome="Pensando Alto" />}
      >
        {episodios.map((e, k) => {
          const p = partesDoTitulo(e);
          return (
            <li key={e.id} className="entra" style={cascata(k, 80)}>
              <Thumb
                href={hrefDe(e)}
                src={capa(e)}
                arte={arteDa(e)}
                titulo={p.nome}
                meta={[rotuloDe(e).curto, e.duracaoS ? curta(e.duracaoS) : null].filter(Boolean).join(" · ")}
                progresso={fracao(e)}
                formato="audio"
                veu
                sobre={[p.quadro, p.numero, p.especial ? "Especial" : null].filter(Boolean).join(" ")}
                nome={p.nome}
              />
            </li>
          );
        })}
      </Fileira>
      <Fileira
        id="fila-sequencias"
        titulo={
          <>
            Sequências Proibidas
            <SeloFormato formato="stories" className="ml-1 hidden bg-white/[0.07] font-sans backdrop-blur-none sm:inline-flex" />
          </>
        }
        largura="story"
        style={cascata(5, 40)}
        acao={<VerTudo href={hrefDe(sequencias)} nome="Sequências Proibidas" />}
      >
        <Sequencias serie={sequencias} />
      </Fileira>
    </>
  );
}

/** As Sequências da fileira (§J68 item 12) com o nosso visor (§129, junção do §136): tocar abre o story ali mesmo, na
    página certa, e o visto é o deste navegador (o anel apaga). Ctrl/⌘-clique segue o link da página da série. */
function Sequencias({ serie }: { serie: Conteudo }) {
  const { seqs, vistos, abrir, visor } = useStories(serie);
  const lista = [...(serie.filhos ?? [])].sort((a, b) => recencia(b) - recencia(a));
  return (
    <>
      {lista.map((s, k) => {
        const i = seqs.findIndex((q) => q.id === s.id);
        const seq = seqs[i];
        return (
          <li key={s.id} className="entra" style={cascata(k, 60)}>
            <Story
              item={s}
              vista={!!seq && foiVista(seq, vistos)}
              abrir={
                i < 0
                  ? undefined
                  : (e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
                      e.preventDefault();
                      abrir(i);
                    }
              }
            />
          </li>
        );
      })}
      {visor}
    </>
  );
}

/** Uma Sequência em pé (§J68 item 12): a capa congelada no fundo, desfocada e apagada; a bolinha de story no centro,
    com a capa nítida dentro; o número e o título embaixo. O anel apaga quando a sequência já foi vista. */
function Story({ item, vista, abrir }: { item: Conteudo; vista: boolean; abrir?: (e: React.MouseEvent) => void }) {
  const p = partesDoTitulo(item);
  return (
    <Link
      href={hrefDe(item)}
      onClick={abrir}
      aria-haspopup={abrir ? "dialog" : undefined}
      className="sq"
      data-vista={vista || undefined}
      aria-label={`${p.numero ?? ""} ${p.nome}${vista ? ", vista" : ""}`.trim()}
    >
      <img src={capa(item)} alt="" loading="lazy" decoding="async" className="sq-fundo" />
      <span aria-hidden className="sq-veu" />
      <span className="sq-miolo">
        <span className="sq-bola" aria-hidden>
          <span>
            <img src={capa(item)} alt="" loading="lazy" decoding="async" />
          </span>
        </span>
        <span className="flex flex-col items-center">
          {p.numero && <span className="sq-num num">{p.numero}</span>}
          <span className="sq-titulo">{p.nome}</span>
        </span>
      </span>
    </Link>
  );
}

/* ---------- Uma categoria ---------- */

/** As aulas que cada categoria puxa para a frente (uma coleção aberta em fileira). */
const ABERTAS: Record<Exclude<Categoria, "todos">, { id: string; ordem?: "novo" }[]> = {
  familia: [{ id: "22" }],
  investimentos: [{ id: "148" }, { id: "40" }],
  essenciais: [{ id: "49", ordem: "novo" }, { id: "71", ordem: "novo" }],
};

function DaCategoria({
  cat,
  filtros,
  ordem,
  mudarOrdem,
}: {
  cat: Exclude<Categoria, "todos">;
  filtros: React.ReactNode;
  ordem: Ordem;
  mudarOrdem: (o: Ordem) => void;
}) {
  const nome = CATEGORIAS.find((c) => c.id === cat)!.nome;
  const temContinue = continuar(cat).length > 0;
  let i = 0;
  /* A ordem (§J68 item 14): logo abaixo da hero, na fileira dos títulos da categoria (que sobe para a primeira
     posição), e vale também para os replays; dentro de um curso ou série aberto em fileira, as aulas seguem a ordem
     do próprio curso. */
  return (
    <>
      {/* key com a ordem: a fileira remonta do começo (e entra em cascata) a cada troca */}
      <Fileira key={ordem} id={`fila-${cat}`} titulo={nome} style={cascata(i++, 40)} acao={<Ordenacao ordem={ordem} mudar={mudarOrdem} />}>
        <Colecoes lista={ordenar(colecoes(cat), ordem)} />
      </Fileira>
      {temContinue && <Continue cat={cat} i={i++} />}
      {filtros}
      {ABERTAS[cat].map(({ id, ordem }) => {
        const col = achar(id)!.item;
        const filhos = ordem === "novo" ? [...(col.filhos ?? [])].reverse() : col.filhos ?? [];
        return (
          <Fileira key={id} id={`fila-${id}`} titulo={col.nome} legenda={metaColecao(col)} style={cascata(i++, 40)}>
            <Aulas lista={filhos} audio={ehAudio(col)} />
          </Fileira>
        );
      })}
    </>
  );
}

/* ---------- Peças ---------- */

function Continue({ cat, i }: { cat: Categoria; i: number }) {
  const lista = continuar(cat);
  return (
    <Fileira id="fila-continue" titulo="Continue assistindo" largura="16x9-larga" style={cascata(i, 40)}>
      {lista.map(({ item, raiz, meta }, k) => (
        <li key={item.id} className="entra" style={cascata(k, 80)}>
          <Thumb
            href={hrefDe(item)}
            src={capa(item.semCapa ? raiz : item)}
            arte={arteDa(item)}
            titulo={titulo(item)}
            meta={meta}
            progresso={fracao(item)}
            formato={formatoDe(item, raiz)}
            duracao={item.semCapa && item.duracaoS ? relogio(item.duracaoS) : undefined}
            cobre={item.semCapa}
            veu
            sobre={partesDoTitulo(item).quadro ? `${partesDoTitulo(item).quadro} ${partesDoTitulo(item).numero}` : item === raiz ? null : raiz.nome}
            nome={partesDoTitulo(item).nome}
          />
        </li>
      ))}
    </Fileira>
  );
}

/** O selo de formato de um conteúdo (§J68 item 17): o que não é aula em vídeo. */
function formatoDe(c: Conteudo, raiz?: Conteudo): Formato | null {
  if (c.tipo === "transmissao") return rotuloDe(c).aoVivo === "agora" ? "aovivo" : "gravada";
  if (c.tipo === "sequencia" || raiz?.tipo === "sequencia") return "stories";
  if (ehAudio(c) || (raiz && ehAudio(raiz))) return "audio";
  return null;
}

function Colecoes({ lista }: { lista: Conteudo[] }) {
  return lista.map((c, k) => (
    <li key={c.id} className="entra" style={cascata(k, 80)}>
      <Thumb href={hrefDe(c)} src={capa(c)} arte={arteDa(c)} titulo={titulo(c)} meta={metaColecao(c)} previa={previa(c)} formato={formatoDe(c)} veu />
    </li>
  ));
}

function Aulas({ lista, audio, curso, base = 0 }: { lista: Conteudo[]; audio: boolean; curso?: string; base?: number }) {
  return lista.map((a, k) => (
    <li key={a.id} className="entra" style={cascata(base + k, 80)}>
      <Thumb
        href={hrefDe(a)}
        src={capa(a)}
        arte={arteDa(a)}
        titulo={titulo(a)}
        meta={curso ? [curso, metaFolha(a)].filter(Boolean).join(" · ") : metaFolha(a)}
        progresso={fracao(a)}
        formato={audio ? "audio" : formatoDe(a)}
        veu
        sobre={curso ?? null}
        nome={curso ? semNumero(a.nome) : undefined}
      />
    </li>
  ));
}

/* ---------- Mentorias ao vivo ---------- */

/* Cortes e Convidados saíram do Início (pedido 117). O código e os arquivos ficam no histórico do git
   (Inicio.tsx antes de 2026-10-13) e em public/casa/proposta/inicio/{cortes,rostos}/. */

function Mentorias({ cat, base, ordem }: { cat: Categoria; base: number; ordem?: Ordem }) {
  const lista = ordem ? ordenar(replays(cat), ordem) : replays(cat);
  return (
    <div className="flex flex-col gap-8 lg:gap-10">
      <section className="entra conteudo-casa flex flex-col gap-4" style={cascata(base, 40)} aria-labelledby="mentorias-t">
        <div className="flex items-end justify-between gap-4">
          <h2 id="mentorias-t" className="t-subtitulo flex items-center gap-2.5 text-foreground">
            <span aria-hidden className="size-2 shrink-0 rounded-full bg-[#e5675e]" />
            Mentorias ao vivo
          </h2>
          <a href="#replays-t" className="alvo inline-flex h-8 items-center rounded-full px-3 text-[13px] text-destaque transition-colors hover:bg-item-hover">
            Agenda e replays
          </a>
        </div>
        <div className="flex items-start gap-3 rounded-painel bg-card/70 px-4 py-3.5 text-[14px] leading-snug text-ink-body">
          <Bell size={16} strokeWidth={1.75} className="mt-0.5 shrink-0 text-muted-foreground" aria-hidden />
          <p>
            <b className="font-semibold text-foreground">Nenhuma transmissão marcada agora.</b> Quando a próxima for marcada, ela aparece aqui e o sino avisa.
          </p>
        </div>
      </section>

      <Fileira id="replays" titulo="Replays" marcador="nenhum" largura="16x9-larga" style={cascata(base + 1, 40)}>
        {lista.map((t, k) => (
          <li key={t.id} className="entra" style={cascata(k, 80)}>
            <Thumb
              href={hrefDe(t)}
              src={capa(t)}
              arte={arteDa(t)}
              titulo={titulo(t)}
              meta={`Replay · gravada em ${dataBR(t.agendadaEm!)}`}
              duracao={t.duracaoS ? relogio(t.duracaoS) : undefined}
              cobre={t.semCapa}
              previa={previa(t)}
            />
          </li>
        ))}
      </Fileira>

    </div>
  );
}

/* ---------- Linha dupla: próximas e últimos replays (§J68 item 13) ---------- */

/** Título de bloco no mesmo desenho das fileiras (losango dourado + Subtítulo). */
function TituloBloco({ id, children, acao }: { id: string; children: React.ReactNode; acao?: React.ReactNode }) {
  return (
    <div className="flex min-h-8 items-end justify-between gap-4">
      <h2 id={id} className="t-subtitulo flex items-center gap-2.5 text-foreground">
        <span aria-hidden className="size-[7px] shrink-0 rotate-45 bg-detalhe" />
        {children}
      </h2>
      {acao}
    </div>
  );
}

function LinhaDupla({ base }: { base: number }) {
  return (
    <div className="entra conteudo-casa grid gap-10 lg:grid-cols-3 lg:gap-6" style={cascata(base, 40)}>
      <Proximas />
      <UltimosReplays />
    </div>
  );
}

/** As próximas transmissões. MOCK: a agenda vem de _dados/agenda.ts (dado de teste, ver o comentário de lá). */
function Proximas() {
  const [lembrar, setLembrar] = useState<Record<string, boolean>>({});
  const alternar = (id: string) => setLembrar((l) => ({ ...l, [id]: !l[id] }));
  const [primeira, ...resto] = AGENDA;
  const q1 = quando(primeira!.inicio);
  const Sino = ({ id, rotulo }: { id: string; rotulo: string }) => {
    const on = !!lembrar[id];
    return (
      <button
        type="button"
        onClick={() => alternar(id)}
        aria-pressed={on}
        aria-label={`Lembrar de ${rotulo}`}
        className="ag-sino alvo pressionar inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-medium text-ink-body transition-colors hover:bg-white/[0.06] hover:text-foreground"
      >
        {on ? <BellRing size={14} strokeWidth={1.9} aria-hidden /> : <Bell size={14} strokeWidth={1.75} aria-hidden />}
        Lembrar
      </button>
    );
  };
  return (
    <section className="flex min-w-0 flex-col gap-4" aria-labelledby="proximas-t">
      <TituloBloco id="proximas-t">Próximas</TituloBloco>
      <div className="ag flex flex-1 flex-col">
        {/* a primeira: o Pensando Alto ao vivo marcado, sobre a capa do quadro */}
        <div className="ag-destaque flex flex-col gap-3 px-5 pt-5 pb-4">
          {primeira!.capa && <img src={primeira!.capa} alt="" loading="lazy" decoding="async" />}
          <div className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.14em] text-white">
            <span className="ini-live" aria-hidden />
            AO VIVO
            <span className="font-medium tracking-[0.08em] text-white/60">
              · {q1.semana} {q1.dia} {q1.mes} · {q1.hora}
            </span>
          </div>
          <div className="flex items-end justify-between gap-3">
            <p className="font-display text-[23px] leading-[1.05] font-medium tracking-[-0.02em] text-white sm:text-[26px]">{primeira!.titulo}</p>
            <Sino id={primeira!.id} rotulo={primeira!.titulo} />
          </div>
        </div>
        <ul className="flex flex-col px-2 pb-2">
          {resto.map((a) => {
            const q = quando(a.inicio);
            return (
              <li key={a.id} className="flex items-center gap-3 rounded-[14px] px-3 py-3 [&+&]:shadow-[inset_0_1px_0_rgb(255_255_255/0.06)]">
                <span className="ag-data" aria-hidden>
                  <b className="num">{q.dia}</b>
                  <small>{q.mes}</small>
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="truncate text-[15px] font-medium text-foreground">{a.titulo}</span>
                  <span className="t-legenda num capitalize">
                    {q.semana} · {q.hora}
                  </span>
                </span>
                <Sino id={a.id} rotulo={a.titulo} />
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/** Os últimos replays: as transmissões gravadas, da mais recente à mais antiga. */
function UltimosReplays() {
  const lista = replays().slice(0, 3);
  return (
    <section className="flex min-w-0 flex-col gap-4 lg:col-span-2" aria-labelledby="replays-t">
      <TituloBloco id="replays-t">Últimos replays</TituloBloco>
      <ul className="-mx-(--gutter) flex snap-x snap-mandatory scroll-px-(--gutter) gap-3 overflow-x-auto px-(--gutter) pb-2 [scrollbar-width:none] sm:gap-4 lg:mx-0 lg:grid lg:grid-cols-3 lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden [&>li]:w-[min(17.5rem,72vw)] [&>li]:shrink-0 [&>li]:snap-start lg:[&>li]:w-auto">
        {lista.map((t, k) => (
          <li key={t.id} className="entra" style={cascata(k, 80)}>
            <Thumb
              href={hrefDe(t)}
              src={capa(t)}
              arte={arteDa(t)}
              titulo={titulo(t)}
              meta={`Replay · gravada em ${dataBR(t.agendadaEm!)}`}
              duracao={t.duracaoS ? relogio(t.duracaoS) : undefined}
              cobre={t.semCapa}
              previa={previa(t)}
              formato="gravada"
              veu
              sobre={partesDoTitulo(t).quadro ? `${partesDoTitulo(t).quadro} ${partesDoTitulo(t).numero}` : null}
              nome={partesDoTitulo(t).nome}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------- O card final do app (§J68 item 16) ---------- */

/** A maçã (a mesma silhueta do selo oficial). */
function Maca() {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden fill="currentColor">
      <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z" />
    </svg>
  );
}
/** O triângulo do Google Play, nas quatro cores. */
function Triangulo() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden>
      <defs>
        <linearGradient id="gp-a" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#00a0ff" />
          <stop offset="1" stopColor="#0070f0" />
        </linearGradient>
      </defs>
      <path fill="url(#gp-a)" d="M3.6 1.8 13.8 12 3.6 22.2c-.3-.3-.5-.75-.5-1.25V3.05c0-.5.2-.95.5-1.25Z" />
      <path fill="#00d26a" d="M3.6 1.8c.4-.38 1-.43 1.55-.12L17.2 8.6 13.8 12Z" />
      <path fill="#ffc400" d="m17.2 8.6 3.4 1.95c1.15.66 1.15 2.24 0 2.9l-3.4 1.95L13.8 12Z" />
      <path fill="#ff3d48" d="M13.8 12 17.2 15.4 5.15 22.32c-.55.31-1.15.26-1.55-.12Z" />
    </svg>
  );
}

function Loja({ loja }: { loja: "apple" | "google" }) {
  const apple = loja === "apple";
  return (
    <a href="#" onClick={(e) => e.preventDefault()} className="loja" aria-label={apple ? "Baixar na App Store" : "Disponível no Google Play"}>
      {apple ? <Maca /> : <Triangulo />}
      <span className="text-left">
        <small className={apple ? undefined : "uppercase tracking-[0.06em] text-[9.5px]"}>{apple ? "Baixar na" : "Disponível no"}</small>
        <b>{apple ? "App Store" : "Google Play"}</b>
      </span>
    </a>
  );
}

/* ---------- Leve A Minha Casa no bolso ---------- */

function AppNoBolso() {
  /* Junção do §136: o card dela sempre (o AppNoBolsoV2 do pedido 117 fica de fora, a home é a do Figma). */
  /* O card que fecha a home (§J68 item 16): a assinatura "Sua / Casa" (trocadilho com o nome, o "Sua" em itálico) ao
     lado do ícone; o texto é o do bloco de antes; os selos das lojas e o código para o celular. */
  /* T-025 (#24, tarefa 17), a regra do CartaoApp do original: só no computador (no celular, a faixa do topo convida) e
     com o X, que lembra por 30 dias (_casca/appNativo.ts). Lido depois da montagem: o export estático não sabe o aparelho. */
  const [visivel, setVisivel] = useState(false);
  useEffect(() => setVisivel(mostraCartao(aparelhoAtual()) && !estaDispensado(DISPENSA_CARTAO)), []);
  if (!visivel) return null;
  const fechar = () => {
    dispensar(DISPENSA_CARTAO);
    setVisivel(false);
    document.getElementById("conteudo")?.focus({ preventScroll: true });
  };
  return (
    <section className="entra conteudo-casa" style={cascata(9, 40)} aria-labelledby="app-t">
      <div className="app-card relative flex flex-col gap-8 p-7 sm:p-10 lg:flex-row lg:items-center lg:gap-14 lg:px-14 lg:py-12">
        <button
          type="button"
          onClick={fechar}
          aria-label="Fechar"
          className="alvo absolute top-3 right-3 grid size-9 place-items-center rounded-full text-[#f6ead6]/60 transition-colors hover:bg-white/8 hover:text-[#f6ead6]"
        >
          <X size={18} strokeWidth={1.75} aria-hidden />
        </button>
        <div className="flex shrink-0 items-center gap-4 sm:gap-5" role="img" aria-label="Sua Casa">
          <span className="app-icone w-[64px] sm:w-[84px]" />
          <span className="app-assinatura flex flex-col text-[44px] sm:text-[58px]" aria-hidden>
            <i>Sua</i>
            <span>Casa</span>
          </span>
        </div>
        <span aria-hidden className="hidden h-28 w-px shrink-0 bg-gradient-to-b from-transparent via-[#f3d7a6]/25 to-transparent lg:block" />
        <div className="flex min-w-0 flex-1 flex-col gap-2.5">
          <p className="text-[11px] font-semibold tracking-[0.2em] text-[#f3d7a6]/85 uppercase">Novo app</p>
          <h2 id="app-t" className="font-display text-[26px] leading-[1.1] font-medium tracking-[-0.02em] text-[#f6ead6] sm:text-[30px]">
            Leve A Minha Casa no bolso
          </h2>
          <p className="max-w-[30rem] text-[15px] leading-relaxed text-[#f6ead6]/62">
            {/* o código só aparece do tablet para cima; no celular, só a segunda frase */}
            <span className="hidden md:inline">Aponte a câmera do celular para o código e baixe o app. </span>As aulas, as lives e os avisos vão com você.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Loja loja="apple" />
            <Loja loja="google" />
          </div>
        </div>
        <figure className="hidden shrink-0 flex-col items-center gap-2.5 md:flex">
          <span className="block rounded-[18px] bg-[#fbf6ee] p-2.5 shadow-[0_18px_40px_-18px_rgb(0_0_0/0.8)]">
            <img src={qrApp.src} alt="Código QR para baixar o app" width={112} height={112} className="block size-[112px] [image-rendering:pixelated]" />
          </span>
          <figcaption className="text-[12px] text-[#f6ead6]/55">Aponte a câmera</figcaption>
        </figure>
      </div>
    </section>
  );
}
