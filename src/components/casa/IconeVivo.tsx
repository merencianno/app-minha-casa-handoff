"use client";

import { useEffect, useRef } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/* Ícone Lucide com hover vivo e discreto. O hover é do controle que o contém (a, button, label ou
   [data-vivo]), não do ícone: passar o ponteiro no item inteiro anima o ícone.
   - tracar:   o traço se redesenha (stroke-dasharray sobre pathLength 1)
   - deslocar: anda 2 px para a direita (seta, link)   · voltar: 2 px para a esquerda
   - subir:    sobe 1,5 px (enviar, baixar ao contrário)
   - girar:    60° (configurações)                     · balancar: sino
   - pulsar:   cresce e volta (gravar)
   Com prefers-reduced-motion, nada se mexe (ui-casa.css). */
export type AnimIcone = "tracar" | "deslocar" | "voltar" | "subir" | "girar" | "balancar" | "pulsar";

export function IconeVivo({
  icone: Icone,
  tamanho = 18,
  anim = "tracar",
  traco = 1.75,
  rotulo,
  className,
}: {
  icone: LucideIcon;
  tamanho?: 16 | 18 | 20 | 22 | 24;
  anim?: AnimIcone;
  traco?: number;
  rotulo?: string;
  className?: string;
}) {
  const ref = useRef<SVGSVGElement>(null);

  /* pathLength 1 em cada forma: o dasharray de 1 cobre o traço inteiro, qualquer que seja o ícone. A cada render
     (sem dependências): se o React troca uma forma do ícone, a nova também ganha o atributo. O CSS só traceja a forma
     que já tem pathLength; sem ele, o traço de 1 px viraria pontilhado e o ícone sumiria (o "Mensagens" sem ícone do
     Fórum, 2026-10-13). */
  useEffect(() => {
    if (anim !== "tracar" || !ref.current) return;
    ref.current
      .querySelectorAll("path, line, polyline, polygon, circle, rect, ellipse")
      .forEach((el) => el.getAttribute("pathLength") !== "1" && el.setAttribute("pathLength", "1"));
  });

  return (
    <Icone
      ref={ref}
      size={tamanho}
      strokeWidth={traco}
      data-anim={anim}
      className={cn("icone-vivo", className)}
      aria-hidden={rotulo ? undefined : true}
      aria-label={rotulo}
      role={rotulo ? "img" : undefined}
    />
  );
}
