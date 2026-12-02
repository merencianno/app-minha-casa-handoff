"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { LINK_CHECKOUT } from "./copy";

/* Ganchos de movimento do site (T-043). Loops e trocas só rodam com a dobra em cena; reduced-motion congela tudo no
   estado final. Sem biblioteca: IntersectionObserver para entrada, scroll + rAF para o progresso das dobras presas. */

export function useReduzido() {
  const [r, setR] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    const f = () => setR(m.matches);
    f();
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);
  return r;
}

export function useLargo(min = 900) {
  const [l, setL] = useState(false);
  useEffect(() => {
    const m = window.matchMedia(`(min-width: ${min}px)`);
    const f = () => setL(m.matches);
    f();
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, [min]);
  return l;
}

export function useEmCena(ref: RefObject<Element | null>, opcoes: { umaVez?: boolean; margem?: string } = {}) {
  const { umaVez = false, margem = "0px 0px -15% 0px" } = opcoes;
  const [em, setEm] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setEm(true);
          if (umaVez) io.disconnect();
        } else if (!umaVez) setEm(false);
      },
      { rootMargin: margem },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, umaVez, margem]);
  return em;
}

/** 0 quando o topo da dobra chega ao topo da janela; 1 quando o fim dela chega ao fim da janela. */
export function useProgresso(ref: RefObject<HTMLElement | null>, ativo = true) {
  const [p, setP] = useState(0);
  useEffect(() => {
    if (!ativo) return;
    let raf = 0;
    const medir = () => {
      raf = 0;
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const curso = r.height - window.innerHeight;
      const v = curso <= 0 ? (r.top <= 0 ? 1 : 0) : -r.top / curso;
      setP(Math.min(1, Math.max(0, v)));
    };
    const pedir = () => {
      if (!raf) raf = requestAnimationFrame(medir);
    };
    medir();
    window.addEventListener("scroll", pedir, { passive: true });
    window.addEventListener("resize", pedir);
    return () => {
      window.removeEventListener("scroll", pedir);
      window.removeEventListener("resize", pedir);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [ref, ativo]);
  return p;
}

/** Entrada única: o filho ganha data-em="1" quando entra em cena. */
export function Revela({
  children,
  className = "",
  as: Tag = "div",
  atraso = 0,
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "li" | "article" | "figure";
  atraso?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const em = useEmCena(ref, { umaVez: true });
  return (
    <Tag
      ref={ref as never}
      className={`sa-revela ${className}`}
      data-em={em ? "1" : "0"}
      style={atraso ? ({ "--atraso": `${atraso}ms` } as React.CSSProperties) : undefined}
    >
      {children}
    </Tag>
  );
}

/** O botão de compra: link da Hotmart sem o cupom (§324), com as UTMs da visita repassadas, como no site atual. */
export function BotaoCompra({ children, className = "" }: { children: ReactNode; className?: string }) {
  const [href, setHref] = useState(LINK_CHECKOUT);
  useEffect(() => {
    const visita = new URLSearchParams(window.location.search);
    const url = new URL(LINK_CHECKOUT);
    visita.forEach((v, k) => {
      if (k.startsWith("utm_") || k === "src" || k === "sck") url.searchParams.set(k, v);
    });
    setHref(url.toString());
  }, []);
  return (
    <a className={`sa-botao ${className}`} href={href} target="_blank" rel="noopener">
      {children}
    </a>
  );
}
