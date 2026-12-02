"use client";

import { cn } from "@/lib/utils";

/** Abas em texto, como a régua do original (Timeline.jsx; agora.css:1907-1925): 500 14/1.4, 28 de altura, cinza em
    repouso e tinta na ativa, com o sublinhado de 2 px no destaque a 6 px da base, que cresce em 200 ms. Grupo de botões
    com aria-pressed, como no original. */
export function AbasDeTexto<T extends string>({
  opcoes,
  atual,
  aoTrocar,
  rotulo,
  className,
}: {
  opcoes: readonly { id: T; rotulo: string }[];
  atual: T;
  aoTrocar: (id: T) => void;
  rotulo: string;
  className?: string;
}) {
  return (
    <div role="group" aria-label={rotulo} className={cn("flex flex-wrap items-center gap-5", className)}>
      {opcoes.map((o) => {
        const on = o.id === atual;
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={on}
            onClick={() => aoTrocar(o.id)}
            className={cn(
              /* o alvo de toque cresce para 44 por fora, sem mudar o desenho de 28 */
              "relative inline-flex h-7 items-center text-[14px] leading-[1.4] font-medium transition-colors before:absolute before:inset-x-0 before:-inset-y-2 before:content-['']",
              on ? "text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {o.rotulo}
            <span
              aria-hidden
              className={cn(
                "absolute inset-x-0 -bottom-1.5 h-0.5 origin-center rounded-full bg-destaque transition-transform duration-200 ease-(--ease-out) motion-reduce:transition-none",
                on ? "scale-x-100" : "scale-x-0",
              )}
            />
          </button>
        );
      })}
    </div>
  );
}
