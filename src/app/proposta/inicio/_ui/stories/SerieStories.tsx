"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BookmarkCheck, BookmarkPlus, ChevronLeft, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { IconeVivo } from "@/components/casa";
import { capaDaSerie } from "../../_dados/sequencias";
import { useSalvos } from "../../_dados/salvos";
import type { Conteudo } from "../../_dados/tipos";
import { GradeDeSequencias, useStories } from "./Bolinhas";

/* A página da série em stories (T-024, #23, pedido 129): a tela /serie/sequencias-proibidas do app atual (prints
   modulos/home/briefing/2026-10-11-telas-atuais/16-sequencias-proibidas-*.png) nos tokens da casa. Topo com a capa, o
   olho "Essenciais · stories", o nome, os selos "29 sequências" e "stories", a descrição, "N de 29 vistas" e o botão
   "Continuar: …"; embaixo, "Todas as sequências" em bolinhas. Abrir uma sequência pelo endereço
   (/proposta/inicio/aula/<id da sequência>) abre o visor nela. Textos literais do app atual; "Salvar" é o rótulo
   da casa (texto proposto, §72; era "Sua lista" até o pedido 132). Sem dourado (pedidos 116 e 128). */

export function SerieStories({ serie, abrirId }: { serie: Conteudo; abrirId: string | null }) {
  const { seqs, vistos, vistas, continuar, abrir, visor } = useStories(serie);
  const { salvo, alternar } = useSalvos();
  const naLista = salvo(serie.id);
  const total = seqs.length;
  const pct = total ? Math.round((vistas / total) * 100) : 0;

  /* o endereço de uma sequência abre o visor nela (uma vez) */
  const abriu = useRef(false);
  useEffect(() => {
    if (abriu.current || !abrirId) return;
    const i = seqs.findIndex((s) => s.id === abrirId);
    if (i >= 0) {
      abriu.current = true;
      abrir(i);
    }
  }, [abrirId, seqs, abrir]);

  return (
    <div className="flex flex-col gap-10 pb-12 lg:gap-14">
      <section aria-labelledby="sq-serie-t" className="grid items-center gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-14">
        <div className="-mx-(--gutter) lg:order-2 lg:mx-0">
          <div className="relative aspect-video overflow-hidden bg-card lg:rounded-painel-lg lg:shadow-[0_32px_80px_-32px_rgb(0_0_0/0.8)]">
            <img src={capaDaSerie(serie)} alt="" className="absolute inset-0 size-full object-cover" />
          </div>
        </div>

        <div className="flex min-w-0 flex-col items-start gap-3 lg:order-1">
          <Link
            href="/proposta/inicio/essenciais"
            className="alvo -ml-1.5 inline-flex h-8 w-fit items-center gap-1 rounded-full pr-3 pl-1.5 text-[13.5px] text-ink-body transition-colors hover:bg-item-hover hover:text-foreground max-lg:hidden"
          >
            <IconeVivo icone={ChevronLeft} tamanho={16} anim="voltar" />
            Início
          </Link>
          <p className="text-[11px] tracking-[0.16em] text-muted-foreground uppercase lg:mt-2">
            <b className="font-semibold text-foreground">Essenciais</b> · stories
          </p>
          <h1
            id="sq-serie-t"
            className="font-display text-[2rem] leading-[1.08] font-light tracking-[-0.02em] text-balance text-foreground [font-variation-settings:'SOFT'_50] lg:text-[2.75rem]"
          >
            {serie.nome}
          </h1>
          <div className="flex flex-wrap gap-1.5">
            {[`${total} sequências`, "stories"].map((s) => (
              <span key={s} className="num rounded-md bg-controle-sec px-2 py-1 text-[11px] font-semibold tracking-[0.06em] text-ink-body uppercase">
                {s}
              </span>
            ))}
          </div>
          {serie.descricao && <p className="t-corpo max-w-[34rem] text-[15px] leading-relaxed text-ink-body">{serie.descricao}</p>}
          <div className="flex items-center gap-3">
            <span aria-hidden className="block h-[3px] w-24 overflow-hidden rounded-full bg-white/14">
              <span className="block h-full rounded-full bg-primary" style={{ width: `${Math.max(pct ? 3 : 0, pct)}%` }} />
            </span>
            <span className="num text-[13px] text-muted-foreground">
              {vistas} de {total} vistas
            </span>
          </div>
          <div className="mt-2 flex w-full items-center gap-3 sm:w-auto">
            {continuar && (
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => abrir(continuar.indice)}
                className="alvo pressionar inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-primary px-6 text-[15px] font-semibold text-primary-foreground shadow-botao transition-colors hover:bg-primary-hover sm:flex-none"
              >
                <Play size={15} fill="currentColor" strokeWidth={0} aria-hidden />
                {continuar.texto}
              </button>
            )}
            <button
              type="button"
              onClick={() => alternar(serie.id)}
              aria-pressed={naLista}
              aria-label={`Salvar ${serie.nome}`} /* texto proposto (§72), pedido 132 */
              title={naLista ? "Salvo" : "Salvar"}
              className={cn(
                "alvo pressionar grid size-12 shrink-0 place-items-center rounded-full bg-controle-sec transition-colors hover:bg-controle-sec-hover",
                naLista ? "text-destaque" : "text-foreground",
              )}
            >
              {naLista ? <BookmarkCheck size={20} strokeWidth={1.75} aria-hidden /> : <BookmarkPlus size={20} strokeWidth={1.75} aria-hidden />}
            </button>
          </div>
        </div>
      </section>

      <GradeDeSequencias seqs={seqs} vistos={vistos} vistas={vistas} abrir={abrir} />
      {visor}
    </div>
  );
}
