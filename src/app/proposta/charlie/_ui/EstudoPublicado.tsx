"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen, Check, MessagesSquare } from "lucide-react";
import { cn } from "@/lib/utils";
import { IconeVivo } from "@/components/casa";
import type { Cor, NotaMargem } from "../_dados/biblioteca";
import { AssinaturaCharlie, btn, COR_NOTA, RotuloExemplo } from "./ui";

/* Estudo publicado (proposta T-011): a ponte Fórum → Charlie. Só leitura, papel, Fraunces no título e
   Newsreader no corpo. A assinatura à mão aparece como detalhe: no canto da capa e na rubrica de "lido".
   "Apenas o texto" tira grifos e notas; "Na íntegra" mostra as notas de margem. */

export type DadosDoEstudo = {
  titulo: string;
  chamada: string | null;
  autor: { nome: string; arroba: string };
  area: { nome: string; cor: string } | null;
  escopo: "texto" | "completo";
  tempoMin: number;
  capa: string | null;
  html: string | null;
  trecho: string | null;
  notas: NotaMargem[];
  idNoCaderno: string | null;
  discutir: { href: string; rotulo: string };
};

const soTexto = (html: string) =>
  html
    .replace(/<\/?mark[^>]*>/g, "")
    .replace(/<span class="(?:cmt|ann)"[^>]*>([\s\S]*?)<\/span>/g, "$1");

export function EstudoPublicado(e: DadosDoEstudo) {
  const [lido, setLido] = useState(false);
  // O título já está no cabeçalho: o h1 do documento sai.
  const html = e.html ? (e.escopo === "texto" ? soTexto(e.html) : e.html).replace(/^\s*<h1[^>]*>[\s\S]*?<\/h1>/, "") : null;
  const abrir = e.idNoCaderno ? `/proposta/charlie/editor?id=${e.idNoCaderno}&modo=leitura` : "/proposta/charlie/editor?novo=1";

  const acoes = (
    <div className="flex flex-wrap gap-2">
      <Link href={abrir} className={cn(btn.primario, "h-11 sm:h-10")}>
        <IconeVivo icone={BookOpen} tamanho={16} /> Abrir no caderno
      </Link>
      <Link href={e.discutir.href} className={cn(btn.secundario, "h-11 sm:h-10")}>
        <IconeVivo icone={MessagesSquare} tamanho={16} /> {e.discutir.rotulo}
      </Link>
    </div>
  );

  return (
    <article className="mx-auto flex w-full max-w-[46rem] flex-col gap-8">
      <Link href="/proposta/forum" className={cn(btn.fantasma, "-ml-3 h-9 self-start text-[13.5px]")}>
        <IconeVivo icone={ArrowLeft} tamanho={16} anim="voltar" /> Fórum
      </Link>

      {/* Capa com a assinatura no canto */}
      <figure className="relative aspect-[16/7] overflow-hidden rounded-painel-lg bg-[#efe7da]">
        {e.capa ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={e.capa} alt="" className="size-full object-cover" />
        ) : (
          <span className="flex size-full items-center justify-center" aria-hidden>
            <AssinaturaCharlie tamanho={72} tom="acento" />
          </span>
        )}
        <figcaption className={cn("absolute right-[4%] bottom-[5%]", !e.capa && "hidden")}>
          <AssinaturaCharlie
            tamanho={40}
            tom={e.capa ? "tinta" : "acento"}
            className={e.capa ? "text-white [text-shadow:0_1px_8px_rgb(0_0_0/0.45)]" : undefined}
          />
        </figcaption>
      </figure>

      <header className="flex flex-col gap-4">
        <p className="t-rotulo flex flex-wrap items-center gap-x-2 gap-y-1">
          {e.area && (
            <span className="inline-flex items-center gap-1.5" style={{ color: e.area.cor }}>
              <span className="size-2 rounded-full" style={{ background: e.area.cor }} aria-hidden /> {e.area.nome}
            </span>
          )}
          <span>Estudo publicado {/* proposta de texto */}</span>
        </p>
        <h1 className="t-display text-balance">{e.titulo}</h1>
        {e.chamada && <p className="font-display text-[18px] leading-[1.5] text-ink-body italic text-pretty sm:text-[19px]">{e.chamada}</p>}
        <div className="flex items-center gap-3">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-destaque-suave font-display text-[17px] text-destaque" aria-hidden>
            {e.autor.nome.charAt(0)}
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="t-card truncate">{e.autor.nome}</span>
            <span className="t-legenda num">
              {e.autor.arroba && `@${e.autor.arroba} · `}
              {e.tempoMin} min de leitura · {e.escopo === "texto" ? "Apenas o texto" : "Na íntegra"}
            </span>
          </span>
        </div>
        {acoes}
      </header>

      {/* Texto */}
      <div className="doc-charlie -mx-(--gutter) px-(--gutter) py-8 sm:mx-0 sm:rounded-painel-lg sm:px-10 sm:py-12" data-tema="papel">
        {html ? (
          <div className="doc-texto mx-auto max-w-[34em]" dangerouslySetInnerHTML={{ __html: html }} />
        ) : (
          <div className="doc-texto mx-auto flex max-w-[34em] flex-col">
            {e.trecho && <p>{e.trecho}</p>}
            {!e.trecho && e.chamada && <p>{e.chamada}</p>}
            <p className="vazio">[slot: o texto publicado entra aqui]</p>
          </div>
        )}

        {e.escopo === "completo" && e.notas.length > 0 && (
          <aside aria-label="Notas do autor" className="mx-auto mt-12 flex max-w-[34em] flex-col gap-4 border-t border-(--doc-linha) pt-8">
            <h2 className="t-subtitulo">Notas {/* proposta de texto */}</h2>
            {e.notas.map((n) => {
              const c = COR_NOTA[n.cor as Cor] ?? COR_NOTA.amarelo;
              return (
                <div key={n.id} className="flex flex-col gap-1 border-l-2 pl-3" style={{ borderColor: c.ponto }}>
                  <span className="text-[11.5px] font-medium" style={{ color: c.tinta }}>
                    {n.tipo === "comentario" ? "Comentário" : "Anotação"}
                    {n.titulo ? ` · ${n.titulo}` : ""}
                  </span>
                  <p className="leitura-charlie text-[15.5px] leading-relaxed text-ink-body">{n.texto}</p>
                </div>
              );
            })}
          </aside>
        )}

        {/* Rubrica de "lido": a assinatura como detalhe */}
        <div className="mx-auto mt-14 flex max-w-[34em] flex-col items-center gap-3 text-center">
          <span className="h-px w-16 bg-(--doc-linha)" aria-hidden />
          {lido ? (
            <div className="entra flex flex-col items-center gap-1" role="status">
              <AssinaturaCharlie texto="lido" tamanho={52} tom="acento" />
              <span className="t-legenda num">em 11 de out. · fica na sua estante {/* proposta de texto */}</span>
              <button type="button" onClick={() => setLido(false)} className="t-legenda inline-flex h-11 items-center px-3 underline-offset-4 hover:underline">
                Desfazer {/* proposta de texto */}
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setLido(true)} className={cn(btn.secundario, "h-11 sm:h-10")}>
              <Check size={16} aria-hidden /> Marcar como lido {/* proposta de texto */}
            </button>
          )}
        </div>
      </div>

      <footer className="flex flex-col items-start gap-4 pb-6">
        <p className="t-legenda">Continue de onde parou ou leve a conversa para o Fórum. {/* proposta de texto */}</p>
        {acoes}
        <RotuloExemplo />
      </footer>
    </article>
  );
}
