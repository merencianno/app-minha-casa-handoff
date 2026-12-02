"use client";

import { useEffect, useState } from "react";
import { Bold, Italic, List, Plus, Redo2, Underline, Undo2, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";

/* O editor no celular com toque (T-040, ideias A1-a, A2-a, A4-a; §301: acrescentar sem mudar o fluxo).
   No computador nada daqui aparece: a barra de composição, o rail e os painéis seguem como estão. Abaixo de 768 px
   com toque, a composição desce para uma barra presa ao teclado (visualViewport), o rail e o resto da composição
   moram no sheet "Aa", e o "+" abre o sheet de inserções. As ações são as mesmas do computador, na mesma ordem. */

export const ALTURA_BARRA_TOQUE = 52;

/** Celular com toque: a faixa em que o editor usa as superfícies de toque. Tablet (≥ 768) e computador estreito com
    mouse ficam com o desenho do computador. */
export function useCelularComToque() {
  const [toque, setToque] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(max-width: 47.99rem) and (pointer: coarse)");
    const ver = () => setToque(m.matches);
    ver();
    m.addEventListener("change", ver);
    return () => m.removeEventListener("change", ver);
  }, []);
  return toque;
}

/** Segue o teclado: escreve em `el` a variável --vv-fundo (quanto do pé da janela o teclado cobre, em px) e o atributo
    data-teclado. É o visualViewport quem anima; a barra só acompanha (E5-a). Com interactive-widget=resizes-content
    (Chrome Android) a janela encolhe e a variável fica em 0. */
export function seguirTeclado(el: HTMLElement, aoMudar?: () => void) {
  const v = window.visualViewport;
  if (!v) return () => {};
  const ler = () => {
    const fundo = Math.max(0, Math.round(window.innerHeight - (v.offsetTop + v.height)));
    el.style.setProperty("--vv-fundo", `${fundo}px`);
    if (v.height < window.innerHeight - 150) el.dataset.teclado = "";
    else delete el.dataset.teclado;
    aoMudar?.();
  };
  ler();
  v.addEventListener("resize", ler);
  v.addEventListener("scroll", ler);
  window.addEventListener("resize", ler);
  return () => {
    v.removeEventListener("resize", ler);
    v.removeEventListener("scroll", ler);
    window.removeEventListener("resize", ler);
    el.style.removeProperty("--vv-fundo");
    delete el.dataset.teclado;
  };
}

/** O botão da barra do teclado e dos sheets: não rouba o foco do texto (o teclado ficaria fechando a cada toque). */
export function BotaoToque({
  rotulo,
  icone: Icone,
  on,
  disabled,
  onClick,
  className,
  children,
}: {
  rotulo: string;
  icone?: LucideIcon;
  on?: boolean;
  disabled?: boolean;
  onClick: () => void;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={rotulo}
      title={rotulo}
      aria-pressed={on}
      disabled={disabled}
      onPointerDown={(e) => e.preventDefault()}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn("botao-toque pressionar", on && "botao-toque-on", className)}
    >
      {Icone ? <Icone size={20} strokeWidth={1.75} aria-hidden /> : children}
    </button>
  );
}

/** A barra presa ao teclado (A1-a + A8): desfazer e refazer, "Aa" (abre o sheet de texto), negrito, itálico, sublinhado,
    lista e "+" (abre o sheet de inserções). 44 px de altura; em 320 px o refazer sai (continua em "Mais"). */
export function BarraToque({
  estado,
  acoes,
  escondida = false,
}: {
  estado: { b: boolean; i: boolean; u: boolean; ul: boolean; textoAberto: boolean; inserirAberto: boolean };
  /** com um sheet aberto a barra some: o sheet a substitui, e nada fica transparecendo por baixo do vidro */
  escondida?: boolean;
  acoes: {
    desfazer: () => void;
    refazer: () => void;
    texto: () => void;
    negrito: () => void;
    italico: () => void;
    sublinhado: () => void;
    lista: () => void;
    inserir: () => void;
  };
}) {
  return (
    <div role="toolbar" aria-label="Formatação" className="barra-toque nao-imprime" data-barra-toque data-escondida={escondida ? "" : undefined} aria-hidden={escondida || undefined}>
      <BotaoToque rotulo="Desfazer" icone={Undo2} onClick={acoes.desfazer} />
      {/* em 320 px o refazer sai da barra (fica em "Mais"): sete alvos de 44 cabem, oito não (charlie.css) */}
      <span className="contents" data-refazer>
        <BotaoToque rotulo="Refazer" icone={Redo2} onClick={acoes.refazer} />
      </span>
      <span className="barra-toque-fio" aria-hidden />
      <BotaoToque rotulo="Estilo do texto" on={estado.textoAberto} onClick={acoes.texto} className="font-display text-[17px] font-semibold tracking-tight">
        Aa
      </BotaoToque>
      <BotaoToque rotulo="Negrito" icone={Bold} on={estado.b} onClick={acoes.negrito} />
      <BotaoToque rotulo="Itálico" icone={Italic} on={estado.i} onClick={acoes.italico} />
      <BotaoToque rotulo="Sublinhado" icone={Underline} on={estado.u} onClick={acoes.sublinhado} />
      <BotaoToque rotulo="Lista com marcadores" icone={List} on={estado.ul} onClick={acoes.lista} />
      <span className="barra-toque-fio" aria-hidden />
      <BotaoToque rotulo="Inserir bloco" icone={Plus} on={estado.inserirAberto} onClick={acoes.inserir} />
    </div>
  );
}

/** O sheet de vidro que sobe do pé (A2-a, A4-a; E2-a): não modal, para o texto continuar com a seleção; fecha ao tocar
    fora ou numa ação. O teclado fecha quando ele abre (o Editor tira o foco) e volta quando uma ação devolve o cursor. */
export function SheetToque({
  aberto,
  aoFechar,
  titulo,
  children,
  className,
}: {
  aberto: boolean;
  aoFechar: () => void;
  titulo: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Sheet modal={false} open={aberto} onOpenChange={(a) => !a && aoFechar()}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        onOpenAutoFocus={(e) => e.preventDefault()}
        onCloseAutoFocus={(e) => e.preventDefault()}
        /* o Esc fecha só o sheet: sem o stopPropagation, o Esc do editor (window) rodava em seguida já sem sheet e
           saía para a Biblioteca */
        onEscapeKeyDown={(e) => {
          e.stopPropagation();
          aoFechar();
        }}
        className={cn(
          "sheet-toque vidro-casa-espesso nao-imprime max-h-[72dvh] gap-0 overflow-y-auto overscroll-contain rounded-t-painel-lg border-0 px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] md:hidden",
          className,
        )}
      >
        <div className="mx-auto mb-3 h-1 w-9 shrink-0 rounded-full bg-linha-sutil" aria-hidden />
        <SheetTitle className="sr-only">{titulo}</SheetTitle>
        <SheetDescription className="sr-only">Ações do editor</SheetDescription>
        {children}
      </SheetContent>
    </Sheet>
  );
}

/** Um grupo do sheet: rótulo pequeno e os botões em fileira, quebrando quando não cabem. */
export function GrupoToque({ rotulo, children, className }: { rotulo: string; children: React.ReactNode; className?: string }) {
  return (
    <div role="group" aria-label={rotulo} className={cn("flex flex-col gap-1.5", className)}>
      <p className="t-rotulo px-1">{rotulo}</p>
      <div className="flex flex-wrap gap-1">{children}</div>
    </div>
  );
}

/** Botão do sheet com ícone e nome visível (sem tooltip no toque). */
export function BotaoSheet({
  rotulo,
  icone,
  on,
  disabled,
  onClick,
  children,
  className,
}: {
  rotulo: string;
  icone?: React.ReactNode;
  on?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "pressionar flex min-h-14 min-w-[4.25rem] flex-1 flex-col items-center justify-center gap-1 rounded-controle bg-controle-sec px-1 py-1.5 text-center text-[12px] leading-[1.15] tracking-[-0.01em] text-ink-body transition-colors disabled:opacity-40",
        on ? "bg-item-ativo text-foreground" : "hover:bg-item-hover",
        className,
      )}
    >
      <span className="flex h-5 items-center justify-center" aria-hidden>
        {icone ?? children}
      </span>
      <span className="max-w-full [text-wrap:balance]">{rotulo}</span>
    </button>
  );
}

/** Linha de lista do sheet (o molde do cartão de opções do Figma): ícone à esquerda, nome, 52 px. */
export function LinhaSheet({ rotulo, descricao, icone, onClick }: { rotulo: string; descricao?: string; icone: React.ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="pressionar flex h-13 w-full items-center gap-3 rounded-controle px-2.5 text-left transition-colors hover:bg-item-hover">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-controle bg-controle-sec text-foreground" aria-hidden>
        {icone}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[14.5px] text-foreground">{rotulo}</span>
        {descricao && <span className="truncate text-[12px] text-muted-foreground">{descricao}</span>}
      </span>
    </button>
  );
}
