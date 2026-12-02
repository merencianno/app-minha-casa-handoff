"use client";

import { useState } from "react";
import Link from "next/link";
import { Maximize2, MessageCircle, Minus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { IconeVivo } from "@/components/casa";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { autor } from "./formato";
import { useForum } from "./estado";
import { Avatar } from "./Pessoa";
import { JanelaConversa, ListaConversas, naoLida, rotaMensagens } from "./Mensagens";

/* Painel flutuante de mensagens (tela 18). Fechado: o atalho no canto (ícone, "Mensagens", contador e
   três rostos), que se pode dispensar até chegar mensagem nova. Aberto (≥ 768): janela de vidro com a
   lista; uma conversa abre dentro dela e pode ser minimizada (fica só o cabeçalho) ou fechada.
   No celular a janela vira a tela cheia de Mensagens; o atalho é um botão redondo acima do
   "Escrever na praça", sem cobrir a barra de baixo. */

const btnIcone =
  "alvo inline-flex size-8 shrink-0 items-center justify-center rounded-full text-ink-body transition-colors hover:bg-item-hover hover:text-foreground";

function Contador({ n, className }: { n: number; className?: string }) {
  if (!n) return null;
  return (
    <span
      className={cn(
        "num inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary px-1 text-[11px] leading-none font-semibold text-primary-foreground",
        className,
      )}
    >
      {n}
      <span className="sr-only"> novas</span>
    </span>
  );
}

function Dispensar({ className }: { className?: string }) {
  const f = useForum();
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={() => f.setPainel("dispensado")}
          aria-label="Dispensar o atalho de mensagens"
          className={cn(
            "alvo-grande inline-flex size-6 items-center justify-center rounded-full bg-card text-muted-foreground shadow-suave ring-1 ring-linha-sutil transition-[opacity,color] hover:text-foreground",
            className,
          )}
        >
          <X size={12} aria-hidden />
        </button>
      </TooltipTrigger>
      <TooltipContent side="top">Dispensar. Volta quando chegar mensagem nova.</TooltipContent>
    </Tooltip>
  );
}

export function PainelMensagens({ escondido }: { escondido?: boolean }) {
  const f = useForum();
  const [aberta, setAberta] = useState<string | null>(null);
  const [minimizada, setMinimizada] = useState(false);
  const autorizados = f.conversas.filter((c) => !c.pendente);
  const n = f.naoLidasMensagens;
  const rostos = autorizados.slice(0, 3);
  const conversa = aberta ? f.conversas.find((c) => c.id === aberta) : undefined;

  if (escondido || f.compositor || f.painel === "dispensado") return null;

  if (f.painel === "aberto")
    return (
      <section
        aria-label="Mensagens"
        className={cn(
          "vidro-casa-espesso entra fixed right-6 bottom-6 z-30 hidden w-[360px] flex-col overflow-hidden rounded-painel-lg md:flex",
          conversa && minimizada ? "h-auto" : "h-[min(560px,calc((var(--dvh-escala)*100)-var(--topo-h)-48px))]",
        )}
      >
        {conversa ? (
          minimizada ? (
            <button type="button" onClick={() => setMinimizada(false)} className="flex items-center gap-3 px-3 py-2.5 text-left hover:bg-item-hover">
              <Avatar id={conversa.outroId} tamanho={32} presenca />
              <span className="flex-1 truncate text-[14px] font-medium">{autor(conversa.outroId).nome}</span>
              {naoLida(conversa) && <Contador n={1} />}
            </button>
          ) : (
            <JanelaConversa
              key={conversa.id}
              conversa={conversa}
              compacta
              cabecalho={{
                depois: (
                  <span className="flex items-center gap-0.5">
                    <button type="button" onClick={() => setMinimizada(true)} aria-label="Minimizar a conversa" title="Minimizar a conversa" className={btnIcone}>
                      <Minus size={16} aria-hidden />
                    </button>
                    <button type="button" onClick={() => setAberta(null)} aria-label="Fechar a conversa" title="Fechar a conversa" className={btnIcone}>
                      <X size={16} aria-hidden />
                    </button>
                  </span>
                ),
              }}
            />
          )
        ) : (
          <>
            <header className="flex shrink-0 items-center gap-2 border-b border-linha-sutil py-2.5 pr-2.5 pl-4">
              <h2 className="text-[15px] font-semibold">Mensagens</h2>
              <Contador n={n} />
              <span className="ml-auto flex items-center gap-0.5">
                <Link
                  href={rotaMensagens()}
                  onClick={() => f.setPainel("fechado")}
                  aria-label="Abrir as mensagens em tela cheia"
                  title="Abrir as mensagens em tela cheia"
                  className={btnIcone}
                >
                  <Maximize2 size={16} aria-hidden />
                </Link>
                <button type="button" onClick={() => f.setPainel("fechado")} aria-label="Minimizar as mensagens" title="Minimizar as mensagens" className={btnIcone}>
                  <Minus size={16} aria-hidden />
                </button>
              </span>
            </header>
            <div className="min-h-0 flex-1 overflow-y-auto p-1.5">
              {autorizados.length ? (
                <ListaConversas
                  conversas={autorizados}
                  compacta
                  aoAbrir={(id) => {
                    setAberta(id);
                    setMinimizada(false);
                  }}
                />
              ) : (
                <p className="px-4 py-12 text-center t-legenda">Nenhuma conversa ainda. Toque no nome de alguém que está online para puxar assunto.</p>
              )}
            </div>
          </>
        )}
      </section>
    );

  return (
    <>
      {/* ≥ 768: cápsula no canto */}
      <div className="group fixed right-6 bottom-6 z-30 hidden md:block">
        <button
          type="button"
          onClick={() => f.setPainel("aberto")}
          className="vidro-casa pressionar flex h-14 items-center gap-3 rounded-full pr-3 pl-4 transition-shadow hover:shadow-[var(--glass-sombra-espessa)]"
        >
          <span className="relative">
            <IconeVivo icone={MessageCircle} tamanho={20} anim="balancar" />
            <Contador n={n} className="absolute -top-2 -right-2.5" />
          </span>
          <span className="text-[15px] font-semibold">Mensagens</span>
          <span className="ml-2 flex -space-x-2" aria-hidden>
            {rostos.map((c) => (
              <Avatar key={c.id} id={c.outroId} tamanho={28} className="rounded-full ring-2 ring-card" />
            ))}
          </span>
        </button>
        <Dispensar className="absolute -top-2 -left-2 opacity-0 group-focus-within:opacity-100 group-hover:opacity-100" />
      </div>

      {/* celular: botão redondo acima do "Escrever na praça" */}
      <div className="fixed right-5 bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+64px+12px+56px+12px)] z-30 md:hidden">
        <Link
          href={rotaMensagens()}
          aria-label="Mensagens"
          className="vidro-casa pressionar inline-flex size-12 items-center justify-center rounded-full text-foreground"
        >
          <MessageCircle size={20} strokeWidth={1.75} aria-hidden />
        </Link>
        <Contador n={n} className="pointer-events-none absolute -top-1 -right-1" />
        <Dispensar className="absolute -bottom-1 -left-2 size-5" />
      </div>
    </>
  );
}
