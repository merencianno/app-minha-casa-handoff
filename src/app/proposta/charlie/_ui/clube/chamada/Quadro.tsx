"use client";

import { useEffect, useRef } from "react";
import { Hand, MicOff, MonitorUp, Pin, PinOff, Presentation } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CorPessoa } from "../pecas";

/* O quadro de uma pessoa na chamada. Ninguém está de verdade na chamada (SIMULADA): com a câmera "ligada", o quadro
   é um rosto ilustrado (as iniciais num busto na cor da pessoa no clube); com a câmera desligada, só as iniciais no
   escuro. O seu quadro mostra a sua câmera de verdade, se você a abriu. Quem fala ganha o contorno e a luz da sua
   cor, e as três barras. */

export type Reacao = { id: number; emoji: string };

export function iniciais(nome: string) {
  return nome
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}

export function Quadro({
  nome,
  cor,
  camera,
  microfone,
  falando,
  mao,
  apresentando,
  pagina,
  voce,
  stream,
  reacoes = [],
  compacto = false,
  fixado = false,
  aoFixar,
  className,
}: {
  nome: string;
  cor: CorPessoa;
  camera: boolean;
  microfone: boolean;
  falando: boolean;
  mao?: boolean;
  apresentando?: boolean;
  /** a página em que a pessoa está, quando leem juntos */
  pagina?: number | null;
  voce?: boolean;
  stream?: MediaStream | null;
  reacoes?: Reacao[];
  compacto?: boolean;
  /** formato Meet (pedido 122): o quadro fixado vai para o palco */
  fixado?: boolean;
  aoFixar?: () => void;
  className?: string;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const comVideo = voce && camera && !!stream;
  useEffect(() => {
    if (video.current && comVideo) video.current.srcObject = stream ?? null;
  }, [comVideo, stream]);
  const primeiro = nome.split(" ")[0];

  return (
    <figure
      className={cn("quadro-chamada group/quadro relative isolate m-0 overflow-hidden rounded-[14px] bg-[#1c1722] transition-shadow duration-300", className)}
      style={falando ? { boxShadow: `0 0 0 2px ${cor.ponto}, 0 0 28px -6px ${cor.ponto}` } : { boxShadow: "inset 0 0 0 1px rgb(255 255 255 / 0.06)" }}
      data-quadro={voce ? "voce" : primeiro}
      data-falando={falando ? "sim" : undefined}
      data-cor={cor.nome}
      aria-label={`${nome}${voce ? " (você)" : ""}${falando ? ", falando" : ""}${microfone ? "" : ", microfone desligado"}${camera ? "" : ", câmera desligada"}${mao ? ", com a mão levantada" : ""}`}
    >
      {comVideo ? (
        <video ref={video} autoPlay playsInline muted className="absolute inset-0 size-full -scale-x-100 object-cover" />
      ) : camera ? (
        /* rosto ilustrado: luz na cor da pessoa, a cabeça com as iniciais e o busto */
        <div className="absolute inset-0" style={{ background: `radial-gradient(120% 90% at 50% 30%, color-mix(in srgb, ${cor.ponto} 42%, #1c1722) 0%, #1c1722 72%)` }} aria-hidden>
          <div className="quadro-respira absolute inset-x-0 bottom-0 flex h-full flex-col items-center justify-end">
            <span
              className="relative z-10 mb-[-6%] flex aspect-square w-[30%] max-w-36 items-center justify-center rounded-full font-semibold text-white"
              style={{ background: cor.ponto, fontSize: compacto ? "0.95rem" : "clamp(1rem, 3.4vw, 2.1rem)", boxShadow: `0 10px 30px -10px ${cor.ponto}` }}
            >
              {iniciais(nome)}
            </span>
            <span className="h-[28%] w-[62%] max-w-72 rounded-t-[999px]" style={{ background: `color-mix(in srgb, ${cor.ponto} 55%, #2a2330)` }} />
          </div>
        </div>
      ) : (
        <div className="absolute inset-0 flex items-center justify-center" aria-hidden>
          <span
            className="flex aspect-square w-[22%] max-w-24 min-w-10 items-center justify-center rounded-full font-semibold"
            style={{ background: `color-mix(in srgb, ${cor.ponto} 30%, #1c1722)`, color: "#fff", fontSize: compacto ? "0.85rem" : "clamp(0.9rem, 2.2vw, 1.5rem)" }}
          >
            {iniciais(nome)}
          </span>
        </div>
      )}

      {/* Fixar (como no Meet): aparece ao passar o mouse ou com o foco; fixado, fica à vista */}
      {aoFixar && (
        <button
          type="button"
          onClick={aoFixar}
          aria-pressed={fixado}
          aria-label={fixado ? `Desafixar ${nome}` : `Fixar ${nome}`}
          title={fixado ? "Desafixar" : "Fixar no palco" /* proposta de texto */}
          className={cn(
            "alvo absolute top-2 left-2 z-10 inline-flex size-8 items-center justify-center rounded-full bg-black/55 text-white transition-opacity hover:bg-black/75 focus-visible:opacity-100",
            fixado ? "opacity-100" : cn("opacity-0 group-hover/quadro:opacity-100", !compacto && "[@media(hover:none)]:opacity-100"),
          )}
          data-fixar
        >
          {fixado ? <PinOff size={14} aria-hidden /> : <Pin size={14} aria-hidden />}
        </button>
      )}

      {/* em cima: a mão, quem apresenta, a página */}
      <div className="absolute top-2 right-2 left-2 flex items-start justify-end gap-1.5">
        {pagina != null && <span className="num rounded-full bg-black/50 px-2 py-0.5 text-[11px] font-medium text-white">p. {pagina + 1}</span>}
        {apresentando && (
          <span className="inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-medium text-white">
            <Presentation size={11} aria-hidden /> {!compacto && "Apresentando" /* proposta de texto */}
          </span>
        )}
        {mao && (
          <span className="mao-levantada inline-flex size-7 items-center justify-center rounded-full bg-[#f2c94c] text-[#3a2c00] shadow-lg" title="Mão levantada">
            <Hand size={15} aria-hidden />
          </span>
        )}
      </div>

      {/* embaixo: o nome, o microfone e as barras de quem fala */}
      <figcaption className="absolute bottom-2 left-2 flex max-w-[calc(100%-1rem)] items-center gap-1.5 rounded-full bg-black/50 py-1 pr-2.5 pl-2 text-[12px] font-medium text-white">
        {microfone ? (
          <span className={cn("eq-falando flex h-3 items-end gap-[2px]", falando && "ativo")} aria-hidden>
            <i style={{ background: cor.ponto }} />
            <i style={{ background: cor.ponto }} />
            <i style={{ background: cor.ponto }} />
          </span>
        ) : (
          <MicOff size={12} className="shrink-0 text-[#ff8a80]" aria-hidden />
        )}
        <span className="truncate">{voce ? `${primeiro} (você)` : compacto ? primeiro : nome}</span>
      </figcaption>

      {/* reações: sobem e somem */}
      {reacoes.map((r) => (
        <span key={r.id} className="reacao-sobe pointer-events-none absolute bottom-10 left-1/2 text-[2rem] leading-none" aria-hidden>
          {r.emoji}
        </span>
      ))}
    </figure>
  );
}

/** A tela compartilhada (formato Meet, pedido 122): o vídeo de verdade do `getDisplayMedia`, inteiro no quadro. */
export function QuadroTela({ stream, nome, fixado, aoFixar, compacto = false, className }: { stream: MediaStream; nome: string; fixado?: boolean; aoFixar?: () => void; compacto?: boolean; className?: string }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (video.current) video.current.srcObject = stream;
  }, [stream]);
  return (
    <figure className={cn("group/quadro relative isolate m-0 overflow-hidden rounded-[14px] bg-black", className)} data-quadro="tela" aria-label={`Tela de ${nome}`}>
      <video ref={video} autoPlay playsInline muted className="absolute inset-0 size-full object-contain" />
      {aoFixar && (
        <button
          type="button"
          onClick={aoFixar}
          aria-pressed={fixado}
          aria-label={fixado ? "Desafixar a tela" : "Fixar a tela"}
          className={cn(
            "alvo absolute top-2 left-2 z-10 inline-flex size-8 items-center justify-center rounded-full bg-black/55 text-white transition-opacity hover:bg-black/75 focus-visible:opacity-100",
            fixado ? "opacity-100" : "opacity-0 group-hover/quadro:opacity-100",
          )}
        >
          {fixado ? <PinOff size={14} aria-hidden /> : <Pin size={14} aria-hidden />}
        </button>
      )}
      <figcaption className="absolute bottom-2 left-2 flex max-w-[calc(100%-1rem)] items-center gap-1.5 rounded-full bg-black/60 py-1 pr-2.5 pl-2 text-[12px] font-medium text-white">
        <MonitorUp size={12} aria-hidden /> <span className="truncate">{compacto ? "Tela" : `Tela de ${nome}`}</span> {/* proposta de texto */}
      </figcaption>
    </figure>
  );
}
