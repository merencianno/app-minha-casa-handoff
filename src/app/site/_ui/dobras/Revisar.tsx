import { revisar as c } from "../copy";
import { DobraRecursos } from "./Recursos";

/* 09 · Revisar (landing do Charlie, §368): a biblioteca de pensamentos em lista e em cards, as telas reais do app. */
export function Revisar() {
  return (
    <DobraRecursos
      id="revisar"
      lado="esquerda"
      {...c}
      enfase="biblioteca de pensamentos"
      realces={["Um sistema feito pra aprender e aplicar!"]}
      quadros={[
        { src: "/site/telas/charlie-biblioteca--desktop--claro.webp", alt: "A biblioteca de pensamentos, com a busca e o continuar" },
        { src: "/site/telas/charlie-biblioteca-grid--desktop--claro.webp", alt: "A biblioteca em cards, com os estudos de uma lista" },
      ]}
    />
  );
}
