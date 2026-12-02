"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/* Os três seletores do Explorar (Formatos, Categorias, Ordem) numa peça de vidro só, na mesma "gosma" do menu do topo
   (src/components/casa/MenuVidro.tsx, que fica como está): cada seletor é uma cápsula e, entre duas vizinhas, um
   gargalo côncavo liso, tangente às duas tampas. As cápsulas (os filhos com [data-segmento]) são medidas
   (ResizeObserver) e viram UM contorno SVG, que recorta a camada de vidro (backdrop-filter) e desenha o realce de 1 px
   no alto. Sem a lente do Chromium: aqui o vidro fica sobre o fundo liso da página, onde ela não se veria. */

type Medida = { segs: [number, number][]; w: number; h: number };

const f = (n: number) => Math.round(n * 100) / 100;

/** O contorno de N pílulas lado a lado, [l, r] cada uma, altura h, ligadas por gargalos de meia altura `n`. A conta de
    cada gargalo é a do MenuVidro: arco de raio R = (D² + n² − r²) / 2(r − n), tangente às duas tampas. */
export function formaN({ segs, w, h }: Medida, n = h * 0.23) {
  const r = h / 2;
  const juntas = segs.slice(1).map(([l], i) => {
    const c1 = segs[i]![1] - r;
    const c2 = l + r;
    const D = (c2 - c1) / 2;
    const R = (D * D + n * n - r * r) / (2 * (r - n));
    const k = R + r;
    const ux = D / k;
    const uy = (R + n) / k;
    return { c1, c2, R, t1: c1 + r * ux, t2: c2 - r * ux, yA: r - r * uy, yB: r + r * uy };
  });
  const p = [`M ${f(r)} 0`];
  for (const j of juntas) {
    p.push(
      `H ${f(j.c1)}`,
      `A ${f(r)} ${f(r)} 0 0 1 ${f(j.t1)} ${f(j.yA)}`,
      `A ${f(j.R)} ${f(j.R)} 0 0 0 ${f(j.t2)} ${f(j.yA)}`,
      `A ${f(r)} ${f(r)} 0 0 1 ${f(j.c2)} 0`,
    );
  }
  p.push(`H ${f(w - r)}`, `A ${f(r)} ${f(r)} 0 0 1 ${f(w - r)} ${f(h)}`);
  for (const j of [...juntas].reverse()) {
    p.push(
      `H ${f(j.c2)}`,
      `A ${f(r)} ${f(r)} 0 0 1 ${f(j.t2)} ${f(j.yB)}`,
      `A ${f(j.R)} ${f(j.R)} 0 0 0 ${f(j.t1)} ${f(j.yB)}`,
      `A ${f(r)} ${f(r)} 0 0 1 ${f(j.c1)} ${f(h)}`,
    );
  }
  p.push(`H ${f(r)}`, `A ${f(r)} ${f(r)} 0 0 1 ${f(r)} 0`, "Z");
  return p.join(" ");
}

const igual = (a: Medida | null, b: Medida) =>
  !!a && a.w === b.w && a.h === b.h && a.segs.length === b.segs.length && a.segs.every((s, i) => s[0] === b.segs[i]![0] && s[1] === b.segs[i]![1]);

export function TogglesVidro({ children, className, rotulo }: { children: React.ReactNode; className?: string; rotulo: string }) {
  const raiz = useRef<HTMLDivElement>(null);
  const [m, setM] = useState<Medida | null>(null);
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const idCorte = `corte-tv-${uid}`;
  const idFio = `fio-tv-${uid}`;

  useLayoutEffect(() => {
    const el = raiz.current;
    if (!el) return;
    const medir = () => {
      const caixa = el.getBoundingClientRect();
      if (!caixa.width) return;
      const segs = [...el.querySelectorAll<HTMLElement>(":scope > [data-segmento]")].map((s) => {
        const r = s.getBoundingClientRect();
        return [Math.round(r.left - caixa.left), Math.round(r.right - caixa.left)] as [number, number];
      });
      const nova = { segs, w: Math.round(caixa.width), h: Math.round(caixa.height) };
      setM((v) => (igual(v, nova) ? v : nova));
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    el.querySelectorAll(":scope > [data-segmento]").forEach((s) => ro.observe(s));
    return () => ro.disconnect();
  }, []);

  const d = m ? formaN(m) : "";

  return (
    <div ref={raiz} role="group" aria-label={rotulo} data-medido={m ? "" : undefined} className={cn("tv relative flex items-center", className)}>
      {m && (
        <>
          <span aria-hidden className="tv-vidro pointer-events-none absolute inset-0" style={{ clipPath: `path("${d}")` }} />
          <svg aria-hidden className="pointer-events-none absolute inset-0" width={m.w} height={m.h}>
            <defs>
              <clipPath id={idCorte}>
                <path d={d} />
              </clipPath>
              <linearGradient id={idFio} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" className="tv-fio-alto" />
                <stop offset="0.3" className="tv-fio-meio" />
                <stop offset="1" className="tv-fio-meio" />
              </linearGradient>
            </defs>
            <g clipPath={`url(#${idCorte})`}>
              <path d={d} fill="none" stroke={`url(#${idFio})`} strokeWidth="2" />
            </g>
          </svg>
        </>
      )}
      {children}
    </div>
  );
}
