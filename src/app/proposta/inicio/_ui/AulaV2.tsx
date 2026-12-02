"use client";

import { Avatar as AvatarDaPessoa } from "../../forum/_ui/Pessoa";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import {
  Angry,
  AudioLines,
  BookmarkCheck,
  BookmarkPlus,
  Check,
  ChevronLeft,
  Download,
  FileText,
  Frown,
  Gauge,
  Heart,
  Laugh,
  Meh,
  Play,
  Smile,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { IconeVivo } from "@/components/casa";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { EU_ID } from "../../forum/_dados/forum";
import { autor, contagem, iniciais, tempo } from "../../forum/_ui/formato";
import {
  arteDa,
  capa,
  capaGrande,
  categoriaDe,
  CATEGORIAS,
  colecoes,
  curta,
  fracao,
  hrefDe,
  metaColecao,
  previa,
  quadro,
  relogio,
  semNumero,
} from "../_dados/catalogo";
import { COMENTARIOS_EXEMPLO, type ComentarioExemplo, type RespostaExemplo } from "../_dados/comentarios";
import { useSalvos } from "../_dados/salvos";
import type { Conteudo } from "../_dados/tipos";
import { comV2 } from "./versao";
import { CapaArte } from "./CapaArte";
import "./aula-v2.css";

/* Aulas v2, unidade 03, "A estrela é o comentário" (T-024, #23, pedido 118 e o pedido do Ícaro em 16/09; pecas/aulas/
   secoes/03-aula/prompt-v1.md e camadas.md). Um título só, acima do vídeo; o vídeo limpo; os comentários ao lado, da
   altura do vídeo mais a barra; uma barra pequena (Concluir, Salvar, Baixar, velocidade, Transcrição) com a avaliação
   na ponta; a série e os materiais embaixo. No celular: título, vídeo, barra, comentários (folha com todos), série.
   Sem dourado nesta tela. Nasce ao lado da atual (`?versao=2`). Dados do catálogo literais; os rótulos novos estão
   marcados "texto proposto (§72)"; os comentários são exemplo (inicio/_dados/comentarios.ts). */

const VELOCIDADES = [1, 1.25, 1.5, 2, 0.75] as const;
const NOMES_CAT: Record<string, string> = Object.fromEntries(CATEGORIAS.map((c) => [c.id, c.nome]));

/** "Aula 3", "Nº 2", "Episódio 001", "Bônus" (a mesma regra da tela atual). */
function rotuloNumero(t: Conteudo, raiz: Conteudo) {
  const m = /^(Aula \d+|Bônus|\d{3}|\d+\))/.exec(t.nome);
  if (m)
    return m[1]!
      .replace(")", "")
      .replace(/^(\d{3})$/, "Episódio $1")
      .replace(/^(\d+)$/, "Nº $1");
  const i = (raiz.filhos ?? []).findIndex((f) => f.id === t.id);
  return i >= 0 ? `Aula ${i + 1}` : "Aula";
}

/** ≥ 1024: o painel ao lado do vídeo; abaixo, a conversa sob a barra, com a folha. */
function useLargo() {
  const [largo, setLargo] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(min-width: 64rem)");
    const ver = () => setLargo(m.matches);
    ver();
    m.addEventListener("change", ver);
    return () => m.removeEventListener("change", ver);
  }, []);
  return largo;
}

export type Comentario = ComentarioExemplo & { apoiado?: boolean; novo?: boolean };

export function AulaV2({ item, raiz }: { item: Conteudo; raiz: Conteudo }) {
  const video = useRef<HTMLVideoElement>(null);
  const largo = useLargo();
  const [tocando, setTocando] = useState(false);
  const [vel, setVel] = useState<(typeof VELOCIDADES)[number]>(1);
  /* Salvar grava nos Salvos da Minha Casa (pedido 132): o mesmo lugar das Aulas e do Início. */
  const { salvo, alternar } = useSalvos();
  const naLista = salvo(item.id);
  const [concluida, setConcluida] = useState(!!item.progresso?.concluida);
  const [nota, setNota] = useState<number | null>(null);
  const [tique, setTique] = useState<number | null>(null);
  const [aceso, setAceso] = useState<string | null>(null);
  const [folha, setFolha] = useState(false);

  /* Os comentários: exemplo; `?comentarios=0` mostra o estado vazio, para conferir. */
  const [comentarios, setComentarios] = useState<Comentario[]>(COMENTARIOS_EXEMPLO);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("comentarios") === "0") setComentarios([]);
  }, []);

  const cat = categoriaDe(raiz);
  const umaSo = (raiz.filhos?.length ?? 0) <= 1;
  const fundo = quadro(item) ?? (umaSo ? quadro(raiz) : null);
  const poster = fundo ?? capaGrande(item);
  const fonte = previa(item) ?? previa(raiz);
  /* o eyebrow da atual (série · número), por id: as props chegam do servidor como cópias, e o rotuloDe compara objetos */
  const eyebrow = raiz.id === item.id ? (NOMES_CAT[cat ?? ""] ?? "Mentoria") : `${raiz.nome} · ${rotuloNumero(item, raiz)}`;
  const tituloUnico = semNumero(item.nome) || item.nome;
  const ehAula = item.tipo === "aula";
  const rotuloConcluir = concluida ? (ehAula ? "Concluída" : "Concluído") : ehAula ? "Concluir aula" : "Concluir";
  const velTexto = `${vel.toFixed(2)}x`;
  const voltar = comV2(cat ? `/proposta/inicio/${cat}` : "/proposta/inicio");
  const dicaId = useId();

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

  /* Chip de minuto: o vídeo vai ao ponto (a prévia é curta: o salto é proporcional) e toca; o comentário acende. */
  const irAoMinuto = (c: Comentario) => {
    if (c.ponto === undefined) return;
    setTique(c.ponto);
    setAceso(c.id);
    window.setTimeout(() => setAceso((a) => (a === c.id ? null : a)), 1200);
    const v = video.current;
    if (!v) return;
    const ir = () => {
      if (v.duration) v.currentTime = Math.min(v.duration - 0.2, v.duration * c.ponto!);
      tocar();
    };
    if (v.readyState >= 1) ir();
    else v.addEventListener("loadedmetadata", ir, { once: true });
  };

  const publicar = (texto: string) => {
    setComentarios((l) => [
      {
        id: `meu-${Date.now()}`,
        autorId: EU_ID,
        min: 0,
        texto,
        apoios: 0,
        novo: true,
      },
      ...l,
    ]);
  };
  const apoiar = (id: string) =>
    setComentarios((l) =>
      l.map((c) =>
        c.id === id
          ? {
              ...c,
              apoiado: !c.apoiado,
              apoios: c.apoios + (c.apoiado ? -1 : 1),
            }
          : c,
      ),
    );

  /* Tira: as aulas da série; numa série de uma aula só, "Nos essenciais" (como a atual). */
  const tira = !umaSo ? raiz.filhos! : colecoes(cat === "familia" || cat === "investimentos" ? cat : "essenciais");
  const tituloTira = !umaSo ? raiz.nome : cat === "essenciais" || !cat ? "Nos essenciais" : `Em ${NOMES_CAT[cat]}`;
  const atualNaTira = !umaSo ? tira.findIndex((t) => t.id === item.id) : tira.findIndex((t) => t.id === raiz.id);

  const conversa = (
    <Conversa
      comentarios={comentarios}
      compacta={!largo}
      aceso={aceso}
      irAoMinuto={irAoMinuto}
      apoiar={apoiar}
      publicar={publicar}
      duracao={item.duracaoS}
      abrirTodos={() => setFolha(true)}
    />
  );

  return (
    <div className="av2 flex flex-col gap-10 pb-10 lg:gap-14">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-8 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,34%)]">
        {/* ---------- título ---------- */}
        <div className="flex flex-col gap-3 lg:col-start-1 lg:row-start-1">
          <Link
            href={voltar}
            className="alvo -ml-1.5 inline-flex h-8 w-fit items-center gap-1 rounded-full pr-3 pl-1.5 text-[13.5px] text-ink-body transition-colors hover:bg-item-hover hover:text-foreground max-lg:hidden"
          >
            <IconeVivo icone={ChevronLeft} tamanho={16} anim="voltar" />
            Início
          </Link>
          <div className="flex items-baseline justify-between gap-4 lg:mt-2">
            <p className="text-[11px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">{eyebrow}</p>
            {item.duracaoS ? <span className="num shrink-0 text-[13px] text-muted-foreground">{relogio(item.duracaoS)}</span> : null}
          </div>
        </div>
        <h1 className="mt-1.5 mb-5 max-w-[52rem] font-display text-[1.625rem] leading-[1.12] font-light tracking-[-0.02em] text-balance text-foreground [font-variation-settings:'SOFT'_50] lg:col-span-2 lg:row-start-2 lg:mb-6 lg:text-[2.5rem] lg:leading-[1.08]">
          {tituloUnico}
        </h1>

        {/* ---------- vídeo ---------- */}
        <section aria-label="Vídeo da aula" className="-mx-(--gutter) lg:col-start-1 lg:row-start-3 lg:mx-0">
          <div className="relative isolate aspect-video overflow-hidden bg-black lg:rounded-painel-lg lg:shadow-[0_32px_80px_-32px_rgb(0_0_0/0.8)]">
            {fonte ? (
              <video
                ref={video}
                src={fonte}
                poster={poster}
                playsInline
                preload="metadata"
                controls={tocando}
                onEnded={() => setTocando(false)}
                className="absolute inset-0 size-full object-cover"
                aria-label={`Prévia de ${raiz.nome}`}
              />
            ) : (
              <img src={poster} alt="" className="absolute inset-0 size-full object-cover" />
            )}
            {!tocando && (
              <>
                <button
                  type="button"
                  onClick={fonte ? tocar : undefined}
                  disabled={!fonte}
                  aria-label={fonte ? "Assistir" : "Vídeo indisponível na proposta"}
                  className="absolute top-1/2 left-1/2 grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#f5f2ec] text-[#1f1828] shadow-[0_12px_40px_-8px_rgb(0_0_0/0.7)] transition-transform duration-200 ease-(--ease-mola) hover:scale-105 active:scale-95 lg:size-20"
                >
                  <Play size={26} fill="currentColor" strokeWidth={0} className="translate-x-0.5" aria-hidden />
                </button>
                {fonte && (
                  <span className="absolute top-3 right-3 rounded-full bg-black/55 px-2.5 py-1 text-[10.5px] text-white/75 backdrop-blur-md">
                    prévia real
                    <span className="max-sm:hidden"> · substituto do vídeo da aula</span>
                  </span>
                )}
              </>
            )}
            {tique !== null && (
              <span aria-hidden className="av2-tique pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-white/15">
                <span
                  key={tique}
                  className="av2-tique-marca absolute top-0 h-full w-[3px] -translate-x-1/2 rounded-full bg-[#f5f2ec]"
                  style={{ left: `${tique * 100}%` }}
                />
              </span>
            )}
          </div>
        </section>

        {/* ---------- a barra ---------- */}
        <div className="lg:col-start-1 lg:row-start-4">
          <div
            role="toolbar"
            aria-label="Ações da aula"
            className={cn(
              "av2-barra grid border-b border-linha-sutil lg:flex lg:items-center lg:gap-1 lg:border-0 lg:py-2",
              item.transcricao ? "grid-cols-5" : "grid-cols-4",
            )}
          >
            <Controle
              on={concluida}
              onClick={() => setConcluida((v) => !v)}
              rotulo={concluida ? rotuloConcluir : "Concluir"}
              rotuloAria={concluida ? `${rotuloConcluir}. Clique para desmarcar` : rotuloConcluir}
            >
              <span className={cn("grid size-[18px] place-items-center rounded-full transition-colors", concluida && "bg-primary text-primary-foreground")}>
                <Check size={concluida ? 12 : 18} strokeWidth={concluida ? 3 : 1.75} aria-hidden />
              </span>
            </Controle>
            {/* texto proposto (§72): "Salvar"/"Salvo" (pedido 132; antes "Sua lista", pedido do Ícaro) */}
            <Controle on={naLista} onClick={() => alternar(item.id)} rotulo={naLista ? "Salvo" : "Salvar"}>
              {naLista ? <BookmarkCheck size={18} strokeWidth={1.75} aria-hidden /> : <BookmarkPlus size={18} strokeWidth={1.75} aria-hidden />}
            </Controle>
            {/* slot: baixar na web depende do app (offline); texto proposto (§72) */}
            <Controle slot rotulo="Baixar" rotuloAria="Baixar (slot: na web depende do app)">
              <Download size={18} strokeWidth={1.75} aria-hidden />
            </Controle>
            <Controle
              onClick={() => setVel((v) => VELOCIDADES[(VELOCIDADES.indexOf(v) + 1) % VELOCIDADES.length]!)}
              rotulo={velTexto}
              rotuloAria={`Velocidade ${vel.toLocaleString("pt-BR")}x. Trocar`}
            >
              <Gauge size={18} strokeWidth={1.75} aria-hidden />
            </Controle>
            {item.transcricao && (
              <>
                <span aria-hidden className="mx-1 hidden h-5 w-px bg-linha-sutil lg:block" />
                {/* texto proposto (§72): "Transcrição", o rótulo curto de "Abrir transcrição no Charlie" */}
                <Controle href="/proposta/charlie/transcritor" rotulo="Transcrição" rotuloAria="Abrir transcrição no Charlie" ponto="#15803d">
                  <AudioLines size={18} strokeWidth={1.75} aria-hidden />
                </Controle>
              </>
            )}
            <div className="hidden lg:ml-auto lg:block">
              <Avaliacao nota={nota} setNota={setNota} dicaId={dicaId} />
            </div>
          </div>
          <div className="border-b border-linha-sutil py-3 lg:hidden">
            <Avaliacao nota={nota} setNota={setNota} dicaId={`${dicaId}-m`} comDica />
          </div>
        </div>

        {/* ---------- a conversa ---------- */}
        {largo ? (
          <aside aria-labelledby="av2-conversa-t" className="relative min-h-[26rem] lg:col-start-2 lg:row-span-2 lg:row-start-3">
            <div className="absolute inset-0 flex flex-col overflow-hidden rounded-painel-lg bg-card">{conversa}</div>
          </aside>
        ) : (
          <aside aria-labelledby="av2-conversa-t" className="mt-6">
            {conversa}
          </aside>
        )}

        {/* ---------- descrição ---------- */}
        {item.descricao && <p className="t-corpo mt-6 max-w-[62ch] text-[15.5px] text-pretty lg:col-start-1 lg:row-start-5 lg:mt-5">{item.descricao}</p>}
      </div>

      {/* ---------- a série ---------- */}
      <section aria-labelledby="av2-serie-t" className="flex flex-col gap-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="av2-serie-t" className="t-subtitulo text-foreground">
            {tituloTira}
          </h2>
          {!umaSo && <span className="t-legenda num">{metaColecao(raiz)}</span>}
        </div>
        <ol className="-mx-(--gutter) flex snap-x gap-3 overflow-x-auto scroll-px-(--gutter) px-(--gutter) pt-1 pb-2 [scrollbar-width:none] sm:gap-4 [&::-webkit-scrollbar]:hidden">
          {tira.map((t, k) => {
            const ehAtual = k === atualNaTira;
            const aSeguir = !umaSo && k === atualNaTira + 1;
            const p = ehAtual && concluida ? 1 : fracao(t);
            return (
              <li key={t.id} className="w-[11.5rem] shrink-0 snap-start sm:w-[13.5rem]">
                <Link href={comV2(hrefDe(t))} aria-current={ehAtual ? "page" : undefined} className="group/ep flex flex-col gap-2 rounded-[12px]">
                  <span className="relative block aspect-video overflow-hidden rounded-[10px] bg-card">
                    {arteDa(t) ? (
                      /* a arte da série com o título do episódio em CSS (§140) */
                      <CapaArte
                        arte={arteDa(t)!.src}
                        titulo={arteDa(t)!.titulo}
                        sobre={arteDa(t)!.sobre}
                        imgClassName={cn(
                          "transition-[transform,filter] duration-300 group-hover/ep:scale-[1.03]",
                          !ehAtual && "brightness-[0.82] group-hover/ep:brightness-100",
                        )}
                      />
                    ) : (
                      <img
                        src={capa(t)}
                        alt=""
                        loading="lazy"
                        className={cn(
                          "absolute inset-0 size-full object-cover transition-[transform,filter] duration-300 group-hover/ep:scale-[1.03]",
                          !ehAtual && "brightness-[0.82] group-hover/ep:brightness-100",
                        )}
                      />
                    )}
                    {p > 0 && (
                      <span className="absolute inset-x-0 bottom-0 h-[3px] bg-white/18" aria-hidden>
                        <span className="block h-full bg-primary" style={{ width: `${Math.max(3, p * 100)}%` }} />
                      </span>
                    )}
                    {ehAtual && (
                      <span className="absolute top-1.5 left-1.5 rounded-full bg-[#f5f2ec] px-2 py-0.5 text-[10.5px] font-semibold text-[#1f1828]">
                        {concluida ? rotuloConcluir : "Assistindo"}
                      </span>
                    )}
                  </span>
                  <span className="flex flex-col gap-0.5 px-0.5">
                    {/* texto proposto (§72): "A seguir" */}
                    {aSeguir && <span className="text-[10.5px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">A seguir</span>}
                    <span className={cn("line-clamp-2 text-[13.5px] leading-snug", ehAtual ? "text-destaque" : "text-ink-body group-hover/ep:text-foreground")}>
                      {!umaSo ? semNumero(t.nome) || t.nome : t.nome}
                    </span>
                    <span className="t-legenda num text-[12px]">{!umaSo ? (t.duracaoS ? curta(t.duracaoS) : null) : metaColecao(t)}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      </section>

      {/* ---------- materiais (slot) ---------- */}
      <section aria-labelledby="av2-materiais-t" className="flex flex-col gap-3">
        {/* texto proposto (§72): "Materiais" */}
        <h2 id="av2-materiais-t" className="t-subtitulo text-foreground">
          Materiais
        </h2>
        <div className="flex max-w-[40rem] items-center gap-3 rounded-painel border border-dashed border-white/15 px-4 py-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-controle bg-muted text-muted-foreground">
            <FileText size={18} strokeWidth={1.75} aria-hidden />
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-[14px] text-foreground">nome do material (slot)</span>
            <span className="t-legenda">tipo e tamanho (slot): o pacote ainda não traz os anexos da aula</span>
          </span>
          <span aria-hidden className="grid size-10 place-items-center text-muted-foreground/60">
            <Download size={18} strokeWidth={1.75} />
          </span>
        </div>
      </section>

      {/* celular: todos os comentários numa folha que sobe, com o campo fixo embaixo */}
      {!largo && (
        <Sheet open={folha} onOpenChange={setFolha}>
          <SheetContent side="bottom" className="h-[92dvh] gap-0 rounded-t-[20px] border-0 bg-card p-0">
            {/* o portal fica fora da casca: o .ui-casa aqui dentro traz o reset escopado (listas, botões, margens) */}
            <div className="ui-casa flex min-h-0 flex-1 flex-col">
              <SheetHeader className="border-b border-linha-sutil px-4 pt-4 pb-3">
                {/* texto proposto (§72) */}
                <SheetTitle className="text-[15px] font-semibold text-foreground">Comentários</SheetTitle>
                <SheetDescription className="sr-only">A conversa desta aula, a mesma do Fórum.</SheetDescription>
              </SheetHeader>
              <div className="flex min-h-0 flex-1 flex-col">
                <Conversa
                  comentarios={comentarios}
                  compacta={false}
                  naFolha
                  aceso={aceso}
                  irAoMinuto={irAoMinuto}
                  apoiar={apoiar}
                  publicar={publicar}
                  duracao={item.duracaoS}
                />
              </div>
            </div>
          </SheetContent>
        </Sheet>
      )}
    </div>
  );
}

/* ---------- a barra ---------- */

function Controle({
  children,
  rotulo,
  rotuloAria,
  on,
  onClick,
  href,
  slot,
  ponto,
}: {
  children: React.ReactNode;
  rotulo: string;
  rotuloAria?: string;
  on?: boolean;
  onClick?: () => void;
  href?: string;
  slot?: boolean;
  ponto?: string;
}) {
  const cls = cn(
    "alvo relative flex min-h-14 flex-col items-center justify-center gap-1 rounded-controle-lg px-1 text-[11.5px] transition-colors",
    "lg:min-h-10 lg:flex-row lg:gap-2 lg:px-2.5 lg:text-[13px] hover:bg-item-hover",
    on ? "text-destaque" : "text-ink-body hover:text-foreground",
    slot && "text-muted-foreground/70 hover:text-muted-foreground",
  );
  const miolo = (
    <>
      <span className="relative inline-grid shrink-0 place-items-center">
        {children}
        {ponto && <span aria-hidden className="absolute -top-0.5 -right-1 size-1.5 rounded-full" style={{ background: ponto }} />}
      </span>
      <span aria-hidden={rotuloAria ? true : undefined} className="num whitespace-nowrap">
        {rotulo}
      </span>
    </>
  );
  if (href)
    return (
      <Link href={href} className={cls} aria-label={rotuloAria}>
        {miolo}
      </Link>
    );
  return (
    <button
      type="button"
      onClick={slot ? undefined : onClick}
      aria-pressed={on === undefined ? undefined : on}
      aria-disabled={slot || undefined}
      aria-label={rotuloAria}
      title={slot ? "Slot: baixar a aula na web depende do app" : undefined}
      className={cls}
    >
      {miolo}
    </button>
  );
}

/* Avaliação: os cinco rostos do produto, compactos e cinza; o escolhido ganha a sua cor (sem o dourado no "Ok"). */
const ROSTOS = [
  { Icone: Angry, nome: "Ruim", cor: "#e5675e" },
  { Icone: Frown, nome: "Fraco", cor: "#e39a7e" },
  { Icone: Meh, nome: "Ok", cor: "#cfc8bb" },
  { Icone: Smile, nome: "Bom", cor: "#9fcf9a" },
  { Icone: Laugh, nome: "Ótimo", cor: "#6fcf9f" },
];

function Avaliacao({ nota, setNota, dicaId, comDica = false }: { nota: number | null; setNota: (n: number) => void; dicaId: string; comDica?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 lg:justify-end" title={comDica ? undefined : "Leva um segundo e ajuda o Ícaro."}>
      <div className="flex min-w-0 flex-col">
        <p className={cn("text-[13px] text-ink-body", !comDica && "lg:max-xl:sr-only")}>Como você avalia este conteúdo?</p>
        <p id={dicaId} className={cn("t-legenda text-[12px]", !comDica && "sr-only")}>
          Leva um segundo e ajuda o Ícaro.
        </p>
      </div>
      <div role="radiogroup" aria-label="Sua nota" aria-describedby={dicaId} className="flex shrink-0 gap-0.5">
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
              className="ini-rosto alvo grid size-9 place-items-center rounded-full text-muted-foreground transition-colors hover:text-foreground"
              style={
                on
                  ? {
                      color: cor,
                      background: `color-mix(in srgb, ${cor} 18%, transparent)`,
                    }
                  : undefined
              }
            >
              <Icone size={19} strokeWidth={1.6} aria-hidden />
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- a conversa ---------- */

/** O avatar dos comentários é o mesmo do Fórum e do topo (a gravura da pessoa), não as iniciais (T-040). */
export function Avatar({ id, tamanho = 32 }: { id: string; tamanho?: number }) {
  return <AvatarDaPessoa id={id} tamanho={tamanho} />;
}

function Conversa({
  comentarios,
  compacta,
  naFolha = false,
  aceso,
  irAoMinuto,
  apoiar,
  publicar,
  duracao,
  abrirTodos,
}: {
  comentarios: Comentario[];
  compacta: boolean;
  naFolha?: boolean;
  aceso: string | null;
  irAoMinuto: (c: Comentario) => void;
  apoiar: (id: string) => void;
  publicar: (texto: string) => void;
  duracao?: number;
  abrirTodos?: () => void;
}) {
  const total = comentarios.reduce((n, c) => n + 1 + (c.respostas?.length ?? 0), 0);
  const vazio = comentarios.length === 0;
  const campo = useRef<HTMLInputElement>(null);
  const [texto, setTexto] = useState("");
  const responder = (nome: string) => {
    setTexto(`@${nome.split(" ")[0]} `);
    campo.current?.focus();
  };
  const lista = compacta ? comentarios.slice(0, 2) : comentarios;
  const compositor = <Compositor ref={campo} texto={texto} setTexto={setTexto} publicar={publicar} destaque={vazio} />;

  return (
    <>
      {!naFolha && (
        <div className={cn("flex items-center justify-between gap-3", compacta ? "pb-3" : "border-b border-linha-sutil px-5 py-3.5")}>
          <h2 id="av2-conversa-t" className="flex items-baseline gap-2 text-[15px] font-semibold text-foreground">
            {/* texto proposto (§72) */}
            Comentários
            <span className="num text-[13px] font-normal text-muted-foreground">{total}</span>
            {!vazio && <span className="text-[11px] font-normal text-muted-foreground/80">exemplo</span>}
          </h2>
          {/* texto proposto (§72): "no Fórum"; o ponto azul é a frente do Fórum */}
          <Link
            href="/proposta/forum"
            className="alvo inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[12.5px] text-ink-body transition-colors hover:bg-item-hover hover:text-foreground"
            aria-label="Esta conversa também está no Fórum"
          >
            <span aria-hidden className="size-1.5 rounded-full bg-[#7ea6ff]" />
            no Fórum
          </Link>
        </div>
      )}

      {/* celular e vazio: o campo logo abaixo do cabeçalho */}
      {(compacta || vazio) && <div className={cn(compacta ? "pb-2" : "border-b border-linha-sutil p-4")}>{compositor}</div>}

      {vazio ? (
        <div className="flex flex-1 flex-col items-start justify-start gap-1 px-5 py-6">
          {/* texto proposto (§72), a aprovar */}
          <p className="text-[14px] text-foreground">Ninguém comentou esta aula ainda.</p>
          <p className="t-legenda">A conversa fica também no Fórum.</p>
        </div>
      ) : (
        <ol className={cn("av2-lista flex flex-col", !compacta && "min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-2")}>
          {lista.map((c, k) => (
            <ItemComentario key={c.id} c={c} k={k} aceso={aceso === c.id} irAoMinuto={irAoMinuto} apoiar={apoiar} responder={responder} duracao={duracao} />
          ))}
        </ol>
      )}

      {compacta && comentarios.length > 2 && (
        <button
          type="button"
          onClick={abrirTodos}
          className="alvo mt-1 inline-flex h-10 w-fit items-center rounded-full text-[13.5px] text-muted-foreground transition-colors hover:text-foreground"
        >
          {/* texto proposto (§72) */}
          Ver todos os comentários
        </button>
      )}

      {/* computador e folha: o campo preso no pé */}
      {!compacta && !vazio && <div className="border-t border-linha-sutil px-4 py-3">{compositor}</div>}
    </>
  );
}

export function ItemComentario({
  c,
  k,
  aceso,
  irAoMinuto,
  apoiar,
  responder,
  duracao,
  compositorResposta,
}: {
  c: Comentario;
  k: number;
  aceso: boolean;
  irAoMinuto: (c: Comentario) => void;
  apoiar: (id: string) => void;
  responder: (nome: string, id: string) => void;
  duracao?: number;
  compositorResposta?: React.ReactNode;
}) {
  const [abertas, setAbertas] = useState(false);
  const a = autor(c.autorId);
  const n = c.respostas?.length ?? 0;
  const quantidadeAnterior = useRef(n);
  useEffect(() => {
    if (n > quantidadeAnterior.current) setAbertas(true);
    quantidadeAnterior.current = n;
  }, [n]);
  return (
    <li
      className={cn("av2-comentario -mx-2 rounded-[12px] px-2 py-3", c.novo && "av2-novo")}
      data-aceso={aceso || undefined}
      style={{
        animationDelay: c.novo ? undefined : `${Math.min(k, 7) * 60}ms`,
      }}
    >
      <div className="flex gap-3">
        <Avatar id={c.autorId} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="flex items-baseline gap-2 text-[13.5px] leading-tight">
            <span className="font-semibold text-foreground">{a.nome}</span>
            <span className="t-legenda text-[12px]">{tempo(c.min)}</span>
          </p>
          <p className="text-[14px] leading-snug text-pretty text-ink-body">
            {c.texto}{" "}
            {c.ponto !== undefined && duracao ? (
              <button
                type="button"
                onClick={() => irAoMinuto(c)}
                aria-label={`Ir para ${relogio(Math.round(duracao * c.ponto))} no vídeo`}
                className="alvo num inline-flex h-6 translate-y-[-1px] items-center rounded-full bg-destaque-suave px-2 align-middle text-[12px] font-medium text-destaque transition-colors hover:bg-destaque hover:text-background"
              >
                {relogio(Math.round(duracao * c.ponto))}
              </button>
            ) : null}
          </p>
          <div className="flex items-center gap-3 text-[12.5px] text-muted-foreground">
            {/* texto proposto (§72) */}
            <button
              type="button"
              onClick={() => responder(a.nome, c.id)}
              className="alvo -ml-1 h-7 rounded-full px-1 font-medium transition-colors hover:text-foreground"
            >
              Responder
            </button>
            {n > 0 && (
              <button
                type="button"
                onClick={() => setAbertas((v) => !v)}
                aria-expanded={abertas}
                className="alvo flex h-7 items-center gap-2 rounded-full px-1 font-medium transition-colors hover:text-foreground"
              >
                <span aria-hidden className="h-px w-5 bg-muted-foreground/50" />
                {/* texto proposto (§72) */}
                {abertas ? "Ocultar respostas" : `Ver respostas (${n})`}
              </button>
            )}
          </div>
          {abertas && n > 0 && (
            <ol className="mt-1 flex flex-col gap-3 border-l border-linha-sutil pl-3">
              {c.respostas!.map((r) => (
                <Resposta key={r.id} r={r} />
              ))}
            </ol>
          )}
        </div>
        <Coracao on={!!c.apoiado} n={c.apoios} onClick={() => apoiar(c.id)} />
      </div>
      {compositorResposta}
    </li>
  );
}

function Resposta({ r }: { r: RespostaExemplo }) {
  const a = autor(r.autorId);
  return (
    <li className="flex gap-2.5">
      <Avatar id={r.autorId} tamanho={24} />
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className="flex items-baseline gap-2 text-[13px] leading-tight">
          <span className="font-semibold text-foreground">{a.nome}</span>
          <span className="t-legenda text-[11.5px]">{tempo(r.min)}</span>
        </p>
        <p className="text-[13.5px] leading-snug text-ink-body">{r.texto}</p>
      </div>
    </li>
  );
}

/** O coração do Apoiar, no lugar do Instagram: à direita, com a contagem embaixo. */
function Coracao({ on, n, onClick }: { on: boolean; n: number; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      aria-label={`${on ? "Apoiado" : "Apoiar"}, ${n} ${n === 1 ? "apoio" : "apoios"}`}
      className={cn(
        "alvo -mt-1 flex w-9 shrink-0 flex-col items-center gap-0.5 self-start rounded-full py-1 transition-colors",
        on ? "text-[var(--apoio)]" : "text-muted-foreground hover:text-foreground",
      )}
    >
      <Heart size={15} strokeWidth={1.75} className={cn("transition-transform duration-200", on && "av2-pulso fill-current")} aria-hidden />
      <span className="num text-[11px]">{contagem(n)}</span>
    </button>
  );
}

export function Compositor({
  ref,
  texto,
  setTexto,
  publicar,
  destaque,
  placeholder = "Escreva um comentário…",
  rotulo = "Escreva um comentário",
}: {
  ref: React.Ref<HTMLInputElement>;
  texto: string;
  setTexto: (t: string) => void;
  publicar: (t: string) => void;
  destaque: boolean;
  placeholder?: string;
  rotulo?: string;
}) {
  const id = useId();
  const enviar = () => {
    const t = texto.trim();
    if (!t) return;
    publicar(t);
    setTexto("");
  };
  return (
    <form
      className="flex items-center gap-2.5"
      onSubmit={(e) => {
        e.preventDefault();
        enviar();
      }}
    >
      <Avatar id={EU_ID} tamanho={28} />
      {/* texto proposto (§72) */}
      <label htmlFor={id} className="sr-only">
        {rotulo}
      </label>
      <input
        ref={ref}
        id={id}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        className={cn(
          "h-10 min-w-0 flex-1 rounded-controle-lg bg-muted px-3 text-[14px] text-foreground transition-colors outline-none placeholder:text-muted-foreground hover:bg-controle-sec-hover focus-visible:bg-controle-sec-hover",
          destaque && "shadow-[inset_0_0_0_1px_rgb(164_139_240/0.35)]",
        )}
      />
      <button
        type="submit"
        disabled={!texto.trim()}
        className="alvo pressionar inline-flex h-10 shrink-0 items-center rounded-controle-lg bg-primary px-3.5 text-[13.5px] font-semibold text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-45"
      >
        Publicar
      </button>
    </form>
  );
}
