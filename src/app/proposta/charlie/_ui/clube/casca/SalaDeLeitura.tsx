"use client";

import { BookOpenText, Video } from "lucide-react";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { LUGARES_CHAMADA, type Clube, type Sala } from "../../../_dados/clube";
import { RotuloExemplo } from "../../ui";
import { useClube } from "../Clube";
import { Avatar, corDe } from "../pecas";
import { useMembro } from "../acoes";
import { AvisosDoClube } from "./Canal";
import { sentados } from "./presenca";

/* A "Sala de leitura" (do Gather, só a vista; pedidos 121 e 122; num bloco de papel, pedido 126): as salas do clube como MESAS numa planta simples,
   vista de cima, cada uma com as 8 cadeiras (o limite do clube) e os avatares coloridos de quem está nela agora: na
   chamada (o ponto vermelho) ou lendo (o verde). Clicar na mesa entra na chamada, se há uma nela, ou na sala. Sem
   avatar andando e sem teclado de movimento. No celular, vira uma lista de mesas. PRESENÇA DE EXEMPLO. */

/* As 8 cadeiras em volta da mesa retangular: 3 em cima, 1 à direita, 3 embaixo, 1 à esquerda (na ordem de sentar). */
const CADEIRAS: { col: number; lin: number; lado: "cima" | "baixo" | "esq" | "dir" }[] = [
  { col: 2, lin: 1, lado: "cima" },
  { col: 3, lin: 1, lado: "cima" },
  { col: 4, lin: 1, lado: "cima" },
  { col: 5, lin: 2, lado: "dir" },
  { col: 4, lin: 3, lado: "baixo" },
  { col: 3, lin: 3, lado: "baixo" },
  { col: 2, lin: 3, lado: "baixo" },
  { col: 1, lin: 2, lado: "esq" },
];

export function SalaDeLeitura({ clube: c }: { clube: Clube }) {
  return (
    <div className="bloco-clube superficie-casa flex min-h-0 flex-1 flex-col overflow-hidden rounded-painel-lg" data-sala-de-leitura={c.id} data-bloco="sala-de-leitura">
      <header className="flex min-h-11 shrink-0 flex-wrap items-center gap-x-4 gap-y-1 border-b border-linha-sutil px-4 py-2 lg:min-h-14 lg:px-5">
        <h1 className="hidden font-display text-[1.125rem] leading-tight text-foreground lg:block lg:text-[1.25rem]">Sala de leitura {/* proposta de texto */}</h1>
        <p className="t-legenda hidden min-w-0 flex-1 text-[13px] sm:block">Cada mesa é uma sala do clube. {/* proposta de texto */}</p>
        <Legenda />
      </header>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <AvisosDoClube clube={c} className="mx-3 mt-3 lg:mx-4" />
        {c.salas.length === 0 ? (
          <p className="t-legenda m-5 rounded-painel border border-dashed border-linha-sutil px-5 py-10 text-center text-[14px]">Ainda não há salas neste clube.</p>
        ) : (
          <>
            {/* a planta (computador e tablet) */}
            <div className="planta-clube m-3 hidden rounded-painel-lg p-6 sm:block lg:mx-auto lg:my-6 lg:w-[calc(100%-3rem)] lg:max-w-[70rem] lg:p-9" data-planta>
              <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,18rem),1fr))] gap-x-10 gap-y-12">
                {c.salas.map((s) => (
                  <li key={s.id}>
                    <Mesa clube={c} sala={s} />
                  </li>
                ))}
              </ul>
            </div>
            {/* a lista de mesas (celular) */}
            <ul className="flex flex-col gap-3 p-4 sm:hidden" data-lista-mesas>
              {c.salas.map((s) => (
                <li key={s.id}>
                  <MesaNaLista clube={c} sala={s} />
                </li>
              ))}
            </ul>
          </>
        )}
        <RotuloExemplo className="px-5 pb-4 text-[12px]">Presença de exemplo: quem está na chamada ou lendo agora. Ninguém além de você está de verdade no clube. {/* proposta de texto */}</RotuloExemplo>
      </div>
    </div>
  );
}

function Legenda() {
  return (
    <ul className="flex items-center gap-3 text-[12px] text-muted-foreground" aria-label="Legenda">
      <li className="inline-flex items-center gap-1.5">
        <span className="size-2 rounded-full bg-[#d4402f]" aria-hidden /> na chamada
      </li>
      <li className="inline-flex items-center gap-1.5">
        <span className="size-2 rounded-full bg-[#3f9a56]" aria-hidden /> lendo
      </li>
      <li className="inline-flex items-center gap-1.5">
        <span className="size-2 rounded-full border border-dashed border-muted-foreground" aria-hidden /> lugar livre {/* proposta de texto */}
      </li>
    </ul>
  );
}

/** Para onde a mesa leva: a chamada, se há uma nela (e dá para entrar), ou a sala. */
function useEntrar(c: Clube, s: Sala) {
  const { ir } = useClube();
  const membro = useMembro(c);
  const naChamada = c.chamada?.salaId === s.id && c.chamada.pessoas.length > 0;
  const podeChamada = naChamada && c.estado !== "arquivado" && (membro || c.visibilidade === "publico");
  return { naChamada, podeChamada, entrar: () => ir(podeChamada ? { clube: c.id, sala: s.id, chamada: true } : { clube: c.id, sala: s.id }), abrirSala: () => ir({ clube: c.id, sala: s.id }) };
}

function Mesa({ clube: c, sala: s }: { clube: Clube; sala: Sala }) {
  const { painel } = useClube();
  const gente = sentados(c, s);
  const { naChamada, podeChamada, entrar, abrirSala } = useEntrar(c, s);
  return (
    <div className="flex flex-col items-center gap-2" data-mesa={s.id} data-sentados={gente.length}>
      <div className="grid w-full max-w-[19rem] grid-cols-[2.75rem_1fr_1fr_1fr_2.75rem] grid-rows-[2.75rem_auto_2.75rem] gap-1.5">
        {CADEIRAS.map((pos, i) => {
          const quem = gente[i];
          const p = quem ? painel.pessoas[quem.id] : null;
          return (
            <div key={i} className="flex items-center justify-center" style={{ gridColumn: pos.col, gridRow: pos.lin }}>
              {quem && p ? (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className="relative inline-flex" tabIndex={0} data-cadeira={quem.id}>
                      <Avatar pessoa={p} tamanho={38} cor={corDe(c, quem.id)} className="shadow-[0_4px_10px_-4px_rgb(0_0_0/0.35)]" />
                      <span
                        aria-hidden
                        className={cn("absolute -right-0.5 -bottom-0.5 size-3 rounded-full ring-2 ring-card", quem.a.tipo === "chamada" ? "pulso-gravando bg-[#d4402f]" : "bg-[#3f9a56]")}
                      />
                    </span>
                  </TooltipTrigger>
                  <TooltipContent side={pos.lado === "cima" ? "top" : pos.lado === "baixo" ? "bottom" : pos.lado === "esq" ? "left" : "right"}>
                    {p.nome} · {quem.a.texto}
                  </TooltipContent>
                </Tooltip>
              ) : (
                <span aria-hidden className={cn("cadeira-vazia block rounded-[10px]", pos.lado === "esq" || pos.lado === "dir" ? "h-9 w-7" : "h-7 w-9")} />
              )}
            </div>
          );
        })}
        {/* o tampo da mesa */}
        <button
          type="button"
          onClick={entrar}
          className={cn(
            "mesa-tampo pressionar group relative col-start-2 col-end-5 row-start-2 flex min-h-24 flex-col justify-between gap-2 rounded-[18px] p-3 text-left transition-[box-shadow,transform]",
            naChamada && "mesa-ao-vivo",
          )}
          aria-label={`${s.nome}: ${gente.length} de ${LUGARES_CHAMADA} lugares. ${podeChamada ? "Entrar na chamada" : "Abrir a sala"}`}
        >
          <span className="line-clamp-2 font-display text-[0.98rem] leading-snug text-foreground">{s.nome}</span>
          <span className="flex items-center gap-1.5">
            {/* os materiais em cima da mesa, como livros */}
            {s.materiais.slice(0, 4).map((m) => (
              <span key={m.id} aria-hidden className={cn("h-4 w-3 rounded-[3px] shadow-[0_1px_2px_rgb(0_0_0/0.2)]", m.tipo === "pdf" ? "bg-destaque/75" : "bg-[#d4402f]/70")} title={m.titulo} />
            ))}
            <span className="num ml-auto text-[11.5px] text-muted-foreground">
              {gente.length}/{LUGARES_CHAMADA}
            </span>
          </span>
          {naChamada && (
            <span className="absolute -top-2.5 right-3 inline-flex items-center gap-1 rounded-full bg-[#d4402f] px-2 py-0.5 text-[10.5px] font-semibold text-white shadow">
              <span className="pulso-gravando size-1.5 rounded-full bg-white" aria-hidden /> ao vivo {/* proposta de texto */}
            </span>
          )}
        </button>
      </div>
      <div className="flex min-h-8 items-center gap-1 text-[12.5px]">
        {podeChamada ? (
          <>
            <button type="button" onClick={entrar} className="inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 font-medium text-[#c2402f] hover:bg-item-hover dark:text-[#ff8a7a]" data-entrar-mesa={s.id}>
              <Video size={14} aria-hidden /> Entrar na chamada {/* proposta de texto */}
            </button>
            <button type="button" onClick={abrirSala} className="inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-ink-body hover:bg-item-hover hover:text-foreground">
              <BookOpenText size={14} aria-hidden /> Abrir a sala {/* proposta de texto */}
            </button>
          </>
        ) : (
          <button type="button" onClick={abrirSala} className="inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-ink-body hover:bg-item-hover hover:text-foreground" data-abrir-mesa={s.id}>
            <BookOpenText size={14} aria-hidden /> Sentar e ler {/* proposta de texto */}
          </button>
        )}
      </div>
    </div>
  );
}

function MesaNaLista({ clube: c, sala: s }: { clube: Clube; sala: Sala }) {
  const { painel } = useClube();
  const gente = sentados(c, s);
  const { naChamada, podeChamada, entrar } = useEntrar(c, s);
  return (
    <button type="button" onClick={entrar} className="pressionar flex w-full items-center gap-3 rounded-painel bg-controle-sec p-3 text-left" data-mesa={s.id}>
      <span aria-hidden className={cn("mesa-mini relative inline-flex size-11 shrink-0 items-center justify-center rounded-[12px]", naChamada && "mesa-ao-vivo")}>
        {naChamada ? <Video size={17} className="text-[#c2402f] dark:text-[#ff8a7a]" /> : <BookOpenText size={17} className="text-muted-foreground" />}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="truncate text-[14.5px] font-medium text-foreground">{s.nome}</span>
        <span className="flex items-center gap-2">
          <span className="flex">
            {gente.slice(0, 5).map((g) => (
              <Avatar key={g.id} pessoa={painel.pessoas[g.id]} tamanho={22} cor={corDe(c, g.id)} className="-ml-1 ring-2 ring-[var(--controle-sec-solido,var(--card))] first:ml-0" />
            ))}
          </span>
          <span className="t-legenda num text-[12px]">
            {gente.length ? `${gente.length} de ${LUGARES_CHAMADA}` : "mesa livre"} {/* proposta de texto */}
            {podeChamada && " · na chamada"}
          </span>
        </span>
      </span>
    </button>
  );
}
