"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import { semArmazenamento, useCarregado } from "../_dados/guardado";

/* Sem armazenamento (aba anônima que bloqueia, cota zerada), o Charlie segue em memória, como antes do auto-save; o
   aviso é discreto e sai uma vez por aba (T-024, lote G item 9). Também carrega o armazenamento cedo em toda tela. */
let avisou = false;
export function AvisoArmazenamento() {
  const carregado = useCarregado();
  useEffect(() => {
    if (!carregado || avisou || !semArmazenamento()) return;
    avisou = true;
    // proposta de texto
    toast("Este navegador não deixa o Charlie guardar", { description: "O que você fizer fica só nesta aba e some ao fechar.", duration: 8000 });
  }, [carregado]);
  return null;
}
