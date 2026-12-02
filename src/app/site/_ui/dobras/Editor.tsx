"use client";

import { useEffect, useRef, useState } from "react";
import { editor as c } from "../copy";
import { enfatiza, realca } from "../realce";
import { Logo } from "../Aparelho";

/* 05 · A folha anotada (ideia 1). O print real do editor, grande, sem aparelho, como papel sobre a mesa. Os sete
   recursos são notas que passam ao lado; a nota em leitura acende, na folha, a parte que ela descreve (um realce de
   marca-texto por vez). Em "Ambientes" a folha passa para o tema escuro. Áreas medidas no print 1440×900. */

const AREAS = [
  { x: 4.4, y: 22.4, w: 14.8, h: 19 }, // sumário
  { x: 79.8, y: 73.8, w: 18.8, h: 8.6 }, // comentário na margem
  { x: 38.4, y: 48.6, w: 10.9, h: 3.6 }, // marcação (nota de fichamento)
  { x: 13.9, y: 5.8, w: 7, h: 3.8 }, // fonte (Serifa)
  { x: 93.6, y: 0.8, w: 5.6, h: 3.8 }, // ambientes (temas)
  { x: 0.9, y: 20.8, w: 2.8, h: 4.4 }, // modo leitura
  { x: 74.8, y: 5.8, w: 11.2, h: 3.8 }, // tabelas, marcadores e citação
];
const AMBIENTES = 4;
const FONTE = 3;

export function Editor() {
  const notas = useRef<(HTMLLIElement | null)[]>([]);
  const [ativa, setAtiva] = useState(0);

  useEffect(() => {
    const io = new IntersectionObserver(
      (es) => {
        for (const e of es) {
          if (e.isIntersecting) setAtiva(Number((e.target as HTMLElement).dataset.i));
        }
      },
      { rootMargin: "-48% 0px -48% 0px" },
    );
    notas.current.forEach((n) => n && io.observe(n));
    return () => io.disconnect();
  }, []);

  const a = AREAS[ativa];
  return (
    <section className="sa-dobra sa-papel sa-editor" aria-labelledby="sa-editor-titulo">
      <header className="sa-cabeca">
        <p className="sa-rotulo">
          <Logo id="charlie-simbolo-preto" altura="24px" />
          {c.rotulo}
        </p>
        <h2 id="sa-editor-titulo" className="sa-titulo">
          {enfatiza(c.titulo, "feito pra estudar!")}
        </h2>
        <p className="sa-corpo">{realca(c.texto, "criamos novas ferramentas")}</p>
      </header>

      <div className="sa-editor__grade">
        <div className="sa-editor__mesa">
          <figure className="sa-folha" data-escuro={ativa === AMBIENTES ? "1" : "0"}>
            <img
              src="/site/telas/charlie-editor--desktop--claro.webp"
              alt="O editor do Charlie com um estudo aberto, o sumário e um comentário na margem"
              width={1440}
              height={900}
              loading="lazy"
              decoding="async"
            />
            <img
              className="sa-folha__escuro"
              src="/site/telas/charlie-editor--desktop--escuro.webp"
              alt=""
              aria-hidden="true"
              width={1440}
              height={900}
              loading="lazy"
              decoding="async"
            />
            <i
              className="sa-folha__realce"
              aria-hidden="true"
              style={{ left: `${a.x}%`, top: `${a.y}%`, width: `${a.w}%`, height: `${a.h}%` }}
            />
          </figure>
        </div>

        <ol className="sa-editor__notas">
          {c.recursos.map((r, i) => (
            <li
              key={r.titulo}
              ref={(el) => {
                notas.current[i] = el;
              }}
              data-i={i}
              data-ativa={i === ativa ? "1" : "0"}
              className="sa-recurso sa-nota"
            >
              <h3>{r.titulo}</h3>
              <p>{r.texto}</p>
              {i === FONTE ? (
                <figure className="sa-nota__peca">
                  <img
                    src="/site/direcao/charlie-tipografia.webp"
                    alt="A tipografia do Charlie aplicada: a Sentient em Thin, Regular, Medium e Bold, e o a verde sobre a gravura"
                    width={1280}
                    height={720}
                    loading="lazy"
                    decoding="async"
                  />
                </figure>
              ) : null}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
