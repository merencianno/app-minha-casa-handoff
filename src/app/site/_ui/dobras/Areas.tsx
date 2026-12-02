"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { areas as c } from "../copy";
import { Logo } from "../Aparelho";
import { useLargo, useProgresso, useReduzido } from "../vivo";

/* 02 · A nuvem das cinco áreas (ideia 1). O medalhão d'A Minha Casa no centro, os cinco nomes em volta; a área ativa sobe
   para o ouro e abre a sua citação. No desktop a dobra fica presa por cinco passos de scroll; clique e setas também
   trocam (tablist). Celular e reduced-motion: sem prender, só o tablist. */

const POS = [
  { x: 50, y: 6 },
  { x: 92, y: 38 },
  { x: 78, y: 90 },
  { x: 22, y: 90 },
  { x: 8, y: 38 },
];

export function Areas() {
  const ref = useRef<HTMLElement>(null);
  const largo = useLargo(900);
  const reduzido = useReduzido();
  const preso = largo && !reduzido;
  const p = useProgresso(ref, preso);
  const [escolhida, setEscolhida] = useState(0);
  const ativa = preso ? Math.min(4, Math.floor(p * 5)) : escolhida;
  const abas = useRef<(HTMLButtonElement | null)[]>([]);

  const ir = (i: number) => {
    if (!preso) {
      setEscolhida(i);
      return;
    }
    const el = ref.current;
    if (!el) return;
    const topo = el.getBoundingClientRect().top + window.scrollY;
    const curso = el.offsetHeight - window.innerHeight;
    window.scrollTo({ top: topo + curso * ((i + 0.5) / 5), behavior: "smooth" });
  };

  const teclado = (e: KeyboardEvent) => {
    const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = (ativa + d + 5) % 5;
    ir(n);
    abas.current[n]?.focus();
  };

  return (
    <section
      ref={ref}
      className={`sa-dobra sa-noite sa-areas ${preso ? "sa-areas--presa" : ""}`}
      aria-labelledby="sa-areas-titulo"
    >
      <div className="sa-areas__palco">
        <header className="sa-cabeca sa-cabeca--centro">
          <h2 id="sa-areas-titulo" className="sa-titulo">
            {c.titulo} <em>{c.tituloEnfase}</em>
          </h2>
          <p className="sa-corpo">
            {c.apoioA} {c.apoioB}
          </p>
        </header>

        <div className="sa-areas__grade">
          <div className="sa-nuvem" role="tablist" aria-label="Áreas" onKeyDown={teclado}>
            <Logo id="casa-simbolo-medalhao" altura="clamp(88px, 11vw, 148px)" className="sa-nuvem__simbolo" />
            {c.itens.map((a, i) => (
              <button
                key={a.nome}
                ref={(b) => {
                  abas.current[i] = b;
                }}
                role="tab"
                id={`sa-area-aba-${i}`}
                aria-selected={ativa === i}
                aria-controls="sa-area-painel"
                tabIndex={ativa === i ? 0 : -1}
                className="sa-nuvem__nome"
                style={{ "--x": `${POS[i].x}%`, "--y": `${POS[i].y}%` } as React.CSSProperties}
                onClick={() => ir(i)}
              >
                {a.nome}
              </button>
            ))}
          </div>

          <div
            className="sa-areas__painel"
            role="tabpanel"
            id="sa-area-painel"
            aria-labelledby={`sa-area-aba-${ativa}`}
            aria-live="polite"
          >
            <div key={ativa} className="sa-areas__troca">
              <p className="sa-areas__nome">{c.itens[ativa].nome}</p>
              <blockquote className="sa-citacao">{c.itens[ativa].citacao}</blockquote>
              <p className="sa-corpo">{c.itens[ativa].texto}</p>
            </div>
            <ol className="sa-areas__passos" aria-hidden="true">
              {c.itens.map((a, i) => (
                <li key={a.nome} data-ativo={i === ativa ? "1" : "0"} />
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
