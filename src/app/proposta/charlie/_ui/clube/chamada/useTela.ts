"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/* Compartilhar a tela de verdade (formato Meet, pedido 122): `navigator.mediaDevices.getDisplayMedia`, só se você pedir.
   O que você compartilha aparece no palco da chamada, nesta aba; os outros participantes continuam simulados, então
   ninguém além de você vê a sua tela. Quem cancela a escolha do navegador ou bloqueia a permissão cai em "negada"; o
   botão "Parar de compartilhar" do próprio navegador também encerra. */

export type EstadoTela = "desligada" | "pedindo" | "ligada" | "negada" | "indisponivel" | "erro";

export const MENSAGEM_TELA: Partial<Record<EstadoTela, string>> = {
  negada: "O compartilhamento de tela foi negado ou cancelado. Para tentar de novo, use o botão e escolha uma janela, uma aba ou a tela inteira.", // proposta de texto
  indisponivel: "Este navegador não compartilha a tela (no celular, quase nenhum compartilha).", // proposta de texto
  erro: "Não consegui compartilhar a tela. Tente de novo ou escolha outra janela.", // proposta de texto
};

/** O navegador sabe compartilhar a tela? (no celular, quase nunca) */
export const telaDisponivel = () => typeof navigator !== "undefined" && !!navigator.mediaDevices?.getDisplayMedia;

export function useTela(aoEncerrar?: () => void) {
  const [estado, setEstado] = useState<EstadoTela>("desligada");
  const [stream, setStream] = useState<MediaStream | null>(null);
  const atual = useRef<MediaStream | null>(null);
  const encerrar = useRef(aoEncerrar);
  encerrar.current = aoEncerrar;

  const parar = useCallback((avisar = false) => {
    atual.current?.getTracks().forEach((t) => t.stop());
    const tinha = !!atual.current;
    atual.current = null;
    setStream(null);
    setEstado("desligada");
    if (avisar && tinha) encerrar.current?.();
  }, []);

  const pedir = useCallback(async () => {
    if (!telaDisponivel()) return setEstado("indisponivel");
    setEstado("pedindo");
    try {
      const s = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      atual.current = s;
      setStream(s);
      setEstado("ligada");
      /* o "Parar de compartilhar" do navegador */
      s.getVideoTracks()[0]?.addEventListener("ended", () => parar(true));
      return true;
    } catch (e) {
      const n = (e as { name?: string })?.name ?? "";
      setEstado(n === "NotAllowedError" || n === "AbortError" || n === "SecurityError" ? "negada" : n === "NotSupportedError" ? "indisponivel" : "erro");
      return false;
    }
  }, [parar]);

  useEffect(() => () => atual.current?.getTracks().forEach((t) => t.stop()), []);

  return { estado, stream, pedir, parar };
}
