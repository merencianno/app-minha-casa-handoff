"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { AREAS, AUTORES, DISCUSSOES, LIMITES } from "../_dados/forum";
import { area, autor, discussao, tempo } from "./formato";
import { useForum } from "./estado";
import { Avatar, rotaPerfil } from "./Pessoa";
import { PontoArea, rotaArea, rotaDiscussao, rotaPost } from "./Colunas";
import { ADecidir } from "./ADecidir";
import { btnSecundario } from "./Post";

/* Busca (#agora/buscar[/termo]): ≥ 2 letras, filtros por tipo com contagem, termo realçado,
   até 20 por vez. Textos literais; "nunca respostas" contradiz o filtro "Respostas" (a decidir). */

type Tipo = "discussoes" | "posts" | "respostas" | "pessoas" | "areas";
type Resultado = { tipo: Tipo; id: string; titulo: string; trecho?: string; meta: React.ReactNode; href: string; lead: React.ReactNode };

const FILTROS: [Tipo | "tudo", string][] = [
  ["tudo", "Tudo"],
  ["discussoes", "Discussões"],
  ["posts", "Posts"],
  ["respostas", "Respostas"],
  ["pessoas", "Pessoas"],
  ["areas", "Áreas"],
];

const NOTA_RESPOSTAS =
  "A frase diz que a busca nunca varre respostas, mas o código tem o filtro “Respostas” e devolve respostas. Ou a frase muda, ou o filtro sai.";

const norm = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** Realça o termo no texto (ignorando acento e caixa). */
function Realce({ texto, termo }: { texto: string; termo: string }) {
  const n = norm(texto);
  const t = norm(termo);
  const partes: React.ReactNode[] = [];
  let i = 0;
  let k = 0;
  while (t && (k = n.indexOf(t, i)) !== -1) {
    partes.push(texto.slice(i, k));
    partes.push(
      <mark key={k} className="rounded-[3px] bg-[#f4e3a8] px-0.5 text-foreground">
        {texto.slice(k, k + t.length)}
      </mark>,
    );
    i = k + t.length;
  }
  partes.push(texto.slice(i));
  return <>{partes}</>;
}

/** Trecho em volta da primeira ocorrência. */
function recorte(texto: string, termo: string, raio = 90) {
  const k = norm(texto).indexOf(norm(termo));
  if (k < 0) return texto.slice(0, raio * 2);
  const ini = Math.max(0, k - raio);
  return (ini > 0 ? "…" : "") + texto.slice(ini, k + termo.length + raio) + (k + termo.length + raio < texto.length ? "…" : "");
}

export function Busca({ inicial = "" }: { inicial?: string }) {
  const f = useForum();
  const [termo, setTermo] = useState(inicial);
  const [filtro, setFiltro] = useState<Tipo | "tudo">("tudo");
  const [procurando, setProcurando] = useState(false);
  const [buscado, setBuscado] = useState(inicial);

  useEffect(() => {
    if (termo === buscado) return;
    setProcurando(true);
    const t = setTimeout(() => {
      setBuscado(termo);
      setProcurando(false);
      /* Site estático (T-020): só a URL muda, sem pedir ao servidor uma página por termo. */
      window.history.replaceState(null, "", `/proposta/forum/buscar${termo.trim() ? `/${encodeURIComponent(termo.trim())}` : ""}`);
    }, 280);
    return () => clearTimeout(t);
  }, [termo, buscado]);

  const resultados = useMemo<Resultado[]>(() => {
    const t = norm(buscado.trim());
    if (t.length < LIMITES.buscaMinLetras) return [];
    const tem = (...xs: (string | null | undefined)[]) => xs.some((x) => x && norm(x).includes(t));
    const r: Resultado[] = [];
    DISCUSSOES.filter((d) => tem(d.titulo, d.descricao)).forEach((d) =>
      r.push({
        tipo: "discussoes",
        id: d.id,
        titulo: d.titulo,
        trecho: d.descricao,
        href: rotaDiscussao(d.id),
        lead: <PontoArea slug={d.areaSlug} className="mt-2 size-2.5" />,
        meta: <>Discussão · {area(d.areaSlug)?.nome}</>,
      }),
    );
    f.posts
      .filter((p) => tem(p.titulo, p.corpo, p.publicacao?.titulo, p.publicacao?.trecho))
      .forEach((p) => {
        const base = [p.titulo, p.corpo, p.publicacao?.titulo, p.publicacao?.trecho].find((x) => x && norm(x).includes(t)) ?? p.corpo;
        r.push({
          tipo: "posts",
          id: p.id,
          titulo: p.titulo ?? p.publicacao?.titulo ?? autor(p.autorId).nome,
          trecho: recorte(base === p.titulo ? p.corpo : base, buscado),
          href: rotaPost(p.id),
          lead: <Avatar id={p.autorId} tamanho={28} />,
          meta: (
            <>
              {p.publicacao ? "Estudo" : "Post"} · {autor(p.autorId).nome} · {discussao(p.discussaoId)?.titulo} · {tempo(p.criadoMin)}
            </>
          ),
        });
      });
    f.respostas
      .filter((x) => !x.oculta && tem(x.corpo))
      .forEach((x) =>
        r.push({
          tipo: "respostas",
          id: x.id,
          titulo: autor(x.autorId).nome,
          trecho: recorte(x.corpo, buscado),
          href: `${rotaPost(x.postId)}/${x.id}`,
          lead: <Avatar id={x.autorId} tamanho={28} />,
          meta: <>Resposta · {tempo(x.minutos)}</>,
        }),
      );
    AUTORES.filter((a) => tem(a.nome, a.arroba, a.bio)).forEach((a) =>
      r.push({
        tipo: "pessoas",
        id: a.id,
        titulo: a.nome,
        trecho: a.bio,
        href: rotaPerfil(a.id),
        lead: <Avatar id={a.id} tamanho={28} presenca />,
        meta: <>@{a.arroba}</>,
      }),
    );
    AREAS.filter((a) => tem(a.nome, a.descricao)).forEach((a) =>
      r.push({
        tipo: "areas",
        id: a.id,
        titulo: a.nome,
        trecho: a.descricao,
        href: rotaArea(a.slug),
        lead: <PontoArea slug={a.slug} className="mt-2 size-2.5" />,
        meta: <>Macro-área</>,
      }),
    );
    return r;
  }, [buscado, f.posts, f.respostas]);

  const contagem = (t: Tipo | "tudo") => (t === "tudo" ? resultados.length : resultados.filter((r) => r.tipo === t).length);
  const visiveis = (filtro === "tudo" ? resultados : resultados.filter((r) => r.tipo === filtro)).slice(0, LIMITES.buscaMaxResultados);
  const curto = buscado.trim().length < LIMITES.buscaMinLetras;
  const q = buscado.trim();

  return (
    <div className="forum-coluna mx-auto flex w-full max-w-[720px] flex-col gap-6">
      <h1 className="sr-only">Buscar no Fórum</h1>
      <label className="flex h-14 items-center gap-3 rounded-full bg-card px-5 shadow-suave focus-within:shadow-[0_0_0_1px_var(--ring),var(--sombra-1)]">
        <Search size={20} strokeWidth={1.75} className="shrink-0 text-muted-foreground" aria-hidden />
        <input
          autoFocus
          data-sem-anel
          value={termo}
          onChange={(e) => setTermo(e.target.value)}
          placeholder="O que você procura no Fórum?"
          aria-label="Buscar no Fórum"
          className="h-full min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-muted-foreground"
        />
        {termo && (
          <button
            type="button"
            onClick={() => setTermo("")}
            aria-label={`Esquecer a busca por ${termo}`}
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-item-hover hover:text-foreground"
          >
            <X size={16} aria-hidden />
          </button>
        )}
      </label>

      {procurando ? (
        <p className="py-10 text-center t-legenda" aria-live="polite">
          Procurando…
        </p>
      ) : curto ? (
        <div className="flex flex-col items-center gap-2 py-14 text-center">
          <h2 className="t-card">Escreva pelo menos duas letras.</h2>
          <p className="max-w-[52ch] t-legenda">
            A busca varre título, texto, estudos publicados, discussões, áreas e pessoas — nunca respostas, nunca mensagens.
            <ADecidir nota={NOTA_RESPOSTAS} />
          </p>
        </div>
      ) : resultados.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-14 text-center">
          <p className="num t-legenda">0 resultados para «{q}»</p>
          <h2 className="t-subtitulo">Nada encontrado por «{q}».</h2>
          <p className="max-w-[56ch] t-legenda">
            A busca varre título, texto, estudos, discussões, áreas e pessoas — nunca respostas, nunca mensagens. Tente outra
            palavra, ou abra a discussão que está faltando.
            <ADecidir nota={NOTA_RESPOSTAS} />
          </p>
          <button type="button" onClick={() => f.abrirCompositor({ tipo: "nova-discussao", areaSlug: "off-topic" })} className={cn(btnSecundario, "mt-3")}>
            Abrir discussão
          </button>
        </div>
      ) : (
        <section className="flex flex-col gap-4" aria-live="polite">
          <p className="num t-legenda">
            {resultados.length} {resultados.length === 1 ? "resultado" : "resultados"} para «{q}»
          </p>
          <div role="tablist" aria-label="Filtrar por tipo" className="-mx-(--gutter) flex gap-2 overflow-x-auto px-(--gutter) [scrollbar-width:none] sm:mx-0 sm:px-0">
            {FILTROS.map(([id, nome]) => {
              const n = contagem(id);
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={filtro === id}
                  onClick={() => setFiltro(id)}
                  disabled={n === 0 && id !== "tudo"}
                  className={cn(
                    "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] transition-colors disabled:opacity-40",
                    filtro === id ? "bg-foreground font-medium text-background" : "bg-controle-sec text-ink-body hover:bg-controle-sec-hover",
                  )}
                >
                  {nome}
                  <span className={cn("num text-[11.5px]", filtro === id ? "opacity-70" : "text-muted-foreground")}>{n}</span>
                </button>
              );
            })}
          </div>
          <ul className="flex flex-col gap-1">
            {visiveis.map((r) => (
              <li key={`${r.tipo}-${r.id}`}>
                <Link href={r.href} className="-mx-3 flex gap-3 rounded-painel px-3 py-3 transition-colors hover:bg-card">
                  <span className="flex w-7 shrink-0 justify-center">{r.lead}</span>
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="t-card">
                      <Realce texto={r.titulo} termo={q} />
                    </span>
                    {r.trecho && (
                      <span className="line-clamp-2 text-[14px] leading-[1.5] text-ink-body">
                        <Realce texto={r.trecho} termo={q} />
                      </span>
                    )}
                    <span className="t-legenda">{r.meta}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
