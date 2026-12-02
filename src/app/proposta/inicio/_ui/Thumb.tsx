"use client";

/* eslint-disable @next/next/no-img-element */
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Headphones, Play, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";
import { useMovimentoReduzido } from "./movimento";
import { CapaArte } from "./CapaArte";
import type { ArteDaCapa } from "../_dados/catalogo";

/* A thumb da casa: capa sem moldura e sem véu, raio 12, anel interno; meta numa linha ABAIXO.
   Hover (ou foco) que reproduz sozinho: depois de 350 ms a prévia muda entra em fade com a barra de
   tempo; saiu, para e volta ao começo. Sem hover no toque; desligado com movimento reduzido.
   Progresso = barra de 3 px colada ao pé. Selo ÁUDIO no canto; duração no canto oposto.
   Na home (Figma, §J68 itens 15 e 17), `veu`: no hover a capa dá lugar à prévia (ou, sem prévia, cresce um pouco),
   com o degradê escuro da esquerda e o título em texto à esquerda, como na hero; e `formato` põe o selo do que não é
   aula em vídeo (áudio, stories, transmissão gravada, ao vivo), na mesma linguagem em toda a home. */

export type Formato = "audio" | "stories" | "gravada" | "aovivo";
const SELO: Record<Formato, string> = { audio: "ÁUDIO", stories: "STORIES", gravada: "TRANSMISSÃO GRAVADA", aovivo: "AO VIVO" };

/** O selo de formato no canto da capa: pílula escura desfocada, versalete pequeno. */
export function SeloFormato({ formato, className }: { formato: Formato; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-[22px] items-center gap-1.5 rounded-full bg-black/55 pr-2 pl-[7px] text-[10.5px] leading-none font-semibold tracking-[0.08em] whitespace-nowrap text-white/92 backdrop-blur-md",
        className,
      )}
    >
      {formato === "audio" && <Headphones size={11} strokeWidth={2.25} aria-hidden className="text-[rgb(var(--ini-realce))]" />}
      {formato === "stories" && <span aria-hidden className="size-[9px] rounded-full shadow-[inset_0_0_0_1.5px_var(--destaque)]" />}
      {(formato === "gravada" || formato === "aovivo") && (
        <span
          aria-hidden
          className={cn("size-1.5 rounded-full bg-[#f0443a] shadow-[0_0_6px_rgb(240_68_58/0.8)]", formato === "aovivo" && "animate-pulse motion-reduce:animate-none")}
        />
      )}
      {SELO[formato]}
    </span>
  );
}

export function Thumb({
  href,
  src,
  titulo,
  meta,
  previa,
  ar = "16 / 9",
  progresso,
  audio,
  duracao,
  cobre,
  rotulo,
  className,
  style,
  tamanho = "md",
  veu,
  sobre,
  nome,
  formato,
  arte,
}: {
  href: string;
  src: string;
  titulo?: string;
  meta?: string | null;
  previa?: string | null;
  ar?: "16 / 9" | "9 / 16" | "4 / 5";
  progresso?: number;
  audio?: boolean;
  duracao?: string;
  /** capa recortada de print: o selo de duração cresce para cobrir o que veio cozido */
  cobre?: boolean;
  /** rótulo pequeno sobre a imagem (ex.: "exemplo") */
  rotulo?: string;
  className?: string;
  style?: React.CSSProperties;
  tamanho?: "md" | "sm";
  /** hover da home: degradê da esquerda com o título em texto (e a prévia, se houver) */
  veu?: boolean;
  /** sobretítulo dourado do véu (o quadro e o número) */
  sobre?: string | null;
  /** o título no véu (sem o quadro); padrão: `titulo` */
  nome?: string;
  /** selo do formato que não é aula em vídeo; `audio` segue valendo como atalho */
  formato?: Formato | null;
  /** arte sem texto com o título em CSS (§140, arteDa no catálogo); sem ela, a capa `src` (com o título gravado) */
  arte?: ArteDaCapa | null;
}) {
  const selo: Formato | null = formato ?? (audio ? "audio" : null);
  const reduzido = useMovimentoReduzido();
  const video = useRef<HTMLVideoElement>(null);
  const barra = useRef<HTMLSpanElement>(null);
  const timer = useRef<number | null>(null);
  const raf = useRef<number | null>(null);
  const [tocando, setTocando] = useState(false);

  const parar = useCallback(() => {
    if (timer.current) window.clearTimeout(timer.current);
    if (raf.current) cancelAnimationFrame(raf.current);
    timer.current = raf.current = null;
    setTocando(false);
    const v = video.current;
    if (v) {
      v.pause();
      v.currentTime = 0;
    }
    if (barra.current) barra.current.style.transform = "scaleX(0)";
  }, []);

  const comecar = useCallback(
    (e?: React.PointerEvent) => {
      if (reduzido || !previa) return;
      if (e && e.pointerType !== "mouse") return;
      if (timer.current) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        const v = video.current;
        if (!v) return;
        v.play().then(
          () => {
            setTocando(true);
            const passo = () => {
              if (barra.current && v.duration) barra.current.style.transform = `scaleX(${v.currentTime / v.duration})`;
              raf.current = requestAnimationFrame(passo);
            };
            raf.current = requestAnimationFrame(passo);
          },
          () => setTocando(false),
        );
      }, 350);
    },
    [reduzido, previa],
  );

  useEffect(() => parar, [parar]);

  return (
    <Link
      href={href}
      className={cn("group/thumb flex min-w-0 flex-col gap-2.5 outline-none", className)}
      style={style}
      onPointerEnter={comecar}
      onPointerLeave={parar}
      onFocus={() => comecar()}
      onBlur={parar}
    >
      <span
        className={cn(
          "relative block overflow-hidden rounded-[12px] bg-card shadow-[inset_0_0_0_1px_rgb(255_255_255/0.06)] transition-[transform,box-shadow] duration-200 ease-(--ease-out)",
          "group-hover/thumb:-translate-y-0.5 group-hover/thumb:shadow-[0_12px_32px_-12px_rgb(0_0_0/0.6),inset_0_0_0_1px_rgb(255_255_255/0.16)]",
          "group-focus-visible/thumb:outline-2 group-focus-visible/thumb:outline-offset-2 group-focus-visible/thumb:outline-ring",
          veu && "th-com-veu",
        )}
        style={{ aspectRatio: ar }}
      >
        {arte ? (
          <CapaArte arte={arte.src} titulo={arte.titulo} sobre={arte.sobre} imgClassName={cn(veu && "th-capa")} />
        ) : (
          <img src={src} alt="" loading="lazy" decoding="async" className={cn("absolute inset-0 size-full object-cover", veu && "th-capa")} />
        )}
        {previa && (
          <video
            ref={video}
            src={previa}
            muted
            playsInline
            loop
            preload="none"
            aria-hidden
            className={cn("absolute inset-0 size-full object-cover opacity-0 transition-opacity duration-300 ease-(--ease-out)", tocando && "opacity-100")}
          />
        )}
        {veu && (
          <span aria-hidden className="th-veu" data-forte={previa ? undefined : ""}>
            <span className="th-veu-texto">
              {sobre && <span className="th-veu-sobre">{sobre}</span>}
              <span className={cn("th-veu-titulo", tamanho === "sm" && "text-[15px]")}>{nome ?? titulo}</span>
            </span>
          </span>
        )}
        {selo && <SeloFormato formato={selo} className="absolute top-2 left-2" />}
        {duracao && (
          <span
            className={cn(
              "num absolute right-2 bottom-2 inline-flex items-center rounded-md bg-black/72 font-medium text-white",
              cobre ? "h-7 px-2.5 text-[13px]" : "h-5 px-1.5 text-[11.5px]",
            )}
          >
            {duracao}
          </span>
        )}
        {rotulo && (
          <span className="absolute top-2 right-2 rounded-full bg-black/60 px-2 py-0.5 text-[10.5px] text-white/85 backdrop-blur-md">{rotulo}</span>
        )}
        {previa && !rotulo && (
          <span
            aria-hidden
            className={cn(
              "absolute top-2 right-2 grid size-6 place-items-center rounded-full bg-black/55 text-white opacity-0 transition-opacity",
              tocando && "opacity-100",
            )}
          >
            <VolumeX size={12} strokeWidth={2} />
          </span>
        )}
        {!previa && !selo && !veu && (
          <span
            aria-hidden
            className="absolute inset-0 grid place-items-center opacity-0 transition-opacity duration-200 group-hover/thumb:opacity-100"
          >
            <span className="grid size-11 place-items-center rounded-full bg-white/14 text-white shadow-[inset_0_0_0_1px_rgb(255_255_255/0.35)] backdrop-blur-md">
              <Play size={18} fill="currentColor" strokeWidth={0} className="translate-x-px" />
            </span>
          </span>
        )}
        {progresso !== undefined && progresso > 0 && (
          <span className="absolute inset-x-0 bottom-0 h-[3px] bg-white/18" aria-hidden>
            <span className={cn("block h-full", "bg-primary")} style={{ width: `${Math.max(3, progresso * 100)}%` }} />
          </span>
        )}
        {previa && (
          <span className={cn("absolute inset-x-0 bottom-0 h-[3px] bg-white/18 opacity-0 transition-opacity", tocando && "opacity-100")} aria-hidden>
            {/* a escala vem só do transform, que o JS atualiza; a classe scale-x-0 do Tailwind 4 usava a propriedade
                `scale`, que multiplicava o transform por 0 e a barra nunca aparecia (T-024) */}
            <span ref={barra} className="block h-full origin-left bg-white" style={{ transform: "scaleX(0)" }} />
          </span>
        )}
      </span>
      {(titulo || meta) && (
        <span className="flex min-w-0 flex-col gap-0.5 pr-2">
          {titulo && <span className={cn("t-card line-clamp-2 text-foreground", tamanho === "sm" && "text-[14px]")}>{titulo}</span>}
          {meta && <span className="t-legenda num">{meta}</span>}
        </span>
      )}
    </Link>
  );
}
