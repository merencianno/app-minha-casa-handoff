"use client";

import { useEffect, useState } from "react";

/* Aulas v2 (T-024, #23, pedidos 116 a 118): as telas novas nasceram ao lado das atuais, com `?versao=2`. Desde o
   pedido 127 elas são as principais; as antigas seguem com `?versao=1` até a direção mandar tirar.
   O site é export estático, então o parâmetro é lido no cliente, depois da hidratação (a v2 pinta primeiro). */

export function useVersao2() {
  const [v2, setV2] = useState(true);
  useEffect(() => {
    setV2(new URLSearchParams(window.location.search).get("versao") !== "1");
  }, []);
  return v2;
}

/** A aula (T-025, #24, call de 14/10): a v3, a partir do original, é a padrão desde as tarefas 14–17; a v2 ("a estrela é
    o comentário", pedido 118) com `?versao=2` e a primeira com `?versao=1`, até a direção mandar tirar. */
export function useVersaoAula(): 1 | 2 | 3 {
  const [v, setV] = useState<1 | 2 | 3>(3);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("versao");
    setV(q === "1" ? 1 : q === "2" ? 2 : 3);
  }, []);
  return v;
}

/** As telas v2 são o padrão (pedido 127): os links não precisam mais levar o parâmetro. */
export function comV2(href: string) {
  return href;
}
