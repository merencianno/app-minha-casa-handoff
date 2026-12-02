"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { titulo } from "../../inicio/_dados/catalogo";
import { ancoraSecao, ancoraSerie, type Formato, type SecaoFiltrada } from "./dados";

/* O índice do Explorar (log §65: "várias subcategorias úteis numa barrinha lateral"): as categorias, as séries de
   cada uma e os formatos. A partir de 1024, uma barra lateral parada ao lado do conteúdo; abaixo, chips roláveis
   presos sob o topo (categorias e formatos na primeira linha, as séries da categoria visível na segunda). Cada item
   leva à seção na página, e a seção visível fica realçada. A busca estreita o índice junto com o conteúdo. */

export type Ativo = { secao: string | null; serie: string | null };

/* Textos propostos (§70): os rótulos dos formatos e do índice. */
export const FORMATOS: { id: Formato; nome: string }[] = [
  { id: "todos", nome: "Todos" },
  { id: "video", nome: "Vídeo" },
  { id: "audio", nome: "Áudio" },
];

/** Qual seção e qual série estão sob a linha de leitura (logo abaixo do topo e da barra de chips). */
export function useAncoraAtiva(dep: unknown): Ativo {
  const [ativo, setAtivo] = useState<Ativo>({ secao: null, serie: null });
  useEffect(() => {
    let raf = 0;
    const medir = () => {
      raf = 0;
      const linha = window.innerWidth >= 1024 ? 64 + 24 + 64 : 64 + 120 + 32;
      const secoes = [...document.querySelectorAll<HTMLElement>("[data-ancora-secao]")];
      let secao: string | null = null;
      for (const el of secoes) if (el.getBoundingClientRect().top <= linha) secao = el.dataset.ancoraSecao ?? null;
      /* no fim da página, a última seção (curta) não chega à linha: vale ela */
      const fim = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (fim && secoes.length) secao = secoes[secoes.length - 1]!.dataset.ancoraSecao ?? null;
      let serie: string | null = null;
      for (const el of document.querySelectorAll<HTMLElement>("article[data-ancora]")) {
        if (el.dataset.secao === secao && el.getBoundingClientRect().top <= linha) serie = el.dataset.ancora ?? null;
      }
      setAtivo((a) => (a.secao === secao && a.serie === serie ? a : { secao, serie }));
    };
    const agendar = () => {
      if (!raf) raf = requestAnimationFrame(medir);
    };
    medir();
    window.addEventListener("scroll", agendar, { passive: true });
    window.addEventListener("resize", agendar);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", agendar);
      window.removeEventListener("resize", agendar);
    };
  }, [dep]);
  return ativo;
}

/** Leva à âncora (rolagem suave, ou seca com movimento reduzido), põe o endereço e o foco no título da seção. */
export function irPara(id: string) {
  return (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduzido ? "auto" : "smooth", block: "start" });
    window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}#${id}`);
    document.getElementById(`${id}-t`)?.focus({ preventScroll: true });
  };
}

const contagem = (s: SecaoFiltrada) => s.filtradas.length || s.soltos.length;

/* ---------- Barra lateral (≥ 1024) ---------- */

export function IndiceLateral({
  lista,
  ativo,
  formato,
  setFormato,
  busca,
}: {
  lista: SecaoFiltrada[];
  ativo: Ativo;
  formato: Formato;
  setFormato: (f: Formato) => void;
  busca: React.ReactNode;
}) {
  const caixa = useRef<HTMLDivElement>(null);
  /* O item ativo fica à vista dentro da barra (ela rola sozinha quando é mais alta que a tela). */
  useEffect(() => {
    const el = caixa.current;
    const item = el?.querySelector<HTMLElement>('[aria-current="location"]') ?? (ativo.secao ? el?.querySelector<HTMLElement>(`[data-secao-link="${ativo.secao}"]`) : null);
    if (!el || !item) return;
    const a = item.getBoundingClientRect();
    const c = el.getBoundingClientRect();
    if (a.top < c.top + 8 || a.bottom > c.bottom - 8) el.scrollTo({ top: el.scrollTop + a.top - c.top - c.height / 3, behavior: "auto" });
  }, [ativo.secao, ativo.serie]);
  return (
    <div ref={caixa} className="sticky top-[calc(var(--topo-h)+var(--e-6))] flex max-h-[calc(100svh-var(--topo-h)-var(--e-12))] flex-col gap-7 overflow-y-auto p-1 pb-6 [scrollbar-width:thin]">
      {busca}
      <div className="flex flex-col gap-2.5" role="group" aria-labelledby="ex-formato-t">
        {/* texto proposto (§70) */}
        <p id="ex-formato-t" className="t-rotulo px-3">
          Formato
        </p>
        <div className="flex gap-1 px-1">
          {FORMATOS.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={formato === f.id}
              onClick={() => setFormato(f.id)}
              className={cn(
                "alvo pressionar inline-flex h-8 items-center rounded-full px-3 text-[13px] transition-colors",
                formato === f.id ? "bg-foreground font-medium text-background" : "bg-controle-sec text-ink-body hover:bg-controle-sec-hover hover:text-foreground",
              )}
            >
              {f.nome}
            </button>
          ))}
        </div>
      </div>

      {/* texto proposto (§70): "Índice do Explorar" (só para leitor de tela) */}
      <nav aria-label="Índice das Aulas">
        <ul className="flex flex-col gap-3">
          {lista.map((s) => {
            const on = ativo.secao === s.id;
            return (
              <li key={s.id} className="flex flex-col gap-1">
                <a
                  href={`#${ancoraSecao(s.id)}`}
                  onClick={irPara(ancoraSecao(s.id))}
                  data-secao-link={s.id}
                  aria-current={on && !ativo.serie ? "location" : undefined}
                  className={cn(
                    "flex h-9 items-center justify-between gap-3 rounded-controle px-3 text-[14.5px] transition-colors",
                    on ? "bg-item-ativo font-medium text-foreground" : "text-ink-body hover:bg-item-hover hover:text-foreground",
                  )}
                >
                  <span className="truncate">{s.nome}</span>
                  <span className="num shrink-0 text-[12px] text-muted-foreground">{contagem(s)}</span>
                </a>
                {s.filtradas.length > 0 && (
                  <ul className="ml-3 flex flex-col border-l border-linha-sutil">
                    {s.filtradas.map(({ serie, itens }) => {
                      const daqui = ativo.serie === serie.id;
                      return (
                        <li key={serie.id}>
                          <a
                            href={`#${ancoraSerie(serie.id)}`}
                            onClick={irPara(ancoraSerie(serie.id))}
                            aria-current={daqui ? "location" : undefined}
                            title={titulo(serie)}
                            className={cn(
                              "relative -ml-px flex h-8 items-center justify-between gap-3 border-l-2 pr-3 pl-3.5 text-[13px] transition-colors",
                              daqui ? "border-destaque text-foreground" : "border-transparent text-muted-foreground hover:border-linha-sutil hover:text-foreground",
                            )}
                          >
                            <span className="truncate">{titulo(serie)}</span>
                            <span className="num shrink-0 text-[11.5px] text-muted-foreground">{Math.max(1, itens.length)}</span>
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

/* ---------- Chips (< 1024) ---------- */

export function IndiceChips({
  lista,
  ativo,
  formato,
  setFormato,
}: {
  lista: SecaoFiltrada[];
  ativo: Ativo;
  formato: Formato;
  setFormato: (f: Formato) => void;
}) {
  const secao = lista.find((s) => s.id === ativo.secao) ?? lista[0];
  const linha2 = useRef<HTMLUListElement>(null);
  const linha1 = useRef<HTMLUListElement>(null);

  /* O chip ativo entra na faixa (sem mexer na rolagem da página). */
  useEffect(() => {
    const centrar = (ul: HTMLUListElement | null, id: string | null | undefined) => {
      if (!ul) return;
      const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const chip = id ? ul.querySelector<HTMLElement>(`[data-chip="${id}"]`) : null;
      const left = chip ? ul.scrollLeft + chip.getBoundingClientRect().left - ul.getBoundingClientRect().left - 16 : 0;
      ul.scrollTo({ left: Math.max(0, left), behavior: reduzido ? "auto" : "smooth" });
    };
    centrar(linha1.current, ativo.secao);
    centrar(linha2.current, ativo.serie);
  }, [ativo.secao, ativo.serie]);

  const faixa = "-mx-(--gutter) flex gap-2 overflow-x-auto px-(--gutter) [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&>li]:shrink-0";

  return (
    <nav aria-label="Índice das Aulas" className="vidro-casa-fino sticky top-(--topo-h) z-30 -mx-(--gutter) flex flex-col gap-2 px-(--gutter) py-2.5 lg:hidden">
      <ul ref={linha1} className={faixa}>
        {lista.map((s) => {
          const on = ativo.secao === s.id;
          return (
            <li key={s.id} data-chip={s.id}>
              <a
                href={`#${ancoraSecao(s.id)}`}
                onClick={irPara(ancoraSecao(s.id))}
                aria-current={on ? "location" : undefined}
                className={cn(
                  "alvo pressionar inline-flex h-8 items-center rounded-full px-3.5 text-[13px] transition-colors",
                  on ? "bg-foreground font-medium text-background" : "bg-controle-sec text-ink-body hover:bg-controle-sec-hover hover:text-foreground",
                )}
              >
                {s.nome}
              </a>
            </li>
          );
        })}
        <li aria-hidden className="mx-1 my-1.5 w-px bg-linha-sutil" />
        {FORMATOS.map((f) => (
          <li key={f.id}>
            <button
              type="button"
              aria-pressed={formato === f.id}
              onClick={() => setFormato(f.id)}
              className={cn(
                "alvo pressionar inline-flex h-8 items-center rounded-full px-3.5 text-[13px] shadow-[inset_0_0_0_1px_var(--linha-sutil)] transition-colors",
                formato === f.id ? "bg-item-ativo font-medium text-foreground shadow-[inset_0_0_0_1px_var(--destaque)]" : "text-ink-body hover:bg-item-hover hover:text-foreground",
              )}
            >
              {f.nome}
            </button>
          </li>
        ))}
      </ul>
      {secao && secao.filtradas.length > 0 && (
        <ul ref={linha2} className={faixa}>
          {secao.filtradas.map(({ serie }) => {
            const on = ativo.serie === serie.id;
            return (
              <li key={serie.id} data-chip={serie.id}>
                <a
                  href={`#${ancoraSerie(serie.id)}`}
                  onClick={irPara(ancoraSerie(serie.id))}
                  aria-current={on ? "location" : undefined}
                  className={cn(
                    "alvo inline-flex h-7 max-w-[15rem] items-center rounded-full px-3 text-[12.5px] transition-colors",
                    on ? "bg-item-ativo text-foreground shadow-[inset_0_0_0_1px_var(--destaque)]" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <span className="truncate">{titulo(serie)}</span>
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </nav>
  );
}
