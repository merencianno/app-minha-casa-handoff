"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/* Player do YouTube de verdade no caderno de vídeo (lote G, item 6), fiel ao zip do Ícaro (o "Af" e o "ed" do
   Charlie-*.js): a IFrame API carrega só nesta tela, uma vez por página; o player usa o youtube-nocookie, sem
   vídeos relacionados de outros canais (rel: 0), e o tempo é lido a cada 400 ms enquanto o vídeo está pronto.
   Os textos de erro são os do zip. Se a API não carrega (offline, bloqueada) ou o vídeo não pode ser embutido, quem
   usa cai no player simulado, com o aviso. */

type YTPlayer = {
  getCurrentTime(): number;
  getDuration(): number;
  getPlayerState(): number;
  seekTo(s: number, permitirBuscar: boolean): void;
  playVideo(): void;
  pauseVideo(): void;
  destroy(): void;
};
type YTApi = {
  Player: new (
    el: HTMLElement,
    op: {
      videoId: string;
      host?: string;
      width?: string;
      height?: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (e: { target: YTPlayer }) => void;
        onError?: (e: { data: number }) => void;
        onStateChange?: (e: { data: number }) => void;
      };
    },
  ) => YTPlayer;
};
declare global {
  interface Window {
    YT?: YTApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let carregando: Promise<YTApi> | null = null;

/** Carrega a IFrame API uma vez (o "Af" do zip): 15 s de prazo e as mensagens do zip. */
export function carregarApiYoutube(): Promise<YTApi> {
  if (carregando) return carregando;
  carregando = new Promise<YTApi>((ok, falha) => {
    if (typeof window === "undefined") return falha(new Error("sem browser"));
    if (window.YT?.Player) return ok(window.YT);
    const antes = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      try {
        if (typeof antes === "function") antes();
      } catch {}
      ok(window.YT!);
    };
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    s.async = true;
    s.onerror = () => falha(new Error("Não foi possível carregar o player do YouTube (verifique a conexão)."));
    document.head.appendChild(s);
    setTimeout(() => falha(new Error("O player do YouTube demorou demais para responder.")), 15e3);
  });
  carregando.catch(() => {
    carregando = null;
  });
  return carregando;
}

export type PlayerYoutube = {
  /** o vídeo está pronto para tocar e ser lido */
  pronto: boolean;
  /** mensagem do zip quando o player não abre; null enquanto tudo bem */
  erro: string | null;
  tempo: number;
  duracao: number;
  tocando: boolean;
  /** pausa e devolve o segundo atual (o "+ Anotar neste ponto" do zip) */
  pausar: () => number;
  tocarOuPausar: () => void;
  /** leva o vídeo ao ponto e toca (o clique no carimbo) */
  irPara: (seg: number, tocar?: boolean) => void;
};

/** Monta o player dentro de `alvo` (um div vazio que o React não preenche). `ytId` null desliga. */
export function usePlayerYoutube(ytId: string | null, alvo: React.RefObject<HTMLDivElement | null>, duracaoDosDados: number, inicio = 0): PlayerYoutube {
  /** onde abrir (o minuto onde se parou, auto-save): lido quando o player monta */
  const inicioRef = useRef(inicio);
  inicioRef.current = inicio;
  const player = useRef<YTPlayer | null>(null);
  const [pronto, setPronto] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [tempo, setTempo] = useState(0);
  const [duracao, setDuracao] = useState(duracaoDosDados);
  const [tocando, setTocando] = useState(false);

  useEffect(() => {
    if (!ytId || !alvo.current) return;
    let vivo = true;
    setPronto(false);
    setErro(null);
    /* o YT troca este div pelo iframe; o do React fica intacto */
    const ancora = document.createElement("div");
    alvo.current.appendChild(ancora);
    carregarApiYoutube()
      .then((YT) => {
        if (!vivo) return;
        player.current = new YT.Player(ancora, {
          videoId: ytId,
          host: "https://www.youtube-nocookie.com",
          width: "100%",
          height: "100%",
          playerVars: { enablejsapi: 1, origin: window.location.origin, rel: 0, playsinline: 1, start: Math.floor(inicioRef.current) },
          events: {
            onReady: (e) => {
              if (!vivo) return;
              setPronto(true);
              if (inicioRef.current) setTempo(Math.floor(inicioRef.current));
              try {
                const d = Math.floor(e.target.getDuration() || 0);
                if (d > 0) setDuracao(d);
              } catch {}
            },
            onStateChange: (e) => vivo && setTocando(e.data === 1 || e.data === 3),
            onError: (e) => {
              if (!vivo) return;
              setErro(
                e?.data === 101 || e?.data === 150
                  ? "O dono deste vídeo não permite que ele seja assistido fora do YouTube."
                  : `O YouTube não conseguiu abrir este vídeo (código ${e?.data ?? "?"}).`,
              );
            },
          },
        });
      })
      .catch((e: Error) => vivo && setErro(e.message || "Falha ao carregar o player."));
    return () => {
      vivo = false;
      try {
        player.current?.destroy();
      } catch {}
      player.current = null;
      ancora.remove();
      alvo.current?.replaceChildren();
    };
  }, [ytId, alvo]);

  /* tempo a cada 400 ms, como no zip */
  useEffect(() => {
    if (!pronto) return;
    const id = setInterval(() => {
      const p = player.current;
      if (!p || typeof p.getCurrentTime !== "function") return;
      const t = p.getCurrentTime();
      if (typeof t === "number" && !Number.isNaN(t)) setTempo(t);
    }, 400);
    return () => clearInterval(id);
  }, [pronto]);

  const pausar = useCallback(() => {
    const p = player.current;
    let t = tempo;
    try {
      if (p) {
        p.pauseVideo();
        t = p.getCurrentTime();
      }
    } catch {}
    setTempo(t);
    return Math.max(0, Math.floor(t));
  }, [tempo]);
  const tocarOuPausar = useCallback(() => {
    const p = player.current;
    if (!p) return;
    try {
      if (p.getPlayerState() === 1) p.pauseVideo();
      else p.playVideo();
    } catch {}
  }, []);
  const irPara = useCallback((seg: number, tocar = true) => {
    const p = player.current;
    if (!p || typeof p.seekTo !== "function") return;
    try {
      p.seekTo(Math.max(0, seg), true);
      if (tocar) p.playVideo();
      setTempo(Math.max(0, seg));
    } catch {}
  }, []);

  return { pronto, erro, tempo, duracao, tocando, pausar, tocarOuPausar, irPara };
}
