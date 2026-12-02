import { Mrs_Saint_Delafield } from "next/font/google";
import { newsreader } from "@/styles/fontes";

/* Fontes próprias do Charlie (log §25, T-018). A Fraunces (títulos) e a SF (interface) vêm da casa.
   - Newsreader: corpo de leitura, decidida pela direção (2026-10-13, pedido 65), via --font-leitura. Definida em
     src/styles/fontes.ts (o nome da marca no topo também usa).
   - Mrs Saint Delafield: a assinatura à mão PROVISÓRIA (<AssinaturaCharlie/>); a definitiva vem da T-014. */
export { newsreader };

export const delafield = Mrs_Saint_Delafield({
  subsets: ["latin"],
  weight: "400",
  variable: "--f-delafield",
  display: "swap",
});

export const fontesCharlie = `${newsreader.variable} ${delafield.variable}`;
