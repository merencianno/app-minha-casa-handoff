"use client";

import { createContext, useContext, useId, type ReactNode, type RefObject } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, ChevronRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { IconeVivo, type AnimIcone } from "@/components/casa";

/* Peças das Configurações: a linha do X (ícone, título, legenda, seta) com hover na linha inteira, o
   interruptor, os segmentos, o campo e o cabeçalho do detalhe. */

/* ------------------------------------------------------------ navegação */

type Nav = { ir: (rota: string, alvo?: string) => void; titulo: RefObject<HTMLHeadingElement | null> };
export const NavCtx = createContext<Nav>({ ir: () => {}, titulo: { current: null } });
export const useNav = () => useContext(NavCtx);

/* ------------------------------------------------------------ cabeçalho */

/** `voltar`: rota de volta. "" = volta para a lista, e só no celular (no desktop a lista está ao lado). */
export function Cabecalho({ titulo, texto, voltar }: { titulo: string; texto?: ReactNode; voltar?: string }) {
  const { ir, titulo: ref } = useNav();
  return (
    <header className="flex flex-col gap-2 px-4 pt-1 pb-4 sm:px-6">
      <div className="flex min-h-10 items-center gap-2">
        {voltar !== undefined && (
          <button
            type="button"
            onClick={() => ir(voltar)}
            aria-label="Voltar"
            className={cn(
              "alvo -ml-2 inline-flex size-9 shrink-0 items-center justify-center rounded-full text-foreground transition-colors hover:bg-item-hover",
              voltar === "" && "lg:hidden",
            )}
          >
            <IconeVivo icone={ArrowLeft} tamanho={20} anim="voltar" />
          </button>
        )}
        <h2 ref={ref} id="cfg-titulo" tabIndex={-1} className="t-titulo outline-none text-balance">
          {titulo}
        </h2>
      </div>
      {texto && <p className="max-w-[60ch] t-legenda text-pretty">{texto}</p>}
    </header>
  );
}

/* ------------------------------------------------------------ linhas */

const linhaBase =
  "group relative flex w-full items-center gap-4 px-4 py-3.5 text-left transition-colors duration-(--dur-rapida) hover:bg-item-hover focus-visible:bg-item-hover focus-visible:outline-offset-[-2px] sm:px-6";

function MioloLinha({ icone, anim, titulo, texto, perigo, externo, valor }: LinhaProps & { externo?: boolean }) {
  return (
    <>
      {icone && (
        <IconeVivo
          icone={icone}
          tamanho={20}
          anim={anim}
          className={cn("text-muted-foreground transition-colors group-hover:text-foreground", perigo && "text-destructive group-hover:text-destructive")}
        />
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className={cn("t-card", perigo ? "text-destructive" : "text-foreground")}>{titulo}</span>
        {texto && <span className="t-legenda text-pretty">{texto}</span>}
      </span>
      {valor && <span className="num shrink-0 text-[13px] text-muted-foreground">{valor}</span>}
      {externo ? (
        <ArrowUpRight
          size={18}
          strokeWidth={1.75}
          aria-hidden
          className="shrink-0 text-muted-foreground transition-transform duration-(--dur-base) group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground"
        />
      ) : (
        !perigo && (
          <ChevronRight
            size={18}
            strokeWidth={1.75}
            aria-hidden
            className="shrink-0 text-muted-foreground transition-transform duration-(--dur-base) group-hover:translate-x-0.5 group-hover:text-foreground"
          />
        )
      )}
    </>
  );
}

type LinhaProps = { icone?: LucideIcon; anim?: AnimIcone; titulo: string; texto?: ReactNode; perigo?: boolean; valor?: string };

/** Linha que abre um detalhe dentro das Configurações. */
export function LinhaRota({ rota, id, ...p }: LinhaProps & { rota: string; id?: string }) {
  const { ir } = useNav();
  return (
    <button id={id} type="button" onClick={() => ir(rota)} className={linhaBase}>
      <MioloLinha {...p} />
    </button>
  );
}

/** Linha que faz uma ação (ex.: "Sair da conta"). */
export function LinhaAcao({ aoClicar, id, ...p }: LinhaProps & { aoClicar: () => void; id?: string }) {
  return (
    <button id={id} type="button" onClick={aoClicar} className={linhaBase}>
      <MioloLinha {...p} />
    </button>
  );
}

/** Linha que leva a outra tela do app (Link) ou sai do app (↗, nova aba). `href` "#" = slot sem endereço ainda. */
export function LinhaLink({ href, externo, ...p }: LinhaProps & { href: string; externo?: boolean }) {
  if (externo)
    return (
      <a
        href={href}
        target={href === "#" ? undefined : "_blank"}
        rel="noopener noreferrer"
        onClick={(e) => href === "#" && e.preventDefault()}
        className={linhaBase}
      >
        <MioloLinha {...p} externo />
        <span className="sr-only">(abre fora do app)</span>
      </a>
    );
  return (
    <Link href={href} className={linhaBase}>
      <MioloLinha {...p} />
    </Link>
  );
}

/** Linha só de leitura (ex.: "Versão"). */
export function LinhaInfo({ icone, titulo, valor }: { icone?: LucideIcon; titulo: string; valor: string }) {
  return (
    <div className="flex items-center gap-4 px-4 py-3.5 sm:px-6">
      {icone && <IconeVivo icone={icone} tamanho={20} className="text-muted-foreground" />}
      <span className="t-card flex-1">{titulo}</span>
      <span className="num text-[13px] text-muted-foreground">{valor}</span>
    </div>
  );
}

/* ------------------------------------------------------------ grupo */

export function Grupo({ titulo, texto, id, children }: { titulo?: string; texto?: ReactNode; id?: string; children: ReactNode }) {
  const hid = useId();
  return (
    <section id={id} aria-labelledby={titulo ? hid : undefined} className="flex scroll-mt-[calc(var(--topo-h)+var(--e-6))] flex-col py-2" tabIndex={id ? -1 : undefined}>
      {titulo && (
        <div className="flex flex-col gap-1 px-4 pt-3 pb-2 sm:px-6">
          <h3 id={hid} className="t-subtitulo">
            {titulo}
          </h3>
          {texto && <p className="t-legenda text-pretty">{texto}</p>}
        </div>
      )}
      {children}
    </section>
  );
}

export const Filete = () => <hr className="mx-4 my-2 border-0 border-t border-filete sm:mx-6" />;

/* ------------------------------------------------------------ interruptor */

export function Interruptor({
  ligado,
  aoMudar,
  rotulo,
  rotuladoPor,
  descritoPor,
}: {
  ligado: boolean;
  aoMudar: (v: boolean) => void;
  rotulo?: string;
  rotuladoPor?: string;
  descritoPor?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ligado}
      aria-label={rotulo}
      aria-labelledby={rotulo ? undefined : rotuladoPor}
      aria-describedby={descritoPor}
      onClick={(e) => {
        e.stopPropagation();
        aoMudar(!ligado);
      }}
      className={cn(
        "alvo relative inline-flex h-6 w-10 shrink-0 items-center rounded-full transition-colors duration-(--dur-base)",
        ligado ? "bg-primary" : "bg-foreground/18",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "size-5 rounded-full bg-white shadow-[0_1px_2px_rgb(0_0_0/0.25)] transition-transform duration-(--dur-base) ease-(--ease-out)",
          ligado ? "translate-x-[18px]" : "translate-x-0.5",
        )}
      />
    </button>
  );
}

/** Linha com título, legenda e interruptor; a linha inteira liga e desliga. */
export function LinhaInterruptor({
  id,
  titulo,
  texto,
  ligado,
  aoMudar,
}: {
  id?: string;
  titulo: string;
  texto?: ReactNode;
  ligado: boolean;
  aoMudar: (v: boolean) => void;
}) {
  const t = useId();
  const d = useId();
  return (
    <div
      id={id}
      tabIndex={id ? -1 : undefined}
      onClick={() => aoMudar(!ligado)}
      className="flex scroll-mt-[calc(var(--topo-h)+var(--e-6))] cursor-pointer items-center gap-4 px-4 py-3.5 transition-colors duration-(--dur-rapida) outline-none hover:bg-item-hover sm:px-6"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span id={t} className="t-card">
          {titulo}
        </span>
        {texto && (
          <span id={d} className="t-legenda text-pretty">
            {texto}
          </span>
        )}
      </div>
      <Interruptor ligado={ligado} aoMudar={aoMudar} rotuladoPor={t} descritoPor={texto ? d : undefined} />
    </div>
  );
}

/* ------------------------------------------------------------ segmentos */

export function Segmentos<T extends string>({
  valor,
  opcoes,
  aoMudar,
  rotulo,
}: {
  valor: T;
  opcoes: [T, string][];
  aoMudar: (v: T) => void;
  rotulo: string;
}) {
  return (
    <div role="radiogroup" aria-label={rotulo} className="grid auto-cols-fr grid-flow-col gap-1 rounded-full bg-controle-sec p-1 sm:min-w-[260px]">
      {opcoes.map(([id, nome]) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={valor === id}
          onClick={() => aoMudar(id)}
          className={cn(
            "h-8 rounded-full px-3 text-[13px] transition-[background-color,color,box-shadow] duration-(--dur-base)",
            valor === id ? "bg-card font-medium text-foreground shadow-suave" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {nome}
        </button>
      ))}
    </div>
  );
}

/** Controle com título à esquerda e o seletor à direita (empilha no celular). */
export function LinhaControle({ id, titulo, texto, children }: { id: string; titulo: string; texto?: ReactNode; children: ReactNode }) {
  return (
    <div
      id={id}
      tabIndex={-1}
      className="flex scroll-mt-[calc(var(--topo-h)+var(--e-6))] flex-col gap-3 px-4 py-3.5 outline-none sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6"
    >
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="t-card">{titulo}</span>
        {texto && <span className="t-legenda text-pretty">{texto}</span>}
      </div>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------ campo */

export const entrada =
  "h-11 w-full rounded-controle-lg bg-controle-sec px-4 text-[15px] text-foreground transition-[background-color,box-shadow] duration-(--dur-rapida) placeholder:text-muted-foreground hover:bg-controle-sec-hover focus-visible:bg-card disabled:opacity-60";

export function Campo({ rotulo, ajuda, erro, children, id }: { rotulo: string; ajuda?: ReactNode; erro?: string | null; children: ReactNode; id: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="t-rotulo text-foreground">
        {rotulo}
      </label>
      {children}
      {erro ? (
        <p id={`${id}-ajuda`} role="alert" className="text-[13px] text-destructive">
          {erro}
        </p>
      ) : (
        ajuda && (
          <p id={`${id}-ajuda`} className="t-legenda text-pretty">
            {ajuda}
          </p>
        )
      )}
    </div>
  );
}
