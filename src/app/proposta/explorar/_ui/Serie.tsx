"use client";

/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { capa, dataBR, ehAudio, fracao, hrefDe, metaColecao, metaFolha, previa, relogio, titulo } from "../../inicio/_dados/catalogo";
import type { Conteudo } from "../../inicio/_dados/tipos";
import { Thumb } from "../../inicio/_ui/Thumb";
import { ancoraSerie, type IdSecao } from "./dados";

/* Uma série (ou curso) no Explorar: a capa à esquerda (a arte do catálogo, na regra do Ícaro de que tudo o que
   abre tem imagem, log §67) e, à direita, o nome, a contagem, a descrição do pacote e TODOS os itens, cada um com
   a sua thumb. A capa fica parada enquanto a grade dos itens rola (a partir de 768). Coleção de um item só não
   repete a mesma arte numa grade: a capa já abre o item. */

export function Serie({
  serie,
  itens,
  inteira,
  secao,
  semCapa,
}: {
  serie: Conteudo;
  itens: Conteudo[];
  inteira: boolean;
  secao: IdSecao;
  semCapa: Set<string>;
}) {
  const filhos = serie.filhos ?? [];
  const unico = filhos.length <= 1;
  const audio = ehAudio(serie);
  const tId = `${ancoraSerie(serie.id)}-t`;

  return (
    <article
      id={ancoraSerie(serie.id)}
      data-ancora={serie.id}
      data-secao={secao}
      aria-labelledby={tId}
      className="ex-ancora grid gap-4 md:grid-cols-[15rem_minmax(0,1fr)] md:gap-6 xl:grid-cols-[18rem_minmax(0,1fr)] xl:gap-8"
    >
      <div className="md:sticky md:top-[calc(var(--topo-h)+7.5rem)] md:self-start lg:top-[calc(var(--topo-h)+var(--e-6))]">
        <Capa href={hrefDe(serie)} src={semCapa.has(serie.id) ? null : capa(serie)} audio={audio} />
      </div>

      <div className="flex min-w-0 flex-col gap-4">
        <header className="flex flex-col gap-1.5">
          <h3 id={tId} tabIndex={-1} className="t-subtitulo text-foreground outline-none">
            <Link href={hrefDe(serie)} className="rounded-sm transition-colors hover:text-destaque">
              {titulo(serie)}
            </Link>
          </h3>
          <p className="t-legenda num">{metaColecao(serie)}</p>
          {serie.descricao && <p className="t-corpo mt-1 line-clamp-3 max-w-[68ch]">{serie.descricao}</p>}
        </header>

        {!unico && (
          <ul
            className={cn(
              "grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 sm:gap-x-4 md:grid-cols-2 lg:grid-cols-[repeat(auto-fill,minmax(12.5rem,1fr))]",
              !inteira && "ex-filtrado",
            )}
          >
            {itens.map((a) => (
              <li key={a.id} className="min-w-0">
                <Item item={a} audio={audio} semCapa={semCapa} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}

function Item({ item, audio, semCapa }: { item: Conteudo; audio: boolean; semCapa: Set<string> }) {
  if (semCapa.has(item.id)) return <SemCapa href={hrefDe(item)} titulo={titulo(item)} meta={metaFolha(item)} />;
  return <Thumb href={hrefDe(item)} src={capa(item)} titulo={titulo(item)} meta={metaFolha(item)} progresso={fracao(item)} audio={audio || ehAudio(item)} />;
}

/** Um replay (transmissão): a thumb com a data e a duração, como na fileira do Início. */
export function Replay({ item, semCapa }: { item: Conteudo; semCapa: Set<string> }) {
  const meta = item.agendadaEm ? `Replay · gravada em ${dataBR(item.agendadaEm)}` : null;
  if (semCapa.has(item.id)) return <SemCapa href={hrefDe(item)} titulo={titulo(item)} meta={meta} />;
  return (
    <Thumb
      href={hrefDe(item)}
      src={capa(item)}
      titulo={titulo(item)}
      meta={meta}
      duracao={item.duracaoS ? relogio(item.duracaoS) : undefined}
      cobre={item.semCapa}
      previa={previa(item)}
      progresso={fracao(item)}
    />
  );
}

/** A capa da série. O link repete o do título (que é o nome acessível): fora do Tab e do leitor de tela. */
function Capa({ href, src, audio }: { href: string; src: string | null; audio: boolean }) {
  return (
    <Link href={href} aria-hidden tabIndex={-1} className="group/capa block">
      <span
        className={cn(
          "relative block aspect-video overflow-hidden rounded-[14px] bg-card shadow-[inset_0_0_0_1px_rgb(255_255_255/0.06)]",
          "transition-[transform,box-shadow] duration-200 ease-(--ease-out)",
          "group-hover/capa:-translate-y-0.5 group-hover/capa:shadow-[0_14px_36px_-14px_rgb(0_0_0/0.7),inset_0_0_0_1px_rgb(255_255_255/0.16)]",
        )}
      >
        {src ? (
          <img src={src} alt="" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" />
        ) : (
          <SlotCapa />
        )}
        {audio && (
          <span className="absolute top-2 left-2 inline-flex h-6 items-center rounded-full bg-black/60 px-2 text-[11px] font-semibold tracking-[0.04em] text-white backdrop-blur-md">
            ÁUDIO
          </span>
        )}
        <span aria-hidden className="absolute inset-0 grid place-items-center opacity-0 transition-opacity duration-200 group-hover/capa:opacity-100">
          <span className="grid size-12 place-items-center rounded-full bg-white/14 text-white shadow-[inset_0_0_0_1px_rgb(255_255_255/0.35)] backdrop-blur-md">
            <Play size={18} fill="currentColor" strokeWidth={0} className="translate-x-px" />
          </span>
        </span>
      </span>
    </Link>
  );
}

/** Capa que o pacote não trouxe: slot rotulado, sem imagem inventada (rótulo de protótipo, não é copy). */
function SlotCapa() {
  return (
    <span className="absolute inset-0 grid place-items-center bg-[repeating-linear-gradient(135deg,rgb(255_255_255/0.035)_0_10px,transparent_10px_20px)]">
      <span className="rounded-full bg-black/50 px-2.5 py-1 text-[11px] text-white/80">capa a definir</span>
    </span>
  );
}

function SemCapa({ href, titulo: t, meta }: { href: string; titulo: string; meta?: string | null }) {
  return (
    <Link href={href} className="group/thumb flex min-w-0 flex-col gap-2.5">
      <span className="relative block aspect-video overflow-hidden rounded-[12px] bg-card shadow-[inset_0_0_0_1px_rgb(255_255_255/0.06)]">
        <SlotCapa />
      </span>
      <span className="flex min-w-0 flex-col gap-0.5 pr-2">
        <span className="t-card line-clamp-2 text-foreground">{t}</span>
        {meta && <span className="t-legenda num">{meta}</span>}
      </span>
    </Link>
  );
}
