"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/* Voltar do post aberto, como no X (pedido 143). A casca guarda a rota anterior dentro do app (o ForumEstado vive na
   casca e chama useRastroDeRotas): com ela, a seta faz router.back() e o feed volta na mesma posição; sem ela (o post
   foi aberto por link direto), a seta leva ao feed. O post de origem recebe o foco na volta. */

let anterior: string | null = null;
let atual: string | null = null;
let focarAoVoltar: string | null = null;

export function useRastroDeRotas() {
  const rota = usePathname();
  useEffect(() => {
    if (rota === atual) return;
    anterior = atual;
    atual = rota;
  }, [rota]);
}

export const temRotaAnterior = () => anterior !== null;

/** A seta "‹" do celular e do tablet (T-040, B1-a), em toda tela que não é raiz de frente: volta na história se a tela
    anterior era do app; se a tela foi aberta por link direto, vai à raiz da frente (`fallback`). A regra é a do post do
    Fórum (acima), agora para a casca inteira. */
export function voltarOuIr(router: { back: () => void; push: (href: string) => void }, fallback: string) {
  if (temRotaAnterior()) router.back();
  else router.push(fallback);
}

/** Marca o post que deve receber o foco quando a lista de onde ele foi aberto voltar à tela. */
export const marcarFocoAoVoltar = (postId: string) => {
  focarAoVoltar = postId;
};

/** Na montagem do post na lista: se é o post de onde se saiu, devolve o foco a ele (sem pular a rolagem). */
export function useFocoAoVoltar(postId: string, el: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (focarAoVoltar !== postId || !el.current) return;
    const alvo = el.current;
    // a marca só sai quando o foco é dado (o modo estrito do React roda o efeito duas vezes)
    const t = setTimeout(() => {
      focarAoVoltar = null;
      alvo.focus({ preventScroll: true });
      const r = alvo.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) alvo.scrollIntoView({ block: "center" });
    }, 60);
    return () => clearTimeout(t);
  }, [postId, el]);
}
