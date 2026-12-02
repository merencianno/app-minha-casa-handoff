"use client";

import { useId } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/* O bloco do clube em bento (pedido 126): cada parte do clube num bloco próprio, encaixado com os outros sobre o fundo
   vivo da casca (o mesmo gradiente com as manchas), com 12 px de respiro entre eles (16 no computador, §136 item 2). Dois materiais, os que o app já
   tem: o vidro dos painéis laterais (`painel-vidro`, translúcido) para o que orienta (salas, cronograma, membros, você)
   e a superfície opaca (`superficie-casa`) para o que se lê (a sala, os comentários, o material). O título leva o
   ícone num quadrado no tom do bloco: verde para o que é do clube, roxo para o tempo e os comentários, vermelho só
   quando há chamada. */

export type TomDoBloco = "verde" | "roxo" | "vivo" | "neutro";

const TOM: Record<TomDoBloco, string> = {
  verde: "bg-[color-mix(in_srgb,var(--primary)_13%,transparent)] text-primary",
  roxo: "bg-destaque-suave text-destaque",
  vivo: "bg-[rgb(212_64_47/0.1)] text-[#c2402f] dark:text-[#ff8a7a]",
  neutro: "bg-controle-sec text-ink-body",
};

export function IconeDoBloco({ icone: Icone, tom = "neutro", tamanho = 28 }: { icone: LucideIcon; tom?: TomDoBloco; tamanho?: number }) {
  return (
    <span aria-hidden className={cn("inline-flex shrink-0 items-center justify-center rounded-[9px]", TOM[tom])} style={{ width: tamanho, height: tamanho }}>
      <Icone size={Math.round(tamanho * 0.54)} strokeWidth={1.85} />
    </span>
  );
}

export function Bloco({
  titulo,
  icone,
  tom = "neutro",
  extra,
  acao,
  superficie = "vidro",
  className,
  children,
  data,
  tituloComo: Titulo = "h2",
}: {
  titulo?: React.ReactNode;
  icone?: LucideIcon;
  tom?: TomDoBloco;
  /** ao lado do título, em cinza (contagem, onde) */
  extra?: React.ReactNode;
  /** à direita do título (um botão) */
  acao?: React.ReactNode;
  superficie?: "vidro" | "papel";
  className?: string;
  children?: React.ReactNode;
  data?: string;
  tituloComo?: "h1" | "h2";
}) {
  const id = useId();
  return (
    <section
      aria-labelledby={titulo ? id : undefined}
      className={cn("bloco-clube flex min-w-0 flex-col rounded-painel-lg", superficie === "papel" ? "superficie-casa" : "painel-vidro", className)}
      data-bloco={data}
      data-superficie={superficie}
    >
      {titulo && (
        <header className="flex min-h-14 shrink-0 items-center gap-3 px-4 pt-4 pb-2 lg:px-5">
          {icone && <IconeDoBloco icone={icone} tom={tom} />}
          <div className="flex min-w-0 flex-1 items-baseline gap-2">
            <Titulo id={id} className="shrink-0 text-[13.5px] leading-tight font-semibold text-foreground">
              {titulo}
            </Titulo>
            {extra && <span className="t-legenda num min-w-0 truncate text-[12px]">{extra}</span>}
          </div>
          {acao}
        </header>
      )}
      {children}
    </section>
  );
}
