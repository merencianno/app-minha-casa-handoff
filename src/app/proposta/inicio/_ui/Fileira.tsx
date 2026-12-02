"use client";

import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/* Fileira horizontal: título em Subtítulo (Fraunces) com um marcador pequeno, ação à direita,
   faixa que sangra à direita (o último item cortado vira peek), snap em x, sem barra de rolagem.
   Setas só com o ponteiro sobre a fileira (ou foco dentro). */

export function Fileira({
  titulo,
  legenda,
  marcador = "losango",
  acao,
  largura = "16x9",
  children,
  className,
  style,
  id,
}: {
  titulo: React.ReactNode;
  legenda?: React.ReactNode;
  marcador?: "losango" | "aovivo" | "nenhum";
  acao?: React.ReactNode;
  /** largura de cada item por faixa de viewport */
  largura?: "16x9" | "16x9-larga" | "9x16" | "4x5" | "story";
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  id?: string;
}) {
  const faixa = useRef<HTMLUListElement>(null);
  const rolar = (dir: 1 | -1) => {
    const el = faixa.current;
    if (!el) return;
    const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: reduzido ? "auto" : "smooth" });
  };
  const titId = id ? `${id}-t` : undefined;

  return (
    <section id={id} className={cn("group/fileira entra flex flex-col gap-4", className)} style={style} aria-labelledby={titId}>
      <div className="conteudo-casa flex items-end justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 id={titId} className="t-subtitulo flex items-center gap-2.5 text-foreground">
            {marcador === "losango" && <span aria-hidden className="size-[7px] shrink-0 rotate-45 bg-detalhe" />}
            {marcador === "aovivo" && (
              <span aria-hidden className="size-2 shrink-0 rounded-full bg-[#e5675e]" />
            )}
            {titulo}
          </h2>
          {legenda && <p className="t-legenda">{legenda}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {acao}
          <div className="hidden items-center gap-1 opacity-0 transition-opacity duration-200 group-focus-within/fileira:opacity-100 group-hover/fileira:opacity-100 lg:flex">
            <button type="button" onClick={() => rolar(-1)} aria-label="Voltar a fileira" className="grid size-8 place-items-center rounded-full bg-controle-sec text-ink-body hover:bg-controle-sec-hover hover:text-foreground">
              <ChevronLeft size={16} strokeWidth={1.75} aria-hidden />
            </button>
            <button type="button" onClick={() => rolar(1)} aria-label="Avançar a fileira" className="grid size-8 place-items-center rounded-full bg-controle-sec text-ink-body hover:bg-controle-sec-hover hover:text-foreground">
              <ChevronRight size={16} strokeWidth={1.75} aria-hidden />
            </button>
          </div>
        </div>
      </div>
      <div className="conteudo-casa">
        <ul
          ref={faixa}
          className={cn(
            "-mx-(--gutter) flex snap-x snap-mandatory scroll-px-(--gutter) gap-3 overflow-x-auto px-(--gutter) pb-2 [scrollbar-width:none] sm:gap-4 [&::-webkit-scrollbar]:hidden",
            "[&>li]:shrink-0 [&>li]:snap-start",
            largura === "16x9" && "[&>li]:w-[min(15.5rem,64vw)] lg:[&>li]:w-[16.5rem] 2xl:[&>li]:w-[18rem]",
            largura === "16x9-larga" && "[&>li]:w-[min(17.5rem,72vw)] lg:[&>li]:w-[19.5rem] 2xl:[&>li]:w-[21rem]",
            largura === "9x16" && "[&>li]:w-[8.5rem] lg:[&>li]:w-[10rem]",
            largura === "4x5" && "[&>li]:w-[8.75rem] lg:[&>li]:w-[11rem]",
            /* Sequências Proibidas (§J68 item 12): cerca de 7 por tela no computador, com a ponta da oitava aparecendo */
            largura === "story" && "[&>li]:w-[min(9.25rem,40vw)] sm:[&>li]:w-[10rem] lg:[&>li]:w-[calc((100%-7*1rem)/7.3)]",
          )}
        >
          {children}
        </ul>
      </div>
    </section>
  );
}

/** Atraso da cascata: 45 ms entre itens, com teto (não se espera o décimo item). */
export const cascata = (i: number, base = 0) => ({ animationDelay: `${base + Math.min(i, 7) * 45}ms` });
