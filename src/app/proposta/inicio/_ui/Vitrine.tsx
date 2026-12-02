"use client";

/* eslint-disable @next/next/no-img-element */
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowDownUp, AudioLines, Bookmark, ChevronDown, ChevronLeft, ChevronRight, CircleDashed, Clock, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { dataBR, ORDENS, type Ordem, type Slide } from "../_dados/catalogo";
import { useSalvos } from "../_dados/salvos";
import { useMovimentoReduzido } from "./movimento";

/* A hero do Início e das categorias (Figma, §J68 itens 8 e 14). Até quatro prévias em ciclo, como na Netflix: cada
   uma abre na capa; depois de 3,5 s, se houver prévia, o vídeo entra por cima em loop mudo até a vez da próxima, e o
   ciclo recomeça. Controles discretos, sem círculo nem vidro: anterior e próximo em volta dos traços de progresso,
   pausar (volta à capa e segura o ciclo) e o som. Os professores (a composição do §J50) ficam à direita, no meio da
   altura. Movimento reduzido: fica na capa, sem ciclo. Substitui o <Destaque> (que fica no arquivo, sem uso). */

const CAPA_MS = 3500;
const SO_CAPA_MS = 10000;
const COM_VIDEO_MS = CAPA_MS + 12000;

export function Vitrine({ slides }: { slides: Slide[] }) {
  const reduzido = useMovimentoReduzido();
  const [i, setI] = useState(0);
  const [pausado, setPausado] = useState(false);
  const [visivel, setVisivel] = useState(true);
  const [som, setSom] = useState(false);
  const [noVideo, setNoVideo] = useState(false);
  /* Salvar grava nos Salvos da Minha Casa (pedido 132; junção do §136): o mesmo lugar das Aulas e da aula. */
  const { salvo, alternar: alternarSalvo } = useSalvos();
  const raiz = useRef<HTMLElement>(null);
  const decorrido = useRef(0);
  const barra = useRef<HTMLSpanElement>(null);
  const toque = useRef<{ x: number; y: number } | null>(null);

  const s = slides[i]!;
  const n = slides.length;
  const duracao = s.video ? COM_VIDEO_MS : SO_CAPA_MS;
  const rodando = !pausado && visivel && n > 0;

  const ir = useCallback(
    (k: number) => {
      decorrido.current = 0;
      barra.current?.style.setProperty("--p", "0");
      setNoVideo(false);
      setI(((k % n) + n) % n);
    },
    [n],
  );

  /* Movimento reduzido: começa (e fica) na capa. */
  useEffect(() => {
    if (reduzido) setPausado(true);
  }, [reduzido]);

  /* Fora da tela ou com a aba escondida, o ciclo e a prévia param. */
  useEffect(() => {
    const el = raiz.current;
    if (!el) return;
    let naTela = true;
    const ver = () => setVisivel(naTela && document.visibilityState === "visible");
    const io = new IntersectionObserver(([e]) => {
      naTela = !!e?.isIntersecting;
      ver();
    }, { threshold: 0.2 });
    io.observe(el);
    document.addEventListener("visibilitychange", ver);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", ver);
    };
  }, []);

  /* O relógio do slide: a capa por 3,5 s, depois a prévia (se houver), e o próximo. */
  useEffect(() => {
    if (!rodando) return;
    let ultimo = performance.now();
    let raf = requestAnimationFrame(function tique(t) {
      decorrido.current += t - ultimo;
      ultimo = t;
      if (s.video && decorrido.current >= CAPA_MS) setNoVideo(true);
      barra.current?.style.setProperty("--p", String(Math.min(1, decorrido.current / duracao)));
      if (n > 1 && decorrido.current >= duracao) {
        ir(i + 1);
        return;
      }
      if (n === 1 && decorrido.current >= duracao) decorrido.current = CAPA_MS;
      raf = requestAnimationFrame(tique);
    });
    return () => cancelAnimationFrame(raf);
  }, [rodando, i, s.video, duracao, n, ir]);

  /* Pausar volta à capa estática; tocar retoma de onde o relógio parou. */
  const alternar = () => {
    const p = !pausado;
    setPausado(p);
    if (p) setNoVideo(false);
    else if (s.video && decorrido.current >= CAPA_MS) setNoVideo(true);
  };

  /* §331 (T-040): ao rolar, a cor de fundo da plataforma sobe por cima do vídeo (--rolar, 0 → 1 em 60% da hero), e a
     tela segue sem emenda para as fileiras, no claro e no escuro. */
  useEffect(() => {
    const el = raiz.current;
    if (!el) return;
    let raf = 0;
    const medir = () => {
      raf = 0;
      const h = el.offsetHeight || 1;
      el.style.setProperty("--rolar", String(Math.min(1, Math.max(0, window.scrollY / (h * 0.6)))));
    };
    const pedir = () => { if (!raf) raf = requestAnimationFrame(medir); };
    medir();
    window.addEventListener("scroll", pedir, { passive: true });
    return () => {
      window.removeEventListener("scroll", pedir);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const favorito = salvo(s.item.id);

  return (
    <section
      ref={raiz}
      aria-roledescription="carrossel"
      aria-label="Em destaque"
      data-pausado={!rodando || undefined}
      className="vt relative isolate flex min-h-[max(560px,100svh)] touch-pan-y flex-col overflow-hidden"
      onPointerDown={(e) => {
        if (e.pointerType !== "mouse") toque.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerUp={(e) => {
        const t = toque.current;
        toque.current = null;
        if (!t) return;
        const dx = e.clientX - t.x;
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(e.clientY - t.y) * 1.5) ir(i + (dx < 0 ? 1 : -1));
      }}
    >
      {/* mídia: as capas de todos os slides empilhadas (crossfade); a prévia só no slide da vez */}
      <div className="ini-mascara-pe absolute inset-0 -z-10 bg-background">
        {slides.map((sl, k) => (
          <Camada key={sl.item.id} slide={sl} ativa={k === i} noVideo={k === i && noVideo && rodando} som={som} />
        ))}
        <div aria-hidden className="ini-veu-topo absolute inset-x-0 top-0 h-52" />
        <div aria-hidden className="ini-veu-lado absolute inset-0" />
        <div aria-hidden className="ini-veu-pe absolute inset-0" />
        <div aria-hidden className="vt-veu-dir absolute inset-0" data-on={(!!s.professores && (!s.video || (noVideo && rodando))) || undefined} />
      </div>

      <div aria-hidden className="h-[calc(var(--topo-h)+var(--e-3))]" />

      {/* professores: à direita, no meio da altura, na margem do conteúdo (§J50) */}
      {/* na capa, a arte já mostra as pessoas: os nomes entram junto com a prévia (sem prévia, ficam desde o início) */}
      {s.professores && (
        <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 max-lg:hidden">
          <div className="conteudo-casa flex justify-end">
            <Professores key={s.item.id} lista={s.professores} aceso={!s.video || (noVideo && rodando)} />
          </div>
        </div>
      )}

      <div
        className="conteudo-casa mt-auto flex items-end justify-between gap-8 pb-[178px] max-lg:flex-col max-lg:items-stretch max-lg:gap-6 lg:pb-[218px]"
        role="group"
        aria-roledescription="slide"
        aria-label={`${i + 1} de ${n}`}
      >
        <div key={s.item.id} className="ini-texto flex max-w-[46rem] flex-col items-start gap-3.5">
          {s.professores && <ProfessoresCompactos lista={s.professores} />}
          <p className="vt-sobre">
            {s.novo && <span className="vt-novo">Novo</span>}
            {s.sobre.map((p, k) => (
              <span key={p} className="contents">
                {k > 0 && <span aria-hidden className="vt-sobre-ponto">·</span>}
                <span>{p}</span>
              </span>
            ))}
          </p>
          <h1 className="vt-titulo text-white">
            {/* "Aposente-se" não quebra no hífen */}
            {s.titulo.split(/(\S+-\S+)/).map((p, k) => (k % 2 ? <span key={k} className="whitespace-nowrap">{p}</span> : p))}
          </h1>
          <Meta slide={s} />
          <div className="mt-2 flex items-center gap-3">
            <Link
              href={s.href}
              className="alvo pressionar inline-flex h-12 items-center gap-2.5 rounded-full bg-[#f5f2ec] pr-7 pl-6 text-[15px] font-semibold text-[#1f1828] shadow-[inset_0_1px_0_rgb(255_255_255/0.6),0_8px_24px_-10px_rgb(0_0_0/0.6)] transition-colors hover:bg-white"
            >
              <Play size={16} fill="currentColor" strokeWidth={0} aria-hidden />
              Assista já
            </Link>
            <button
              type="button"
              onClick={() => alternarSalvo(s.item.id)}
              aria-pressed={favorito}
              aria-label="Salvar" /* texto proposto (§72): "Salvar"/"Salvo", pedido 132 */
              title={favorito ? "Salvo" : "Salvar"}
              className="ini-redondo alvo size-12"
            >
              <Bookmark size={18} strokeWidth={1.75} fill={favorito ? "currentColor" : "none"} aria-hidden />
            </button>
          </div>
        </div>

        {/* controles discretos: som e pausa; anterior, os traços de progresso e próximo */}
        <div className="vt-controles flex shrink-0 items-center max-lg:justify-between">
          <div className="flex items-center gap-0.5 lg:order-1 lg:mr-5">
            <button type="button" onClick={alternar} aria-pressed={pausado} aria-label={pausado ? "Tocar o destaque" : "Pausar o destaque"} title={pausado ? "Tocar" : "Pausar"} className="vt-botao">
              {pausado ? <Play size={19} strokeWidth={1.6} aria-hidden /> : <Pause size={19} strokeWidth={1.6} aria-hidden />}
            </button>
            <button
              type="button"
              onClick={() => setSom((v) => !v)}
              aria-pressed={som}
              aria-label={som ? "Tirar o som" : "Ligar o som"}
              title={som ? "Tirar o som" : "Ligar o som"}
              className={cn("vt-botao", !s.video && "invisible")}
              tabIndex={s.video ? undefined : -1}
            >
              {som ? <Volume2 size={19} strokeWidth={1.6} aria-hidden /> : <VolumeX size={19} strokeWidth={1.6} aria-hidden />}
            </button>
          </div>
          {n > 1 && (
            <div className="flex items-center lg:order-2">
              <button type="button" onClick={() => ir(i - 1)} aria-label="Destaque anterior" title="Anterior" className="vt-botao">
                <ChevronLeft size={21} strokeWidth={1.5} aria-hidden />
              </button>
              <div className="flex items-center gap-1.5 px-1.5">
                {slides.map((sl, k) => (
                  <button key={sl.item.id} type="button" onClick={() => ir(k)} aria-label={`Destaque ${k + 1} de ${n}`} aria-current={k === i ? "true" : undefined} className="vt-traco">
                    <span ref={k === i ? barra : undefined} />
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => ir(i + 1)} aria-label="Próximo destaque" title="Próximo" className="vt-botao">
                <ChevronRight size={21} strokeWidth={1.5} aria-hidden />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/* ---------- Mídia de um slide ---------- */

function Camada({ slide, ativa, noVideo, som }: { slide: Slide; ativa: boolean; noVideo: boolean; som: boolean }) {
  const v = useRef<HTMLVideoElement>(null);
  const [pronto, setPronto] = useState(false);
  /* sem arte nem quadro, a capa é o primeiro quadro da própria prévia */
  const capaNoVideo = !slide.arte && !slide.quadro && !!slide.video;

  /* o vídeo começa a carregar antes da hidratação: o loadeddata pode ter passado antes do React ouvir */
  useEffect(() => {
    if ((v.current?.readyState ?? 0) >= 2) setPronto(true);
  }, [ativa]);

  useEffect(() => {
    const el = v.current;
    if (!el) return;
    el.muted = !som;
    if (noVideo) el.play().catch(() => {});
    else {
      el.pause();
      if (!ativa || capaNoVideo) el.currentTime = 0;
    }
  }, [noVideo, som, ativa, capaNoVideo]);

  return (
    <div className="vt-camada" data-ativa={ativa || undefined} aria-hidden>
      {slide.arte && <img src={slide.arte} alt="" className="vt-arte" style={{ "--corte": slide.corte, "--foco-arte": slide.focoArte } as React.CSSProperties} />}
      {!slide.arte && slide.quadro && <img src={slide.quadro} alt="" className="vt-cheia" style={{ "--foco": slide.foco } as React.CSSProperties} />}
      {slide.video && (
        <video
          ref={v}
          src={slide.video}
          muted
          loop
          playsInline
          preload={ativa ? "auto" : "none"}
          onLoadedData={() => setPronto(true)}
          className="vt-cheia vt-video"
          style={{ "--foco": slide.foco } as React.CSSProperties}
          data-visivel={(pronto && ativa && (noVideo || capaNoVideo)) || undefined}
        />
      )}
    </div>
  );
}

/* ---------- Texto ---------- */

function Meta({ slide: s }: { slide: Slide }) {
  const partes: React.ReactNode[] = [];
  if (s.transmissao)
    partes.push(
      <span key="tr" className="vt-transmissao">
        <span aria-hidden className={cn("ini-live", s.transmissao !== "agora" && "ini-live-parado")} />
        {s.transmissao === "agora" ? "Ao vivo" : s.transmissao === "agendada" ? `Ao vivo · ${dataBR(s.item.agendadaEm!)}` : "Transmissão gravada"}
      </span>,
    );
  if (s.formato)
    partes.push(
      <span key="fo" className="inline-flex items-center gap-1.5">
        {s.formato === "audio" ? <AudioLines className="size-[1.05em] shrink-0" strokeWidth={1.75} aria-hidden /> : <CircleDashed className="size-[1em] shrink-0" strokeWidth={1.75} aria-hidden />}
        {s.formato === "audio" ? "Áudio" : "Stories"}
      </span>,
    );
  s.meta.forEach((m, k) =>
    partes.push(
      <span key={`m${k}`} className="inline-flex items-center gap-1.5">
        {k === s.meta.length - 1 && /\d\s*(h|min)/.test(m) && <Clock className="size-[1em] shrink-0" strokeWidth={1.75} aria-hidden />}
        {m}
      </span>,
    ),
  );
  if (!partes.length) return null;
  return (
    <p className="num flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[14px] font-medium text-white/88 [text-shadow:0_1px_8px_rgb(0_0_0/0.5)]">
      {partes.map((p, k) => (
        <span key={k} className="contents">
          {k > 0 && <span aria-hidden className="text-white/40">·</span>}
          {p}
        </span>
      ))}
    </p>
  );
}

/* ---------- Professores (a composição do §J50, espelhada para a margem direita) ---------- */

function Professores({ lista, aceso }: { lista: NonNullable<Slide["professores"]>; aceso: boolean }) {
  return (
    <ul className="vt-professores flex flex-col items-end gap-4" data-aceso={aceso || undefined} aria-label="Professores">
      {lista.map((p) => (
        <li key={p.nome} className="flex items-center gap-4">
          <span className="text-[clamp(0.85rem,1.05vw,1rem)] font-semibold tracking-[0.06em] text-white uppercase [text-shadow:0_1px_10px_rgb(0_0_0/0.6)]">{p.nome}</span>
          {p.foto ? (
            <img src={p.foto} alt="" className="aspect-[4/5] h-[clamp(3.5rem,5.2vw,4.75rem)] shrink-0 rounded-lg object-cover object-top shadow-[0_10px_28px_-10px_rgb(0_0_0/0.85)]" />
          ) : (
            <span aria-hidden className="aspect-[4/5] h-[clamp(3.5rem,5.2vw,4.75rem)] shrink-0 rounded-lg bg-white/10" />
          )}
        </li>
      ))}
    </ul>
  );
}

/** No celular, os professores vão juntos do texto, lado a lado e pequenos. */
function ProfessoresCompactos({ lista }: { lista: NonNullable<Slide["professores"]> }) {
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-2 lg:hidden" aria-label="Professores">
      {lista.map((p) => (
        <li key={p.nome} className="flex items-center gap-2">
          {p.foto && <img src={p.foto} alt="" className="aspect-[4/5] h-9 shrink-0 rounded-md object-cover object-top" />}
          <span className="text-[11.5px] font-semibold tracking-[0.06em] text-white uppercase">{p.nome}</span>
        </li>
      ))}
    </ul>
  );
}

/* ---------- Ordem das páginas de categoria (§J68 item 14) ---------- */

export function Ordenacao({ ordem, mudar }: { ordem: Ordem; mudar: (o: Ordem) => void }) {
  const atual = ORDENS.find((o) => o.id === ordem)!;
  const gatilho = useRef<HTMLButtonElement>(null);
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        ref={gatilho}
        aria-label={`Ordem: ${atual.nome}. Trocar`}
        className="vt-ordem alvo inline-flex h-8 items-center gap-2 rounded-full px-3 text-[13.5px] text-ink-body transition-colors outline-none hover:bg-item-hover hover:text-foreground data-[state=open]:bg-item-hover data-[state=open]:text-foreground"
      >
        <ArrowDownUp size={15} strokeWidth={1.75} aria-hidden className="text-muted-foreground" />
        {atual.nome}
        <ChevronDown size={14} strokeWidth={1.75} aria-hidden className="vt-ordem-seta -ml-0.5 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={6}
        className="vt-menu w-auto min-w-44"
        /* o foco volta ao gatilho sem acender o anel depois de um clique */
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          gatilho.current?.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
        }}
      >
        <DropdownMenuRadioGroup value={ordem} onValueChange={(v) => mudar(v as Ordem)}>
          {ORDENS.map((o) => (
            <DropdownMenuRadioItem key={o.id} value={o.id} className="vt-menu-item">
              {o.nome}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
