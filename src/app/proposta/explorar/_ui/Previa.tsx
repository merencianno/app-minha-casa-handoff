"use client";

/* eslint-disable @next/next/no-img-element */
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { capaGrande, hrefDe, linhasDoTitulo, quadro, titulo } from "../../inicio/_dados/catalogo";
import type { Conteudo } from "../../inicio/_dados/tipos";
import { useMovimentoReduzido } from "../../inicio/_ui/movimento";
import { metaDe } from "./dados";

/* A prévia do topo do Explorar (log §70: "deixar um preview alternando. Por horas pode deixar a thumb de fundo
   mesmo, mas depois vai ser o vídeo"). Um carrossel que troca sozinho a cada 7 s, em crossfade de 1,2 s com o
   zoom lento da imagem; a barrinha do item ativo mostra o tempo. Para no hover, com o foco dentro, fora da tela e
   com a aba escondida; com movimento reduzido, começa parado. No celular, arrasta para o lado. */

const DURACAO = 7000;

export type Slide = { item: Conteudo; secao: string };

export function Previa({ slides }: { slides: Slide[] }) {
  const reduzido = useMovimentoReduzido();
  const [ativo, setAtivo] = useState(0);
  const [anterior, setAnterior] = useState<number | null>(null);
  const [pausado, setPausado] = useState(false);
  const [sobre, setSobre] = useState(false);
  const [foco, setFoco] = useState(false);
  const [visivel, setVisivel] = useState(true);
  const [aba, setAba] = useState(true);
  const raiz = useRef<HTMLElement>(null);
  const barra = useRef<HTMLSpanElement>(null);
  const gasto = useRef({ i: 0, ms: 0 });
  const toque = useRef<number | null>(null);
  const n = slides.length;

  useEffect(() => {
    if (reduzido) setPausado(true);
  }, [reduzido]);

  useEffect(() => {
    const el = raiz.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisivel(!!e?.isIntersecting), { threshold: 0.2 });
    io.observe(el);
    const ver = () => setAba(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", ver);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", ver);
    };
  }, []);

  const ir = useCallback(
    (i: number) => {
      setAtivo((atual) => {
        const prox = ((i % n) + n) % n;
        if (prox !== atual) setAnterior(atual);
        return prox;
      });
    },
    [n],
  );

  /* A camada que sai fica montada com o zoom até o fim do crossfade. */
  useEffect(() => {
    if (anterior === null) return;
    const t = window.setTimeout(() => setAnterior(null), 1300);
    return () => window.clearTimeout(t);
  }, [anterior, ativo]);

  const tocando = !pausado && !sobre && !foco && visivel && aba && n > 1;

  /* Relógio do slide: conta o tempo só enquanto toca (pausar e voltar continua de onde parou). */
  useEffect(() => {
    if (gasto.current.i !== ativo) gasto.current = { i: ativo, ms: 0 };
    const pintar = (ms: number) => {
      if (barra.current) barra.current.style.transform = `scaleX(${Math.min(1, ms / DURACAO)})`;
    };
    pintar(gasto.current.ms);
    if (!tocando) return;
    const t0 = performance.now();
    const base = gasto.current.ms;
    let raf = 0;
    const passo = (agora: number) => {
      const ms = base + agora - t0;
      pintar(ms);
      if (ms >= DURACAO) {
        gasto.current = { i: -1, ms: 0 };
        ir(ativo + 1);
        return;
      }
      raf = requestAnimationFrame(passo);
    };
    raf = requestAnimationFrame(passo);
    return () => {
      cancelAnimationFrame(raf);
      if (gasto.current.i === ativo) gasto.current.ms = base + performance.now() - t0;
    };
  }, [ativo, tocando, ir]);

  if (!n) return null;

  return (
    <section
      ref={raiz}
      aria-roledescription="carrossel"
      aria-label="Prévias" /* texto proposto (§70) */
      /* De ponta a ponta, por baixo do topo, no modelo do destaque do Início (T-024, pedido 82): sem raio nem moldura;
         o pé da imagem se funde ao fundo da página por máscara, numa rampa longa. */
      className="ex-previa relative isolate overflow-hidden"
      onPointerEnter={(e) => e.pointerType === "mouse" && setSobre(true)}
      onPointerLeave={() => setSobre(false)}
      onFocus={() => setFoco(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFoco(false);
      }}
      onTouchStart={(e) => (toque.current = e.touches[0]?.clientX ?? null)}
      onTouchEnd={(e) => {
        const x0 = toque.current;
        const x1 = e.changedTouches[0]?.clientX;
        toque.current = null;
        if (x0 == null || x1 == null || Math.abs(x1 - x0) < 48) return;
        ir(ativo + (x1 < x0 ? 1 : -1));
      }}
    >
      {/* mídia: só a camada ativa e a que sai (o resto não carrega à toa) */}
      <div aria-hidden className="ex-previa-mascara absolute inset-0 -z-10">
        {slides.map((sl, i) => {
          const on = i === ativo;
          const sai = i === anterior;
          if (!on && !sai && i !== (ativo + 1) % n) return null;
          return (
            <div key={sl.item.id} className="ex-previa-camada" data-ativo={on || undefined} data-saindo={sai || undefined}>
              <img src={quadro(sl.item) ?? capaGrande(sl.item)} alt="" decoding="async" />
            </div>
          );
        })}
        <div className="ex-previa-veu-topo absolute inset-x-0 top-0 h-52" />
        <div className="ex-previa-veu-lado absolute inset-0" />
        <div className="ex-previa-veu-pe absolute inset-0" />
      </div>

      {/* rótulo de protótipo (não é copy): a prévia ainda é a imagem; o vídeo entra depois (§70) */}
      <p className="absolute top-[calc(var(--topo-h)+var(--e-3))] right-(--gutter) z-10 rounded-full bg-black/55 px-2.5 py-1 text-[10.5px] leading-tight text-white/75 backdrop-blur-md max-sm:right-auto max-sm:left-(--gutter)">
        Prévia em imagem por ora; o vídeo entra depois
      </p>

      <div className="conteudo-casa relative flex h-full flex-col justify-end gap-5 pt-[calc(var(--topo-h)+var(--e-12))] pb-12 lg:pb-20">
        {/* controles antes do texto no DOM (o Tab chega à pausa primeiro); no celular, embaixo do texto */}
        {n > 1 && (
          <div className="order-last flex items-center gap-3 sm:absolute sm:right-(--gutter) sm:bottom-12 lg:bottom-20">
            <button
              type="button"
              onClick={() => setPausado((v) => !v)}
              aria-pressed={pausado}
              /* texto proposto (§70) */
              aria-label={pausado ? "Tocar as prévias" : "Pausar as prévias"}
              className="ex-redondo alvo order-last size-9 sm:order-first"
            >
              {pausado ? <Play size={14} fill="currentColor" strokeWidth={0} className="translate-x-px" aria-hidden /> : <Pause size={14} fill="currentColor" strokeWidth={0} aria-hidden />}
            </button>
            <ol className="flex flex-1 items-center gap-1.5 sm:flex-none" aria-label="Escolher a prévia" /* texto proposto (§70) */>
              {slides.map((sl, i) => (
                <li key={sl.item.id} className="flex-1 sm:flex-none">
                  <button
                    type="button"
                    onClick={() => ir(i)}
                    aria-current={i === ativo ? "true" : undefined}
                    aria-label={`${i + 1} de ${n}: ${titulo(sl.item)}`}
                    className="alvo group/ponto flex h-6 w-full items-center sm:w-8"
                  >
                    <span className={cn("relative block h-[3px] w-full overflow-hidden rounded-full bg-white/25 transition-colors group-hover/ponto:bg-white/45", i < ativo && "bg-white/60")}>
                      {i === ativo && <span ref={barra} className="absolute inset-0 origin-left bg-white" style={{ transform: "scaleX(0)" }} />}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
            <div className="hidden items-center gap-1.5 sm:flex">
              <button type="button" onClick={() => ir(ativo - 1)} aria-label="Prévia anterior" /* texto proposto (§70) */ className="ex-redondo alvo size-9">
                <ChevronLeft size={16} strokeWidth={1.75} aria-hidden />
              </button>
              <button type="button" onClick={() => ir(ativo + 1)} aria-label="Próxima prévia" /* texto proposto (§70) */ className="ex-redondo alvo size-9">
                <ChevronRight size={16} strokeWidth={1.75} aria-hidden />
              </button>
            </div>
          </div>
        )}
        <div aria-live={tocando ? "off" : "polite"} className="min-w-0">
          {slides.map((sl, i) => (
            <div
              key={sl.item.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} de ${n}`}
              hidden={i !== ativo}
              className="ex-previa-texto flex max-w-[40rem] flex-col items-start gap-3"
            >
              <p className="ex-previa-titulo text-white">
                {linhasDoTitulo(titulo(sl.item)).map((l) => (
                  <span key={l} className="block sm:whitespace-nowrap">
                    {l}
                  </span>
                ))}
              </p>
              {/* a seção do Explorar e a meta do catálogo; o replay já diz "Replay" na meta */}
              <p className="num text-[13.5px] font-medium text-white/80">
                {sl.item.tipo === "transmissao" ? (
                  metaDe(sl.item)
                ) : (
                  <>
                    {sl.secao}
                    <span className="text-white/55"> · {metaDe(sl.item)}</span>
                  </>
                )}
              </p>
              {sl.item.descricao && <p className="line-clamp-2 max-w-[34rem] text-[14.5px] leading-relaxed text-white/75 max-md:hidden">{sl.item.descricao}</p>}
              <Link
                href={hrefDe(sl.item)}
                className="alvo pressionar mt-2 inline-flex h-12 items-center gap-2.5 rounded-full bg-[#f5f2ec] pr-7 pl-6 text-[15px] font-semibold text-[#1f1828] shadow-[inset_0_1px_0_rgb(255_255_255/0.6),0_8px_24px_-10px_rgb(0_0_0/0.6)] transition-colors hover:bg-white focus-visible:outline-white"
              >
                <Play size={16} fill="currentColor" strokeWidth={0} aria-hidden />
                Assista já
              </Link>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}
