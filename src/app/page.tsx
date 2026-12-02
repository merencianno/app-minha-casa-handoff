import type { Metadata } from "next";
import { Redirecionar } from "@/components/casa/Redirecionar";

export const metadata: Metadata = {
  title: { absolute: "Minha Casa" },
};

/* A raiz abre o Início da Casa. O protótipo inteiro mora em /proposta/*; o mapa das rotas está no README. */
export default function Raiz() {
  return (
    <>
      <meta httpEquiv="refresh" content="0; url=/proposta/inicio" />
      <Redirecionar para="/proposta/inicio" />
      <p style={{ padding: 24 }}>
        Abrindo o Início… <a href="/proposta/inicio">/proposta/inicio</a>
      </p>
    </>
  );
}
