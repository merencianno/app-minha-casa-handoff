"use client";

import { useEffect, useRef, useState } from "react";
import { casa as c } from "../copy";
import { Mac } from "../Aparelho";
import { BotaoCompra, useEmCena, useLargo, useProgresso, useReduzido } from "../vivo";

/* 03 · O destaque que abre a aula (ideia 1). O fluxo real do app (§368: as telas da v4, abertura → Início → aula → comentar)
   dentro do MacBook, um quadro por passo de scroll, com o ponto de toque do indice.json pulsando antes da troca.
   Celular: os quadros do celular, sem moldura (o iPhone é da dobra 08), trocando sozinhos só em cena.
   Reduced-motion: só o quadro 2, a aula. As telas entram sem legenda (TODO-03a: não existe copy). */

const N = 6;
const QUADROS = Array.from({ length: N }, (_, k) => ({
  desktop: `/site/telas/fluxo-casa-aula-comentar--${k + 1}--desktop.webp`,
  celular: `/site/telas/fluxo-casa-aula-comentar--${k + 1}--celular.webp`,
}));
/* o fluxo gravado no app da v4 (§368): a abertura, o Início, a aula, os comentários, o comentário escrito, a aula */
const TOQUES: ({ x: number; y: number } | null)[] = [null, { x: 10, y: 73 }, null, null, null, null];
const ALT = [
  "A abertura do app d'A Minha Casa",
  "O Início, com o destaque da semana",
  "A aula aberta, com o vídeo e a transcrição ao lado",
  "Os comentários da aula",
  "Um comentário escrito na própria aula",
  "De volta à aula",
];

export function Casa() {
  const ref = useRef<HTMLElement>(null);
  const tela = useRef<HTMLDivElement>(null);
  const largo = useLargo(900);
  const reduzido = useReduzido();
  const preso = largo && !reduzido;
  const p = useProgresso(ref, preso);
  const em = useEmCena(tela);
  const [auto, setAuto] = useState(0);

  useEffect(() => {
    if (largo || reduzido || !em) return;
    const t = window.setInterval(() => setAuto((a) => (a + 1) % N), 2600);
    return () => window.clearInterval(t);
  }, [largo, reduzido, em]);

  const q = reduzido ? 2 : preso ? Math.min(N - 1, Math.floor(p * N)) : auto;
  const toque = TOQUES[q];

  return (
    <section ref={ref} className={`sa-dobra sa-noite sa-casa ${preso ? "sa-casa--presa" : ""}`} aria-labelledby="sa-casa-titulo">
      <div className="sa-casa__palco">
        <div className="sa-casa__texto">
          <h2 id="sa-casa-titulo" className="sa-titulo">
            {/* §382: em até três linhas, quebradas em ponto de sentido */}
            <span className="sa-linha">{c.titulo[0]}</span> <em className="sa-linha">{c.titulo[1]}</em>{" "}
            <span className="sa-linha">
              {c.titulo[2]} <span className="sa-junto">{c.titulo[3]}</span>
            </span>
          </h2>
          <p className="sa-casa__sub">{c.sub}</p>
          <p className="sa-corpo">{c.texto}</p>
          <BotaoCompra>{c.botao}</BotaoCompra>
        </div>

        <div className="sa-casa__aparelho" ref={tela}>
          {largo ? (
            <Mac>
              {QUADROS.map((f, i) => (
                <img
                  key={f.desktop}
                  src={f.desktop}
                  alt={i === q ? ALT[i] : ""}
                  aria-hidden={i === q ? undefined : true}
                  width={1440}
                  height={900}
                  loading="lazy"
                  decoding="async"
                  data-on={i === q ? "1" : "0"}
                />
              ))}
              {toque && !reduzido ? (
                <i key={q} className="sa-toque" style={{ left: `${toque.x}%`, top: `${toque.y}%` }} aria-hidden="true" />
              ) : null}
            </Mac>
          ) : (
            <div className="sa-casa__celular">
              {QUADROS.map((f, i) => (
                <img
                  key={f.celular}
                  src={f.celular}
                  alt={i === q ? ALT[i] : ""}
                  aria-hidden={i === q ? undefined : true}
                  width={585}
                  height={1266}
                  loading="lazy"
                  decoding="async"
                  data-on={i === q ? "1" : "0"}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
