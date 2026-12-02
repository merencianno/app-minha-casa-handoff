"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

/* O menu do topo no computador (Figma, §J68): duas cápsulas de vidro, à esquerda Minha Casa e Explorar, à direita
   Charlie e Fórum, fundidas por um gargalo liso, como a barra de baixo do celular (a "gosma").

   Como é feito: as duas cápsulas de itens são medidas (ResizeObserver) e viram UM contorno SVG só (`forma`): as duas
   pílulas e, entre elas, o gargalo de uma "metabola": um arco côncavo de raio generoso, tangente às duas tampas, sem
   canto nem trecho reto. Esse contorno recorta (clip-path: path) a camada de vidro, que desfoca e satura o fundo
   (backdrop-filter). No Chromium, a mesma camada ganha a lente (url(#…) com um mapa de deslocamento do tamanho da
   forma): a borda refrata o fundo. No Safari e no Firefox, fica o desfoque. Por cima, o mesmo contorno faz um realce
   de 1 px quase invisível no alto; no claro, por baixo, a sombra suave seguindo a forma (nunca uma caixa). */

type Medida = { a: number; b: number; w: number; h: number };
type MedidaTres = Medida & { c: number; d: number };

const f = (n: number) => Math.round(n * 100) / 100;

/** O contorno: pílula [0, a], pílula [b, w], altura h, e o gargalo entre as duas, com meia altura `n` (px). O arco do
    gargalo tem o centro fora da forma e encosta (tangente) nas duas tampas: raio R = (D² + n² − r²) / 2(r − n), em que
    D é a meia distância entre os centros das tampas. */
export function forma({ a, b, w, h }: Medida, n = h * 0.23) {
  const r = h / 2;
  const c1 = a - r;
  const c2 = b + r;
  const D = (c2 - c1) / 2;
  const R = (D * D + n * n - r * r) / (2 * (r - n));
  const k = R + r;
  const ux = D / k;
  const uy = (R + n) / k;
  const t1 = c1 + r * ux; // onde a tampa da esquerda vira gargalo
  const t2 = c2 - r * ux; // e a da direita
  const yA = r - r * uy;
  const yB = r + r * uy;
  return [
    `M ${f(r)} 0`,
    `H ${f(c1)}`,
    `A ${f(r)} ${f(r)} 0 0 1 ${f(t1)} ${f(yA)}`,
    `A ${f(R)} ${f(R)} 0 0 0 ${f(t2)} ${f(yA)}`,
    `A ${f(r)} ${f(r)} 0 0 1 ${f(c2)} 0`,
    `H ${f(w - r)}`,
    `A ${f(r)} ${f(r)} 0 0 1 ${f(w - r)} ${f(h)}`,
    `H ${f(c2)}`,
    `A ${f(r)} ${f(r)} 0 0 1 ${f(t2)} ${f(yB)}`,
    `A ${f(R)} ${f(R)} 0 0 0 ${f(t1)} ${f(yB)}`,
    `A ${f(r)} ${f(r)} 0 0 1 ${f(c1)} ${f(h)}`,
    `H ${f(r)}`,
    `A ${f(r)} ${f(r)} 0 0 1 ${f(r)} 0`,
    "Z",
  ].join(" ");
}

/** Repete nos dois intervalos o arco do menu original de duas cápsulas. */
function formaTres({ a, b, c, d, w, h }: MedidaTres, n = h * 0.23) {
  const r = h / 2;
  const arco = (fim: number, inicio: number) => {
    const c1 = fim - r;
    const c2 = inicio + r;
    const D = (c2 - c1) / 2;
    const R = (D * D + n * n - r * r) / (2 * (r - n));
    const ux = D / (R + r);
    const uy = (R + n) / (R + r);
    return { c1, c2, R, t1: c1 + r * ux, t2: c2 - r * ux, yA: r - r * uy, yB: r + r * uy };
  };
  const x = arco(a, b);
  const y = arco(c, d);
  return [
    `M ${f(r)} 0`,
    `H ${f(x.c1)}`,
    `A ${f(r)} ${f(r)} 0 0 1 ${f(x.t1)} ${f(x.yA)}`,
    `A ${f(x.R)} ${f(x.R)} 0 0 0 ${f(x.t2)} ${f(x.yA)}`,
    `A ${f(r)} ${f(r)} 0 0 1 ${f(x.c2)} 0`,
    `H ${f(y.c1)}`,
    `A ${f(r)} ${f(r)} 0 0 1 ${f(y.t1)} ${f(y.yA)}`,
    `A ${f(y.R)} ${f(y.R)} 0 0 0 ${f(y.t2)} ${f(y.yA)}`,
    `A ${f(r)} ${f(r)} 0 0 1 ${f(y.c2)} 0`,
    `H ${f(w - r)}`,
    `A ${f(r)} ${f(r)} 0 0 1 ${f(w - r)} ${f(h)}`,
    `H ${f(y.c2)}`,
    `A ${f(r)} ${f(r)} 0 0 1 ${f(y.t2)} ${f(y.yB)}`,
    `A ${f(y.R)} ${f(y.R)} 0 0 0 ${f(y.t1)} ${f(y.yB)}`,
    `A ${f(r)} ${f(r)} 0 0 1 ${f(y.c1)} ${f(h)}`,
    `H ${f(x.c2)}`,
    `A ${f(r)} ${f(r)} 0 0 1 ${f(x.t2)} ${f(x.yB)}`,
    `A ${f(x.R)} ${f(x.R)} 0 0 0 ${f(x.t1)} ${f(x.yB)}`,
    `A ${f(r)} ${f(r)} 0 0 1 ${f(x.c1)} ${f(h)}`,
    `H ${f(r)}`,
    `A ${f(r)} ${f(r)} 0 0 1 ${f(r)} 0`,
    "Z",
  ].join(" ");
}

/** O mapa de deslocamento da lente (vermelho = x, verde = y; cinza 128 = parado). Em x, o degradê só corre nas tampas
    de fora (no resto fica 128), então a borda de cima e a de baixo empurram só na vertical e as pontas, na horizontal:
    o fundo dobra seguindo a normal da forma, como numa lente de vidro. O miolo (cinza, desfocado) fica quieto. No
    gargalo, só o vertical. Um desfoque leve no fim alisa as junções. */
function mapaLente({ a, b, w, h }: Medida) {
  const r = h / 2;
  const borda = Math.min(11, r * 0.5);
  /* só as tampas de fora dobram em x; as de dentro viram gargalo e ficam no 128 (sem degrau entre a tampa e o gargalo) */
  const rampa = (id: string, x: number, largura: number, lado: "esq" | "dir") => {
    const t = Math.min(0.5, r / largura);
    const ini = lado === "esq" ? "#000" : "#800000";
    const fim = lado === "dir" ? "#f00" : "#800000";
    return `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x}" x2="${x + largura}" y1="0" y2="0"><stop offset="0" stop-color="${ini}"/><stop offset="${t}" stop-color="#800000"/><stop offset="${1 - t}" stop-color="#800000"/><stop offset="1" stop-color="${fim}"/></linearGradient>`;
  };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
<defs>${rampa("xa", 0, a, "esq")}${rampa("xb", b, w - b, "dir")}
<linearGradient id="y" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#0f0"/></linearGradient>
<linearGradient id="yn" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#800000"/><stop offset="1" stop-color="#80ff00"/></linearGradient>
<filter id="f"><feGaussianBlur stdDeviation="${borda / 2}"/></filter>
<filter id="liso"><feGaussianBlur stdDeviation="1.5"/></filter>
</defs>
<rect width="${w}" height="${h}" fill="#808080"/>
<g filter="url(#liso)">
<rect x="${a - r}" width="${b - a + h}" height="${h}" fill="url(#yn)"/>
<rect width="${a}" height="${h}" rx="${r}" fill="url(#xa)"/>
<rect width="${a}" height="${h}" rx="${r}" fill="url(#y)" style="mix-blend-mode:screen"/>
<rect x="${b}" width="${w - b}" height="${h}" rx="${r}" fill="url(#xb)"/>
<rect x="${b}" width="${w - b}" height="${h}" rx="${r}" fill="url(#y)" style="mix-blend-mode:screen"/>
</g>
<g filter="url(#f)" fill="#808080">
<rect x="${borda}" y="${borda}" width="${a - borda * 2}" height="${h - borda * 2}" rx="${r - borda}"/>
<rect x="${b + borda}" y="${borda}" width="${w - b - borda * 2}" height="${h - borda * 2}" rx="${r - borda}"/>
<rect x="${a - r}" y="${borda}" width="${b - a + h}" height="${h - borda * 2}"/>
</g>
</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** A lente só no Chromium: o Safari e o Firefox não aplicam `backdrop-filter: url()` (no Safari, a declaração ainda
    apagaria o desfoque). Quem pede menos transparência também fica sem ela. */
function useLente() {
  const [lente, setLente] = useState(false);
  useEffect(() => {
    const ua = navigator.userAgent;
    const chromium = /Chrome|Chromium|Edg\//.test(ua) && !/Firefox|FxiOS|CriOS/.test(ua) && !/iPhone|iPad/.test(ua);
    const menos = window.matchMedia("(prefers-reduced-transparency: reduce)").matches;
    setLente(chromium && !menos);
  }, []);
  return lente;
}

export type ItemMenu = { id: string; nome: string; href: string; atual: boolean; icone: React.ReactNode };

export function MenuVidro({ grupos, className, simples = false }: { grupos: ItemMenu[][]; className?: string; simples?: boolean }) {
  const nav = useRef<HTMLElement>(null);
  const g1 = useRef<HTMLDivElement>(null);
  const g2 = useRef<HTMLDivElement>(null);
  const g3 = useRef<HTMLDivElement>(null);
  const [m, setM] = useState<Medida | MedidaTres | null>(null);
  const lente = useLente();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const idLente = `lente-menu-${uid}`;
  const idCorte = `corte-menu-${uid}`;
  const idMascara = `fora-menu-${uid}`;
  const idSombra = `sombra-menu-${uid}`;
  const idFio = `fio-menu-${uid}`;

  useLayoutEffect(() => {
    const medir = () => {
      const n = nav.current;
      const x = g1.current;
      const y = g2.current;
      if (!n || !x || !y) return;
      const z = grupos.length === 3 ? g3.current : null;
      if (grupos.length === 3 && !z) return;
      const caixa = n.getBoundingClientRect();
      const ra = x.getBoundingClientRect();
      const rb = y.getBoundingClientRect();
      if (!caixa.width) return;
      const rz = z?.getBoundingClientRect();
      const nova = {
        a: Math.round(ra.right - caixa.left),
        b: Math.round(rb.left - caixa.left),
        w: Math.round(caixa.width),
        h: Math.round(caixa.height),
        ...(rz ? { c: Math.round(rb.right - caixa.left), d: Math.round(rz.left - caixa.left) } : {}),
      };
      setM((v) => (v && v.a === nova.a && v.b === nova.b && v.w === nova.w && v.h === nova.h &&
        ("c" in v ? v.c : undefined) === ("c" in nova ? nova.c : undefined) &&
        ("d" in v ? v.d : undefined) === ("d" in nova ? nova.d : undefined) ? v : nova));
    };
    medir();
    const ro = new ResizeObserver(medir);
    [nav.current, g1.current, g2.current, g3.current].forEach((el) => el && ro.observe(el));
    return () => ro.disconnect();
  }, [grupos.length]);

  const d = m ? ("c" in m ? formaTres(m) : forma(m)) : "";

  if (simples) return (
    <nav aria-label="Frentes" data-simples className={cn("menu-vidro relative flex items-center", className)}>
      <div className="menu-vidro-grupo relative flex items-center">
        {grupos.flat().map((it) => (
          <Link key={it.id} href={it.href} data-item={it.id} aria-current={it.atual ? "page" : undefined} className="menu-vidro-item group/frente inline-flex items-center rounded-full text-foreground">
            {it.icone}<span>{it.nome}</span>
          </Link>
        ))}
      </div>
    </nav>
  );

  return (
    <nav
      ref={nav}
      aria-label="Frentes"
      data-medido={m ? "" : undefined}
      data-lente={lente && m && !("c" in m) ? "" : undefined}
      data-tres={grupos.length === 3 ? "" : undefined}
      className={cn("menu-vidro relative flex items-center", className)}
    >
      {m && (
        <>
          {/* a sombra (só no claro, pelo CSS), só do lado de fora da forma e seguindo o contorno: a forma encolhida
              (erode), desfocada e baixada, como a sombra da pill que ela aprovou no Charlie e no Fórum */}
          <svg aria-hidden className="menu-vidro-sombra pointer-events-none absolute inset-0 overflow-visible" width={m.w} height={m.h}>
            <defs>
              <mask id={idMascara} maskUnits="userSpaceOnUse" x={-80} y={-80} width={m.w + 160} height={m.h + 160}>
                <rect x={-80} y={-80} width={m.w + 160} height={m.h + 160} fill="#fff" />
                <path d={d} fill="#000" />
              </mask>
              <filter id={idSombra} filterUnits="userSpaceOnUse" x={-80} y={-80} width={m.w + 160} height={m.h + 160}>
                <feMorphology operator="erode" radius="7" />
                <feGaussianBlur stdDeviation="11" />
              </filter>
            </defs>
            <g mask={`url(#${idMascara})`}>
              <path d={d} className="menu-vidro-sombra-forma" transform="translate(0 10)" filter={`url(#${idSombra})`} />
            </g>
          </svg>

          {/* o vidro: o fundo desfocado (e refratado, no Chromium) recortado pela forma */}
          <span aria-hidden className="menu-vidro-vidro absolute inset-0" style={{ clipPath: `path("${d}")`, ["--lente" as string]: `url(#${idLente})` }} />
          {lente && !("c" in m) && (
            <svg aria-hidden width="0" height="0" className="absolute">
              <filter id={idLente} x="0" y="0" width={m.w} height={m.h} filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
                <feImage href={mapaLente(m)} x="0" y="0" width={m.w} height={m.h} result="mapa" preserveAspectRatio="none" />
                <feDisplacementMap in="SourceGraphic" in2="mapa" scale="-24" xChannelSelector="R" yChannelSelector="G" />
              </filter>
            </svg>
          )}

          {/* a luz: um realce de 1 px no alto, quase invisível, e (no claro) o fio fino do contorno, os dois por dentro */}
          <svg aria-hidden className="menu-vidro-luz pointer-events-none absolute inset-0" width={m.w} height={m.h}>
            <defs>
              <clipPath id={idCorte}>
                <path d={d} />
              </clipPath>
              <linearGradient id={idFio} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" className="menu-vidro-fio-alto" />
                <stop offset="0.3" className="menu-vidro-fio-meio" />
                <stop offset="1" className="menu-vidro-fio-meio" />
              </linearGradient>
            </defs>
            <g clipPath={`url(#${idCorte})`}>
              <path d={d} fill="none" className="menu-vidro-contorno" strokeWidth="2" />
              <path d={d} fill="none" stroke={`url(#${idFio})`} strokeWidth="2" />
            </g>
          </svg>
        </>
      )}

      {grupos.map((itens, i) => (
        <div key={i} ref={i === 0 ? g1 : i === 1 ? g2 : g3} className="menu-vidro-grupo relative flex items-center">
          {itens.map((it) => (
            <Link
              key={it.id}
              href={it.href}
              data-item={it.id}
              aria-current={it.atual ? "page" : undefined}
              className="menu-vidro-item group/frente inline-flex items-center rounded-full text-foreground"
            >
              {it.icone}
              <span>{it.nome}</span>
            </Link>
          ))}
        </div>
      ))}
    </nav>
  );
}
