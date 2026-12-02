"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, ChevronRight, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { AltereSuaSenha, ContaInicio, DownloadDosDados, ExcluirMinhaConta, InformacoesDaConta, ManterMinhaConta, PedidoRegistrado } from "./Conta";
import { CENTRAL_DE_AJUDA, SECOES, buscar, type IdSecao } from "./indice";
import { NavCtx } from "./partes";
import { Acessibilidade, Filtros, NotificacoesInicio, Preferencias, Privacidade, Recursos, Seguranca, useMovimento } from "./Secoes";
import "./movimento.css";

/* Configurações (T-024, pedido 72, item 39), na linha do X (modulos/perfil/referencias/2026-10-13-configuracoes):
   no desktop, duas colunas (lista de seções com "Buscar configuração" à esquerda, detalhe à direita); no celular,
   uma coluna com navegação em pilha (a lista, depois o detalhe com "Voltar"). A rota interna mora no hash
   (#conta, #conta/senha…): o site é estático e o Voltar do navegador funciona. Sem hash, o desktop abre
   "Sua conta" e o celular, a lista. Tema, fonte e "Aparecer online" saíram do menu da conta do Fórum
   (modelo-do-codigo.md §2) e moram em "Acessibilidade, exibição e idiomas". */

const PAGINAS: Record<string, () => React.ReactNode> = {
  conta: () => <ContaInicio />,
  "conta/informacoes": () => <InformacoesDaConta />,
  "conta/senha": () => <AltereSuaSenha />,
  "conta/dados": () => <DownloadDosDados />,
  "conta/desativar": () => <ExcluirMinhaConta />,
  "conta/registrado": () => <PedidoRegistrado />,
  "conta/manter": () => <ManterMinhaConta />,
  seguranca: () => <Seguranca />,
  privacidade: () => <Privacidade />,
  notificacoes: () => <NotificacoesInicio />,
  "notificacoes/preferencias": () => <Preferencias />,
  "notificacoes/filtros": () => <Filtros />,
  acessibilidade: () => <Acessibilidade />,
  recursos: () => <Recursos />,
};

const desktop = () => typeof window !== "undefined" && window.matchMedia("(min-width: 64rem)").matches;

export function Configuracoes() {
  const [rota, setRota] = useState("");
  const [todas, setTodas] = useState(false);
  const [termo, setTermo] = useState("");
  const titulo = useRef<HTMLHeadingElement>(null);
  const focar = useRef<{ alvo?: string } | null>(null);
  useMovimento();

  useEffect(() => {
    const ler = () => setRota(decodeURIComponent(window.location.hash.replace(/^#/, "")));
    ler();
    setTodas(new URLSearchParams(window.location.search).has("todas"));
    window.addEventListener("hashchange", ler);
    window.addEventListener("popstate", ler);
    return () => {
      window.removeEventListener("hashchange", ler);
      window.removeEventListener("popstate", ler);
    };
  }, []);

  const secoes = useMemo(() => SECOES.filter((s) => todas || !s.oculta), [todas]);
  const valida = (r: string) => !!PAGINAS[r] && secoes.some((s) => s.id === r.split("/")[0]);
  const aberta = valida(rota) ? rota : ""; // "" = só a lista (celular)
  const noDetalhe = aberta || "conta"; // o desktop sempre mostra um detalhe
  const secaoAtiva = noDetalhe.split("/")[0] as IdSecao;

  const ir = useCallback((r: string, alvo?: string) => {
    focar.current = { alvo };
    const url = r ? `#${r}` : window.location.pathname + window.location.search;
    if (r !== decodeURIComponent(window.location.hash.replace(/^#/, ""))) window.history.pushState(null, "", url);
    setRota(r);
    if (!alvo && !desktop()) window.scrollTo({ top: 0 });
  }, []);

  /* Depois de navegar: foco no título do detalhe (ou no controle que a busca achou), sem pular a página. */
  useEffect(() => {
    const f = focar.current;
    if (!f) return;
    focar.current = null;
    requestAnimationFrame(() => {
      const el = f.alvo ? document.getElementById(f.alvo) : titulo.current;
      if (!el) return;
      if (f.alvo) el.scrollIntoView({ block: "center" });
      (el as HTMLElement).focus({ preventScroll: true });
    });
  }, [rota]);

  const resultados = useMemo(() => buscar(termo, secoes), [termo, secoes]);

  const linhaLista =
    "group relative flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left text-[15px] transition-colors duration-(--dur-rapida) hover:bg-item-hover focus-visible:outline-offset-[-2px]";

  return (
    <NavCtx.Provider value={{ ir, titulo }}>
      <div className="mx-auto grid w-full max-w-[1180px] gap-y-2 max-lg:-mx-(--gutter) max-lg:w-auto lg:grid-cols-[minmax(300px,380px)_minmax(0,1fr)]">
        {/* ------------------------------------------------ lista */}
        <nav aria-label="Configurações" className={cn("flex flex-col lg:border-r lg:border-filete lg:pb-10", aberta && "max-lg:hidden")}>
          <h1 className="t-titulo px-4 pt-1 pb-4">Configurações</h1>
          <div role="search" className="px-4 pb-3">
            <label className="relative flex items-center">
              <span className="sr-only">Buscar configuração</span>
              <Search size={18} strokeWidth={1.75} aria-hidden className="pointer-events-none absolute left-4 text-muted-foreground" />
              <input
                type="search"
                value={termo}
                onChange={(e) => setTermo(e.target.value)}
                onKeyDown={(e) => e.key === "Escape" && setTermo("")}
                placeholder="Buscar configuração"
                className="h-11 w-full rounded-full bg-controle-sec pr-11 pl-11 text-[15px] text-foreground transition-[background-color,box-shadow] duration-(--dur-rapida) placeholder:text-muted-foreground hover:bg-controle-sec-hover focus-visible:bg-card [&::-webkit-search-cancel-button]:hidden"
              />
              {termo && (
                <button
                  type="button"
                  onClick={() => setTermo("")}
                  aria-label="Limpar a busca"
                  className="alvo absolute right-2 inline-flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-item-hover hover:text-foreground"
                >
                  <X size={16} aria-hidden />
                </button>
              )}
            </label>
          </div>

          {termo.trim() ? (
            resultados.length ? (
              <ul aria-label="Resultados da busca" className="flex flex-col">
                {resultados.map((r) => {
                  const secao = r.secao ? secoes.find((s) => s.id === r.secao)?.nome : null;
                  const conteudo = (
                    <>
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="text-foreground">{r.titulo}</span>
                        {secao && secao !== r.titulo && <span className="t-legenda">{secao}</span>}
                      </span>
                      {r.externo ? (
                        <ArrowUpRight size={18} strokeWidth={1.75} aria-hidden className="shrink-0 text-muted-foreground" />
                      ) : (
                        <ChevronRight size={18} strokeWidth={1.75} aria-hidden className="shrink-0 text-muted-foreground" />
                      )}
                    </>
                  );
                  return (
                    <li key={`${r.rota}-${r.titulo}`}>
                      {r.externo ? (
                        <a href={r.externo} target="_blank" rel="noopener noreferrer" className={linhaLista}>
                          {conteudo}
                          <span className="sr-only">(abre fora do app)</span>
                        </a>
                      ) : (
                        <button type="button" className={linhaLista} onClick={() => ir(r.rota, r.alvo)}>
                          {conteudo}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              /* texto proposto (§72) */
              <p role="status" className="px-4 py-6 t-legenda">
                Nenhuma configuração encontrada para “{termo.trim()}”.
              </p>
            )
          ) : (
            <ul className="flex flex-col">
              {secoes.map((s) => {
                const ativa = secaoAtiva === s.id;
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => ir(s.id)}
                      aria-current={ativa ? "page" : undefined}
                      className={cn(
                        linhaLista,
                        ativa &&
                          "lg:bg-item-ativo lg:font-medium lg:after:absolute lg:after:inset-y-0 lg:after:-right-px lg:after:w-0.5 lg:after:bg-destaque",
                      )}
                    >
                      <span className="flex-1">{s.nome}</span>
                      <ChevronRight
                        size={18}
                        strokeWidth={1.75}
                        aria-hidden
                        className="shrink-0 text-muted-foreground transition-transform duration-(--dur-base) group-hover:translate-x-0.5 group-hover:text-foreground"
                      />
                    </button>
                  </li>
                );
              })}
              <li>
                {/* Central de Ajuda: sai do app (↗), como no X */}
                <a href={CENTRAL_DE_AJUDA} target="_blank" rel="noopener noreferrer" className={linhaLista}>
                  <span className="flex-1">Central de Ajuda</span>
                  <ArrowUpRight
                    size={18}
                    strokeWidth={1.75}
                    aria-hidden
                    className="shrink-0 text-muted-foreground transition-transform duration-(--dur-base) group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground"
                  />
                  <span className="sr-only">(abre fora do app)</span>
                </a>
              </li>
            </ul>
          )}
        </nav>

        {/* ------------------------------------------------ detalhe */}
        <section aria-labelledby="cfg-titulo" className={cn("min-w-0 pb-10", !aberta && "max-lg:hidden")}>
          <div key={noDetalhe} className="entra">
            {PAGINAS[noDetalhe]!()}
          </div>
        </section>
      </div>
    </NavCtx.Provider>
  );
}
