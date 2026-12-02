import type { Metadata } from "next";
import { Site } from "./_ui/Site";

/* /site (T-043, #42): o site d'A Minha Casa refeito com a direção visual nova, como peça da apresentação (§324). */
export const metadata: Metadata = {
  title: { absolute: "A Minha Casa · o aplicativo pessoal do Ícaro de Carvalho" },
  description:
    "Aqui falamos apenas sobre questões pessoais: família, casamento, criação de filhos, fé, dinheiro, propósito de vida e busca pela felicidade.",
  robots: { index: false },
};

export default function Page() {
  return <Site />;
}
