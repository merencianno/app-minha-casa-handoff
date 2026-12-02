"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { charlie as c } from "../copy";
import { enfatiza, realca } from "../realce";
import { Logo, Todo } from "../Aparelho";
import { useEmCena, useLargo, useReduzido } from "../vivo";

/* 04 · A janela das quatro abas (ideia 1; §368; T-043: a logo do Charlie é a das telas de boas-vindas dela, o verde com textura, no lugar da preta do §382). A cena da landing do Charlie ("A nossa ferramenta") com as telas reais da
   proposta: aprender → biblioteca de pensamentos, documentar → editor, I.A → mapa mental, Em grupo → clube de estudos.
   As abas trocam sozinhas a cada 4 s só com a dobra em cena; clique e setas trocam. Reduced-motion: sem troca
   automática. Celular: as abas viram chips e a tela é a do celular, sem moldura. */

const TELAS = ["charlie-biblioteca", "charlie-editor", "charlie-mapa", "charlie-clube"];
const ALT = ["A biblioteca de pensamentos", "O editor de estudos", "Um mapa mental", "O clube de estudos"];
const CICLO = 4000;

export function Charlie() {
  const janela = useRef<HTMLDivElement>(null);
  const em = useEmCena(janela);
  const largo = useLargo(900);
  const reduzido = useReduzido();
  const [ativa, setAtiva] = useState(0);
  const [mexeu, setMexeu] = useState(false);
  const abas = useRef<(HTMLButtonElement | null)[]>([]);
  const rodando = em && !reduzido && !mexeu;

  useEffect(() => {
    if (!rodando) return;
    const t = window.setTimeout(() => setAtiva((a) => (a + 1) % 4), CICLO);
    return () => window.clearTimeout(t);
  }, [rodando, ativa]);

  const escolher = (i: number) => {
    setMexeu(true);
    setAtiva(i);
  };
  const teclado = (e: KeyboardEvent) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = (ativa + d + 4) % 4;
    escolher(n);
    abas.current[n]?.focus();
  };
  const disp = largo ? "desktop" : "celular";

  return (
    <section className="sa-dobra sa-papel sa-charlie" aria-labelledby="sa-charlie-titulo">
      <header className="sa-cabeca sa-cabeca--centro">
        <Logo id="charlie-boas-vindas-verde" altura="clamp(72px, 7vw, 104px)" alt="Charlie" />
        <p className="sa-rotulo sa-rotulo--charlie">{c.rotulo}</p>
        <Todo id="TODO-04a">a ponte &ldquo;o Charlie está dentro d&rsquo;A Minha Casa&rdquo; (uma linha; copy pendente)</Todo>
        <h2 id="sa-charlie-titulo" className="sa-titulo">
          {enfatiza(c.titulo, "o melhor app para estudos")}
        </h2>
        <p className="sa-corpo">{realca(c.texto, "o app para estudos definitivo", "produza mais, aprenda mais e chegue mais longe!")}</p>
      </header>

      <div className="sa-janela" ref={janela} data-rodando={rodando ? "1" : "0"}>
        <div className="sa-janela__barra">
          <span className="sa-janela__pontos" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <div className="sa-janela__abas" role="tablist" aria-label="O Charlie" onKeyDown={teclado}>
            {c.abas.map((a, i) => (
              <button
                key={a}
                ref={(b) => {
                  abas.current[i] = b;
                }}
                role="tab"
                id={`sa-charlie-aba-${i}`}
                aria-selected={ativa === i}
                aria-controls="sa-charlie-painel"
                tabIndex={ativa === i ? 0 : -1}
                className="sa-janela__aba"
                onClick={() => escolher(i)}
              >
                {a}
                {ativa === i ? <i key={`${i}-${rodando}`} className="sa-janela__fio" aria-hidden="true" /> : null}
              </button>
            ))}
          </div>
        </div>
        <div
          className={`sa-janela__tela sa-janela__tela--${disp}`}
          role="tabpanel"
          id="sa-charlie-painel"
          aria-labelledby={`sa-charlie-aba-${ativa}`}
        >
          {TELAS.map((t, i) => (
            <img
              key={`${t}-${disp}`}
              src={`/site/telas/${t}--${disp}--claro.webp`}
              alt={i === ativa ? ALT[i] : ""}
              aria-hidden={i === ativa ? undefined : true}
              width={largo ? 1440 : 390}
              height={largo ? 900 : 844}
              loading="lazy"
              decoding="async"
              data-on={i === ativa ? "1" : "0"}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
