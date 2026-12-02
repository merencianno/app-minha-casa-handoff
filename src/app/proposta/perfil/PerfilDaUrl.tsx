"use client";

import { useSearchParams } from "next/navigation";
import { Perfil } from "./_ui/Perfil";

export function PerfilDaUrl() {
  const publicar = useSearchParams().get("publicar") ?? undefined;
  return <Perfil key={publicar ?? "eu"} publicar={publicar} />;
}
