"use client";

import { useSearchParams } from "next/navigation";
import { Biblioteca } from "./_ui/Biblioteca";

export function BibliotecaDaUrl() {
  return <Biblioteca vazia={useSearchParams().get("vazio") === "1"} />;
}
