"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bookmark, ChevronLeft, ChevronRight, Clock, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { CapaArte } from "./CapaArte";
import {
  arteDa,
  capa,
  capaGrande,
  dataBR,
  duracaoTotal,
  episodiosDe,
  hrefDe,
  linhasDoTitulo,
  longa,
  previa,
  quadro,
  rotuloDe,
  rotuloEpisodio,
  semNumero,
  titulo,
  type Destaque as DadosDestaque,
} from "../_dados/catalogo";
import { useSalvos } from "../_dados/salvos";
import type { Conteudo } from "../_dados/tipos";
import { useMovimentoReduzido } from "./movimento";

/* Variante do destaque no layout da ref 04 (T-024, pedido 63), para comparar com o destaque atual:
   /proposta/inicio?destaque=episodios. A mídia do item ocupa a tela, desfocada; à esquerda, título branco sem
   serifa, descrição curta, o play em pílula, data e duração; embaixo, a fileira de episódios da mesma série
   (thumb, "Episódio NN" e o nome), que troca o destaque. Só dados do catálogo: o que não existe (descrição,
   data) não aparece. */

export function DestaqueEpisodios({ atual }: { atual: DadosDestaque }) {
  const reduzido = useMovimentoReduzido();
  const [sel, setSel] = useState<Conteudo | null>(null);
  const { salvo, alternar } = useSalvos();
  const faixa = useRef<HTMLUListElement>(null);

  /* Nova categoria: volta ao item em destaque dela. */
  useEffect(() => {
    setSel(null);
  }, [atual]);

  const item = sel ?? atual.item;
  const favorito = salvo(item.id);
  const episodios = episodiosDe(atual.item);
  const rotulo = rotuloDe(item);
  const video = sel ? previa(sel) : atual.video;
  const poster = sel ? quadro(sel) ?? capaGrande(sel) : atual.poster;
  const duracao = longa(duracaoTotal(item));

  const rolar = (dir: 1 | -1) => {
    const el = faixa.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: reduzido ? "auto" : "smooth" });
  };

  return (
    <section aria-label="Em destaque" className="relative isolate flex min-h-[max(640px,92svh)] flex-col overflow-hidden">
      {/* mídia desfocada */}
      <div className="ini-mascara-pe absolute inset-0 -z-10 bg-background">
        <div key={item.id} className="ini-camada ini-desfoque">
          {video && !reduzido ? <video src={video} poster={poster} muted loop playsInline autoPlay aria-hidden /> : <img src={poster} alt="" />}
        </div>
        <div aria-hidden className="ini-veu-geral absolute inset-0" />
        <div aria-hidden className="ini-veu-pe absolute inset-0" />
      </div>

      <div aria-hidden className="h-[calc(var(--topo-h)+var(--e-6))]" />

      {/* texto */}
      <div className="conteudo-casa flex flex-1 flex-col justify-center py-8">
        <div key={item.id} className="ini-texto flex max-w-[40rem] flex-col items-start gap-4">
          <h1 className="text-[clamp(2rem,3.6vw,3.25rem)] leading-[1.05] font-semibold tracking-[-0.025em] text-balance text-white">
            {linhasDoTitulo(titulo(item)).map((l) => (
              <span key={l} className="block">
                {l}
              </span>
            ))}
          </h1>
          {item.descricao && <p className="line-clamp-3 max-w-[34rem] text-[15px] leading-relaxed text-white/75 lg:text-[16px]">{item.descricao}</p>}
          <div className="mt-2 flex items-center gap-3">
            <Link
              href={hrefDe(item)}
              className="alvo pressionar inline-flex h-11 items-center gap-2.5 rounded-full bg-[#f5f2ec] pr-6 pl-5 text-[15px] font-semibold text-[#1f1828] shadow-[inset_0_1px_0_rgb(255_255_255/0.6),0_8px_24px_-10px_rgb(0_0_0/0.6)] transition-colors hover:bg-white"
            >
              <Play size={15} fill="currentColor" strokeWidth={0} aria-hidden />
              Assista já
            </Link>
            <button
              type="button"
              onClick={() => alternar(item.id)}
              aria-pressed={favorito}
              aria-label="Salvar" /* texto proposto (§72), pedido 132 */
              title={favorito ? "Salvo" : "Salvar"}
              className="ini-redondo alvo size-11"
            >
              <Bookmark size={17} strokeWidth={1.75} fill={favorito ? "currentColor" : "none"} aria-hidden />
            </button>
          </div>
          <p className="num flex flex-wrap items-center gap-2 text-[13.5px] text-white/70">
            {/* rótulo do conteúdo (rotuloDe, proposta de rótulos do §70) */}
            <span className="inline-flex items-center gap-2 font-medium text-white/85">
              {rotulo.aoVivo && <span aria-hidden className={cn("ini-live", rotulo.aoVivo === "agendada" && "ini-live-parado")} />}
              {rotulo.texto}
            </span>
            <span aria-hidden className="text-white/45">·</span>
            {item.agendadaEm && (
              <>
                <span>{dataBR(item.agendadaEm)}</span>
                <span aria-hidden className="text-white/45">·</span>
              </>
            )}
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-[1em] shrink-0" strokeWidth={2} aria-hidden />
              {duracao}
            </span>
          </p>
        </div>
      </div>

      {/* episódios da mesma série */}
      {episodios.length > 0 && (
        <div className="conteudo-casa flex flex-col gap-3 pb-8 lg:pb-12">
          <div className="hidden items-center gap-2 lg:flex">
            <button type="button" onClick={() => rolar(-1)} aria-label="Voltar a fileira" className="ini-redondo alvo size-9">
              <ChevronLeft size={16} strokeWidth={1.75} aria-hidden />
            </button>
            <button type="button" onClick={() => rolar(1)} aria-label="Avançar a fileira" className="ini-redondo alvo size-9">
              <ChevronRight size={16} strokeWidth={1.75} aria-hidden />
            </button>
          </div>
          <ul
            ref={faixa}
            className="-mx-(--gutter) flex snap-x items-end gap-3 overflow-x-auto scroll-px-(--gutter) px-(--gutter) pb-1 [scrollbar-width:none] sm:gap-4 [&::-webkit-scrollbar]:hidden"
          >
            {episodios.map((ep) => {
              const on = sel?.id === ep.id;
              return (
                <li key={ep.id} className={cn("shrink-0 snap-start transition-[width] duration-300 ease-(--ease-out)", on ? "w-[15rem] lg:w-[17rem]" : "w-[11.5rem] lg:w-[12.5rem]")}>
                  <button type="button" onClick={() => setSel(ep)} aria-pressed={on} className="group/ep alvo flex w-full flex-col gap-2 rounded-[10px] text-left">
                    <span
                      className={cn(
                        "relative block aspect-video w-full overflow-hidden rounded-[10px] bg-card shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08)] transition-[box-shadow,opacity] duration-200",
                        on ? "shadow-[0_0_0_2px_rgb(255_255_255/0.85)]" : "opacity-80 group-hover/ep:opacity-100",
                      )}
                    >
                      <CapaOuArte item={ep} />
                    </span>
                    <span className="flex flex-col gap-0.5 px-0.5">
                      <span className="font-mono text-[11px] tracking-[0.08em] text-white/55 uppercase">{rotuloEpisodio(ep, episodios)}</span>
                      <span className="line-clamp-1 text-[13.5px] font-medium text-white/90">{semNumero(ep.nome)}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}

/** O episódio na fileira: a arte da série com o título dele em CSS (§140) ou, sem arte no mapa, a capa de sempre. */
function CapaOuArte({ item }: { item: Conteudo }) {
  const arte = arteDa(item);
  if (arte) return <CapaArte arte={arte.src} titulo={arte.titulo} sobre={arte.sobre} />;
  return <img src={capa(item)} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />;
}
