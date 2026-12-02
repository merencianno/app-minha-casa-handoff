"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Angry, AudioLines, Bookmark, Check, ChevronLeft, Frown, Gauge, Laugh, Meh, MessagesSquare, Play, Smile } from "lucide-react";
import { cn } from "@/lib/utils";
import { IconeVivo } from "@/components/casa";
import { PONTES } from "../../_casca/rotas";
import {
  capa,
  capaGrande,
  categoriaDe,
  CATEGORIAS,
  colecoes,
  curta,
  ehAudio,
  fracao,
  hrefDe,
  metaColecao,
  previa,
  quadro,
  relogio,
} from "../_dados/catalogo";
import { useSalvos } from "../_dados/salvos";
import type { Conteudo } from "../_dados/tipos";
import { AulaV2 } from "./AulaV2";
import { cascata } from "./Fileira";
import { AulaV3 } from "./aula/AulaV3";
import { useVersaoAula } from "./versao";
import "./inicio.css";

/* A aula (T-011), com a referência do Linear ("Conversations on quality", print 12): vídeo grande com
   o título sobre a imagem, à esquerda, e embaixo a tira de aulas do módulo com miniatura e rosto, em
   entrada escalonada. Ações do produto: Concluir, Favoritar ("Nos favoritos", hoje "Salvar"/"Salvo", pedido 132), velocidade; avaliação de
   cinco rostos; "Nos essenciais". Pontes: Discutir no Fórum; Abrir transcrição no Charlie (se houver).
   Celular: vídeo no topo, de ponta a ponta, e as ações numa barra logo abaixo. */

/** Título que vive na arte da capa (o produto marca "título na arte"); aqui ele sai da imagem e vira texto. */
const TITULO_NA_ARTE: Record<string, { eyebrow: string; linhas: string[] }> = {
  "70": { eyebrow: "A filosofia prática · Aula 1", linhas: ["Crie e viva", "o seu próprio sistema"] },
};

const VELOCIDADES = [1, 1.25, 1.5, 2, 0.75] as const;
const NOMES_CAT: Record<string, string> = Object.fromEntries(CATEGORIAS.map((c) => [c.id, c.nome]));

/** A aula: a v3, a partir do original (T-025, call de 14/10), por padrão; "A estrela é o comentário" (Aulas v2, pedido
    118) com `?versao=2`; a antiga com `?versao=1`. */
export function Aula({ item, raiz }: { item: Conteudo; raiz: Conteudo }) {
  const versao = useVersaoAula();
  if (versao === 1) return <AulaAtual item={item} raiz={raiz} />;
  if (versao === 2) return <AulaV2 item={item} raiz={raiz} />;
  return <AulaV3 item={item} raiz={raiz} />;
}

function AulaAtual({ item, raiz }: { item: Conteudo; raiz: Conteudo }) {
  const video = useRef<HTMLVideoElement>(null);
  const [tocando, setTocando] = useState(false);
  const [vel, setVel] = useState<(typeof VELOCIDADES)[number]>(1);
  const { salvo, alternar } = useSalvos();
  const favorito = salvo(item.id);
  const [concluida, setConcluida] = useState(!!item.progresso?.concluida);
  const [nota, setNota] = useState<number | null>(null);

  const cat = categoriaDe(raiz);
  const umaSo = (raiz.filhos?.length ?? 0) <= 1;
  const arte = TITULO_NA_ARTE[item.id];
  const fundo = quadro(item) ?? (umaSo ? quadro(raiz) : null);
  const poster = fundo ?? capaGrande(item);
  const fonte = previa(item) ?? previa(raiz);
  const sobreImagem = !!fundo; // sem quadro limpo, a capa já traz o título cozido
  const eyebrow = arte?.eyebrow ?? (raiz === item ? NOMES_CAT[cat ?? ""] ?? "Mentoria" : `${raiz.nome} · ${rotuloNumero(item, raiz)}`);
  const ehAula = item.tipo === "aula";
  const rotuloConcluir = concluida ? (ehAula ? "Concluída" : "Concluído") : ehAula ? "Concluir aula" : "Concluir";

  useEffect(() => {
    if (video.current) video.current.playbackRate = vel;
  }, [vel]);

  const tocar = () => {
    const v = video.current;
    if (!v) return;
    setTocando(true);
    v.playbackRate = vel;
    v.play().catch(() => setTocando(false));
  };
  const proximaVel = () => setVel((v) => VELOCIDADES[(VELOCIDADES.indexOf(v) + 1) % VELOCIDADES.length]!);
  const velTexto = vel.toFixed(2);

  /* Tira: as aulas do módulo; numa série de uma aula só, a tira são os essenciais (o produto põe "Nos essenciais" ao lado). */
  const essenciais = colecoes("essenciais");
  const tiraDoModulo = !umaSo;
  const tira = tiraDoModulo ? raiz.filhos! : cat === "essenciais" ? essenciais : colecoes(cat === "familia" || cat === "investimentos" ? cat : "essenciais");
  const tituloTira = tiraDoModulo ? raiz.nome : cat === "essenciais" || !cat ? "Nos essenciais" : `Em ${NOMES_CAT[cat]}`;
  const lateral = tiraDoModulo || cat !== "essenciais" ? essenciais.filter((e) => e.id !== raiz.id).slice(0, 3) : [];

  const voltar = cat && cat !== "essenciais" ? `/proposta/inicio/${cat}` : cat === "essenciais" ? "/proposta/inicio/essenciais" : "/proposta/inicio";

  return (
    <div className="flex flex-col gap-8 pb-8 lg:gap-12">
      <Link href={voltar} className="alvo -mb-2 inline-flex h-8 w-fit items-center gap-1 rounded-full pr-3 pl-1.5 text-[13.5px] text-ink-body transition-colors hover:bg-item-hover hover:text-foreground max-lg:hidden">
        <IconeVivo icone={ChevronLeft} tamanho={16} anim="voltar" />
        Início
      </Link>

      {/* ---------- vídeo ---------- */}
      {/* T-040: no celular e no tablet o vídeo (e a barra de ações) ficam presos logo abaixo do topo ao rolar a página; no
          computador nada muda (lá o mini player já cuida disso). */}
      <section aria-label="Vídeo da aula" className="-mx-(--gutter) -mt-6 max-lg:sticky max-lg:top-(--topo-h) max-lg:z-20 max-lg:bg-background lg:mx-0 lg:mt-0">
        <div className="relative isolate aspect-video overflow-hidden bg-black lg:rounded-painel-lg lg:shadow-[0_32px_80px_-32px_rgb(0_0_0/0.8),inset_0_0_0_1px_rgb(255_255_255/0.06)]">
          {fonte ? (
            <video
              ref={video}
              src={fonte}
              poster={poster}
              playsInline
              preload="metadata"
              controls={tocando}
              onPause={() => video.current?.ended && setTocando(false)}
              className="absolute inset-0 size-full object-cover"
              aria-label={`Prévia de ${raiz.nome}`}
            />
          ) : (
            <img src={poster} alt="" className="absolute inset-0 size-full object-cover" />
          )}

          {!tocando && (
            <>
              {sobreImagem && (
                <div aria-hidden className="absolute inset-0 bg-[linear-gradient(90deg,rgb(var(--noite-funda)/0.88)_0%,rgb(var(--noite-funda)/0.55)_30%,transparent_58%)] max-sm:bg-[linear-gradient(0deg,rgb(var(--noite-funda)/0.9)_0%,transparent_70%)]" />
              )}
              {sobreImagem && (
                <div className="ini-texto absolute bottom-[12%] left-[6%] flex max-w-[46%] flex-col gap-3 max-sm:right-20 max-sm:bottom-4 max-sm:left-4 max-sm:max-w-none max-sm:gap-1.5">
                  <p className="text-[11px] font-medium tracking-[0.32em] text-white/70 uppercase max-sm:tracking-[0.14em]">{eyebrow}</p>
                  <h1 className="ouro-arte font-display text-[clamp(1.5rem,4.4vw,3.6rem)] leading-[1.02] font-light tracking-[-0.02em] [font-variation-settings:'SOFT'_50]">
                    {(arte?.linhas ?? [item.nome]).map((l) => (
                      <span key={l} className="block sm:whitespace-nowrap">
                        {l}
                      </span>
                    ))}
                  </h1>
                </div>
              )}
              <button
                type="button"
                onClick={fonte ? tocar : undefined}
                disabled={!fonte}
                aria-label={fonte ? "Assistir" : "Vídeo indisponível na proposta"}
                className={cn(
                  "group/play absolute grid size-16 place-items-center rounded-full bg-[#f5f2ec] text-[#1f1828] shadow-[0_12px_40px_-8px_rgb(0_0_0/0.7)] transition-transform duration-200 ease-(--ease-mola) hover:scale-105 active:scale-95 lg:size-20",
                  sobreImagem ? "top-1/2 left-[62%] -translate-x-1/2 -translate-y-1/2 max-sm:top-auto max-sm:right-4 max-sm:bottom-4 max-sm:left-auto max-sm:size-12 max-sm:translate-x-0 max-sm:translate-y-0" : "top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2",
                )}
              >
                <Play size={26} fill="currentColor" strokeWidth={0} className="translate-x-0.5" aria-hidden />
              </button>
              <button
                type="button"
                onClick={proximaVel}
                aria-label={`Velocidade ${vel.toLocaleString("pt-BR")}x. Trocar`}
                className="num absolute top-3 left-3 inline-flex h-8 items-center rounded-full bg-black/55 px-3 text-[12.5px] font-medium text-white/90 backdrop-blur-md transition-colors hover:bg-black/70 max-lg:hidden"
              >
                {velTexto}
              </button>
              {fonte && (
                <span className="absolute top-3 right-3 rounded-full bg-black/55 px-2.5 py-1 text-[10.5px] text-white/75 backdrop-blur-md">
                  prévia real<span className="max-sm:hidden"> · substituto do vídeo da aula</span>
                </span>
              )}
            </>
          )}
        </div>

        {/* celular: ações em barra, logo abaixo do vídeo */}
        <div className="grid grid-cols-4 border-b border-linha-sutil px-1 lg:hidden" role="toolbar" aria-label="Ações da aula">
          <BotaoBarra on={concluida} onClick={() => setConcluida((v) => !v)} icone={<Check size={20} strokeWidth={1.75} />} rotulo={concluida ? rotuloConcluir : "Concluir"} />
          <BotaoBarra on={favorito} onClick={() => alternar(item.id)} icone={<Bookmark size={20} strokeWidth={1.75} fill={favorito ? "currentColor" : "none"} />} rotulo={favorito ? "Salvo" : "Salvar"} />
          <BotaoBarra onClick={proximaVel} icone={<Gauge size={20} strokeWidth={1.75} />} rotulo={`${velTexto}x`} rotuloAria={`Velocidade ${vel.toLocaleString("pt-BR")}x`} />
          <BotaoBarra href="/proposta/forum" icone={<MessagesSquare size={20} strokeWidth={1.75} />} rotulo="Fórum" rotuloAria="Discutir no Fórum" />
        </div>
      </section>

      {/* ---------- tira (Linear): miniatura e rosto, entrada escalonada ---------- */}
      <section aria-labelledby="tira-t" className="flex flex-col gap-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="tira-t" className="t-subtitulo flex items-center gap-2.5">
            <span aria-hidden className="size-[7px] shrink-0 rotate-45 bg-detalhe" />
            {tituloTira}
          </h2>
          {tiraDoModulo && <span className="t-legenda num">{metaColecao(raiz)}</span>}
        </div>
        <ol className="-mx-(--gutter) flex snap-x gap-3 overflow-x-auto scroll-px-(--gutter) px-(--gutter) pb-2 [scrollbar-width:none] sm:gap-4 [&::-webkit-scrollbar]:hidden">
          {tira.map((t, k) => {
            const ehAtual = tiraDoModulo ? t.id === item.id : t.id === raiz.id;
            return (
              <li key={t.id} className="entra w-[11.5rem] shrink-0 snap-start sm:w-[13.5rem]" style={cascata(k, 120)}>
                <Link
                  href={hrefDe(t)}
                  aria-current={ehAtual ? "true" : undefined}
                  className={cn("group/ep flex flex-col gap-2 rounded-[14px] p-1.5 transition-colors", ehAtual ? "bg-item-ativo" : "hover:bg-item-hover")}
                >
                  <span className="relative block aspect-video overflow-hidden rounded-[10px] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.06)]">
                    <img src={capa(t)} alt="" loading="lazy" className={cn("absolute inset-0 size-full object-cover transition-[transform,filter] duration-300 group-hover/ep:scale-[1.03]", !ehAtual && "brightness-[0.82] group-hover/ep:brightness-100")} />
                    {fracao(t) > 0 && (
                      <span className="absolute inset-x-0 bottom-0 h-[3px] bg-white/18" aria-hidden>
                        <span className="block h-full bg-primary" style={{ width: `${Math.max(3, fracao(t) * 100)}%` }} />
                      </span>
                    )}
                    {ehAtual && <span className="absolute top-1.5 left-1.5 rounded-full bg-[#f5f2ec] px-2 py-0.5 text-[10.5px] font-semibold text-[#1f1828]">Assistindo</span>}
                  </span>
                  <span className="flex flex-col gap-0.5 px-1 pb-1">
                    {tiraDoModulo && (
                      <span className="text-[10.5px] font-medium tracking-[0.12em] text-muted-foreground uppercase">{rotuloNumero(t, raiz)}</span>
                    )}
                    <span className={cn("line-clamp-2 text-[13.5px] leading-snug", ehAtual ? "text-foreground" : "text-ink-body group-hover/ep:text-foreground")}>
                      {tiraDoModulo ? semNumero(t.nome) : t.nome}
                    </span>
                    <span className="t-legenda num text-[12px]">{tiraDoModulo ? (t.duracaoS ? curta(t.duracaoS) : null) : metaColecao(t)}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      </section>

      {/* ---------- texto, ações, avaliação, essenciais ---------- */}
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-16">
        <div className="flex min-w-0 flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="flex flex-wrap items-center gap-2.5 text-[13.5px] text-muted-foreground">
              {cat && (
                <span className="inline-flex h-6 items-center rounded-full bg-destaque-suave px-2.5 text-[11.5px] font-medium text-destaque">{NOMES_CAT[cat]}</span>
              )}
              <span className="num">
                {raiz !== item ? `${raiz.nome} · ` : ""}
                {item.duracaoS ? relogio(item.duracaoS) : ehAudio(item) ? "Áudio" : ""}
              </span>
            </p>
            <div className="flex items-center gap-2 max-lg:hidden">
              <button
                type="button"
                onClick={() => alternar(item.id)}
                aria-pressed={favorito}
                className="alvo pressionar inline-flex h-10 items-center gap-2 rounded-full bg-controle-sec px-4 text-[14px] text-foreground transition-colors hover:bg-controle-sec-hover"
              >
                <Bookmark size={16} strokeWidth={1.75} fill={favorito ? "currentColor" : "none"} className={cn(favorito && "text-primary")} aria-hidden />
                {favorito ? "Salvo" : "Salvar"}
              </button>
              <button
                type="button"
                onClick={() => setConcluida((v) => !v)}
                aria-pressed={concluida}
                aria-label={concluida ? "Concluída. Clique para desmarcar" : undefined}
                className={cn(
                  "alvo pressionar inline-flex h-10 items-center gap-2 rounded-full px-5 text-[14px] font-semibold transition-colors",
                  concluida ? "bg-controle-sec text-foreground hover:bg-controle-sec-hover" : "btn-ouro",
                )}
              >
                <Check size={16} strokeWidth={2.25} aria-hidden />
                {rotuloConcluir}
              </button>
            </div>
          </div>

          <h2 className="t-titulo max-w-[44rem] text-foreground">{item.nome}</h2>
          {item.descricao && <p className="t-corpo max-w-[68ch] text-[15.5px]">{item.descricao}</p>}

          <div className="flex flex-wrap gap-2 pt-1">
            <Link href="/proposta/forum" className="alvo pressionar inline-flex h-10 items-center gap-2 rounded-full bg-controle-sec px-4 text-[14px] text-foreground transition-colors hover:bg-controle-sec-hover">
              <IconeVivo icone={MessagesSquare} tamanho={16} />
              Discutir no Fórum
            </Link>
            {item.transcricao && (
              <Link href="/proposta/charlie/transcritor" className="alvo pressionar inline-flex h-10 items-center gap-2 rounded-full bg-controle-sec px-4 text-[14px] text-foreground transition-colors hover:bg-controle-sec-hover">
                <IconeVivo icone={AudioLines} tamanho={16} />
                Abrir transcrição no Charlie
              </Link>
            )}
          </div>
        </div>

        <aside className="flex flex-col gap-10">
          <Avaliacao nota={nota} setNota={setNota} />
          {lateral.length > 0 && (
            <section aria-labelledby="ess-t" className="flex flex-col gap-3">
              <h2 id="ess-t" className="t-subtitulo">
                Nos essenciais
              </h2>
              <ul className="flex flex-col gap-1">
                {lateral.map((e, k) => (
                  <li key={e.id} className="entra" style={cascata(k, 200)}>
                    <Link href={hrefDe(e)} className="group/ess -mx-2 flex items-center gap-3 rounded-controle-lg p-2 transition-colors hover:bg-item-hover">
                      <img src={capa(e)} alt="" loading="lazy" className="aspect-video w-28 shrink-0 rounded-[8px] object-cover shadow-[inset_0_0_0_1px_rgb(255_255_255/0.06)]" />
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <span className="t-card text-[14px] text-foreground">{e.nome}</span>
                        <span className="t-legenda num">{metaColecao(e)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}

function rotuloNumero(t: Conteudo, raiz: Conteudo) {
  const m = /^(Aula \d+|Bônus|\d{3}|\d+\))/.exec(t.nome);
  if (m) return m[1]!.replace(")", "").replace(/^(\d{3})$/, "Episódio $1").replace(/^(\d+)$/, "Nº $1");
  const i = (raiz.filhos ?? []).indexOf(t);
  return i >= 0 ? `Aula ${i + 1}` : "Aula";
}
function semNumero(nome: string) {
  return nome.replace(/^(Aula \d+\s*-\s*|Bônus\s*-\s*|\d{3}\s*-\s*|\d+\)\s*)/, "");
}

function BotaoBarra({
  icone,
  rotulo,
  rotuloAria,
  on,
  onClick,
  href,
}: {
  icone: React.ReactNode;
  rotulo: string;
  rotuloAria?: string;
  on?: boolean;
  onClick?: () => void;
  href?: string;
}) {
  const cls = cn(
    "flex min-h-14 flex-col items-center justify-center gap-1 rounded-controle-lg text-[11.5px] transition-colors active:bg-item-hover",
    on ? "text-primary" : "text-ink-body",
  );
  if (href)
    return (
      <Link href={href} className={cls} aria-label={rotuloAria}>
        {icone}
        <span aria-hidden={rotuloAria ? true : undefined}>{rotulo}</span>
      </Link>
    );
  return (
    <button type="button" onClick={onClick} aria-pressed={on} aria-label={rotuloAria} className={cls}>
      {icone}
      <span aria-hidden={rotuloAria ? true : undefined}>{rotulo}</span>
    </button>
  );
}

/* Avaliação: os cinco rostos do produto, do vermelho ao verde. */
const ROSTOS = [
  { Icone: Angry, nome: "Ruim", cor: "#e5675e" },
  { Icone: Frown, nome: "Fraco", cor: "#e39a7e" },
  { Icone: Meh, nome: "Ok", cor: "#e3c88f" },
  { Icone: Smile, nome: "Bom", cor: "#9fcf9a" },
  { Icone: Laugh, nome: "Ótimo", cor: "#6fcf9f" },
];

function Avaliacao({ nota, setNota }: { nota: number | null; setNota: (n: number) => void }) {
  return (
    <fieldset className="flex flex-col gap-1 rounded-painel bg-card/70 p-5">
      <legend className="float-left t-card text-foreground">Como você avalia este conteúdo?</legend>
      <p className="clear-left t-legenda">Leva um segundo e ajuda o Ícaro.</p>
      <div role="radiogroup" aria-label="Sua nota" className="mt-3 flex gap-2">
        {ROSTOS.map(({ Icone, nome, cor }, i) => {
          const on = nota === i;
          return (
            <button
              key={nome}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={nome}
              onClick={() => setNota(i)}
              className={cn("ini-rosto alvo grid size-11 place-items-center rounded-full", nota !== null && !on && "opacity-45")}
              style={{ color: cor, background: `color-mix(in srgb, ${cor} ${on ? 26 : 12}%, transparent)`, boxShadow: on ? `inset 0 0 0 1.5px ${cor}` : undefined }}
            >
              <Icone size={22} strokeWidth={1.6} aria-hidden />
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
