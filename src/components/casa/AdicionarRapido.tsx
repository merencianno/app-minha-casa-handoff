"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NotebookPen, Plus } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

/* Adicionar rápido (Figma, §J54): o botão "+" abre, numa gota, os atalhos de criar. A gota nasce do botão: começa
   como um pingo redondo e cresce até o painel, com um quique de mola (ui-casa.css, "gota"). No celular ela sobe, a
   partir da barra de baixo; no computador, do "+" flutuante no canto de baixo (§J58). Esc e clique fora fecham. */

function Tomate({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 7.5c-4.6 0-8 2.9-8 6.6C4 17.9 7.6 21 12 21s8-3.1 8-6.9c0-3.7-3.4-6.6-8-6.6Z" />
      <path d="M12 7.5V4.5" />
      <path d="M12 7.5c-1.2-1.6-3-2.2-4.6-1.8 1 .5 1.8 1.4 2.2 2.4" />
      <path d="M12 7.5c1.2-1.6 3-2.2 4.6-1.8-1 .5-1.8 1.4-2.2 2.4" />
    </svg>
  );
}

const LINHA =
  "flex h-12 w-full items-center gap-3 rounded-[14px] px-3 text-left text-[15px] text-foreground transition-colors hover:bg-item-hover focus-visible:bg-item-hover outline-none";

export function AdicionarRapido({
  para = "cima",
  alinhar = "esquerda",
  className,
  botaoClassName,
}: {
  para?: "cima" | "baixo";
  alinhar?: "esquerda" | "direita";
  className?: string;
  botaoClassName?: string;
}) {
  const [aberto, setAberto] = useState(false);
  /* Na aula, a nota já nasce ligada a ela (§J58): "Anotar esta aula" no lugar de "Nova nota". */
  const aula = usePathname()?.match(/\/proposta\/inicio\/aula\/([^/?#]+)/)?.[1];
  const raiz = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!aberto) return;
    const fora = (e: PointerEvent) => {
      if (!raiz.current?.contains(e.target as Node)) setAberto(false);
    };
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    window.addEventListener("pointerdown", fora);
    window.addEventListener("keydown", tecla);
    return () => {
      window.removeEventListener("pointerdown", fora);
      window.removeEventListener("keydown", tecla);
    };
  }, [aberto]);

  return (
    <div ref={raiz} className={cn("relative", className)}>
      <button
        type="button"
        aria-label="Adicionar"
        aria-expanded={aberto}
        aria-haspopup="menu"
        onClick={() => setAberto((v) => !v)}
        className={cn("grid place-items-center rounded-full text-foreground transition-transform duration-200 ease-(--ease-mola) active:scale-95", botaoClassName)}
      >
        <Plus size={22} strokeWidth={2} className={cn("transition-transform duration-300 ease-(--ease-mola)", aberto && "rotate-45")} aria-hidden />
      </button>
      {aberto && (
        <div
          role="menu"
          aria-label="Adicionar"
          data-para={para}
          className={cn(
            "gota vidro-casa-espesso absolute z-50 w-60 rounded-[22px] p-1.5",
            para === "cima" ? "bottom-[calc(100%+12px)]" : "top-[calc(100%+10px)]",
            alinhar === "direita" ? "right-0" : "left-0",
            para === "cima" ? (alinhar === "direita" ? "origin-bottom-right" : "origin-bottom-left") : alinhar === "direita" ? "origin-top-right" : "origin-top-left",
          )}
        >
          <Link
            role="menuitem"
            href={aula ? `/proposta/charlie/editor?aula=${aula}` : "/proposta/charlie/editor"}
            onClick={() => setAberto(false)}
            className={cn(LINHA, "gota-item")}
          >
            <NotebookPen size={18} strokeWidth={1.75} className="text-ink-body" aria-hidden />
            {aula ? "Anotar esta aula" : "Nova nota"}
          </Link>
          <button
            role="menuitem"
            type="button"
            onClick={() => {
              setAberto(false);
              toast("Pomodoro (protótipo): o timer ainda não existe na plataforma.");
            }}
            className={cn(LINHA, "gota-item")}
          >
            <span className="text-ink-body">
              <Tomate />
            </span>
            Novo pomodoro
          </button>
        </div>
      )}
    </div>
  );
}
