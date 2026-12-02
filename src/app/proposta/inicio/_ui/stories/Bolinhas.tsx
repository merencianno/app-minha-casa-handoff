"use client";

import { useCallback, useId, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import type { Conteudo } from "../../_dados/tipos";
import { continuarDe, contarVistas, foiVista, paginaInicial, sequenciasDe, useVistos, type Sequencia } from "../../_dados/sequencias";
import { VisorStories } from "./Visor";
import "./stories.css";

/* As Sequências Proibidas em bolinhas de stories (T-024, #23, pedido 129), como no app atual (print
   modulos/home/referencias/2026-10-14-sequencias-grade.png): capa redonda com anel, o nome embaixo em até duas linhas,
   "Todas as sequências" com "N de 29 vistas" à direita, a mais nova primeiro. O anel é roxo (os tokens da casa) e
   apaga na sequência vista. Tocar abre o visor (Visor.tsx). Rótulos literais do app atual. */

/** As sequências da série, o que já foi visto e o visor (aberto por índice, na ordem do visor). */
export function useStories(serie: Conteudo) {
  const seqs = useMemo(() => sequenciasDe(serie), [serie]);
  const { vistos, marcar } = useVistos();
  const [aberto, setAberto] = useState<{ i: number; pag: number } | null>(null);
  const abrir = useCallback((i: number) => setAberto({ i, pag: paginaInicial(seqs[i]!, vistos) }), [seqs, vistos]);
  const continuar = continuarDe(seqs, vistos);
  const vistas = contarVistas(seqs, vistos);
  const visor = aberto ? (
    <VisorStories serie={serie.nome} seqs={seqs} inicio={aberto.i} pagina={aberto.pag} marcar={marcar} fechar={() => setAberto(null)} />
  ) : null;
  return { seqs, vistos, vistas, continuar, abrir, visor };
}

/** "29 sequências · 1 de 29 vistas" com o que foi visto neste navegador (a meta da capa da série). */
export function MetaSequencias({ serie }: { serie: Conteudo }) {
  const seqs = useMemo(() => sequenciasDe(serie), [serie]);
  const { vistos } = useVistos();
  const n = seqs.length;
  const k = contarVistas(seqs, vistos);
  return <>{k > 0 ? `${n} sequências · ${k} de ${n} vistas` : `${n} sequências`}</>;
}

export function GradeDeSequencias({
  seqs,
  vistos,
  vistas,
  abrir,
  modo = "pagina",
  nivel = "h2",
  className,
}: {
  seqs: Sequencia[];
  vistos: Record<string, number>;
  vistas: number;
  abrir: (i: number) => void;
  /** "pagina": 4 · 6 · 8 colunas, como no app; "gaveta": quantas couberem */
  modo?: "pagina" | "gaveta";
  /** o nível do título na página ("h3" dentro de uma gaveta que já tem h3: "h4") */
  nivel?: "h2" | "h3" | "h4";
  className?: string;
}) {
  const tId = useId();
  const Titulo = nivel;
  /* a grade mostra a mais nova primeiro; o visor segue a ordem da série */
  const grade = useMemo(() => [...seqs].reverse(), [seqs]);
  return (
    <section aria-labelledby={tId} className={cn("sq-sec", className)}>
      <div className="sq-sec-h">
        <Titulo id={tId}>Todas as sequências</Titulo>
        <span className="num">
          {vistas} de {seqs.length} vistas
        </span>
      </div>
      <ul className="sq-grade" data-modo={modo}>
        {grade.map((s) => {
          const vista = foiVista(s, vistos);
          return (
            <li key={s.id}>
              <button
                type="button"
                className={cn("sq-circulo", vista && "is-vista")}
                data-seq={s.id}
                aria-label={`${s.nomeCompleto}, ${vista ? "vista" : "nova"}`}
                aria-haspopup="dialog"
                onClick={() => abrir(seqs.indexOf(s))}
              >
                <span className="sq-anel" aria-hidden>
                  <span className="sq-capa">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={s.capa} alt="" loading="lazy" decoding="async" draggable={false} />
                  </span>
                </span>
                <span className="sq-nome" aria-hidden>
                  {s.nome}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
