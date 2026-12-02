"use client";

import { useSearchParams } from "next/navigation";
import { BibliotecaVideos } from "../_ui/BibliotecaVideos";

export function BibliotecaVideosDaUrl() {
  const p = useSearchParams();
  return <BibliotecaVideos listaAberta={p.get("lista")} vazia={p.get("vazio") === "1"} />;
}
