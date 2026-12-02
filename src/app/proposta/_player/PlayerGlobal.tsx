"use client";

import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { criarControle, ESTADO_VAZIO, type Controle } from "./controle";
import "./player.css";

/* O player global (T-025, #24): o controle, criado UMA vez, e os dois elementos de mídia únicos do documento, montados no
   layout de /proposta (src/app/proposta/layout.tsx), em volta da casca inteira. Trocar de rota dentro da proposta
   re-renderiza as páginas, nunca eles: o som atravessa as telas e aparece no mini player. Fora de /proposta o layout
   desmonta e o som para, como as rotas fora do AppShell no original.
   · `<audio preload="metadata">` no JSX, nunca recriado.
   · O `<video>` nasce fora do React (document.createElement) para poder MUDAR DE CASA sem parar: a tela da aula e o mini
     player o pegam com <VideoNoLugar> e o devolvem ao estacionamento (2×2 px, transparente, fora da tela: "um vídeo de
     0×0 pode não ser decodificado", VideoGlobalHost do app nativo). Mover um elemento que toca, no mesmo tique, não o
     pausa (a pausa só vem se ele ficar fora do documento). */

type Ctx = { controle: Controle; video: () => HTMLVideoElement | null; estacionar: (v: HTMLVideoElement) => void };
const Contexto = createContext<Ctx | null>(null);

export function PlayerGlobal({ children }: { children: React.ReactNode }) {
  const [controle] = useState(criarControle);
  const audioRef = useRef<HTMLAudioElement>(null);
  const estacionamento = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [ctx] = useState<Ctx>(() => ({
    controle,
    video: () => videoRef.current,
    estacionar: (v) => {
      if (estacionamento.current && v.parentNode !== estacionamento.current) estacionamento.current.appendChild(v);
    },
  }));

  useLayoutEffect(() => {
    const v = document.createElement("video");
    v.playsInline = true;
    v.preload = "metadata";
    v.setAttribute("playsinline", "");
    v.className = "player-global-video";
    estacionamento.current?.appendChild(v);
    videoRef.current = v;
    controle.ligar(audioRef.current!, v);
    return () => {
      controle.desligar();
      v.remove();
      videoRef.current = null;
    };
  }, [controle]);

  return (
    <Contexto.Provider value={ctx}>
      {children}
      {/* Sem `controls`: a interface é a tela de áudio e o mini player. Áudio falado, sem faixa de legenda aplicável. */}
      <audio ref={audioRef} preload="metadata" className="hidden" />
      <div ref={estacionamento} aria-hidden className="pointer-events-none fixed top-[-10px] left-[-10px] size-[2px] overflow-hidden opacity-0" />
    </Contexto.Provider>
  );
}

function usarCtx() {
  const c = useContext(Contexto);
  if (!c) throw new Error("PlayerGlobal ausente");
  return c;
}
export const useControle = () => usarCtx().controle;

/** O que toca: { item, tocando, erro, duracao, velocidade }. Muda raramente. */
export function useEstadoPlayer() {
  const c = useControle();
  return useSyncExternalStore(c.assinarEstado, c.lerEstado, () => ESTADO_VAZIO);
}
/** A posição do carregado, em segundos (muda a cada timeupdate). */
export function usePosicaoPlayer() {
  const c = useControle();
  return useSyncExternalStore(c.assinarTempo, c.lerPosicao, () => 0);
}
/** A posição de UM conteúdo: a do player, se é ele o carregado; senão a que este navegador lembra (ou 0). */
export function usePosicaoDe(id: string) {
  const c = useControle();
  const ler = () => c.posicaoConhecida(id) ?? 0;
  return useSyncExternalStore(c.assinarTempo, ler, () => 0);
}
/** Um valor primitivo derivado da posição de um conteúdo (o índice da frase): re-renderiza só quando ele muda. */
export function useDaPosicao<T>(id: string, seletor: (s: number) => T) {
  const c = useControle();
  const ler = () => seletor(c.posicaoConhecida(id) ?? 0);
  return useSyncExternalStore(c.assinarTempo, ler, () => seletor(0));
}

/** Empresta o `<video>` global a este lugar enquanto montado; ao desmontar, devolve ao estacionamento. */
export function VideoNoLugar({ controles = false, className, rotulo }: { controles?: boolean; className?: string; rotulo?: string }) {
  const { video, estacionar } = usarCtx();
  const lugar = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const v = video();
    const casa = lugar.current;
    if (!v || !casa) return;
    casa.appendChild(v);
    v.controls = controles;
    if (rotulo) v.setAttribute("aria-label", rotulo);
    return () => {
      if (v.parentNode === casa) {
        v.controls = false;
        estacionar(v);
      }
    };
  }, [video, estacionar, controles, rotulo]);
  return <div ref={lugar} className={className} />;
}

/** Imagem no canto (PiP do navegador) no vídeo global, onde houver. */
export function usePip() {
  const { video } = usarCtx();
  const [pode, setPode] = useState(false);
  useEffect(() => setPode(typeof document !== "undefined" && !!document.pictureInPictureEnabled), []);
  return {
    pode,
    abrir: () => {
      const v = video();
      if (!v) return;
      if (document.pictureInPictureElement === v) document.exitPictureInPicture().catch(() => {});
      else v.requestPictureInPicture().catch(() => {});
    },
  };
}
