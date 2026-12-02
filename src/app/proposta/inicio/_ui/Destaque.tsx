"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bookmark, Clock, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";
import { IconeVivo } from "@/components/casa";
import { PONTES } from "../../_casca/rotas";
import { CATEGORIAS, hrefDe, linhasDoTitulo, titulo, type Categoria, type Destaque as DadosDestaque } from "../_dados/catalogo";
import { useSalvos } from "../_dados/salvos";
import { useMovimentoReduzido } from "./movimento";

/* O destaque do Início: tela cheia por baixo do topo, com a prévia real do conteúdo tocando sozinha
   (muda; som e pausa no canto). Cada categoria tem o seu destaque: trocar de categoria faz crossfade
   da mídia (as duas camadas convivem 700 ms) e o texto sobe em cascata. Os filtros de categoria
   (<FiltrosCategoria>) moram depois do "Continue assistindo" (T-024, pedido 63). */

type Camada = { d: DadosDestaque; saindo: boolean; n: number };

export function Destaque({ atual }: { atual: DadosDestaque }) {
  const reduzido = useMovimentoReduzido();
  const [camadas, setCamadas] = useState<Camada[]>([{ d: atual, saindo: false, n: 0 }]);
  const [som, setSom] = useState(false);
  const [pausado, setPausado] = useState(false);
  const [visivel, setVisivel] = useState(true);
  /* Salvar o destaque grava nos Salvos da Minha Casa (pedido 132), o mesmo lugar da aula e das Aulas. */
  const { salvo, alternar } = useSalvos();
  const favorito = salvo(atual.item.id);
  const raiz = useRef<HTMLElement>(null);

  /* Nova categoria: a camada nova entra por cima, a antiga sai e é desmontada depois do fade. */
  useEffect(() => {
    setCamadas((prev) => {
      const topo = prev[prev.length - 1];
      if (topo && topo.d.categoria === atual.categoria && !topo.saindo) return prev;
      return [...prev.filter((c) => !c.saindo).map((c) => ({ ...c, saindo: true })), { d: atual, saindo: false, n: (topo?.n ?? 0) + 1 }];
    });
    const t = window.setTimeout(() => setCamadas((p) => p.filter((c) => !c.saindo)), 760);
    return () => window.clearTimeout(t);
  }, [atual]);

  /* Fora da tela, a prévia para (e volta quando o destaque reaparece, se ninguém pausou). */
  useEffect(() => {
    const el = raiz.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisivel(!!e?.isIntersecting), { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  /* Movimento reduzido: começa parado no quadro. Economia de dados do aparelho também (T-040, performance.md item 3):
     o poster fica, e a prévia só baixa se a pessoa tocar em "Tocar a prévia". */
  useEffect(() => {
    if (reduzido) setPausado(true);
  }, [reduzido]);
  useEffect(() => {
    const c = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (c?.saveData) setPausado(true);
  }, []);

  const tocando = !pausado && visivel;
  const d = atual;

  return (
    <section ref={raiz} aria-label="Em destaque" className="relative isolate flex min-h-[max(580px,88svh)] flex-col overflow-hidden lg:min-h-[max(640px,86svh)]">
      {/* mídia. O pé (T-024, pedido 63) cai para o quase-preto numa rampa longa e some por máscara no fundo da
          página: sem faixa roxa e sem emenda. Véus e máscara em inicio.css, cores em tokens do ui-casa.css. */}
      <div className="ini-mascara-pe absolute inset-0 -z-10 bg-background">
        {camadas.map((c) => (
          <CamadaMidia key={c.n} camada={c} tocando={tocando && !c.saindo} som={som && !c.saindo} />
        ))}
        {/* legibilidade: topo (navegação), esquerda (texto) e o pé */}
        <div aria-hidden className="ini-veu-topo absolute inset-x-0 top-0 h-52" />
        <div aria-hidden className="ini-veu-lado absolute inset-0" />
        <div aria-hidden className="ini-veu-pe absolute inset-0" />
      </div>

      {/* espaço do topo (os filtros de categoria moram depois do "Continue assistindo", T-024) */}
      <div aria-hidden className="h-[calc(var(--topo-h)+var(--e-3))]" />

      {/* texto */}
      <div className="conteudo-casa mt-auto flex items-end justify-between gap-6 pb-10 lg:pb-16">
        <div key={d.categoria} className="ini-texto flex max-w-[64rem] flex-col items-start gap-4">
          {/* rótulo do conteúdo (rotuloDe, proposta de rótulos do §70): o ponto de live só quando é ao vivo */}
          <p className="flex items-center gap-2 text-[12px] font-semibold tracking-[0.08em] text-white uppercase [text-shadow:0_1px_8px_rgb(0_0_0/0.55)]">
            {d.rotulo.aoVivo && <span aria-hidden className={cn("ini-live", d.rotulo.aoVivo === "agendada" && "ini-live-parado")} />}
            <span>
              {d.rotulo.texto.split(" · ")[0]}
              {d.rotulo.texto.includes(" · ") && <span className="text-white/85"> · {d.rotulo.texto.split(" · ").slice(1).join(" · ")}</span>}
            </span>
          </p>
          <h1 className="ini-hero-titulo text-white">
            {linhasDoTitulo(titulo(d.item)).map((l) => (
              <span key={l} className="block sm:whitespace-nowrap">
                {l}
              </span>
            ))}
          </h1>
          <p className="num flex items-center gap-2 text-[14px] font-medium text-white/90">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-[1em] shrink-0" strokeWidth={2} aria-hidden />
              {d.duracao}
            </span>
          </p>
          <div className="mt-2 flex items-center gap-3">
            <Link
              href={hrefDe(d.item)}
              className="alvo pressionar inline-flex h-12 items-center gap-2.5 rounded-full bg-[#f5f2ec] pr-7 pl-6 text-[15px] font-semibold text-[#1f1828] shadow-[inset_0_1px_0_rgb(255_255_255/0.6),0_8px_24px_-10px_rgb(0_0_0/0.6)] transition-colors hover:bg-white"
            >
              <Play size={16} fill="currentColor" strokeWidth={0} aria-hidden />
              Assista já
            </Link>
            <button
              type="button"
              onClick={() => alternar(atual.item.id)}
              aria-pressed={favorito}
              aria-label="Salvar" /* texto proposto (§72): "Salvar"/"Salvo", pedido 132 */
              title={favorito ? "Salvo" : "Salvar"}
              className="ini-redondo alvo size-12"
            >
              <Bookmark size={18} strokeWidth={1.75} fill={favorito ? "currentColor" : "none"} aria-hidden />
            </button>
          </div>
        </div>

        {d.video && (
          <div className="flex shrink-0 items-center gap-2 max-lg:absolute max-lg:top-[calc(var(--topo-h)+var(--e-16))] max-lg:right-(--gutter)">
            <button type="button" onClick={() => setSom((v) => !v)} aria-pressed={som} aria-label={som ? "Tirar o som" : "Ligar o som"} className="ini-redondo alvo size-10">
              {som ? <Volume2 size={16} strokeWidth={1.75} aria-hidden /> : <VolumeX size={16} strokeWidth={1.75} aria-hidden />}
            </button>
            <button type="button" onClick={() => setPausado((v) => !v)} aria-pressed={pausado} aria-label={pausado ? "Tocar a prévia" : "Pausar a prévia"} className="ini-redondo alvo size-10">
              {pausado ? <Play size={15} fill="currentColor" strokeWidth={0} className="translate-x-px" aria-hidden /> : <Pause size={15} fill="currentColor" strokeWidth={0} aria-hidden />}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

/* Filtros de categoria (Todos · Família · Investimentos · Essenciais) e o atalho "Salvos" (pedido 132), sobre o fundo da
   página (T-024, pedido 63: depois do "Continue assistindo"). */
export function FiltrosCategoria({
  categoria,
  irPara,
  mostrarSalvos = true,
}: {
  categoria: Categoria;
  irPara: (c: Categoria) => (e: React.MouseEvent) => void;
  mostrarSalvos?: boolean;
}) {
  return (
    // mais perto das fileiras que filtra do que do "Continue assistindo"
    <div className="conteudo-casa -mb-4 lg:-mb-6">
      <nav aria-label="Categorias" className="flex items-center gap-3">
        <ul className="-mx-(--gutter) flex min-w-0 flex-1 gap-2 overflow-x-auto px-(--gutter) [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {CATEGORIAS.map((c) => {
            const on = c.id === categoria;
            return (
              <li key={c.id} className="shrink-0">
                <a
                  href={c.id === "todos" ? "/proposta/inicio" : `/proposta/inicio/${c.id}`}
                  onClick={irPara(c.id)}
                  aria-current={on ? "page" : undefined}
                  className={cn(
                    "alvo pressionar inline-flex min-h-10 items-center rounded-full border px-4 text-[13.5px] font-medium transition-colors duration-200",
                    on
                      ? "border-foreground/45 bg-card/75 text-foreground"
                      : "border-linha-sutil bg-card/60 text-ink-body hover:border-foreground/30 hover:bg-item-hover hover:text-foreground",
                  )}
                >
                  {c.nome}
                </a>
              </li>
            );
          })}
        </ul>
        {mostrarSalvos && <Link
          href={PONTES.salvos}
          className="alvo inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13.5px] text-ink-body transition-colors hover:bg-item-hover hover:text-foreground"
        >
          <IconeVivo icone={Bookmark} tamanho={16} anim="subir" />
          <span className="max-sm:sr-only">Salvos</span>
        </Link>}
      </nav>
    </div>
  );
}

function CamadaMidia({ camada, tocando, som }: { camada: Camada; tocando: boolean; som: boolean }) {
  const v = useRef<HTMLVideoElement>(null);
  const { d } = camada;

  useEffect(() => {
    const el = v.current;
    if (!el) return;
    el.muted = !som;
    if (tocando) el.play().catch(() => {});
    else el.pause();
  }, [tocando, som]);

  return (
    <div className="ini-camada" data-saindo={camada.saindo || undefined}>
      {d.video ? (
        /* preload="none" (T-040, performance.md item 3): o poster aparece na hora e os 600 KB do vídeo só descem quando
           o play() de cima roda (destaque visível, sem pausa, sem movimento reduzido nem economia de dados). */
        <video ref={v} src={d.video} poster={d.poster} muted loop playsInline preload="none" aria-hidden />
      ) : (
        <img src={d.poster} alt="" />
      )}
    </div>
  );
}
