"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { IconeVivo, type AnimIcone } from "./IconeVivo";

/* T-040 (decisão da direção, 2026-10-26): o menu de hambúrguer no canto de cima à esquerda do Charlie e do Fórum, só no
   celular (< 768) e só na tela raiz da frente (a Biblioteca, o Feed). Dentro de um conteúdo, esse canto é do "voltar"
   (a casca escolhe um ou outro). Abre uma gaveta pela esquerda, no vidro do menu, com as seções da frente. No
   computador e no tablet a coluna da esquerda continua. A Minha Casa não tem hambúrguer. */

export type ItemGaveta = {
  id: string;
  nome: string;
  href: string;
  icone?: LucideIcon;
  anim?: AnimIcone;
  contagem?: number;
  /** um ponto de cor no lugar do ícone (as macro-áreas do Fórum) */
  ponto?: React.ReactNode;
  /** itens menores logo abaixo (os assuntos do Fórum) */
  filhos?: ItemGaveta[];
};

export function GavetaDaFrente({ titulo, nome, itens, ativo }: { titulo: string; nome: string; itens: ItemGaveta[]; ativo?: string }) {
  const [aberta, setAberta] = useState(false);
  const fechar = () => setAberta(false);

  return (
    <Sheet open={aberta} onOpenChange={setAberta}>
      <SheetTrigger asChild>
        <button
          type="button"
          aria-label={`Abrir o menu do ${nome}`}
          className="alvo pressionar -mr-4 -ml-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-foreground transition-colors hover:bg-item-hover md:hidden"
          data-hamburguer
        >
          <Menu size={22} strokeWidth={2} aria-hidden />
        </button>
      </SheetTrigger>
      <SheetContent side="left" className="vidro-casa-espesso gaveta-frente data-[side=left]:w-[min(21.5rem,88vw)] gap-0 overflow-y-auto border-0 p-0" data-gaveta-frente>
        <SheetHeader className="px-5 pt-5 pb-1">
          <SheetTitle className="t-subtitulo">{titulo}</SheetTitle>
          <SheetDescription className="sr-only">As seções do {nome}</SheetDescription>
        </SheetHeader>
        <nav aria-label={`Seções do ${nome}`} className="px-3 pt-3 pb-[max(2rem,env(safe-area-inset-bottom))]">
          <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
            {itens.map((it) => (
              <li key={it.id}>
                <Linha it={it} on={ativo === it.id} aoNavegar={fechar} />
                {it.filhos && (
                  <ul className="m-0 mt-0.5 mb-2 flex list-none flex-col gap-0.5 p-0">
                    {it.filhos.map((f) => (
                      <li key={f.id}>
                        <Link
                          href={f.href}
                          onClick={fechar}
                          className="flex min-h-10 items-center gap-3 rounded-[16px] py-1.5 pr-3 pl-[22px] text-[14px] leading-[1.25] text-ink-body transition-colors [text-wrap:balance] hover:bg-item-hover hover:text-foreground"
                        >
                          <span className="flex size-[18px] shrink-0 items-center justify-center">{f.ponto}</span>
                          <span className="min-w-0 flex-1">{f.nome}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </nav>
      </SheetContent>
    </Sheet>
  );
}

function Linha({ it, on, aoNavegar }: { it: ItemGaveta; on: boolean; aoNavegar: () => void }) {
  return (
    <Link
      href={it.href}
      onClick={aoNavegar}
      aria-current={on ? "page" : undefined}
      className={cn(
        "flex h-12 items-center gap-4 rounded-full px-4 text-[16px] transition-colors",
        on ? "bg-item-ativo font-semibold text-foreground" : "text-ink-body hover:bg-item-hover hover:text-foreground",
      )}
    >
      {it.icone && <IconeVivo icone={it.icone} tamanho={22} anim={it.anim ?? "tracar"} traco={on ? 2.25 : 1.75} className={on ? "text-destaque" : undefined} />}
      <span className="min-w-0 flex-1 truncate">{it.nome}</span>
      {it.contagem ? (
        <span className="num inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] leading-none font-semibold text-primary-foreground">
          {it.contagem}
          <span className="sr-only"> novos</span>
        </span>
      ) : null}
    </Link>
  );
}
