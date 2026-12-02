"use client";

import { useSearchParams } from "next/navigation";
import { Gravador } from "../_ui/Gravador";

export function GravadorDaUrl() {
  const p = useSearchParams();
  return <Gravador micNegado={p.get("mic") === "negado"} estadoInicial={p.get("estado") === "texto" ? "texto" : "pronto"} />;
}
