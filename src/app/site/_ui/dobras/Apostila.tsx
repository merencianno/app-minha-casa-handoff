"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { pdf as c } from "../copy";
import { enfatiza, realca } from "../realce";
import { Logo } from "../Aparelho";
import { useEmCena, useReduzido } from "../vivo";

/* 06 · A apostila que se refaz (ideia 1, sem imagem nova: §324). Até chegar a foto de uma página de livro, a
   "foto" é a própria página em CSS: torta, com grão e sombra; com o scroll ela endireita, o grão some e as marcações
   do editor assentam. Um objeto só que se transforma, sem antes × depois. O texto da página é Machado de Assis
   (Dom Casmurro, 1899, domínio público): mock de interface, não copy. Embaixo, a faixa do vídeo com três carimbos
   de tempo (os do print do vídeo em estudo, mock). Reduced-motion: o estado final. */

export function Apostila() {
  const obj = useRef<HTMLDivElement>(null);
  const faixa = useRef<HTMLDivElement>(null);
  const reduzido = useReduzido();
  const emFaixa = useEmCena(faixa, { umaVez: true });
  const [t, setT] = useState(0);

  useEffect(() => {
    if (reduzido) {
      setT(1);
      return;
    }
    let raf = 0;
    const medir = () => {
      raf = 0;
      const el = obj.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      /* 0 quando o topo do objeto entra pelo pé da janela; 1 quando o centro dele passa de 45 % da altura */
      const v = (vh - r.top) / (vh * 0.55 + r.height * 0.5);
      setT(Math.min(1, Math.max(0, v)));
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
  }, [reduzido]);

  /* três tempos: endireita (0–0,5), limpa (0,3–0,75), anota (0,75–1) */
  const fase = (a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const reta = fase(0, 0.5);
  const limpa = fase(0.3, 0.75);
  const anota = fase(0.75, 1);

  return (
    <section className="sa-dobra sa-papel sa-pdf" aria-labelledby="sa-pdf-titulo">
      <div className="sa-pdf__grade">
        <div className="sa-pdf__texto">
          <p className="sa-rotulo">
            <Logo id="charlie-simbolo-preto" altura="24px" />
            {c.rotulo}
          </p>
          <h2 id="sa-pdf-titulo" className="sa-titulo">
            {enfatiza(c.titulo, "Nunca mais!")}
          </h2>
          <p className="sa-corpo">{realca(c.texto, "verdadeiros arquivos prontos para o trabalho")}</p>
          <ul className="sa-pdf__recursos">
            {c.recursosPdf.map((r) => (
              <li key={r.titulo} className="sa-recurso">
                <h3>{r.titulo}</h3>
                <p>{r.texto}</p>
              </li>
            ))}
          </ul>
        </div>

        <div className="sa-pdf__objeto" ref={obj}>
          <div
            className="sa-pagina"
            style={
              {
                "--reta": reta,
                "--limpa": limpa,
                "--anota": anota,
              } as CSSProperties
            }
            role="img"
            aria-label="Uma página de livro fotografada, torta, que vira texto limpo com marcações e uma nota"
          >
            <div className="sa-pagina__folha">
              <p className="sa-pagina__cap">I · Do título</p>
              <p className="sa-pagina__corpo">
                Uma noite destas, vindo da cidade para o Engenho Novo, encontrei no trem da Central um rapaz aqui do
                bairro, que eu conheço de vista e de chapéu. Cumprimentou-me, sentou-se ao pé de mim,{" "}
                <mark>falou da lua e dos ministros</mark>, e acabou recitando-me versos. A viagem era curta, e os versos
                pode ser que não fossem inteiramente maus.
              </p>
              <i className="sa-pagina__nota" />
              <i className="sa-pagina__comentario" />
            </div>
            <i className="sa-pagina__grao" />
            <i className="sa-pagina__sombra" />
          </div>
        </div>
      </div>

      <div className="sa-video" ref={faixa} data-em={emFaixa ? "1" : "0"}>
        <div className="sa-video__regua" aria-hidden="true">
          <span className="sa-video__trilho">
            <i className="sa-video__cursor" />
          </span>
          {[
            { t: "0:30", x: 6 },
            { t: "4:12", x: 42 },
            { t: "7:58", x: 80 },
          ].map((m, i) => (
            <span key={m.t} className="sa-video__marca" style={{ left: `${m.x}%`, "--i": i } as CSSProperties}>
              {m.t}
            </span>
          ))}
        </div>
        <ul className="sa-video__recursos">
          {c.recursosVideo.map((r) => (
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
