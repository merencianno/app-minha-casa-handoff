import { conectar as c } from "../copy";
import { DobraRecursos } from "./Recursos";

/* 07 · Conectar (landing do Charlie, §368): o mapa mental e o estudo, as telas reais do app. */
export function Conectar() {
  return (
    <DobraRecursos
      id="conectar"
      {...c}
      enfase="Super Aprendizado."
      realces={["crie mapas mentais com um clique"]}
      quadros={[
        { src: "/site/telas/charlie-mapa--desktop--claro.webp", alt: "Os mapas mentais do Charlie: modelos e os mapas recentes" },
        { src: "/site/telas/charlie-estudo--desktop--claro.webp", alt: "Um estudo publicado no Charlie, com capa e resumo" },
      ]}
    />
  );
}
