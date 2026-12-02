"use client";

import { useState } from "react";
import { Angry, Frown, Laugh, Meh, Smile } from "lucide-react";
import { cn } from "@/lib/utils";

/* A avaliação do original (AvaliacaoAula.jsx, decisão #191 do Hericlis: inline, nunca botão): o cartão justo com a
   pergunta, o subtítulo "Leva um segundo e ajuda o Ícaro." e as cinco carinhas; a escolhida ganha a cor dela e o eco
   ensina a desfazer (tocar de novo remove). Os rostos são os da casa. */

const ROSTOS = [
  { Icone: Angry, nome: "Ruim", cor: "#e5675e" },
  { Icone: Frown, nome: "Fraco", cor: "#e39a7e" },
  { Icone: Meh, nome: "Ok", cor: "#cfc8bb" },
  { Icone: Smile, nome: "Bom", cor: "#9fcf9a" },
  { Icone: Laugh, nome: "Ótimo", cor: "#6fcf9f" },
];

export function Avaliacao({ largo = false, className }: { largo?: boolean; className?: string }) {
  const [nota, setNota] = useState<number | null>(null);
  return (
    <fieldset className={cn("relative flex flex-col gap-1 rounded-painel bg-card/80 p-5 shadow-[inset_0_0_0_1px_var(--linha-sutil)]", largo ? "w-full" : "w-full sm:w-fit", className)}>
      <legend className={cn("float-left text-[14.5px] font-semibold text-foreground transition-opacity", nota !== null && "opacity-0")}>Como você avalia este conteúdo?</legend>
      <p role="status" className={cn("pointer-events-none absolute top-5 left-5 text-[14.5px] font-semibold text-foreground transition-opacity", nota === null && "opacity-0")}>
        {nota !== null ? `${ROSTOS[nota]!.nome} — toque de novo para remover` : ""}
      </p>
      <p className="clear-left text-[13px] text-muted-foreground">Leva um segundo e ajuda o Ícaro.</p>
      <div role="radiogroup" aria-label="Sua nota" className={cn("mt-3 flex gap-2", largo && "max-sm:justify-between")}>
        {ROSTOS.map(({ Icone, nome, cor }, i) => {
          const on = nota === i;
          return (
            <button
              key={nome}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={nome}
              onClick={() => setNota(on ? null : i)}
              className={cn("ini-rosto alvo grid size-11 place-items-center rounded-full transition-[opacity,background-color]", nota !== null && !on && "opacity-45")}
              style={{ color: cor, background: `color-mix(in srgb, ${cor} ${on ? 26 : 12}%, transparent)`, boxShadow: on ? `inset 0 0 0 1.5px ${cor}` : undefined }}
            >
              <Icone size={22} strokeWidth={1.6} aria-hidden />
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
