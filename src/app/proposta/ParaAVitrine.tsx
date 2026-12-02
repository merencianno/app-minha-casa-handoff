"use client";

import { useSearchParams } from "next/navigation";
import { Redirecionar } from "@/components/casa/Redirecionar";

/* /proposta?frente=<frente> → /proposta/atomos/<frente> (charlie quando não há frente válida). */
export function ParaAVitrine() {
  const frente = useSearchParams().get("frente") ?? "";
  const f = ["inicio", "charlie", "forum", "perfil"].includes(frente) ? frente : "charlie";
  return <Redirecionar para={`/proposta/atomos/${f}`} />;
}
