"use client";

import { useRef, type CSSProperties } from "react";
import { Logo } from "../Aparelho";
import { useProgresso } from "../vivo";

/* A virada de frente (vocabulário da designer: o círculo na cor da frente nasce do centro). Entre a noite e o papel do
   Charlie, e entre o papel e o azul do Fórum: um círculo na cor do cômodo seguinte cresce com o scroll, com o símbolo
   dele no meio, até cobrir a tela. Só ponte visual, sem texto. Reduced-motion: some (o corte é seco).
   T-043: o curso era de 20vh (a virada tinha 120vh), e uma rolagem só da apresentação passava por ela inteira: o
   círculo cobria a tela de papel num quadro, o símbolo nem aparecia, e sobrava o papel vazio até o Charlie. Agora o
   curso é de 120vh nas duas: o círculo cresce (--c), o símbolo entra logo depois (--s) e fica até a dobra seguinte
   subir (no Fórum, até o azul-claro se dissolver, --f). */
export function Virada({
  de,
  para,
  simbolo,
  tinta,
  circulo,
}: {
  de: string;
  para: string;
  simbolo: "charlie-leitor-boas-vindas-verde" | "forum-simbolo-gelo";
  tinta: string;
  /** §382: a cor do círculo, quando não é a do cômodo seguinte (o azul forte do Fórum, que no fim se dissolve no
      azul-claro da dobra; papel sobre papel não se via e a entrada do Fórum parecia quebrada) */
  circulo?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const p = useProgresso(ref);
  const sai = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 2);
  /* Charlie: o círculo cobre em 60% do curso; o leitor aparece com o círculo ainda crescendo e fica até o Charlie subir.
     Fórum (com `circulo`): o azul forte cobre em 70%; o símbolo gelo fica sobre ele e sai enquanto o azul-claro da
     dobra se dissolve por cima (85–100%), porque sumiria nele. */
  const c = sai(p / (circulo ? 0.7 : 0.6));
  const dissolve = circulo ? Math.min(1, Math.max(0, (p - 0.85) / 0.15)) : 0;
  const sim = sai((p - 0.08) / 0.3) * (1 - dissolve);
  return (
    <div
      ref={ref}
      className="sa-virada"
      aria-hidden="true"
      style={{ "--de": de, "--para": para, "--tinta": tinta, "--circulo": circulo ?? para, "--c": c, "--f": dissolve, "--s": sim } as CSSProperties}
    >
      <div className="sa-virada__palco">
        <span className="sa-virada__circulo" />
        {circulo ? <span className="sa-virada__fundo" /> : null}
        <span className="sa-virada__simbolo">
          <Logo id={simbolo} altura={circulo ? "clamp(56px, 8vw, 96px)" : "clamp(120px, 14vw, 200px)"} />
        </span>
      </div>
    </div>
  );
}
