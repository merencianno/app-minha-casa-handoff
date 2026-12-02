"use client";

import { BookmarkCheck, BookmarkPlus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSalvos } from "../_dados/salvos";

/** Salvar uma aula ou uma coleção nos Salvos da Minha Casa (pedidos 131 e 132). O nome acessível fica fixo e o
    aria-pressed diz o estado; "Salvar" e "Salvo" são texto proposto (§72). */
export function BotaoSalvar({ id, nome, grande = false, oculta = false }: { id: string; nome: string; grande?: boolean; oculta?: boolean }) {
  const { salvo, alternar } = useSalvos();
  const on = salvo(id);
  return (
    <button
      type="button"
      onClick={() => alternar(id)}
      aria-pressed={on}
      aria-label={`Salvar ${nome}`}
      title={on ? "Salvo" : "Salvar"}
      tabIndex={oculta ? -1 : undefined}
      className={cn(
        "alvo pressionar grid size-11 shrink-0 place-items-center transition-colors",
        grande ? "rounded-controle-lg bg-controle-sec hover:bg-controle-sec-hover" : "rounded-full hover:bg-item-hover",
        on ? "text-destaque" : grande ? "text-foreground" : "text-muted-foreground hover:text-foreground",
      )}
    >
      {on ? <BookmarkCheck size={grande ? 19 : 17} strokeWidth={1.75} aria-hidden /> : <BookmarkPlus size={grande ? 19 : 17} strokeWidth={1.75} aria-hidden />}
    </button>
  );
}

