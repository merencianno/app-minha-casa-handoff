"use client";

import { useId } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { IconeDoBloco, type TomDoBloco } from "./clube/casca/Bloco";

/* O bloco das bibliotecas em bento (§136 item 2, §145): o mesmo bloco do clube de estudos (§126; clube/casca/Bloco.tsx),
   com os mesmos materiais (vidro leve na cabeça, vidro translúcido no que orienta, papel no que se lê), o mesmo raio
   e o mesmo título de bloco (o ícone num quadrado no tom do bloco, o nome em semibold e a contagem em cinza), com mais
   respiro: 20 a 28 px dentro e 16 a 20 px entre os blocos (`bib-bento`, charlie.css). */

export type Superficie = "vidro" | "papel" | "leve";
const MATERIAL: Record<Superficie, string> = {
  vidro: "painel-vidro",
  papel: "superficie-casa",
  leve: "vidro-casa vidro-leve",
};

export function BlocoBento({
  titulo,
  icone,
  tom = "verde",
  extra,
  acao,
  superficie = "vidro",
  className,
  corpo,
  children,
  id,
  data,
}: {
  titulo?: React.ReactNode;
  icone?: LucideIcon;
  tom?: TomDoBloco;
  /** ao lado do título, em cinza (contagem) */
  extra?: React.ReactNode;
  /** à direita do título (botões) */
  acao?: React.ReactNode;
  superficie?: Superficie;
  className?: string;
  /** classes do corpo (o padding já vem) */
  corpo?: string;
  children?: React.ReactNode;
  id?: string;
  data?: string;
}) {
  const tId = useId();
  return (
    <section
      id={id}
      aria-labelledby={titulo ? tId : undefined}
      className={cn("bloco-bib flex min-w-0 flex-col rounded-painel-lg", MATERIAL[superficie], className)}
      data-bloco={data}
    >
      {titulo && (
        <header className="flex min-h-16 shrink-0 items-center gap-3 px-5 pt-5 pb-3 lg:px-7 lg:pt-6 lg:pb-4">
          {icone && <IconeDoBloco icone={icone} tom={tom} tamanho={32} />}
          <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <h2 id={tId} className="min-w-0 text-[15px] leading-tight font-semibold text-balance text-foreground lg:text-[16px]">
              {titulo}
            </h2>
            {extra && <span className="t-legenda num min-w-0 truncate text-[12.5px]">{extra}</span>}
          </div>
          {acao && <div className="-mr-1.5 flex shrink-0 items-center gap-0.5">{acao}</div>}
        </header>
      )}
      <div className={cn("flex min-w-0 flex-1 flex-col px-5 pb-5 lg:px-7 lg:pb-7", !titulo && "pt-5 lg:pt-7", corpo)}>{children}</div>
    </section>
  );
}
