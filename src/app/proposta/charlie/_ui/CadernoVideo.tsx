"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowLeft, Check, Copy, Expand, ExternalLink, Pause, Play, Plus, RectangleHorizontal, Save, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { IconeVivo } from "@/components/casa";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { Cor } from "../_dados/biblioteca";
import { duracaoLonga, listaDoVideo, fontesDaThumb, type ComentarioVideo, type NotaVideo, type VideoEstudo } from "../_dados/videos";
import { btn, COR_NOTA, IlustracaoCharlie, relogio } from "./ui";
import { usePlayerYoutube } from "./video/youtube";
import { guardar, ler, useCarregado, useGuardado } from "../_dados/guardado";
import { SeloSalvo } from "./SeloSalvo";
import { ComentariosVideo, htmlCarimbo } from "./video/ComentariosVideo";

/* Caderno de vídeo (proposta T-011). Funções do caderno atual, todas mantidas: player do vídeo,
   "+ Anotar neste ponto" com o minuto, modo cinema, tela cheia, comentários ("Ordem do vídeo" e
   "Novo comentário"), "Suas anotações" carimbadas no minuto (clique volta o vídeo ao ponto) e cor,
   transcrição (quando há), salvar na biblioteca.
   Mudança: as anotações ficam ao lado do player em telas largas (dá para anotar sem perder o vídeo),
   e os carimbos aparecem também na barra do tempo.
   Lote G, item 6: o player é o do YouTube de verdade (IFrame API, ./video/youtube.ts), como no zip. O simulado
   fica para os vídeos sem YouTube (c12, c13), para `?player=simulado` e para quando o YouTube não abre (offline,
   bloqueado, vídeo que não pode ser embutido), com o aviso. */

const CORES: Cor[] = ["verde", "azul", "amarelo", "rosa", "roxo", "laranja"];
const MAX_ANOTACAO = 140;

export function CadernoVideo({ video, vazio = false, simulado = false, chave = null }: { video: VideoEstudo; vazio?: boolean; simulado?: boolean; chave?: string | null }) {
  const lista = listaDoVideo(video.id);
  /* auto-save (lote G, item 9): anotações e comentários em `video:<id>:*`, o minuto em `pos:video:<id>` */
  const [notas, setNotas] = useGuardado<NotaVideo[]>(chave && `${chave}:notas`, vazio ? [] : video.notas);
  const [comentarios, setComentarios] = useGuardado<ComentarioVideo[]>(chave && `${chave}:comentarios`, vazio ? [] : (video.comentarios ?? []));
  const carregado = useCarregado();
  const chaveMinuto = chave && `pos:${chave}`;
  const minutoSalvo = useRef<number | null>(null);
  if (carregado && minutoSalvo.current === null) {
    const m = chaveMinuto ? (ler<number>(chaveMinuto) ?? 0) : 0;
    minutoSalvo.current = m < video.duracao - 3 ? m : 0;
  }
  const [copiada, setCopiada] = useState<string | null>(null);
  const [t, setT] = useState(0);
  const [tocando, setTocando] = useState(false);
  const [comecou, setComecou] = useState(false);
  const [cinema, setCinema] = useState(false);
  const [anotando, setAnotando] = useState<{ t: number; texto: string; cor: Cor } | null>(null);
  const [anuncio, setAnuncio] = useState("");
  const playerRef = useRef<HTMLDivElement>(null);
  const alvoYt = useRef<HTMLDivElement>(null);
  const notaRef = useRef<HTMLTextAreaElement>(null);

  /* Player: o do YouTube quando há vídeo do YouTube; o simulado no resto e quando o YouTube falha. */
  /* o player do YouTube monta depois da carga do armazenamento, já no minuto onde se parou (calado, como o editor) */
  const yt = usePlayerYoutube(video.yt && !simulado && carregado ? video.yt : null, alvoYt, video.duracao, minutoSalvo.current ?? 0);
  const real = !!video.yt && !simulado && !yt.erro;
  const tempo = real ? yt.tempo : t;
  const duracao = real ? yt.duracao : video.duracao;

  /* O minuto: o simulado volta ao ponto na carga; os dois guardam a cada segundo novo (e ao sair da página). */
  useEffect(() => {
    if (!carregado || real || !minutoSalvo.current) return;
    setT(minutoSalvo.current);
    setComecou(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [carregado]);
  const ultimoMinuto = useRef(-1);
  useEffect(() => {
    if (!chaveMinuto || !carregado) return;
    const s = Math.floor(tempo);
    if (s === ultimoMinuto.current || (s === 0 && ultimoMinuto.current < 0)) return;
    ultimoMinuto.current = s;
    guardar(chaveMinuto, s);
  }, [tempo, chaveMinuto, carregado]);

  /* Relógio do player simulado */
  useEffect(() => {
    if (real || !tocando) return;
    const id = setInterval(() => setT((x) => (x + 0.25 >= video.duracao ? (setTocando(false), video.duracao) : x + 0.25)), 250);
    return () => clearInterval(id);
  }, [real, tocando, video.duracao]);

  const tocar = () => {
    if (real) return yt.tocarOuPausar();
    setComecou(true);
    setTocando((x) => !x);
  };
  /** Arrastar a barra: muda o ponto sem tocar. */
  const buscar = (seg: number) => {
    const s = Math.max(0, Math.min(duracao, seg));
    if (real) return yt.irPara(s, false);
    setComecou(true);
    setT(s);
  };
  /** Clique no carimbo: o vídeo volta ao ponto e toca (o "y" do zip). */
  const irPara = (seg: number, rolar = true) => {
    if (real) yt.irPara(seg);
    else {
      setT(seg);
      setComecou(true);
      setTocando(true);
    }
    setAnuncio(`Vídeo em ${relogio(seg)}`);
    if (rolar) playerRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };
  const anotar = () => {
    if (real && !yt.pronto) return;
    let ponto = Math.floor(t);
    if (real) ponto = yt.pausar();
    else setTocando(false);
    setAnotando({ t: ponto, texto: "", cor: anotando?.cor ?? "verde" });
    requestAnimationFrame(() => notaRef.current?.focus());
  };
  const guardarNota = () => {
    if (!anotando || !anotando.texto.trim()) return;
    const nova: NotaVideo = { id: `nv-${Date.now()}`, t: anotando.t, texto: anotando.texto.trim(), cor: anotando.cor };
    setNotas((l) => [...l, nova].sort((a, b) => a.t - b.t));
    setAnotando(null);
  };
  /* Tela cheia: as mensagens do zip quando o navegador não deixa. */
  const telaCheia = () => {
    if (document.fullscreenElement) return void document.exitFullscreen().catch(() => {});
    const el = playerRef.current;
    if (!el?.requestFullscreen) return void toast("Este navegador não tem tela cheia. Use o botão de tela cheia do próprio player.");
    el.requestFullscreen().catch(() => toast("A tela cheia foi bloqueada aqui. Use o botão de tela cheia do próprio player, no canto do vídeo."));
  };

  /* Teclado: espaço toca e pausa; ← → 5 s; N anota (dentro do iframe do YouTube valem os atalhos dele) */
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement;
      if (alvo.closest("input, textarea, [contenteditable], button, [role=slider]")) return;
      if (e.key === " ") {
        e.preventDefault();
        tocar();
      } else if (e.key === "ArrowRight") buscar(tempo + 5);
      else if (e.key === "ArrowLeft") buscar(tempo - 5);
      else if (e.key.toLowerCase() === "n") {
        e.preventDefault();
        anotar();
      }
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  });

  /* "Copiar anotação" (o "h" do zip): HTML com o carimbo e o texto "[4:30] …"; colar num comentário traz o minuto. */
  const copiar = async (n: NotaVideo) => {
    const texto = `[${relogio(n.t)}] ${n.texto}`;
    const html = htmlCarimbo(n.t, n.cor) + n.texto.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
    const feito = () => {
      setCopiada(n.id);
      setTimeout(() => setCopiada((x) => (x === n.id ? null : x)), 1800);
    };
    try {
      if (navigator.clipboard?.write && typeof ClipboardItem !== "undefined")
        await navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([html], { type: "text/html" }), "text/plain": new Blob([texto], { type: "text/plain" }) })]);
      else if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(texto);
      else throw new Error("sem área de transferência");
      feito();
    } catch {
      try {
        const d = document.createElement("div");
        d.contentEditable = "true";
        d.innerHTML = html;
        d.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0";
        document.body.appendChild(d);
        const r = document.createRange();
        r.selectNodeContents(d);
        const s = getSelection();
        s?.removeAllRanges();
        s?.addRange(r);
        document.execCommand("copy");
        s?.removeAllRanges();
        d.remove();
        feito();
      } catch {}
    }
  };

  /* ---------- Player ---------- */
  const carimbosNaBarra = (claro: boolean) =>
    notas.map((n) => (
      <button
        key={n.id}
        type="button"
        onClick={() => irPara(n.t, false)}
        title={`${relogio(n.t)} · ${n.texto}`}
        aria-label={`Ir para ${relogio(n.t)}`}
        className="group/carimbo absolute top-1/2 inline-flex size-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full"
        style={{ left: `${Math.min(100, (n.t / Math.max(1, duracao)) * 100)}%` }}
      >
        <span className={cn("size-2 rounded-full ring-2 transition-transform group-hover/carimbo:scale-150", claro ? "ring-black/30" : "ring-card")} style={{ background: COR_NOTA[n.cor].ponto }} aria-hidden />
      </button>
    ));
  const barraDoTempo = (claro: boolean, className?: string) => (
    <div className={cn("relative h-6 flex-1", className)}>
      <input
        type="range"
        min={0}
        max={duracao}
        step={1}
        value={Math.min(duracao, Math.floor(tempo))}
        onChange={(e) => buscar(Number(e.target.value))}
        aria-label="Tempo do vídeo"
        aria-valuetext={`${relogio(tempo)} de ${relogio(duracao)}`}
        className={cn(claro ? "barra-video" : "barra-audio", "absolute inset-x-0 top-1/2 h-4 w-full -translate-y-1/2")}
        style={{ ["--p" as string]: `${(tempo / Math.max(1, duracao)) * 100}%` }}
      />
      {carimbosNaBarra(claro)}
    </div>
  );

  const player = (
    <div className={cn("flex flex-col gap-3", cinema && "mx-auto w-full max-w-[min(100%,calc((100dvh-15rem)*16/9))]")}>
      {real ? (
        <>
          <div ref={playerRef} className={cn("relative aspect-video w-full overflow-hidden bg-[#141018] [&:fullscreen]:rounded-none", cinema ? "rounded-painel" : "rounded-painel-lg")}>
            {!yt.pronto && (
              <span className="absolute inset-0 flex items-center justify-center">
                <ImgVideo fontes={fontesDaThumb(video, "player")} titulo={video.titulo} className="absolute inset-0 brightness-[0.7]" />
                <span className="relative rounded-full bg-black/55 px-3 py-1.5 text-[12.5px] font-medium text-white/90 backdrop-blur-md" role="status">
                  Abrindo o player do YouTube… {/* proposta de texto */}
                </span>
              </span>
            )}
            <div ref={alvoYt} className="absolute inset-0 [&>iframe]:size-full" />
          </div>
          {/* Barra do tempo com os carimbos (a do YouTube fica dentro do vídeo) */}
          <div className="flex items-center gap-3">
            <span className={cn("num shrink-0 text-[12.5px] font-medium", cinema ? "text-white/80" : "text-muted-foreground")}>
              {relogio(tempo)} / {relogio(duracao)}
            </span>
            {barraDoTempo(cinema)}
          </div>
        </>
      ) : (
        <div
          ref={playerRef}
          className={cn("group/player relative aspect-video w-full overflow-hidden bg-[#141018] [&:fullscreen]:rounded-none", cinema ? "rounded-painel" : "rounded-painel-lg")}
        >
          <ImgVideo fontes={fontesDaThumb(video, "player")} titulo={video.titulo} className={cn("transition-[filter] duration-500", comecou && !tocando && "brightness-[0.7]")} />
          {/* Play central (antes de começar e pausado) */}
          <button
            type="button"
            onClick={tocar}
            aria-label={tocando ? "Pausar" : "Assistir"}
            className={cn(
              "absolute inset-0 flex items-center justify-center transition-opacity duration-300",
              tocando ? "opacity-0 focus-visible:opacity-100 group-hover/player:opacity-100" : "opacity-100",
            )}
          >
            <span className="pressionar inline-flex size-16 items-center justify-center rounded-full bg-white/90 text-[#1f1828] shadow-[0_8px_30px_-6px_rgb(0_0_0/0.5)] backdrop-blur-md transition-transform group-hover/player:scale-105">
              {tocando ? <Pause size={24} fill="currentColor" aria-hidden /> : <Play size={24} fill="currentColor" className="translate-x-0.5" aria-hidden />}
            </span>
          </button>
          <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-medium text-white/90 backdrop-blur-md">
            Player simulado {/* proposta de texto: o real é o do YouTube */}
          </span>
          {/* Barra do tempo com os carimbos */}
          <div className="absolute inset-x-0 bottom-0 flex items-center gap-3 bg-gradient-to-t from-black/60 to-transparent px-4 pt-10 pb-2">
            <span className="num shrink-0 text-[12.5px] font-medium text-white/90 [text-shadow:0_1px_2px_rgb(0_0_0/0.5)]">
              {relogio(t)} / {relogio(video.duracao)}
            </span>
            {barraDoTempo(true)}
          </div>
        </div>
      )}

      {/* O YouTube não abriu: a mensagem do zip e o simulado no lugar */}
      {video.yt && !simulado && yt.erro && (
        <p role="status" className="rounded-controle-lg bg-[rgb(239_68_68/0.1)] px-3.5 py-2.5 text-[13px] leading-relaxed text-ink-body shadow-[inset_0_0_0_1px_rgb(239_68_68/0.28)]">
          {yt.erro} Segue o player simulado, para você testar as anotações. {/* 2ª frase: proposta de texto */}
        </p>
      )}

      {/* Controles de estudo */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <button
          type="button"
          onClick={anotar}
          disabled={real && !yt.pronto}
          title="Pausa o vídeo e cria uma anotação carimbada com o minuto atual"
          className={cn(btn.primario, "h-11 px-4 sm:h-10")}
        >
          <Plus size={16} aria-hidden /> Anotar neste ponto
          <span className="num -mr-1 rounded-full bg-white/15 px-2 py-0.5 text-[12px] font-semibold">{relogio(tempo)}</span>
        </button>
        <span className="ml-auto flex items-center gap-1">
          {video.yt && (
            <Dica rotulo="Abrir vídeo em nova aba">
              <a href={`https://www.youtube.com/watch?v=${video.yt}`} target="_blank" rel="noreferrer" className={cn(btn.icone, "max-sm:hidden", cinema && "text-white/75 hover:bg-white/10 hover:text-white")} aria-label="Abrir vídeo em nova aba">
                <IconeVivo icone={ExternalLink} tamanho={18} anim="deslocar" />
              </a>
            </Dica>
          )}
          <Dica rotulo={cinema ? "Sair do modo cinema" : "Modo cinema"}>
            <button type="button" onClick={() => setCinema((c) => !c)} aria-pressed={cinema} className={cn(btn.icone, cinema && "bg-white/12 text-white hover:bg-white/18 hover:text-white")} aria-label="Modo cinema">
              <IconeVivo icone={RectangleHorizontal} tamanho={18} />
            </button>
          </Dica>
          <Dica rotulo="Tela cheia">
            <button type="button" onClick={telaCheia} className={cn(btn.icone, cinema && "text-white/75 hover:bg-white/10 hover:text-white")} aria-label="Tela cheia">
              <IconeVivo icone={Expand} tamanho={18} />
            </button>
          </Dica>
        </span>
      </div>
    </div>
  );

  /* ---------- Suas anotações ---------- */
  const anotacoes = (
    <section aria-labelledby="h-anotacoes" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id="h-anotacoes" className="t-subtitulo">
          Suas anotações <span className="num font-sans text-[14px] font-normal text-muted-foreground">{notas.length || ""}</span>
        </h2>
        {notas.length > 0 && <p className="t-legenda">Clique num carimbo para o vídeo voltar ao ponto.</p>}
      </div>

      {anotando && (
        <form
          className="entra flex flex-col gap-3 rounded-painel bg-card p-3.5 shadow-flutua"
          onSubmit={(e) => {
            e.preventDefault();
            guardarNota();
          }}
        >
          <div className="flex items-center gap-2">
            <Carimbo t={anotando.t} cor={anotando.cor} />
            <span className="t-legenda">Anotação</span>
            <span className="num t-legenda text-[11px]">
              {anotando.texto.length}/{MAX_ANOTACAO}
            </span>
            <div className="ml-auto flex items-center gap-0.5" role="radiogroup" aria-label="Cor da anotação">
              {CORES.map((c) => (
                <button
                  key={c}
                  type="button"
                  role="radio"
                  aria-checked={anotando.cor === c}
                  aria-label={COR_NOTA[c].nome}
                  onClick={() => setAnotando({ ...anotando, cor: c })}
                  className="alvo inline-flex size-7 items-center justify-center rounded-full"
                >
                  <span className={cn("size-3.5 rounded-full transition-transform", anotando.cor === c && "scale-125 ring-2 ring-card ring-offset-1")} style={{ background: COR_NOTA[c].ponto, ["--tw-ring-offset-color" as string]: COR_NOTA[c].ponto }} />
                </button>
              ))}
            </div>
          </div>
          <textarea
            ref={notaRef}
            rows={3}
            value={anotando.texto}
            onChange={(e) => setAnotando({ ...anotando, texto: e.target.value.slice(0, MAX_ANOTACAO) })}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) (e.preventDefault(), guardarNota());
              if (e.key === "Escape") setAnotando(null);
            }}
            placeholder="O que você percebeu neste ponto?"
            className="leitura-charlie w-full resize-none rounded-controle bg-controle-sec px-3 py-2 text-[15px] leading-relaxed outline-none placeholder:text-muted-foreground focus:bg-background"
          />
          <div className="flex justify-end gap-2">
            <button type="button" className={cn(btn.fantasma, "h-9")} onClick={() => setAnotando(null)}>
              Cancelar
            </button>
            <button type="submit" className={cn(btn.primario, "h-9")} disabled={!anotando.texto.trim()}>
              Anotar
            </button>
          </div>
        </form>
      )}

      {notas.length === 0 && !anotando ? (
        <div className="flex flex-col items-center gap-4 py-2">
          {vazio && <IlustracaoCharlie tamanho={128} />}
          <p className="t-legenda text-[13.5px] leading-relaxed">
            Ainda não há anotações. Assista e clique em <strong className="font-medium text-foreground">“+ Anotar neste ponto”</strong> — cada anotação guarda o minuto e traz o vídeo de volta com um clique.
          </p>
        </div>
      ) : (
        /* Lista "inset grouped" das Notas e dos Lembretes da Apple: um painel de raio contínuo, linhas separadas por
           fio fino recuado, sem borda lateral; no hover, só o fundo da linha muda. */
        <ol data-anotacoes className="overflow-hidden rounded-painel-lg bg-card shadow-[0_0_0_1px_var(--linha-sutil)]">
          {notas.map((n, i) => (
            <li key={n.id} className="group/nota relative">
              {i > 0 && <span className="pointer-events-none absolute top-0 right-0 left-4 h-px bg-linha-sutil" aria-hidden />}
              <button
                type="button"
                onClick={() => irPara(n.t)}
                title="Clique para voltar a este ponto do vídeo"
                className="flex w-full flex-col items-start gap-1.5 py-3 pr-[4.5rem] pl-4 text-left transition-colors hover:bg-item-hover focus-visible:bg-item-hover"
              >
                <Carimbo t={n.t} cor={n.cor} />
                <span className="font-[family-name:var(--sf)] text-[15px] leading-[1.4] tracking-[-0.01em] text-foreground">{n.texto}</span>
              </button>
              <span className="absolute top-2 right-1 flex">
                <button
                  type="button"
                  onClick={() => copiar(n)}
                  title={copiada === n.id ? "Copiada" : "Copiar anotação"}
                  aria-label={`Copiar a anotação de ${relogio(n.t)}`}
                  className={cn(
                    "inline-flex size-8 items-center justify-center rounded-controle text-muted-foreground transition-opacity hover:bg-item-hover hover:text-foreground focus-visible:opacity-100 [@media(hover:none)]:opacity-100",
                    copiada === n.id ? "text-destaque opacity-100" : "opacity-0 group-hover/nota:opacity-100",
                  )}
                >
                  {copiada === n.id ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
                </button>
                <button
                  type="button"
                  onClick={() => setNotas((l) => l.filter((x) => x.id !== n.id))}
                  title="Remover anotação"
                  aria-label={`Remover a anotação de ${relogio(n.t)}`}
                  className="inline-flex size-8 items-center justify-center rounded-controle text-muted-foreground opacity-0 transition-opacity group-hover/nota:opacity-100 hover:bg-[rgb(220_38_38/0.12)] hover:text-[#d95757] focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
                >
                  <Trash2 size={14} aria-hidden />
                </button>
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );

  /* ---------- Comentários ---------- */
  const secaoComentarios = <ComentariosVideo comentarios={comentarios} setComentarios={setComentarios} irPara={irPara} />;

  /* ---------- Transcrição (quando há) ---------- */
  const transcricao = video.transcricao?.length ? (
    <section aria-labelledby="h-transcricao" className="flex flex-col gap-3">
      <h2 id="h-transcricao" className="t-subtitulo">
        Transcrição
      </h2>
      <ol className="flex flex-col">
        {video.transcricao.map((l) => {
          const agora = tempo >= l.t && tempo < l.fim;
          return (
            <li key={l.t}>
              <button
                type="button"
                onClick={() => irPara(l.t)}
                className={cn("grid w-full grid-cols-[3.25rem_1fr] gap-3 rounded-controle-lg px-2 py-2 text-left transition-colors hover:bg-item-hover", agora && "bg-destaque-suave")}
              >
                <span className="num pt-0.5 text-[12.5px] font-medium text-destaque">{relogio(l.t)}</span>
                <span className={cn("leitura-charlie text-[15.5px] leading-relaxed", agora ? "text-foreground" : "text-ink-body")}>{l.texto}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  ) : null;

  return (
    <div className="flex flex-col gap-8">
      {/* Cabeçalho */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex min-w-0 flex-col gap-2">
          <Link href={lista ? `/proposta/charlie/videos?lista=${lista.id}` : "/proposta/charlie/videos"} className={cn(btn.fantasma, "-ml-3 h-9 self-start text-[13.5px]")}>
            <IconeVivo icone={ArrowLeft} tamanho={16} anim="voltar" /> {lista ? lista.titulo : "Biblioteca de vídeos"}
          </Link>
          <h1 className="t-titulo">{video.titulo}</h1>
          <p className="t-legenda">
            {video.canal} · {duracaoLonga(duracao)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
        <SeloSalvo chaves={chave ? [`${chave}:notas`, `${chave}:comentarios`] : []} className="text-[12px] text-muted-foreground" />
        <Dica rotulo="Salvar na biblioteca (com notas e marcações)">
          <button type="button" onClick={() => toast("Salvo na biblioteca", { description: `${notas.length} anotações` })} className={cn(btn.secundario, "self-start sm:self-auto")}>
            <IconeVivo icone={Save} tamanho={16} anim="subir" /> Salvar
          </button>
        </Dica>
        </div>
      </header>

      {cinema ? (
        <>
          <div className="-mx-(--gutter) bg-[#141018] px-(--gutter) py-6 text-white md:rounded-painel-lg lg:mx-0">{player}</div>
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-12">
            <div className="flex flex-col gap-10">
              {secaoComentarios}
              {transcricao}
            </div>
            {anotacoes}
          </div>
        </>
      ) : (
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-12">
          <div className="flex min-w-0 flex-col gap-10">
            {player}
            <div className="lg:hidden">{anotacoes}</div>
            {secaoComentarios}
            {transcricao}
          </div>
          <aside className="hidden lg:block">
            <div className="sticky top-[calc(var(--topo-h)+var(--e-6))] max-h-[calc(100dvh-var(--topo-h)-3rem)] overflow-y-auto pr-1">{anotacoes}</div>
          </aside>
        </div>
      )}
      <p role="status" aria-live="polite" className="sr-only">
        {anuncio}
      </p>
    </div>
  );
}

/* ---------- Peças ---------- */

/** O minuto da anotação, no jeito das listas da Apple: a cor é um ponto pequeno (as tags do Finder e dos Lembretes) e o
    minuto vai numa cápsula discreta, cinza, em algarismos tabulares. */
export function Carimbo({ t, cor }: { t: number; cor: Cor }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className="size-2 shrink-0 rounded-full" style={{ background: COR_NOTA[cor].ponto }} title={COR_NOTA[cor].nome} aria-hidden />
      <span className="inline-flex h-[22px] items-center rounded-full bg-controle-sec px-2 font-[family-name:var(--sf)] text-[12px] font-medium tabular-nums text-muted-foreground">
        {relogio(t)}
      </span>
    </span>
  );
}

/** Imagem do vídeo: tenta as fontes em ordem; se nenhuma carrega, a capa de papel. */
export function ImgVideo({ fontes, titulo, pequena, className }: { fontes: string[]; titulo: string; pequena?: boolean; className?: string }) {
  const [i, setI] = useState(0);
  if (i >= fontes.length) return <CapaPapelVideo titulo={titulo} pequena={pequena} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={fontes[i]}
      alt=""
      loading="lazy"
      onError={() => setI((x) => x + 1)}
      onLoad={(e) => e.currentTarget.naturalWidth < 200 && setI((x) => x + 1)}
      className={cn("size-full object-cover", className)}
    />
  );
}

/** Sem miniatura: capa de papel com o título em Fraunces (nada de degradê chapado). */
export function CapaPapelVideo({ titulo, pequena = false }: { titulo: string; pequena?: boolean }) {
  return (
    <span className="flex size-full items-end bg-[#efe7da] p-[7%]" aria-hidden>
      <span className={cn("font-display leading-[1.08] text-[#2a1f33] text-balance", pequena ? "text-[13px]" : "text-[clamp(1.25rem,3.4vw,2.5rem)]")}>{titulo}</span>
    </span>
  );
}

function Dica({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent>{rotulo}</TooltipContent>
    </Tooltip>
  );
}

