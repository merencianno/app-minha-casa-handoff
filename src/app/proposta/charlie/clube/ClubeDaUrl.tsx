"use client";

import { useSearchParams } from "next/navigation";
import { Clube } from "../_ui/clube/Clube";

export function ClubeDaUrl() {
  const p = useSearchParams();
  return (
    <Clube
      clubeId={p.get("clube")}
      materialId={p.get("material")}
      aoVivo={p.get("aovivo") === "1"}
      salaId={p.get("sala")}
      chamada={p.get("chamada") === "1"}
      gravacaoId={p.get("gravacao")}
      vista={p.get("vista") === "mesas" ? "mesas" : "canais"}
    />
  );
}
