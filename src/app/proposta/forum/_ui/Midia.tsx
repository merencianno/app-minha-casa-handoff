"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, ChevronLeft, ChevronRight, ImageIcon, Link2, Play } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { IconeVivo } from "@/components/casa";
import { gifPorId, type ImagemDoForum, type MidiaDoPost, type PostDoForum, type PublicacaoDeEstudo } from "../_dados/forum";
import { PONTES } from "../../_casca/rotas";
import { area, contagem, encerra } from "./formato";
import { useForum } from "./estado";

/* O espaço de mídia do original (SlotDeMidia.jsx; agora.css §2.5–2.7): uma faixa por post, 16 px abaixo do texto. "Sangra
   o que se olha, não sangra o que se lê": imagem, álbum, vídeo e cartão de link vão de borda a borda do cartão, sem
   raio; enquete e estudo respeitam o recuo. As cores e os ícones são os da casa. */

/** De borda a borda do cartão (o recuo do cartão é 16 no celular e 20 a partir de 821). */
/* §379: a mídia recuada 20 × k da borda do card e arredondada em 32 × k, como a capa do card do Figma (q49) */
export const SANGRA = "sangra-j";

/** Proporção da imagem no cartão: a nativa, presa entre 4:5 e 1,91:1 (SlotDeMidia.jsx:50-64). */
const proporcaoDe = (img: ImagemDoForum) => Math.max(1 / 1.91, Math.min(img.altura / img.largura, 1.25));

/** Imagem do mock (sem arquivo): moldura neutra com a descrição, rotulada como exemplo. Com `src` (a que se anexa no
    compositor), a imagem de verdade. */
export function ImagemExemplo({ img, className, livre = false }: { img: ImagemDoForum; className?: string; livre?: boolean }) {
  const estilo = livre ? undefined : { aspectRatio: `1 / ${proporcaoDe(img)}` };
  if (img.src)
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={img.src} alt={img.alt} className={cn("block w-full object-cover", className)} style={estilo} />
    );
  return (
    <figure
      className={cn("relative m-0 w-full overflow-hidden bg-[linear-gradient(160deg,#e6ebf3,#d5dce8)] dark:bg-[linear-gradient(160deg,#20242d,#171a21)]", className)}
      style={estilo}
    >
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center text-[#5d6779] dark:text-[#a4abb8]">
        <ImageIcon size={24} strokeWidth={1.5} aria-hidden />
        <figcaption className="max-w-[36ch] text-[12.5px] leading-snug">{img.alt}</figcaption>
        <span className="text-[11px] opacity-70">imagem de exemplo</span>
      </div>
    </figure>
  );
}

/** Álbum de 2 a 5 fotos: o mosaico fixo do original (agora.css:2482-2498), com 2 px entre as fotos. */
function Album({ imagens }: { imagens: ImagemDoForum[] }) {
  const n = Math.min(imagens.length, 5);
  const fotos = imagens.slice(0, n === 5 ? 4 : n);
  const paisagem = imagens[0].largura >= imagens[0].altura;
  const grade =
    n === 2
      ? paisagem
        ? "grid-cols-2 aspect-[2/1]"
        : "grid-rows-2 aspect-square"
      : n === 3
        ? "grid-cols-[2fr_1fr] grid-rows-2 aspect-[3/2]"
        : "grid-cols-2 grid-rows-2 aspect-square";
  /* T-040 (§349): tocar numa foto abre o álbum por cima, com as setas e o contador; Esc ou fora fecha */
  const [aberta, setAberta] = useState<number | null>(null);
  const atual = aberta === null ? null : imagens[aberta];
  const ir = (d: number) => setAberta((a) => (a === null ? a : (a + d + imagens.length) % imagens.length));
  return (
    <>
      <div className={cn("grid gap-0.5 bg-filete", grade)}>
        {fotos.map((img, i) => (
          <button
            key={img.id}
            type="button"
            onClick={() => setAberta(i)}
            aria-label={`Abrir o álbum na foto ${i + 1} de ${imagens.length}: ${img.alt}`}
            className={cn("group/foto relative min-h-0 cursor-zoom-in overflow-hidden", n === 3 && i === 0 && "row-span-2")}
          >
            <ImagemExemplo img={img} livre className="absolute inset-0 h-full transition-transform duration-500 group-hover/foto:scale-[1.03]" />
            {n === 5 && i === 3 && (
              <span className="absolute inset-0 flex items-center justify-center bg-black/45 text-[24px] leading-none font-medium text-white">+1</span>
            )}
          </button>
        ))}
      </div>
      <Dialog open={aberta !== null} onOpenChange={(v) => !v && setAberta(null)}>
        <DialogContent
          className="max-w-[min(92vw,1100px)] gap-0 overflow-hidden rounded-[18px] border-0 bg-black p-0 sm:max-w-[min(92vw,1100px)]"
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") ir(1);
            if (e.key === "ArrowLeft") ir(-1);
          }}
        >
          <DialogTitle className="sr-only">Álbum</DialogTitle>
          <DialogDescription className="sr-only">{atual?.alt}</DialogDescription>
          {atual && <ImagemExemplo img={atual} livre className="max-h-[80vh] object-contain" />}
          {imagens.length > 1 && (
            <>
              <button type="button" onClick={() => ir(-1)} aria-label="Foto anterior" className="absolute top-1/2 left-3 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-white backdrop-blur hover:bg-black/75">
                <ChevronLeft size={22} aria-hidden />
              </button>
              <button type="button" onClick={() => ir(1)} aria-label="Próxima foto" className="absolute top-1/2 right-3 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-white backdrop-blur hover:bg-black/75">
                <ChevronRight size={22} aria-hidden />
              </button>
              <span className="num absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/55 px-3 py-1 text-[12.5px] text-white backdrop-blur">
                {(aberta ?? 0) + 1} / {imagens.length}
              </span>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function Enquete({ post, midia }: { post: PostDoForum; midia: Extract<MidiaDoPost, { tipo: "enquete" }> }) {
  const f = useForum();
  const voto = f.votoEm(post.id);
  const encerrada = midia.encerraEmMin <= 0;
  const opcoes = midia.opcoes.map((o) => ({ ...o, votos: o.votos + (voto === o.id && midia.meuVotoId !== o.id ? 1 : 0) }));
  const total = opcoes.reduce((s, o) => s + o.votos, 0);
  const mostra = !!voto || encerrada;
  return (
    <div className="flex flex-col gap-2">
      {/* As opções do original (agora.css:2608-2640): largura total, 44 de altura, borda de 1 px e raio 8, 500 14/1.4.
          Antes do voto, sem percentual; depois, a barra por trás do texto (400 ms) e o percentual à direita. */}
      <ul className="m-0 flex list-none flex-col gap-2 p-0" aria-label={post.titulo ?? post.corpo}>
        {opcoes.map((o) => {
          const pct = total ? Math.round((o.votos / total) * 100) : 0;
          const meu = voto === o.id;
          return (
            <li key={o.id}>
              <button
                type="button"
                disabled={mostra}
                onClick={() => f.votar(post.id, o.id)}
                aria-pressed={meu}
                className={cn(
                  "relative flex min-h-11 w-full items-center gap-2.5 overflow-hidden rounded-[8px] border bg-card px-3.5 py-2 text-left text-[14px] leading-[1.4] font-medium text-foreground transition-colors",
                  meu ? "border-destaque" : "border-[var(--input)]",
                  !mostra && "hover:border-foreground/40",
                )}
              >
                {mostra && (
                  <span
                    aria-hidden
                    className={cn("absolute inset-y-0 left-0 transition-[width] duration-[400ms] ease-(--ease-out)", meu ? "bg-destaque/20" : "bg-destaque/10")}
                    style={{ width: `${pct}%` }}
                  />
                )}
                <span className="relative flex-1">{o.texto}</span>
                {meu && <Check size={16} className="relative text-destaque" aria-hidden />}
                {mostra && <span className="relative text-[14px] leading-none font-medium tabular-nums">{pct}%</span>}
              </button>
            </li>
          );
        })}
      </ul>
      <p className="m-0 text-[13px] leading-[1.4] text-muted-foreground">
        <span className="tabular-nums">
          {contagem(total)} {total === 1 ? "voto" : "votos"}
        </span>{" "}
        · {encerra(midia.encerraEmMin)}
        {voto && " · Seu voto está registrado"}
      </p>
    </div>
  );
}

/** O cartão de link com prévia do original (CartaoDeLink.jsx; agora.css:2562-2598): de borda a borda, a imagem em
    1,91:1 (até 400), e embaixo o domínio em cima (700 10,5, caixa alta), o título 17/500 em 2 linhas e a descrição 13/400
    em 2 linhas (sem descrição, a URL curta). Sem imagem, a faixa compacta de 84 com o glifo do link. Abre em nova aba. */
export function CartaoDeLink({ m, className }: { m: Extract<MidiaDoPost, { tipo: "link" }>; className?: string }) {
  const urlCurta = m.url.replace(/^https?:\/\//, "").replace(/\/$/, "").slice(0, 58);
  const texto = (
    <span className={cn("flex min-w-0 flex-col", m.imagem ? "border-t border-linha-sutil px-4 py-3" : "justify-center px-4 py-2")}>
      <span className="mb-[5px] truncate text-[10.5px] leading-none font-bold tracking-[0.14em] text-muted-foreground uppercase">
        {m.nativo ? "No Charlie" : m.dominio}
      </span>
      <span className="line-clamp-2 text-[17px] leading-[1.35] font-medium text-foreground group-hover:underline group-hover:underline-offset-2">
        {m.titulo}
      </span>
      <span className="mt-[3px] line-clamp-2 text-[13px] leading-[1.45] text-muted-foreground">{m.descricao || urlCurta}</span>
    </span>
  );
  return (
    <a href={m.url} target={m.nativo ? undefined : "_blank"} rel={m.nativo ? undefined : "noopener noreferrer"} className={cn("group block bg-card", className)}>
      {m.imagem ? (
        <>
          <ImagemExemplo img={m.imagem} livre className="aspect-[1.91/1] max-h-[400px]" />
          {texto}
        </>
      ) : (
        <span className="flex h-[84px] items-stretch">
          <span className="flex w-[84px] shrink-0 items-center justify-center bg-controle-sec text-muted-foreground">
            <Link2 size={26} strokeWidth={1.5} aria-hidden />
          </span>
          {texto}
        </span>
      )}
    </a>
  );
}

/** O estudo publicado no feed (SlotDeMidia.jsx:421-453; agora.css:2660-2678): sem sangria, fio de 1 px, raio 8, recuo
    20; "ESTUDO" no destaque, o título 21/500, o trecho em itálico 16/1,5 (3 linhas) e a meta. Ponte para o Charlie. */
export function CartaoEstudo({ pub, areaSlug, inteiro = false }: { pub: PublicacaoDeEstudo; areaSlug?: string; inteiro?: boolean }) {
  if (inteiro) return <EstudoNaConversa pub={pub} />;
  return (
    <Link href={PONTES.estudo(pub.id)} className="group mt-4 flex flex-col rounded-[8px] border border-filete bg-card p-5 transition-colors hover:bg-item-hover">
      <span className="text-[10.5px] leading-none font-bold tracking-[0.14em] text-destaque uppercase">Estudo</span>
      <span className="mt-2.5 font-display text-[21px] leading-[1.25] font-medium tracking-[-0.03em] text-balance text-foreground group-hover:underline group-hover:underline-offset-2">
        {pub.titulo}
      </span>
      <span className="mt-2 line-clamp-3 text-[16px] leading-[1.5] text-muted-foreground italic">{pub.trecho}</span>
      <span className="mt-3.5 flex flex-wrap items-center gap-x-1.5 text-[13px] leading-[1.4] text-muted-foreground">
        <span>{pub.escopo === "texto" ? "só o texto" : "completo, com marcações e notas"}</span>
        <span aria-hidden>·</span>
        <span className="tabular-nums">{pub.tempoLeituraMin} min de leitura</span>
        {pub.notas > 0 && (
          <>
            <span aria-hidden>·</span>
            <span className="tabular-nums">
              {pub.notas} {pub.notas === 1 ? "nota" : "notas"}
            </span>
          </>
        )}
        {areaSlug && (
          <>
            <span aria-hidden>·</span>
            <span>{area(areaSlug)?.nome}</span>
          </>
        )}
        <span className="ml-auto inline-flex items-center gap-1 font-medium text-destaque">
          No Charlie <IconeVivo icone={ArrowUpRight} tamanho={16} anim="deslocar" className="size-3.5" />
        </span>
      </span>
    </Link>
  );
}

/** No post aberto: o estudo inteiro, com o escopo e a escolha de como mostrar (Conversa.jsx:532-668). */
function EstudoNaConversa({ pub }: { pub: PublicacaoDeEstudo }) {
  const [aberto, setAberto] = useState(false);
  const [modo, setModo] = useState<"limpo" | "notas">("limpo");
  return (
    <div className="mt-4 flex flex-col gap-3 rounded-[8px] border border-filete p-5">
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted-foreground">
        <span className="text-[10.5px] leading-none font-bold tracking-[0.14em] text-destaque uppercase">Estudo</span>
        <span aria-hidden>·</span>
        <span>{pub.escopo === "texto" ? "Apenas o texto" : "Na íntegra"}</span>
        <span aria-hidden>·</span>
        <span className="tabular-nums">{pub.tempoLeituraMin} min de leitura</span>
        {pub.notas > 0 && (
          <>
            <span aria-hidden>·</span>
            <span className="tabular-nums">{pub.notas} notas</span>
          </>
        )}
        <Link href={PONTES.estudo(pub.id)} className="ml-auto inline-flex h-6 items-center gap-1 text-[12.5px] font-medium text-destaque hover:underline">
          No Charlie <IconeVivo icone={ArrowUpRight} tamanho={16} anim="deslocar" className="size-3" />
        </Link>
      </span>
      <span className="font-display text-[21px] leading-[1.25] font-medium tracking-[-0.03em] text-balance">{pub.titulo}</span>
      {pub.escopo === "completo" && (
        <div role="radiogroup" aria-label="Como mostrar o estudo" className="inline-flex h-8 w-fit items-center rounded-full bg-controle-sec p-0.5">
          {(
            [
              ["limpo", "Texto limpo"],
              ["notas", "Com marcações e notas de quem escreveu"],
            ] as const
          ).map(([id, nome]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={modo === id}
              onClick={() => setModo(id)}
              className={cn("h-7 rounded-full px-3 text-[12.5px]", modo === id ? "bg-card font-medium shadow-suave" : "text-muted-foreground")}
            >
              {nome}
            </button>
          ))}
        </div>
      )}
      <p className={cn("m-0 text-[17px] leading-[1.75] text-ink-body", !aberto && "line-clamp-4")}>{pub.trecho}</p>
      <button type="button" onClick={() => setAberto(!aberto)} className="w-fit text-[13.5px] font-medium hover:underline">
        {aberto ? "Recolher o texto" : "Ler tudo"}
      </button>
    </div>
  );
}

/** Mostra a capa antes do clique; o iframe só carrega quando a pessoa escolhe reproduzir. */
export function VideoYoutube({ id, inicio, titulo, capa, className }: { id: string; inicio?: number; titulo?: string; capa?: string; className?: string }) {
  const [reproduzindo, setReproduzindo] = useState(false);
  const url = `https://www.youtube.com/watch?v=${id}${inicio ? `&t=${inicio}s` : ""}`;
  return (
    <div className={cn("w-full bg-card", className)}>
      <div className="relative aspect-video w-full overflow-hidden bg-black">
        {reproduzindo ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${id}?rel=0&autoplay=1${inicio ? `&start=${inicio}` : ""}`}
            title={titulo || "Reprodutor incorporado"}
            allow="autoplay; accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
            className="absolute inset-0 size-full border-0"
          />
        ) : (
          <button type="button" onClick={() => setReproduzindo(true)}
            aria-label={`Reproduzir ${titulo || "vídeo"} no Fórum`}
            className="group absolute inset-0 flex size-full items-center justify-center overflow-hidden text-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={capa || "/charlie/proposta/imagem/01-mesa-caderno-16x9-v1-codex.webp"} alt="" loading="lazy"
              className="absolute inset-0 size-full object-cover transition-transform duration-300 group-hover:scale-[1.02]" />
            <span className="absolute inset-0 bg-black/15 transition-colors group-hover:bg-black/25" aria-hidden />
            <span className="relative inline-flex size-16 items-center justify-center rounded-full bg-black/70 shadow-lg transition-transform group-hover:scale-[1.06]">
              <Play size={27} fill="currentColor" className="translate-x-0.5" aria-hidden />
            </span>
          </button>
        )}
      </div>
      <a href={url} target="_blank" rel="noopener noreferrer"
        className="flex min-h-10 items-center justify-between gap-2 border-t border-filete px-4 py-2 text-[12.5px] font-medium text-muted-foreground hover:text-foreground">
        <span className="min-w-0 truncate">{titulo || "Vídeo no YouTube"}</span>
        <span className="inline-flex shrink-0 items-center gap-1">Abrir no YouTube <ArrowUpRight size={14} aria-hidden /></span>
      </a>
    </div>
  );
}

export function MidiaDoPostView({ post }: { post: PostDoForum }) {
  const m = post.midia;
  if (!m) return null;
  const sangra = cn("mt-4", SANGRA);
  switch (m.tipo) {
    case "imagem":
      return (
        <div className={sangra}>
          <ImagemExemplo img={m.imagens[0]} className="max-h-[70vh] min-[821px]:max-h-[560px]" />
        </div>
      );
    case "album":
      return (
        <div className={sangra}>
          <Album imagens={m.imagens} />
        </div>
      );
    case "video":
      return (
        <div className={cn(sangra, "relative")}>
          <ImagemExemplo img={m.capa} livre className="aspect-video" />
          {m.url ? (
            <a
              href={m.url}
              target="_blank"
              rel="noopener noreferrer"
              className="absolute inset-0 m-auto inline-flex size-14 items-center justify-center rounded-full bg-black/50 text-white transition-transform duration-200 hover:scale-[1.06]"
              aria-label={`Reproduzir ${m.titulo} (abre em nova aba)`}
            >
              <Play size={22} fill="currentColor" className="translate-x-[3px]" aria-hidden />
            </a>
          ) : (
            <button
              type="button"
              className="absolute inset-0 m-auto inline-flex size-14 items-center justify-center rounded-full bg-black/50 text-white transition-transform duration-200 hover:scale-[1.06]"
              aria-label="Reproduzir"
            >
              <Play size={22} fill="currentColor" className="translate-x-[3px]" aria-hidden />
            </button>
          )}
        </div>
      );
    case "youtube":
      return <VideoYoutube id={m.id} inicio={m.inicio} titulo={m.titulo} capa={m.capa} className={sangra} />;
    case "enquete":
      return (
        <div className="mt-4 flex flex-col">
          {m.imagens?.[0] && (
            <div className={cn(SANGRA, "mb-4")}>
              <ImagemExemplo img={m.imagens[0]} className="max-h-[70vh] min-[821px]:max-h-[560px]" />
            </div>
          )}
          <Enquete post={post} midia={m} />
        </div>
      );
    case "link":
      return <CartaoDeLink m={m} className={sangra} />;
    case "gif":
      return (
        <div className="mt-4">
          <GifView gifId={m.gifId} />
        </div>
      );
    case "aula":
      // Ponte Fórum → Início: tipo novo (não existe no código). Título da aula é slot.
      return (
        <Link href={PONTES.aula(m.aulaId)} className="group mt-4 flex items-center gap-4 rounded-[8px] border border-filete p-2.5 pr-4 transition-colors hover:bg-item-hover">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={m.capa} alt="" className="aspect-video w-32 shrink-0 rounded-[6px] object-cover sm:w-40" />
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="text-[10.5px] leading-none font-bold tracking-[0.14em] text-muted-foreground uppercase">Aula · {m.serie}</span>
            <span className="mt-1 text-[17px] leading-[1.35] font-medium group-hover:underline group-hover:underline-offset-2">{m.titulo}</span>
            <span className="inline-flex items-center gap-1 text-[13px] text-muted-foreground">
              No Início <IconeVivo icone={ArrowUpRight} tamanho={16} anim="deslocar" className="size-3.5" />
            </span>
          </span>
        </Link>
      );
  }
}

/** O GIF (T-040, §333): animado em loop, com o selo "GIF" no canto; no post, até 420 de largura; na resposta, menor.
    Com "reduzir movimento", vira a primeira imagem parada (o selo continua). */
export function GifView({ gifId, pequeno = false, className }: { gifId: string; pequeno?: boolean; className?: string }) {
  const g = gifPorId(gifId);
  if (!g) return null;
  const vertical = g.altura > g.largura;
  return (
    <figure
      className={cn(
        "gif-forum relative m-0 w-fit overflow-hidden rounded-[14px] bg-black/5 shadow-[0_10px_30px_-14px_rgb(0_0_0/0.5),inset_0_0_0_1px_var(--linha-sutil)]",
        pequeno ? (vertical ? "w-[132px]" : "w-[220px]") : vertical ? "w-[220px]" : "w-full max-w-[420px]",
        className,
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={g.src} alt={g.alt} width={g.largura} height={g.altura} loading="lazy" className="block h-auto w-full" data-anima={g.animada} />
      <span aria-hidden className="absolute bottom-2 left-2 rounded-[5px] bg-black/60 px-1.5 py-0.5 text-[10px] leading-none font-bold tracking-[0.08em] text-white backdrop-blur">
        GIF
      </span>
    </figure>
  );
}
