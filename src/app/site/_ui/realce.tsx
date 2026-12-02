import type { ReactNode } from "react";

/* Destaque dentro de uma frase da copy (§382: "mais destaques verdinhos, diferença de peso"): o trecho ganha a cor da
   frente e o peso semibold, sem mudar uma letra. Se o trecho não estiver na frase, quebra o build: a copy é literal. */
export function realca(texto: string, ...trechos: string[]): ReactNode {
  let partes: ReactNode[] = [texto];
  for (const t of trechos) {
    if (!texto.includes(t)) throw new Error(`realce fora da copy: "${t}"`);
    partes = partes.flatMap((p, i): ReactNode[] => {
      if (typeof p !== "string" || !p.includes(t)) return [p];
      const [a, ...resto] = p.split(t);
      return [a, <strong key={`${t}-${i}`} className="sa-realce">{t}</strong>, resto.join(t)];
    });
  }
  return partes;
}

/* O mesmo, para o título: o trecho em itálico na cor da frente (o <em> do título). */
export function enfatiza(texto: string, trecho: string): ReactNode {
  if (!texto.includes(trecho)) throw new Error(`ênfase fora da copy: "${trecho}"`);
  const [a, ...resto] = texto.split(trecho);
  return [a, <em key={trecho}>{trecho}</em>, resto.join(trecho)];
}
