"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { ancoraSecao, contar, daPrevia, filtrar, secoes, type Formato, type SecaoFiltrada } from "./dados";
import { IndiceChips, IndiceLateral, useAncoraAtiva } from "./Indice";
import { Previa } from "./Previa";
import { Replay, Serie } from "./Serie";
import "./explorar.css";

/* Explorar (T-024, item 32; log §65, §67 e §70). O Início é o que se quer enfatizar agora, numa
   categorização maleável; o Explorar é fixo e completo, e cresce com a plataforma: todas as categorias
   abertas no scroll, cada série com a sua capa e todos os itens dela, sem "ver tudo", e uma busca que procura
   em tudo, de A a Z. Títulos, contagens e descrições são os do catálogo; os poucos rótulos de interface novos
   estão marcados "texto proposto (§70)". */

export function Explorar({ semCapa }: { semCapa: string[] }) {
  const capasQueFaltam = useMemo(() => new Set(semCapa), [semCapa]);
  const todas = useMemo(() => secoes(), []);
  const slides = useMemo(() => daPrevia(), []);
  const [q, setQ] = useState("");
  const [formato, setFormato] = useState<Formato>("todos");
  const busca = useDeferredValue(q);
  const lista = useMemo(() => filtrar(todas, busca, formato), [todas, busca, formato]);
  const filtrando = busca.trim() !== "" || formato !== "todos";
  const ativo = useAncoraAtiva(lista);
  const conteudo = useRef<HTMLDivElement>(null);

  /* A busca mora no endereço (?q=), para voltar e compartilhar. */
  const leu = useRef(false);
  useEffect(() => {
    if (!leu.current) {
      leu.current = true;
      const u = new URLSearchParams(window.location.search);
      setQ(u.get("q") ?? "");
      return;
    }
    const u = new URLSearchParams(window.location.search);
    if (busca.trim()) u.set("q", busca.trim());
    else u.delete("q");
    const qs = u.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}${window.location.hash}`);
  }, [busca]);

  /* Buscou ou trocou o formato lá embaixo: o resultado começa no topo do conteúdo. */
  const mudou = useRef(false);
  useEffect(() => {
    if (!mudou.current) {
      mudou.current = true;
      return;
    }
    const el = conteudo.current;
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: "start" });
  }, [busca, formato]);

  return (
    <div className="flex flex-col gap-10 lg:gap-12">
      {/* a prévia vai de ponta a ponta (pedido 82); o resto fica no container da casa */}
      <Previa slides={slides} />

      <div ref={conteudo} className="ex-ancora conteudo-casa lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10 xl:grid-cols-[16rem_minmax(0,1fr)] xl:gap-14">
        {/* índice (≥ 1024): a busca, o formato e as categorias com as séries */}
        <aside className="hidden lg:block">
          <IndiceLateral lista={lista} ativo={ativo} formato={formato} setFormato={setFormato} busca={<CampoBusca id="ex-busca-lado" valor={q} mudar={setQ} />} />
        </aside>

        <div className="flex min-w-0 flex-col gap-8 lg:gap-10">
          <header className="flex flex-col gap-4">
            {/* texto proposto (§70) */}
            <h1 className="t-display text-foreground">Aulas</h1>
            <div className="lg:hidden">
              <CampoBusca id="ex-busca" valor={q} mudar={setQ} />
            </div>
          </header>

          {filtrando && (
            <p className="t-legenda num -mt-4 lg:-mt-6" aria-live="polite">
              {/* texto proposto (§70) */}
              {contar(lista)} {contar(lista) === 1 ? "resultado" : "resultados"}
              {busca.trim() && <> para “{busca.trim()}”</>}
            </p>
          )}

          {/* índice (< 1024): chips presos sob o topo */}
          {lista.length > 0 && <IndiceChips lista={lista} ativo={ativo} formato={formato} setFormato={setFormato} />}

          {lista.length ? (
            <div className="flex min-w-0 flex-col gap-16 lg:gap-20">
              {lista.map((s) => (
                <SecaoExplorar key={s.id} secao={s} semCapa={capasQueFaltam} />
              ))}
            </div>
          ) : (
            <Vazio
              termo={busca.trim()}
              limpar={() => {
                setQ("");
                setFormato("todos");
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- Busca ---------- */

function CampoBusca({ id, valor, mudar }: { id: string; valor: string; mudar: (v: string) => void }) {
  const campo = useRef<HTMLInputElement>(null);
  return (
    <div role="search" className="relative w-full">
      {/* texto proposto (§70) */}
      <label htmlFor={id} className="sr-only">
        Buscar nas Aulas
      </label>
      <Search size={18} strokeWidth={1.75} aria-hidden className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted-foreground" />
      <input
        ref={campo}
        id={id}
        type="search"
        value={valor}
        onChange={(e) => mudar(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && valor) {
            e.preventDefault();
            mudar("");
          }
        }}
        placeholder="Buscar em tudo" /* texto proposto (§70) */
        autoComplete="off"
        spellCheck={false}
        className="h-11 w-full rounded-full bg-controle-sec pr-11 pl-11 text-[15px] text-foreground transition-colors outline-none placeholder:text-muted-foreground hover:bg-controle-sec-hover focus-visible:bg-controle-sec-hover [&::-webkit-search-cancel-button]:hidden"
      />
      {valor && (
        <button
          type="button"
          onClick={() => {
            mudar("");
            campo.current?.focus();
          }}
          aria-label="Limpar a busca" /* texto proposto (§70) */
          className="alvo absolute top-1/2 right-1.5 grid size-8 -translate-y-1/2 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-item-hover hover:text-foreground"
        >
          <X size={16} strokeWidth={1.75} aria-hidden />
        </button>
      )}
    </div>
  );
}

function Vazio({ termo, limpar }: { termo: string; limpar: () => void }) {
  return (
    <div className="flex flex-col items-start gap-4 py-10" aria-live="polite">
      {/* texto proposto (§70) */}
      <p className="t-subtitulo text-foreground">{termo ? <>Nada encontrado para “{termo}”.</> : "Nada encontrado."}</p>
      <button
        type="button"
        onClick={limpar}
        className="alvo pressionar inline-flex h-9 items-center rounded-full bg-controle-sec px-4 text-[14px] text-foreground transition-colors hover:bg-controle-sec-hover"
      >
        Limpar a busca
      </button>
    </div>
  );
}

/* ---------- Seção ---------- */

function SecaoExplorar({ secao, semCapa }: { secao: SecaoFiltrada; semCapa: Set<string> }) {
  const tId = `${ancoraSecao(secao.id)}-t`;
  return (
    <section id={ancoraSecao(secao.id)} data-ancora-secao={secao.id} aria-labelledby={tId} className="ex-ancora flex flex-col gap-6 lg:gap-8">
      <h2 id={tId} tabIndex={-1} className="t-titulo flex items-center gap-3 text-foreground outline-none">
        <span aria-hidden className="size-2 shrink-0 rotate-45 bg-detalhe" />
        {secao.nome}
      </h2>
      {secao.filtradas.length > 0 && (
        <div className="flex flex-col gap-12 lg:gap-14">
          {secao.filtradas.map((f) => (
            <Serie key={f.serie.id} serie={f.serie} itens={f.itens} inteira={f.inteira} secao={secao.id} semCapa={semCapa} />
          ))}
        </div>
      )}
      {secao.soltos.length > 0 && (
        <ul className={cn("grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4")}>
          {secao.soltos.map((t) => (
            <li key={t.id} className="min-w-0">
              <Replay item={t} semCapa={semCapa} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
