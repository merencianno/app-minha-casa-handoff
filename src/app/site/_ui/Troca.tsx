"use client";

import { useEffect, useRef, useState } from "react";
import { useEmCena, useReduzido } from "./vivo";

/* As telas reais do app trocando dentro do aparelho, no ritmo de quem usa (a apresentação v4: bater o olho, a troca
   curta). Só roda com o aparelho em cena; reduced-motion fica parado no quadro `parado`. O primeiro quadro já vem
   visível do servidor: sem JavaScript, ou antes de hidratar, o aparelho nunca aparece vazio. */
export type Quadro = { src: string; alt: string; ms?: number };

export function Troca({
  quadros,
  w,
  h,
  ms = 3000,
  atraso = 0,
  parado = 0,
  prioridade = false,
}: {
  quadros: Quadro[];
  w: number;
  h: number;
  ms?: number;
  atraso?: number;
  parado?: number;
  prioridade?: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const em = useEmCena(ref, { margem: "0px" });
  const reduzido = useReduzido();
  const [q, setQ] = useState(0);
  const [comecou, setComecou] = useState(false);

  useEffect(() => {
    if (!em || reduzido) return;
    const espera = comecou ? (quadros[q].ms ?? ms) : (quadros[q].ms ?? ms) + atraso;
    const t = window.setTimeout(() => {
      setComecou(true);
      setQ((a) => (a + 1) % quadros.length);
    }, espera);
    return () => window.clearTimeout(t);
  }, [em, reduzido, q, quadros, ms, atraso, comecou]);

  const ativo = reduzido ? parado : q;
  return (
    <span ref={ref} className="sa-troca">
      {quadros.map((f, i) => (
        <img
          key={f.src}
          className="sa-troca__q"
          src={f.src}
          alt={i === ativo ? f.alt : ""}
          aria-hidden={i === ativo ? undefined : true}
          width={w}
          height={h}
          loading={prioridade && i < 2 ? "eager" : "lazy"}
          decoding="async"
          data-on={i === ativo ? "1" : "0"}
        />
      ))}
    </span>
  );
}
