"use client";

import { useEffect, useRef } from "react";
import { conteudo as c } from "../copy";
import { useEmCena, useReduzido } from "../vivo";

/* 12 · A fileira da casa (ideia 1, revista no §359). "A minha vida inteira … escancarados para você": a fileira sem fim
   é feita de fotos reais do Ícaro e da família (Instagram), inteiras, na altura da fileira e na proporção de cada uma
   (nada recortado). Pontas desfocadas; o loop só anda com a dobra em cena; no hover desacelera para ≈0,25× (não para);
   clique segurado para. Reduced-motion: fileira parada, rolagem manual. */

function Fotos({ eco = false }: { eco?: boolean }) {
  return (
    <>
      {c.fotos.map((k) => (
        <li
          key={k.src + eco}
          className="sa-foto"
          style={{ aspectRatio: `${k.w} / ${k.h}` }}
          aria-hidden={eco || undefined}
        >
          <img src={k.src} alt={eco ? "" : k.alt} width={k.w} height={k.h} loading="lazy" decoding="async" />
        </li>
      ))}
    </>
  );
}

export function Conteudo() {
  const faixa = useRef<HTMLDivElement>(null);
  const trilho = useRef<HTMLUListElement>(null);
  const em = useEmCena(faixa, { margem: "0px" });
  const reduzido = useReduzido();

  useEffect(() => {
    const t = trilho.current;
    if (!t || reduzido) return;
    const anim = () => t.getAnimations()[0];
    const vel = (v: number) => anim()?.updatePlaybackRate(v);
    const entra = () => vel(0.25);
    const sai = () => vel(1);
    const segura = () => anim()?.pause();
    const solta = () => {
      if (em) anim()?.play();
    };
    t.addEventListener("pointerenter", entra);
    t.addEventListener("pointerleave", sai);
    t.addEventListener("pointerdown", segura);
    window.addEventListener("pointerup", solta);
    return () => {
      t.removeEventListener("pointerenter", entra);
      t.removeEventListener("pointerleave", sai);
      t.removeEventListener("pointerdown", segura);
      window.removeEventListener("pointerup", solta);
    };
  }, [reduzido, em]);

  return (
    <section className="sa-dobra sa-noite sa-conteudo" aria-labelledby="sa-conteudo-titulo">
      <header className="sa-cabeca sa-cabeca--centro">
        <h2 id="sa-conteudo-titulo" className="sa-titulo">
          {c.titulo} <em>{c.tituloEnfase}</em>
        </h2>
        <p className="sa-corpo">{c.texto}</p>
      </header>
      <div className="sa-fileira" ref={faixa} data-em={em ? "1" : "0"} data-parada={reduzido ? "1" : "0"}>
        <ul className="sa-fileira__trilho" ref={trilho}>
          <Fotos />
          {reduzido ? null : <Fotos eco />}
        </ul>
      </div>
    </section>
  );
}
