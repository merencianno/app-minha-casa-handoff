"use client";

/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import Link from "next/link";
import { BookmarkCheck, BookmarkPlus, Check, ChevronLeft, Clock, PictureInPicture2, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { IconeVivo } from "@/components/casa";
import { useEstadoPlayer, usePip, VideoNoLugar } from "../../../_player/PlayerGlobal";
import { arteDa, capa, capaGrande, categoriaDe, curta, ehAudio, hrefDe, quadro, raizes, relogio, restam, semNumero } from "../../_dados/catalogo";
import { midiaDe } from "../../_dados/midia";
import { useSalvos } from "../../_dados/salvos";
import type { Conteudo } from "../../_dados/tipos";
import { CapaArte } from "../CapaArte";
import { Avaliacao } from "./Avaliacao";
import { SecaoComentarios } from "./Comentarios";
import { useVista } from "./TelaAudio";
import { CartaoTranscricao } from "./Transcricao";
import "./aula.css";

/* A aula em vídeo (T-025, #24, call de 14/10), a partir do original (platform/web/src/pages/Aula.jsx, CorpoAula.jsx,
   theme/desktop-aula.css e mobile.css; spec-aula.md §1.1), com a decisão de 15/10: a transcrição ao lado em toda aula
   que tiver transcrição, e os comentários no fim da página (seção no desktop, folha no celular).
     o player → a barra ("Aula N de M", "<curso> · <duração> · restam N", Salvar e Concluir aula) → o título → a
     descrição → (celular: a transcrição, a avaliação e as próximas) → os comentários por último
   A partir de 901 px: página de até 1280, o player com raio 16 e a sombra do original; ao lado, a coluna de 320 com
   "PRÓXIMA AULA" e "DEPOIS DELA" (as três seguintes) e a avaliação no pé, sticky a 88 px. A capa da próxima fica em
   16:9 (no original, 146 px de altura): as nossas capas trazem o título pintado, e o recorte o cortaria. Com transcrição, a coluna
   cresce para 1 fração contra 1,5 do vídeo (a mesma proporção da tela de áudio no modo Vídeo) e a transcrição vem em
   cima. No celular, o player sangra até as bordas, as pílulas lado a lado (44 px) e o título de 21.
   O vídeo é o `<video>` global: tocando, ele segue no mini player quando a pessoa sai (tarefa 15); "Imagem no canto"
   abre o PiP do navegador onde houver. */

function rotuloNumero(item: Conteudo, raiz: Conteudo) {
  const filhos = raiz.filhos ?? [];
  const i = filhos.findIndex((f) => f.id === item.id);
  return i >= 0 && filhos.length > 1 ? { n: i + 1, total: filhos.length } : null;
}

export function TelaVideo({ item, raiz }: { item: Conteudo; raiz: Conteudo }) {
  const midia = midiaDe(item, raiz);
  const v = useVista(item, raiz, midia, midia.video ? "video" : null);
  const estado = useEstadoPlayer();
  const pip = usePip();
  const { salvo, alternar } = useSalvos();
  const naLista = salvo(item.id);
  const [concluida, setConcluida] = useState(!!item.progresso?.concluida);
  const ehAula = item.tipo === "aula";
  const rotuloConcluir = concluida ? (ehAula ? "Concluída" : "Concluído") : ehAula ? "Concluir aula" : "Concluir";
  const numero = rotuloNumero(item, raiz);
  const cat = categoriaDe(raiz);
  const voltar = raiz.filhos?.length ? hrefDe(raiz) : cat ? `/proposta/inicio/${cat}` : "/proposta/inicio";
  const arte = arteDa(item);
  const poster = quadro(item) ?? capaGrande(item);
  const videoAqui = v.ehEste && estado.item?.modo === "video";
  const temTranscricao = !!midia.transcricao;
  const aulas = raiz.filhos ?? [];
  const indiceAtual = aulas.findIndex((f) => f.id === item.id);
  const seguinte = indiceAtual >= 0 ? aulas[indiceAtual + 1] : undefined;
  const meta = [raiz.id !== item.id ? raiz.nome : null, item.duracaoS ? curta(item.duracaoS) : null, restam(item)].filter(Boolean).join(" · ");

  const proximas = aulas.length > 1 && (
    <section aria-labelledby="aul-prox-t" className="aul-prox">
      <h2 id="aul-prox-t" className="aul-rotulo">Aulas deste curso</h2>
      {seguinte && <Link href={hrefDe(seguinte)} className="aul-proxima-acao">Próxima aula: {semNumero(seguinte.nome) || seguinte.nome}</Link>}
      <ol className="flex max-h-[28rem] flex-col gap-1 overflow-y-auto pr-1">
        {aulas.map((f, indice) => (
          <li key={f.id}>
            <Link href={hrefDe(f)} aria-current={f.id === item.id ? "page" : undefined} className="group/dep -mx-2 flex min-h-16 items-center gap-3 rounded-controle-lg p-2 transition-colors hover:bg-item-hover aria-[current=page]:bg-item-ativo">
              <span className="num w-5 shrink-0 text-center text-[12px] text-muted-foreground">{indice + 1}</span>
              <span className="relative block h-[54px] w-[96px] shrink-0 overflow-hidden rounded-[9px] bg-card">
                <img src={capa(f)} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
              </span>
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="line-clamp-2 text-[13.5px] leading-snug text-foreground">{semNumero(f.nome) || f.nome}</span>
                <span className="num text-[12px] text-muted-foreground">{f.id === item.id ? "Aula atual" : f.duracaoS ? curta(f.duracaoS) : "Aula"}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );

  // Um curso com uma aula usa a mesma composição da Filosofia prática: leitura ampla e avaliação ao lado.
  const aulaAvulsa = raiz.id !== item.id && raiz.filhos?.length === 1 && raiz.filhos[0]?.id === item.id;
  const relacionados = aulaAvulsa
    ? item.id === "70"
      ? raizes().filter((c) => c.id === "67" || c.id === "101")
      : raizes().filter((c) => c.id !== raiz.id && (c.tipo === "serie_video" || (c.tipo === "modulo" && !ehAudio(c))) && categoriaDe(c) === cat).slice(0, 2)
    : [];
  const verMais = (posicao: string) => relacionados.length > 0 && (
    <section className="aul-relacionados" aria-labelledby={`aul-relacionados-${posicao}`}>
      <h2 id={`aul-relacionados-${posicao}`}>Continue aprendendo</h2>
      <div className="aul-relacionados-lista">
        {relacionados.map((c) => <Link key={c.id} href={hrefDe(c)}>{c.nome}</Link>)}
      </div>
      <Link href="/proposta/inicio" className="aul-relacionados-todos">Ver outros cursos</Link>
    </section>
  );

  const transcricao = temTranscricao ? <CartaoTranscricao id={item.id} titulo={semNumero(item.nome) || item.nome} bruto={midia.transcricao} vista={v} /> : null;
  const comentarios = <SecaoComentarios duracao={item.duracaoS} aoMinuto={(f) => v.tocarDe(f * v.duracao)} />;

  return (
    <div className={cn("aul", temTranscricao && "aul--trn", !proximas && !temTranscricao && "aul--so", aulaAvulsa && "aul--avulsa")}>
      <Link
        href={voltar}
        className="alvo -ml-1.5 inline-flex min-h-11 w-fit items-center gap-1 rounded-full pr-3 pl-1.5 text-[13.5px] text-ink-body transition-colors hover:bg-item-hover hover:text-foreground"
      >
        <IconeVivo icone={ChevronLeft} tamanho={16} anim="voltar" />
        {raiz.filhos?.length ? "Voltar ao curso" : "Voltar ao início"}
      </Link>

      <div className="aul-grade">
        <div className="aul-principal">
          {/* ---------- o player ---------- */}
          <section aria-label="Vídeo da aula" className="aul-player">
            <div className="relative aspect-video overflow-hidden bg-black">
              {videoAqui ? (
                <VideoNoLugar controles className="absolute inset-0" rotulo={`Vídeo: ${item.nome}`} />
              ) : (
                <button type="button" onClick={v.alternar} disabled={!midia.video} className="group/poster absolute inset-0" aria-label={midia.video ? "Assistir" : "Vídeo indisponível na proposta"}>
                  {arte && !quadro(item) ? <CapaArte arte={arte.src} titulo={arte.titulo} sobre={arte.sobre} /> : <img src={poster} alt="" className="absolute inset-0 size-full object-cover" />}
                  {midia.video && (
                    <span className="absolute top-1/2 left-1/2 grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#f5f2ec] text-[#1f1828] shadow-[0_12px_40px_-8px_rgb(0_0_0/0.7)] transition-transform duration-200 ease-(--ease-mola) group-hover/poster:scale-105 min-[901px]:size-[72px]">
                      <Play size={26} fill="currentColor" strokeWidth={0} className="translate-x-0.5" aria-hidden />
                    </span>
                  )}
                </button>
              )}
              {videoAqui && pip.pode && (
                <button
                  type="button"
                  onClick={pip.abrir}
                  aria-label="Imagem no canto"
                  title="Imagem no canto"
                  className="absolute top-2.5 right-2.5 grid size-9 place-items-center rounded-full bg-black/55 text-white/90 backdrop-blur-md transition-colors hover:bg-black/75"
                >
                  <PictureInPicture2 size={17} strokeWidth={1.75} aria-hidden />
                </button>
              )}
            </div>
          </section>
          {midia.nota && <p className="mt-2 text-[11px] leading-4 text-muted-foreground/75 max-[720px]:px-0.5">{midia.nota}</p>}

          {/* ---------- a barra ---------- */}
          <div className="aul-barra">
            <div className="flex min-w-0 items-center gap-2.5">
              {numero && (
                <span className="num inline-flex h-7 shrink-0 items-center rounded-full bg-controle-sec px-2.5 text-[12.5px] font-medium text-foreground">
                  Aula {numero.n} de {numero.total}
                </span>
              )}
              {meta && <span className="num truncate text-[13px] text-muted-foreground max-[720px]:hidden">{meta}</span>}
            </div>
            <div className="aul-pilulas">
              <button type="button" onClick={() => alternar(item.id)} aria-pressed={naLista} className="aul-pilula">
                {naLista ? <BookmarkCheck size={17} strokeWidth={1.75} className="text-destaque" aria-hidden /> : <BookmarkPlus size={17} strokeWidth={1.75} aria-hidden />}
                {naLista ? "Salvo" : "Salvar"}
              </button>
              <button type="button" onClick={() => setConcluida((c) => !c)} aria-pressed={concluida} className={cn("aul-pilula", concluida && "aul-pilula--feita")}>
                <Check size={17} strokeWidth={2.25} aria-hidden />
                {rotuloConcluir}
              </button>
            </div>
          </div>

          <h1 className="aul-titulo">{semNumero(item.nome) || item.nome}</h1>
          {/* §351: no celular, a meta numa linha própria, logo abaixo do título, em tom secundário e com o relógio */}
          {meta || item.duracaoS ? (
            <p className="aul-meta-cel num text-[13px] text-muted-foreground min-[721px]:hidden">
              <Clock size={13} strokeWidth={1.75} aria-hidden />
              <span>{meta || relogio(item.duracaoS!)}</span>
            </p>
          ) : null}
          {item.descricao && <p className="aul-descricao">{item.descricao}</p>}

          {/* celular e tablet: a transcrição logo depois do texto, a avaliação e as próximas */}
          <div className="aul-so-celular flex flex-col gap-8">
            {transcricao}
            <Avaliacao largo />
            {proximas}
            {verMais("mobile")}
          </div>

          {!aulaAvulsa && <div className="aul-comentarios">{comentarios}</div>}
        </div>

        {/* desktop: a coluna do lado */}
        {!aulaAvulsa && <aside className="aul-lado" aria-label="Ao lado da aula">
          {transcricao}
          {proximas}
          <Avaliacao largo />
        </aside>}
      </div>
      {aulaAvulsa && <div className="aul-avulsa-rodape">
        <div className="aul-comentarios">{comentarios}</div>
        <aside className="aul-avulsa-avaliacao" aria-label="Avaliação e outros cursos">
          <Avaliacao largo />
          {verMais("desktop")}
        </aside>
      </div>}
    </div>
  );
}
