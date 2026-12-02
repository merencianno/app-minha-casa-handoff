"use client";

import { useEffect, useRef, useState } from "react";
import { MessageCircle, HeartHandshake } from "lucide-react";
import { forum as c } from "../copy";
import { Logo } from "../Aparelho";
import { useEmCena, useReduzido } from "../vivo";

/* §368: as capas do Fórum da direção aprovada (camadas do Figma da designer), só imagem, sem legenda.
   §382: sobrepostas, como um maço que se abre em leque quando entra; o PNG já traz a sombra, então sem moldura. */
const CAPAS = [
  ["1-2071", "Moedas antigas sobre o vermelho", 463],
  ["1-2038", "Gravura azul de uma roda de pessoas", 445],
  ["1-2053", "Os sábios em volta do computador", 434],
  ["1-2029", "A mão que escreve, sobre o vermelho", 461],
  ["1-2059", "As cúpulas que se abrem", 450],
  ["1-2014", "As mãos e o xadrez, em azul", 445],
] as const;

/* 10 · A praça que rola (ideia 1; refeita no §382). O texto do Orkut preso à esquerda; à direita, os cards empilhando
   com o scroll: o feed real do Fórum (recortado acima dos botões flutuantes do app) e os dois cartões da copy no
   formato nativo de post, cada um entra por baixo e para sobre o anterior. As áreas passam numa linha só, uma
   selecionada por vez, em loop. Reduced-motion: os cards em coluna, as áreas paradas. */
export function Forum() {
  return (
    <section className="sa-dobra sa-azul sa-forum" aria-labelledby="sa-forum-titulo">
      <div className="sa-forum__grade">
        <div className="sa-forum__texto">
          <p className="sa-rotulo sa-rotulo--forum">
            <Logo id="forum-horizontal-azul-no-claro" altura="30px" alt="Fórum" />
          </p>
          <p className="sa-forum__eco">{c.rotulo}</p>
          <h2 id="sa-forum-titulo" className="sa-titulo">
            {c.titulo}
          </h2>
          <p className="sa-corpo">{c.texto}</p>
          <Areas />
        </div>

        <div className="sa-pilha">
          <figure className="sa-pilha__carta sa-pilha__carta--print" style={{ "--k": 0 } as React.CSSProperties}>
            <img
              src="/site/telas/forum-feed--celular--claro.webp"
              alt="O feed do Fórum no celular: a busca, o Em alta e um post fixado da equipe"
              width={585}
              height={1266}
              loading="lazy"
              decoding="async"
            />
          </figure>
          {c.posts.map((p, i) => (
            <article key={p.titulo} className="sa-pilha__carta sa-post" style={{ "--k": i + 1 } as React.CSSProperties}>
              <header className="sa-post__autor">
                <Logo id="casa-simbolo-medalhao" altura="36px" className="sa-post__avatar" />
                <b>A Minha Casa</b>
              </header>
              <h3>{p.titulo}</h3>
              <p>{p.texto}</p>
              <footer className="sa-post__acoes" aria-hidden="true">
                <HeartHandshake size={18} strokeWidth={1.6} />
                <MessageCircle size={18} strokeWidth={1.6} />
              </footer>
            </article>
          ))}
        </div>
      </div>

      <Capas />
    </section>
  );
}

/* as nove áreas numa linha que passa, uma selecionada por vez */
function Areas() {
  const ref = useRef<HTMLDivElement>(null);
  const em = useEmCena(ref, { margem: "0px" });
  const reduzido = useReduzido();
  const [on, setOn] = useState(0);
  useEffect(() => {
    if (!em || reduzido) return;
    const t = window.setInterval(() => setOn((a) => (a + 1) % c.areas.length), 1100);
    return () => window.clearInterval(t);
  }, [em, reduzido]);
  return (
    <div ref={ref} className="sa-areas-loop" data-em={em && !reduzido ? "1" : "0"} aria-label={`Áreas: ${c.areas.join(", ")}`} role="img">
      <ul className="sa-areas-loop__trilho" aria-hidden="true">
        {[0, 1].map((copia) =>
          c.areas.map((a, i) => (
            <li key={`${copia}-${a}`} data-on={i === on ? "1" : "0"}>
              {a}
            </li>
          )),
        )}
      </ul>
    </div>
  );
}

function Capas() {
  const ref = useRef<HTMLUListElement>(null);
  const em = useEmCena(ref, { umaVez: true });
  return (
    <ul ref={ref} className="sa-capas" data-em={em ? "1" : "0"} aria-label="Capas do Fórum">
      {CAPAS.map(([id, alt, h], i) => (
        <li key={id} className="sa-capas__capa" style={{ "--i": i, "--d": i - (CAPAS.length - 1) / 2 } as React.CSSProperties}>
          <img src={`/site/direcao/forum-capa-${id}.webp`} alt={`Capa: ${alt}`} width={720} height={h} loading="lazy" decoding="async" />
        </li>
      ))}
    </ul>
  );
}
