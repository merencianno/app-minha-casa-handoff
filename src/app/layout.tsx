import type { Metadata } from "next";
import { Barlow_Condensed, Inter, Literata } from "next/font/google";
import "./globals.css";

/* T-040 (performance.md, item 4): as três famílias continuam declaradas para o site inteiro, mas só a Inter é
   pré-carregada: é a letra do corpo (globals.css) e, no Android, a que a `--sf` da proposta resolve. A Barlow (só o
   Charlie antigo) e a Literata (só a leitura do Charlie antigo) ficam com `preload: false`: o @font-face existe em
   toda rota, e o navegador só baixa o arquivo quando um texto pede a família. `display: swap` explícito nas três. */
const display = Barlow_Condensed({ subsets: ["latin"], weight: ["600"], variable: "--font-display", display: "swap", preload: false });
const ui = Inter({ subsets: ["latin"], variable: "--font-ui", display: "swap" });
const leitura = Literata({ subsets: ["latin"], variable: "--font-leitura", display: "swap", preload: false });

export const metadata: Metadata = {
  title: { absolute: "Minha Casa" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${display.variable} ${ui.variable} ${leitura.variable}`}>
      <body>{children}</body>
    </html>
  );
}
