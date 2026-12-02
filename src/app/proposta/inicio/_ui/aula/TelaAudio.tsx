"use client";

/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Headphones, PictureInPicture2, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { useControle, useEstadoPlayer, usePip, usePosicaoDe, VideoNoLugar } from "../../../_player/PlayerGlobal";
import type { ItemTocando } from "../../../_player/controle";
import { modoEfetivo, podeTrocar, rotuloDoFormato, soEmAudio, VELOCIDADES, type Modo } from "../../../_player/regras";
import { arteDa, capa, capaGrande, categoriaDe, curta, hrefDe, semNumero } from "../../_dados/catalogo";
import { midiaDe, type MidiaDoConteudo } from "../../_dados/midia";
import { useSalvos } from "../../_dados/salvos";
import type { Conteudo } from "../../_dados/tipos";
import { CapaArte } from "../CapaArte";
import { Avaliacao } from "./Avaliacao";
import { Fileira, limitar, rotulosDoObjeto, Trilha, useAtalhos, Utilidades } from "./Transporte";
import "./aula.css";

/* A tela de áudio, o "modo Spotify" (T-025, #24, tarefas 14 e 16 da call de 14/10), a partir do original
   (platform/web/src/pages/Episodio.jsx, theme/episodio.css e desktop-episodio.css; spec-aula.md §1.3, §2 e §3):
     a troca "Áudio | Vídeo" (só com os dois; só áudio: "Este episódio é só em áudio" / "Aula em áudio")
     → a arte 16:9 (no modo Vídeo, o vídeo) → o título e a linha "Pensando Alto · Episódio 18 de 18"
     → a trilha, a fileira Salvar · −15 · play · +15 · Concluir e a velocidade
     → a coluna do lado (a transcrição, T-025 tarefa 14; na aula em áudio, a avaliação)
     → "Sobre o episódio" → a avaliação → "Nesta série" / "Neste curso" (sem thumbs: um ícone por linha)
   No celular, tudo empilhado; de 721 a 900, uma coluna de 560; a partir de 901, o player à esquerda (até 480, sticky a
   88 px) e a coluna do lado à direita; no modo Vídeo, 1,5 fração para o vídeo crescer. A atmosfera é a própria capa,
   borrada, fundindo no fundo da página. Abre em ÁUDIO (#181); a troca mantém o minuto (#179); abrir a tela não para o
   que está tocando (o novo só toca no play). Nossos ícones, cores e fontes; proporções e comportamento do original. */

export type Vista = {
  ehEste: boolean;
  modo: Modo | null;
  tocando: boolean;
  erro: boolean;
  posicao: number;
  duracao: number;
  alternar: () => void;
  irPara: (s: number) => void;
  saltar: (d: number) => void;
  tocarDe: (s: number) => void;
};

/** A vista do player global nesta tela: comanda o player quando o conteúdo DELA é o carregado; senão mostra a posição
    lembrada e espera o play, que carrega este conteúdo no lugar do outro no mesmo tique do clique (o gesto do iOS). */
export function useVista(item: Conteudo, raiz: Conteudo, midia: MidiaDoConteudo, modoTela: Modo | null): Vista {
  const controle = useControle();
  const estado = useEstadoPlayer();
  const rota = usePathname() ?? "";
  const posicaoLembrada = usePosicaoDe(item.id);
  const ehEste = estado.item?.id === item.id;
  const modo = ehEste ? estado.item!.modo : modoTela;
  const duracao = (ehEste && estado.duracao) || midia.duracaoS || 0;
  const posicao = posicaoLembrada;
  const tocando = ehEste && estado.tocando;
  const src = (m: Modo) => (m === "audio" ? midia.audio : midia.video);

  const base = (m: Modo): ItemTocando | null => {
    const s = src(m);
    if (!s) return null;
    return { id: item.id, nome: semNumero(item.nome) || item.nome, serie: raiz.id !== item.id ? raiz.nome : null, artista: item.apresentadores ?? null, capa: capa(item), rota, modo: m, src: s };
  };
  const carregar = (pos: number) => {
    const b = modo && base(modo);
    if (b) controle.carregar({ item: b, posicao: pos, duracao, tocar: true });
  };
  const irPara = (s: number) => {
    const alvo = limitar(s, duracao);
    if (ehEste) controle.irPara(alvo);
    else controle.lembrarPosicao(item.id, alvo);
  };
  return {
    ehEste,
    modo,
    tocando,
    erro: ehEste && estado.erro,
    posicao,
    duracao,
    alternar: () => (ehEste ? controle.alternar() : carregar(posicao)),
    irPara,
    saltar: (d) => irPara(posicao + d),
    tocarDe: (s) => {
      const alvo = limitar(s, duracao);
      if (ehEste) {
        controle.irPara(alvo);
        if (!estado.tocando) controle.tocar();
      } else carregar(alvo);
    },
  };
}

/** "Pensando Alto · Episódio 18 de 18"; numa aula, "<curso> · 1 de 2" (o nome da aula já está logo acima). */
function linhaDeApoio(item: Conteudo, raiz: Conteudo, aula: boolean) {
  if (raiz.id === item.id) return null;
  const filhos = raiz.filhos ?? [];
  const i = filhos.findIndex((f) => f.id === item.id);
  if (i < 0) return raiz.nome;
  const total = filhos.length;
  return `${raiz.nome} · ${aula ? `${i + 1} de ${total}` : `Episódio ${i + 1} de ${total}`}`;
}

/** O curso ou a série completos permanecem acessíveis de qualquer aula/episódio. */
function listaDaSerie(raiz: Conteudo, item: Conteudo, aula: boolean) {
  const filhos = (raiz.filhos ?? []).filter((f) => f.id !== raiz.id);
  return filhos.map((f) => ({ f, atual: f.id === item.id }));
}

export function TelaAudio({ item, raiz, lado, fim }: { item: Conteudo; raiz: Conteudo; lado?: (v: Vista) => React.ReactNode; fim?: (v: Vista) => React.ReactNode }) {
  const midia = midiaDe(item, raiz);
  const midias = { audio: !!midia.audio, video: !!midia.video };
  const aula = item.tipo === "aula";
  const [escolhido, setEscolhido] = useState<Modo | null>(null);
  const v = useVista(item, raiz, midia, modoEfetivo(escolhido, midias));
  const controle = useControle();
  const estado = useEstadoPlayer();
  const pip = usePip();
  const { salvo, alternar: alternarSalvo } = useSalvos();
  const [concluido, setConcluido] = useState(!!item.progresso?.concluida);
  const rotulos = rotulosDoObjeto(aula);
  const troca = podeTrocar(midias);
  const arte = arteDa(item);
  const imagem = arte?.src ?? capaGrande(item);
  const apoio = linhaDeApoio(item, raiz, aula);
  const lista = listaDaSerie(raiz, item, aula);
  const pensandoAlto = raiz.id === "49";
  const indiceNaSerie = lista.findIndex(({ atual }) => atual);
  const vizinhos = pensandoAlto && indiceNaSerie >= 0
    ? lista.slice(indiceNaSerie + 1, indiceNaSerie + 4).length
      ? lista.slice(indiceNaSerie + 1, indiceNaSerie + 4)
      : lista.slice(Math.max(0, indiceNaSerie - 3), indiceNaSerie)
    : lista;
  const cat = categoriaDe(raiz);
  const voltar = raiz.filhos?.length ? hrefDe(raiz) : cat ? `/proposta/inicio/${cat}` : "/proposta/inicio";
  const videoAqui = v.ehEste && v.modo === "video";
  const renderizarLista = (lateral: boolean) => (!pensandoAlto || !lateral) && vizinhos.some(({ atual }) => !atual) && (
    <section className={cn("epi-serie", lateral ? "epi-serie--lateral" : "epi-serie--embaixo")} aria-labelledby={lateral ? "epi-serie-h-lado" : "epi-serie-h-mobile"}>
      <h2 id={lateral ? "epi-serie-h-lado" : "epi-serie-h-mobile"}>{aula ? "Aulas deste curso" : "Nesta série"}</h2>
      <ul className="epi-lista">
        {vizinhos.map(({ f, atual }) => {
          const m = midiaDe(f, raiz);
          const meta = [f.duracaoS ? curta(f.duracaoS) : null, atual ? "tocando agora" : rotuloDoFormato({ audio: !!m.audio, video: !!m.video })].filter(Boolean).join(" · ");
          const conteudo = <>
            <span className="epi-ep-ico" aria-hidden>{m.video ? <Play size={16} strokeWidth={1.9} className="translate-x-px" /> : <Headphones size={17} strokeWidth={1.9} />}</span>
            <span className="epi-ep-t"><b>{semNumero(f.nome) || f.nome}</b>{meta && <span className="num">{meta}</span>}</span>
          </>;
          return <li key={f.id}>{atual ? <span className="epi-ep epi-ep--atual" aria-current="true">{conteudo}</span> : <Link href={hrefDe(f)} className="epi-ep">{conteudo}<ChevronRight size={18} strokeWidth={1.75} className="epi-ep-seta" aria-hidden /></Link>}</li>;
        })}
      </ul>
      {pensandoAlto && <Link href={hrefDe(raiz)} className="epi-serie-todos">Ver todos os episódios</Link>}
    </section>
  );

  useAtalhos({ alternar: v.alternar, saltar: v.saltar, desligado: !v.modo });

  /** A troca (#179): o minuto é um só. Com o conteúdo no player, troca o elemento ali mesmo (quem tocava segue
      tocando); fora dele, só muda a tela, e o play parte do minuto lembrado. */
  function trocar(novo: Modo) {
    if (novo === v.modo) return;
    setEscolhido(novo);
    const s = novo === "audio" ? midia.audio : midia.video;
    if (v.ehEste && s) controle.trocarModo(novo, s);
  }

  const velocidade = v.modo === "audio" ? estado.velocidade : null;
  const trocarVelocidade = () => controle.definirVelocidade(VELOCIDADES[(VELOCIDADES.indexOf(estado.velocidade as (typeof VELOCIDADES)[number]) + 1) % VELOCIDADES.length]!);

  return (
    <div className={cn("epi", `epi--${v.modo ?? "sem-midia"}`, pensandoAlto && "epi--pensando")}>
      <div className="epi-fundo" aria-hidden>
        <div className="epi-atmosfera" style={{ backgroundImage: `url(${imagem})` }} />
        <div className="epi-veu" />
      </div>

      <div className="epi-corpo">
        <Link href={voltar} className="epi-voltar"><ChevronLeft size={17} aria-hidden />{raiz.filhos?.length ? "Voltar ao curso" : "Voltar ao início"}</Link>
        <section className="epi-player" aria-label={aula ? "Aula" : "Episódio"}>
          {troca ? (
            <div className="epi-modo" role="group" aria-label="Ouvir ou assistir">
              <button type="button" aria-pressed={v.modo === "audio"} onClick={() => trocar("audio")}>
                <Headphones size={17} strokeWidth={1.9} aria-hidden />
                Áudio
              </button>
              <button type="button" aria-pressed={v.modo === "video"} onClick={() => trocar("video")}>
                <Play size={15} strokeWidth={1.9} aria-hidden />
                Vídeo
              </button>
            </div>
          ) : soEmAudio(midias) ? (
            <p className="epi-so-audio">
              <Headphones size={17} strokeWidth={1.9} aria-hidden />
              {aula ? "Aula em áudio" : "Este episódio é só em áudio"}
            </p>
          ) : null}

          <div className="epi-midia relative">
            {v.modo === "video" ? (
              <div className="relative aspect-video overflow-hidden rounded-painel-lg bg-black shadow-[0_24px_60px_rgb(0_0_0/0.35)]">
                {videoAqui ? (
                  <VideoNoLugar className="absolute inset-0" rotulo={`Vídeo: ${item.nome}`} />
                ) : (
                  <button type="button" onClick={v.alternar} className="group/poster absolute inset-0" aria-label="Assistir">
                    <img src={imagem} alt="" className="absolute inset-0 size-full object-cover" />
                    {arte && <CapaArte arte={arte.src} titulo={arte.titulo} sobre={arte.sobre} />}
                    <span className="absolute top-1/2 left-1/2 grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#f5f2ec] text-[#1f1828] shadow-[0_12px_40px_-8px_rgb(0_0_0/0.7)] transition-transform duration-200 ease-(--ease-mola) group-hover/poster:scale-105">
                      <Play size={24} fill="currentColor" strokeWidth={0} className="translate-x-0.5" aria-hidden />
                    </span>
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
            ) : (
              <div className="epi-arte" role="img" aria-label={`Capa: ${raiz.nome}`}>
                {arte ? <CapaArte arte={arte.src} titulo={arte.titulo} sobre={arte.sobre} /> : <img src={imagem} alt="" className="absolute inset-0 size-full object-cover" />}
              </div>
            )}
          </div>
          {midia.nota && <p className="-my-1.5 text-[11px] leading-4 text-muted-foreground/75">{midia.nota}</p>}

          <div className="epi-tit">
            <h1>{semNumero(item.nome) || item.nome}</h1>
            {apoio && <Link href={hrefDe(raiz)} className="epi-tit-link">{apoio}</Link>}
          </div>

          {v.modo ? (
            <div className="grid gap-3.5">
              {v.erro && <p role="status" className="text-center text-[13px] text-muted-foreground">Não foi possível tocar o áudio agora. Toque no play para tentar de novo.</p>}
              <Trilha posicao={v.posicao} duracao={v.duracao} desligada={!(v.duracao > 0)} aoIrPara={v.irPara} rotulo={rotulos.trilha} />
              <Fileira
                salvo={salvo(item.id)}
                aoSalvar={() => alternarSalvo(item.id)}
                concluido={concluido}
                aoConcluir={() => setConcluido((c) => !c)}
                tocando={v.tocando}
                rotuloPrincipal={v.tocando ? "Pausar" : v.erro ? "Tentar de novo" : "Tocar"}
                aoAlternar={v.alternar}
                aoSaltar={v.saltar}
                rotulos={rotulos}
              />
              <Utilidades velocidade={velocidade} aoTrocar={trocarVelocidade} />
            </div>
          ) : (
            <p className="text-center text-[14px] text-muted-foreground">{aula ? "Esta aula" : "Este episódio"} ainda não tem áudio nem vídeo.</p>
          )}
        </section>

        <div className="epi-lado">
          {lado?.(v)}
          {renderizarLista(true)}
          {aula && <Avaliacao largo />}
        </div>

        {item.descricao && (
          <section className="epi-sobre" aria-labelledby="epi-sobre-h">
            <h2 id="epi-sobre-h">{aula ? "Sobre a aula" : "Sobre o episódio"}</h2>
            {item.descricao
              .split("\n")
              .map((l) => l.trim())
              .filter(Boolean)
              .map((l, i) => (
                <p key={i}>{l}</p>
              ))}
          </section>
        )}

        {!aula && (
          <div className="epi-ava">
            <Avaliacao />
          </div>
        )}

        {renderizarLista(false)}

        {fim && <div className="epi-cmt">{fim(v)}</div>}
      </div>
    </div>
  );
}
