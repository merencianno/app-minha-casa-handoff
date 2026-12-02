"use client";

import { useEffect, useRef, useState } from "react";
import { BookmarkCheck, BookmarkPlus, Check, Keyboard, Pause, Play, RotateCcw, RotateCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { PASSO_SALTO_S, relogio, tempoPorExtenso, velocidadeCurta, velocidadeFalada } from "../../../_player/regras";

/* O transporte da tela de áudio (T-025, #24, tarefa 14), no desenho do original (TransportePlayer.jsx e PlayerAudio.jsx;
   tokens.css `.aud*`): a trilha com os dois relógios; a fileira Favoritar · −15 · play · +15 · Concluir (Favoritar na
   ponta esquerda e Concluir por último, pedido do Hericlis, #172); e a velocidade numa fileira menor, com os atalhos ao
   lado no desktop. Medidas do original: trilha de 6 px, laterais de 48, saltos de 56, play de 76 cheio com ícone de 34.
   Nossos ícones (lucide), cores e fonte; o "Favoritar" é o Salvar da casa (pedido 132). */

const PASSO_TRILHA_S = 5;
const PASSO_PAGINA_S = 60;
const ALVOS_SEM_ATALHO =
  'input, textarea, select, button, a, [contenteditable]:not([contenteditable="false"]), [role="slider"], [role="textbox"], [role="dialog"], [role="radiogroup"], [role="menu"], [role="listbox"]';

export const limitar = (s: number, d: number) => Math.max(0, d > 0 ? Math.min(Number(s) || 0, d) : Number(s) || 0);

/** Os nomes que mudam quando a tela abre uma aula (#215). */
export function rotulosDoObjeto(aula: boolean) {
  return {
    trilha: aula ? "Posição na aula" : "Posição no episódio",
    favoritar: aula ? "Salvar aula" : "Salvar episódio",
    concluir: aula ? "Marcar como concluída" : "Marcar como concluído",
  };
}

/** A trilha: um role="slider" de verdade (setas 5 s, Page Up/Down 60 s, Home/End); arrastar só busca ao soltar. */
export function Trilha({ posicao, duracao, desligada = false, aoIrPara, rotulo }: { posicao: number; duracao: number; desligada?: boolean; aoIrPara: (s: number) => void; rotulo: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [arrasto, setArrasto] = useState<number | null>(null);
  const mostrada = arrasto ?? posicao;
  const pct = duracao > 0 ? Math.min(100, (mostrada / duracao) * 100) : 0;
  const ir = (s: number) => aoIrPara(limitar(s, duracao));
  const doPonteiro = (e: React.PointerEvent) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r || !(r.width > 0)) return null;
    return limitar(((e.clientX - r.left) / r.width) * duracao, duracao);
  };
  return (
    <div className="grid gap-1.5">
      <div
        ref={ref}
        role="slider"
        tabIndex={desligada ? -1 : 0}
        aria-label={rotulo}
        aria-valuemin={0}
        aria-valuemax={Math.floor(duracao)}
        aria-valuenow={Math.floor(mostrada)}
        aria-valuetext={`${tempoPorExtenso(mostrada)} de ${tempoPorExtenso(duracao)}`}
        aria-disabled={desligada || undefined}
        className={cn("aud-trilha group/trilha", arrasto != null && "is-arrastando")}
        style={{ "--aud-pct": `${pct}%` } as React.CSSProperties}
        onKeyDown={(e) => {
          if (desligada) return;
          const passo = ({ ArrowRight: PASSO_TRILHA_S, ArrowUp: PASSO_TRILHA_S, ArrowLeft: -PASSO_TRILHA_S, ArrowDown: -PASSO_TRILHA_S, PageUp: PASSO_PAGINA_S, PageDown: -PASSO_PAGINA_S } as Record<string, number>)[e.key];
          if (passo) {
            e.preventDefault();
            ir(posicao + passo);
          } else if (e.key === "Home") {
            e.preventDefault();
            ir(0);
          } else if (e.key === "End") {
            e.preventDefault();
            ir(Math.max(0, duracao - 1));
          }
        }}
        onPointerDown={(e) => {
          if (desligada || e.button !== 0) return;
          const p = doPonteiro(e);
          if (p == null) return;
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            /* sem captura, o arrasto termina ao sair */
          }
          setArrasto(p);
        }}
        onPointerMove={(e) => {
          if (arrasto == null) return;
          const p = doPonteiro(e);
          if (p != null) setArrasto(p);
        }}
        onPointerUp={(e) => {
          if (arrasto == null) return;
          const p = doPonteiro(e) ?? arrasto;
          setArrasto(null);
          ir(p);
        }}
        onPointerCancel={() => setArrasto(null)}
      >
        <i className="aud-trilha-feito" aria-hidden />
        <b className="aud-trilha-bola" aria-hidden />
      </div>
      <div className="num flex justify-between text-[12px] leading-4 font-medium text-muted-foreground tabular-nums">
        <span>{relogio(mostrada)}</span>
        <span>−{relogio(Math.max(0, Math.floor(duracao) - Math.floor(mostrada)))}</span>
      </div>
    </div>
  );
}

function Salto({ delta, onClick, desligado }: { delta: number; onClick: () => void; desligado?: boolean }) {
  const Icone = delta < 0 ? RotateCcw : RotateCw;
  return (
    <button type="button" className="aud-botao aud-botao--salto" onClick={onClick} disabled={desligado} aria-label={delta < 0 ? "Voltar 15 segundos" : "Avançar 15 segundos"}>
      <Icone size={34} strokeWidth={1.5} aria-hidden />
      <b aria-hidden>15</b>
    </button>
  );
}

/** A fileira do play: Favoritar · −15 · play/pausa · +15 · Concluir. */
export function Fileira({
  salvo,
  aoSalvar,
  concluido,
  aoConcluir,
  tocando,
  desligado,
  rotuloPrincipal,
  aoAlternar,
  aoSaltar,
  rotulos,
}: {
  salvo: boolean;
  aoSalvar: () => void;
  concluido: boolean;
  aoConcluir: () => void;
  tocando: boolean;
  desligado?: boolean;
  rotuloPrincipal?: string;
  aoAlternar: () => void;
  aoSaltar: (d: number) => void;
  rotulos: ReturnType<typeof rotulosDoObjeto>;
}) {
  return (
    <div className="flex items-center justify-between px-1">
      <button type="button" className="aud-botao aud-botao--lado" onClick={aoSalvar} aria-pressed={salvo} aria-label={rotulos.favoritar} title={salvo ? "Salvo" : "Salvar"}>
        {salvo ? <BookmarkCheck size={24} strokeWidth={1.75} className="text-destaque" aria-hidden /> : <BookmarkPlus size={24} strokeWidth={1.75} aria-hidden />}
      </button>
      <Salto delta={-PASSO_SALTO_S} onClick={() => aoSaltar(-PASSO_SALTO_S)} desligado={desligado} />
      <button type="button" className="aud-botao aud-botao--principal" onClick={aoAlternar} disabled={desligado} aria-label={rotuloPrincipal ?? (tocando ? "Pausar" : "Tocar")}>
        {tocando ? <Pause size={34} fill="currentColor" strokeWidth={0} aria-hidden /> : <Play size={34} fill="currentColor" strokeWidth={0} className="translate-x-[2px]" aria-hidden />}
      </button>
      <Salto delta={PASSO_SALTO_S} onClick={() => aoSaltar(PASSO_SALTO_S)} desligado={desligado} />
      <button type="button" className="aud-botao aud-botao--lado" onClick={aoConcluir} aria-pressed={concluido} aria-label={rotulos.concluir} title={concluido ? "Concluído" : "Concluir"}>
        <span className={cn("grid size-[26px] place-items-center rounded-full border-[1.75px] border-current transition-colors", concluido && "border-primary bg-primary text-primary-foreground")}>
          <Check size={concluido ? 15 : 14} strokeWidth={concluido ? 3 : 2} aria-hidden />
        </span>
      </button>
    </div>
  );
}

/** A velocidade (ciclo 1 → 1,25 → 1,5 → 2 → 0,75) e, no desktop, os atalhos do teclado. */
export function Utilidades({ velocidade, aoTrocar }: { velocidade: number | null; aoTrocar?: () => void }) {
  return (
    <div className="flex items-center justify-between px-2">
      {velocidade != null && aoTrocar ? (
        <button
          type="button"
          onClick={aoTrocar}
          aria-label={`Velocidade: ${velocidadeFalada(velocidade)}`}
          className="num h-[34px] min-w-[52px] rounded-full bg-controle-sec px-2.5 text-[14px] font-semibold text-foreground tabular-nums transition-colors hover:bg-controle-sec-hover"
        >
          {velocidadeCurta(velocidade)}
        </button>
      ) : (
        <span />
      )}
      <span className="hidden items-center gap-1.5 text-[12px] text-muted-foreground min-[901px]:inline-flex">
        <Keyboard size={16} strokeWidth={1.75} aria-hidden />
        Espaço toca e pausa · ← → 15 s
      </span>
    </div>
  );
}

/** Espaço toca e pausa; ← e → saltam 15 s, fora de campos, botões, links, da trilha e de diálogos. */
export function useAtalhos({ alternar, saltar, desligado }: { alternar: () => void; saltar: (d: number) => void; desligado?: boolean }) {
  const ref = useRef({ alternar, saltar, desligado });
  useEffect(() => {
    ref.current = { alternar, saltar, desligado };
  });
  useEffect(() => {
    const teclar = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      const espaco = e.key === " " || e.key === "Spacebar";
      if (!espaco && e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      const alvo = e.target as Element | null;
      if (alvo?.closest?.(ALVOS_SEM_ATALHO)) return;
      const a = ref.current;
      if (a.desligado) return;
      e.preventDefault();
      if (espaco) {
        if (!e.repeat) a.alternar();
      } else a.saltar(e.key === "ArrowLeft" ? -PASSO_SALTO_S : PASSO_SALTO_S);
    };
    document.addEventListener("keydown", teclar);
    return () => document.removeEventListener("keydown", teclar);
  }, []);
}
