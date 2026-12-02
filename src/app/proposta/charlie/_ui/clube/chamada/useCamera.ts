"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/* A sua câmera e o seu microfone de verdade, só se você pedir (a chamada inteira funciona sem eles: o seu quadro
   mostra as suas iniciais na sua cor). Nada sai da aba: o vídeo só aparece no seu próprio quadro, e o microfone só
   serve para acender o "falando" quando você fala. As mensagens de erro são as da transmissão do zip
   (Sala de Aula), adaptadas. */

export type EstadoCamera = "desligada" | "pedindo" | "ligada" | "negada" | "sem-aparelho" | "ocupada" | "erro";

export const MENSAGEM_CAMERA: Partial<Record<EstadoCamera, string>> = {
  negada: "O navegador bloqueou a câmera e o microfone. Libere a permissão para este site e tente de novo.", // texto do zip
  "sem-aparelho": "Não encontrei câmera ou microfone neste aparelho. Conecte um e tente de novo.", // texto do zip
  ocupada: "A câmera ou o microfone já estão em uso por outro programa — feche a outra chamada ou aba de vídeo e tente de novo.", // texto do zip
  erro: "Não consegui abrir a câmera e o microfone. Feche outros programas que usem a câmera e tente de novo.", // texto do zip
};

function estadoDoErro(e: unknown): EstadoCamera {
  const n = (e as { name?: string })?.name ?? "";
  if (n === "NotAllowedError" || n === "PermissionDeniedError" || n === "SecurityError") return "negada";
  if (n === "NotFoundError" || n === "DevicesNotFoundError" || n === "OverconstrainedError") return "sem-aparelho";
  if (n === "NotReadableError" || n === "TrackStartError" || n === "AbortError") return "ocupada";
  return "erro";
}

export function useCamera() {
  const [estado, setEstado] = useState<EstadoCamera>("desligada");
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [falando, setFalando] = useState(false);
  const atual = useRef<MediaStream | null>(null);
  const audio = useRef<{ ctx: AudioContext; timer: number } | null>(null);

  const parar = useCallback(() => {
    atual.current?.getTracks().forEach((t) => t.stop());
    atual.current = null;
    setStream(null);
    if (audio.current) {
      window.clearInterval(audio.current.timer);
      audio.current.ctx.close().catch(() => {});
      audio.current = null;
    }
    setFalando(false);
    setEstado("desligada");
  }, []);

  const pedir = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) return setEstado("sem-aparelho");
    setEstado("pedindo");
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      atual.current = s;
      setStream(s);
      setEstado("ligada");
      /* Nível do microfone: acende o "falando" no seu quadro. */
      try {
        const ctx = new AudioContext();
        const an = ctx.createAnalyser();
        an.fftSize = 512;
        ctx.createMediaStreamSource(s).connect(an);
        const buf = new Uint8Array(an.fftSize);
        const timer = window.setInterval(() => {
          an.getByteTimeDomainData(buf);
          let soma = 0;
          for (const v of buf) soma += (v - 128) ** 2;
          setFalando(Math.sqrt(soma / buf.length) > 6);
        }, 180);
        audio.current = { ctx, timer };
      } catch {
        /* sem medidor: o quadro só não acende */
      }
    } catch (e) {
      setEstado(estadoDoErro(e));
    }
  }, []);

  useEffect(() => parar, [parar]);

  /** Liga ou desliga só as trilhas (a permissão fica). */
  const trilhas = useCallback((tipo: "video" | "audio", ligada: boolean) => {
    atual.current?.getTracks().forEach((t) => t.kind === tipo && (t.enabled = ligada));
  }, []);

  return { estado, stream, falando, pedir, parar, trilhas };
}
