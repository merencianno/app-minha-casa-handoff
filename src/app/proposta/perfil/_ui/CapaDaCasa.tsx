"use client";

import { useRef } from "react";
import { ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ImagemDoForum } from "../../forum/_dados/forum";
import { Avatar } from "../../forum/_ui/Pessoa";
import { degrade, type Casa } from "./casa";

/* A capa da casa e a foto da pessoa, usadas no Perfil e no modal "Editar minha casa" (T-024, item 49).
   Sem foto de capa, o degradê da casa é a capa (como a faixa de cor do X). "Cor dos elementos" decide o tom do véu e
   do que fica escrito sobre a capa: claro (véu claro, texto escuro) ou escuro (véu escuro, texto claro). */

const TOM_SOBRE_A_CAPA: Record<Casa["elementos"], { veu: string; texto: string }> = {
  claro: { veu: "linear-gradient(to top, rgb(255 253 249 / 0.55), rgb(255 253 249 / 0) 62%)", texto: "text-[#2b2233]" },
  escuro: { veu: "linear-gradient(to top, rgb(10 9 14 / 0.6), rgb(10 9 14 / 0) 62%)", texto: "text-[#f6f2ea]" },
};

export function CapaDaCasa({
  img,
  fundo,
  elementos,
  className,
  enquadrando = false,
  posicao,
  aoMover,
  rotulada = true,
  children,
}: {
  img: ImagemDoForum | null;
  fundo: Casa["fundo"];
  elementos: Casa["elementos"];
  className?: string;
  enquadrando?: boolean;
  posicao: number;
  aoMover?: (y: number) => void;
  /** mostra a descrição da imagem de exemplo */
  rotulada?: boolean;
  children?: React.ReactNode;
}) {
  const arrastando = useRef(false);
  const tom = TOM_SOBRE_A_CAPA[elementos];
  return (
    <figure
      tabIndex={enquadrando ? 0 : undefined}
      aria-label={enquadrando ? "Arraste ou use as setas para enquadrar" : undefined}
      onKeyDown={(e) => {
        if (!enquadrando || !aoMover) return;
        if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
        e.preventDefault();
        aoMover(e.key === "ArrowUp" ? Math.max(0, posicao - 5) : Math.min(100, posicao + 5));
      }}
      onPointerDown={(e) => {
        if (!enquadrando) return;
        arrastando.current = true;
        (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
      }}
      onPointerUp={() => (arrastando.current = false)}
      onPointerCancel={() => (arrastando.current = false)}
      onPointerMove={(e) => {
        if (enquadrando && arrastando.current && aoMover) aoMover(Math.max(0, Math.min(100, posicao - e.movementY / 2)));
      }}
      className={cn(
        "relative m-0 overflow-hidden",
        enquadrando && "cursor-grab touch-none outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing",
        className,
      )}
    >
      {!img?.src && (
        /* o degradê numa camada 2,2× mais alta, que o enquadramento desliza (sem misturar background com background-size) */
        <span aria-hidden className="pointer-events-none absolute inset-x-0 h-[220%]" style={{ background: degrade(fundo), top: `${-posicao * 1.2}%` }} />
      )}
      {img?.src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={img.src} alt={img.alt} draggable={false} className="absolute inset-0 size-full object-cover select-none" style={{ objectPosition: `50% ${posicao}%` }} />
      )}
      <span aria-hidden className="pointer-events-none absolute inset-0" style={{ background: tom.veu }} />
      {img && !img.src && rotulada && (
        <span className={cn("pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1.5 p-6 text-center opacity-80", tom.texto)}>
          <ImageIcon size={20} strokeWidth={1.5} aria-hidden />
          {img.alt && <figcaption className="max-w-[40ch] text-[12.5px] leading-snug">{img.alt}</figcaption>}
          <span className="text-[11px] opacity-75">imagem de exemplo</span>
        </span>
      )}
      {enquadrando && (
        <span className="pointer-events-none absolute inset-x-0 bottom-3 mx-auto w-fit rounded-full bg-black/55 px-3 py-1.5 text-[12.5px] text-white backdrop-blur">
          Arraste ou use as setas para enquadrar
        </span>
      )}
      {children}
    </figure>
  );
}

/** A foto da pessoa (a que ela escolheu em "Alterar foto") ou as iniciais. */
export function FotoDaPessoa({ id, foto, tamanho, className }: { id: string; foto?: string | null; tamanho: number; className?: string }) {
  if (foto)
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={foto} alt="" width={tamanho} height={tamanho} className={cn("shrink-0 rounded-full object-cover", className)} style={{ width: tamanho, height: tamanho }} />
    );
  return <Avatar id={id} tamanho={tamanho} className={cn("rounded-full", className)} />;
}

/** O degradê da casa como aura atrás do cabeçalho do perfil, esfumado na página (sem moldura). */
export function AuraDaCasa({ fundo, className }: { fundo: Casa["fundo"]; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("pointer-events-none absolute -z-10 opacity-[0.22] blur-3xl dark:opacity-30", className)}
      style={{
        background: degrade(fundo),
        maskImage: "radial-gradient(60% 60% at 50% 40%, #000 0%, transparent 100%)",
        WebkitMaskImage: "radial-gradient(60% 60% at 50% 40%, #000 0%, transparent 100%)",
      }}
    />
  );
}
