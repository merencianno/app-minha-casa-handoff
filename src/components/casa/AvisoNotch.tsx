"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";

/* Aviso de que deu certo (Figma, §J55 e §J56): uma etiqueta retangular de cantos arredondados, em vidro fosco
   verde-claro e translúcido, que desce logo abaixo do topo (§J57), no centro, com o check (só o traço, sem círculo) e uma frase
   curta, e some sozinha. Qualquer parte da casa chama com avisar("…"). */

const EVENTO = "casa:aviso";

export function avisar(texto: string) {
  window.dispatchEvent(new CustomEvent(EVENTO, { detail: texto }));
}

export function AvisoNotch() {
  const [aviso, setAviso] = useState<{ texto: string; n: number } | null>(null);

  useEffect(() => {
    const ouvir = (e: Event) => setAviso((a) => ({ texto: (e as CustomEvent<string>).detail, n: (a?.n ?? 0) + 1 }));
    window.addEventListener(EVENTO, ouvir);
    return () => window.removeEventListener(EVENTO, ouvir);
  }, []);

  useEffect(() => {
    if (!aviso) return;
    const t = window.setTimeout(() => setAviso(null), 2400);
    return () => window.clearTimeout(t);
  }, [aviso]);

  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 top-[calc(4rem+8px)] z-[60] flex justify-center">
      {aviso && (
        <div key={aviso.n} className="aviso-notch flex h-11 items-center gap-2 rounded-[14px] px-4">
          <Check size={18} strokeWidth={2.5} className="aviso-notch-icone" aria-hidden />
          <span className="aviso-notch-texto text-[14px] font-semibold">{aviso.texto}</span>
        </div>
      )}
    </div>
  );
}
