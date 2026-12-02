"use client";

import { useRef, type CSSProperties } from "react";
import { grupos as c } from "../copy";
import { enfatiza, realca } from "../realce";
import { IPhone, Logo } from "../Aparelho";
import { useEmCena } from "../vivo";

/* 08 · O clube no bolso (ideia 1). O único iPhone da página, com o clube de estudos real da proposta; os cinco
   recursos em volta (dois de um lado, três do outro, na ordem da copy). Ao lado de "Todos acompanham todos", uma
   régua de capítulos em CSS: as iniciais do clube (mock do protótipo) andam um capítulo quando a dobra entra,
   respondendo ao "tá em que parte?". Reduced-motion: parados. */

const LEITORES = [
  { ini: "CM", de: 1, para: 2 },
  { ini: "MS", de: 3, para: 4 },
  { ini: "BL", de: 5, para: 6 },
];
const CAPITULOS = 8;

export function Grupos() {
  const regua = useRef<HTMLDivElement>(null);
  const em = useEmCena(regua, { umaVez: true });
  const [r1, r2, r3, r4, r5] = c.recursos;

  return (
    <section className="sa-dobra sa-papel sa-grupos" aria-labelledby="sa-grupos-titulo">
      <header className="sa-cabeca sa-cabeca--centro">
        <p className="sa-rotulo">
          <Logo id="charlie-simbolo-preto" altura="24px" />
          {c.rotulo}
        </p>
        <h2 id="sa-grupos-titulo" className="sa-titulo">
          {enfatiza(c.titulo, "grupos de estudo")}
        </h2>
        <p className="sa-corpo">{realca(c.texto, "Você nunca mais vai estudar sozinho.")}</p>
      </header>

      <div className="sa-grupos__grade">
        <ul className="sa-grupos__lado">
          {[r1, r2].map((r) => (
            <li key={r.titulo} className="sa-recurso">
              <h3>{r.titulo}</h3>
              <p>{r.texto}</p>
            </li>
          ))}
        </ul>

        <IPhone topo="#e6ede6" className="sa-grupos__iphone">
          <img
            src="/site/telas/charlie-clube--celular--claro.webp"
            alt="O clube de estudos no celular: seus clubes, um convite recebido e o botão de criar clube"
            width={390}
            height={844}
            loading="lazy"
            decoding="async"
          />
        </IPhone>

        <ul className="sa-grupos__lado">
          <li className="sa-recurso">
            <h3>{r3.titulo}</h3>
            <p>{r3.texto}</p>
            <div className="sa-regua" ref={regua} data-em={em ? "1" : "0"} aria-hidden="true">
              <span className="sa-regua__linha" />
              {Array.from({ length: CAPITULOS }, (_, i) => (
                <i key={i} className="sa-regua__cap" style={{ left: `${(i / (CAPITULOS - 1)) * 100}%` }} />
              ))}
              {LEITORES.map((l, i) => (
                <b
                  key={l.ini}
                  className="sa-regua__leitor"
                  style={
                    {
                      "--de": `${(l.de / (CAPITULOS - 1)) * 100}%`,
                      "--para": `${(l.para / (CAPITULOS - 1)) * 100}%`,
                      "--i": i,
                    } as CSSProperties
                  }
                >
                  {l.ini}
                </b>
              ))}
            </div>
          </li>
          {[r4, r5].map((r) => (
            <li key={r.titulo} className="sa-recurso">
              <h3>{r.titulo}</h3>
              <p>{r.texto}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
