import { notFound } from "next/navigation";
import type { Frente } from "@/components/casa";
import { FRENTES_PROPOSTA } from "../../_casca/rotas";
import { Vitrine } from "../Vitrine";

/* Vitrine dos átomos (T-011): a casca do layout, nas quatro frentes, com o conteúdo de referência. */
export const dynamicParams = false;
export function generateStaticParams() {
  return FRENTES_PROPOSTA.map((frente) => ({ frente }));
}

export default async function AtomosDaFrente({ params }: { params: Promise<{ frente: string }> }) {
  const { frente } = await params;
  if (!FRENTES_PROPOSTA.includes(frente as Frente)) notFound();
  return <Vitrine frente={frente as Frente} />;
}
