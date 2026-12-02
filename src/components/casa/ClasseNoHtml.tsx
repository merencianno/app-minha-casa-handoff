"use client";

import { useEffect } from "react";

/* Pendura uma classe no <html> enquanto a rota está montada (ex.: a variável da Fraunces,
   para o que o Radix leva por portal ao <body> também enxergar a fonte). */
export function ClasseNoHtml({ classe }: { classe: string }) {
  useEffect(() => {
    const nomes = classe.split(" ").filter(Boolean);
    document.documentElement.classList.add(...nomes);
    return () => document.documentElement.classList.remove(...nomes);
  }, [classe]);
  return null;
}
