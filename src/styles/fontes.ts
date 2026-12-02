import { Fraunces, Newsreader } from "next/font/google";

/* Fraunces da identidade (T-006): eixos óptico e SOFT, itálico. A mesma definição de
   src/app/direcao/id/tipografia/fontes.ts, duplicada para a página da tipografia ficar intacta.
   O SF Pro é a pilha do sistema (--sf em src/styles/ui-casa.css); fora da Apple cai no Inter do layout raiz. */
export const fraunces = Fraunces({
  subsets: ["latin"],
  axes: ["opsz", "SOFT"],
  style: ["normal", "italic"],
  variable: "--f-fraunces",
  display: "swap",
  /* T-040 (performance.md item 4, medido): a Fraunces saiu dos títulos no §140 e nenhuma folha da proposta a usa, mas o
     layout a pré-carregava em toda rota (2 arquivos, ~275 KB). Sem preload, o @font-face continua declarado e a família
     só desce se algum texto a pedir (as folhas de direção que a citam). */
  preload: false,
});

/* Newsreader (T-024, pedido 65): a serifa de leitura do Charlie e o nome da marca no topo ("A Minha Casa",
   "Charlie"). Definida uma vez aqui; o Charlie reexporta (src/app/proposta/charlie/_ui/fontes.ts). */
export const newsreader = Newsreader({
  subsets: ["latin"],
  axes: ["opsz"],
  style: ["normal", "italic"],
  variable: "--f-newsreader",
  display: "swap",
});
