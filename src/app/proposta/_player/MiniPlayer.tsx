"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Pause, PictureInPicture2, Play, RotateCcw, RotateCw, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useControle, useEstadoPlayer, usePip, usePosicaoPlayer, VideoNoLugar } from "./PlayerGlobal";
import { miniPlayerVisivel, PASSO_SALTO_S, relogio } from "./regras";

/* O mini player (T-025, #24, tarefa 15 da call de 14/10: "quando a pessoa abre um vídeo e sai da tela"), a partir do
   original (web: components/MiniPlayer.jsx e theme/mini-player.css; nativo: o vídeo segue no mini, #240). Aparece com
   um conteúdo carregado no player global e fora da tela DELE (na tela de outro conteúdo, aparece); tocar no corpo abre
   o item no minuto em que está; o botão fechar cancela a reprodução e limpa a Media Session. Não há arrastar.
   Some quando o conteúdo termina ou outro entra no lugar.
   · celular: a cápsula de vidro acima da barra de baixo (raio 22, capa de 42, −15 escondido);
   · 768–900: a cápsula centrada, até 524 px;
   · a partir de 1024: o picture in picture (T-040, §333), um cartão de vidro no canto de baixo à direita, com a capa e
     o equalizador (áudio) ou o próprio vídeo em 16:9, os controles e o progresso no pé.
   No modo vídeo, o próprio vídeo segue tocando no lugar da capa (o `<video>` global muda de casa). */

export function MiniPlayer() {
  const estado = useEstadoPlayer();
  const caminho = usePathname();
  const item = estado.item;
  if (!item || !miniPlayerVisivel(item.rota, caminho)) return null;
  return <Mini />;
}

function Mini() {
  const controle = useControle();
  const estado = useEstadoPlayer();
  const posicao = usePosicaoPlayer();
  const pip = usePip();
  const item = estado.item!;
  const video = item.modo === "video";
  const pct = estado.duracao > 0 ? Math.min(100, (posicao / estado.duracao) * 100) : 0;
  const rotuloToca = estado.tocando ? "Pausar" : estado.erro ? "Tentar de novo" : "Tocar";

  return (
    <div className="mini-player" role="region" aria-label={estado.tocando ? "Tocando agora" : video ? "Vídeo em pausa" : "Áudio em pausa"} data-modo={item.modo}>
      <Link href={item.rota} className="mini-abre" aria-label={`Abrir ${video ? "a aula" : "o episódio"}: ${item.nome}`}>
        {video ? (
          <span className="mini-arte mini-arte--video" aria-hidden>
            <VideoNoLugar className="absolute inset-0" />
          </span>
        ) : (
          <span className="mini-arte" style={item.capa ? { backgroundImage: `url(${item.capa})` } : undefined} aria-hidden>
            <span className="mini-eq" data-on={estado.tocando || undefined}>
              <i />
              <i />
              <i />
              <i />
            </span>
          </span>
        )}
        <span className="mini-txt">
          <b>{item.nome}</b>
          {estado.erro ? (
            <span>Não foi possível tocar · Tentar de novo</span>
          ) : (
            <span className="num">
              {item.serie ? `${item.serie} · ` : ""}
              {relogio(posicao)}
            </span>
          )}
        </span>
      </Link>

      <div className="mini-bt">
        <button type="button" className="mini-salto mini-so-desk" onClick={() => controle.saltar(-PASSO_SALTO_S)} aria-label="Voltar 15 segundos">
          <RotateCcw size={22} strokeWidth={1.6} aria-hidden />
          <b aria-hidden>15</b>
        </button>
        <button type="button" className="mini-toca" onClick={controle.alternar} aria-label={rotuloToca}>
          {estado.tocando ? <Pause size={20} fill="currentColor" strokeWidth={0} aria-hidden /> : <Play size={20} fill="currentColor" strokeWidth={0} className="translate-x-px" aria-hidden />}
        </button>
        <button type="button" className="mini-salto" onClick={() => controle.saltar(PASSO_SALTO_S)} aria-label="Avançar 15 segundos">
          <RotateCw size={22} strokeWidth={1.6} aria-hidden />
          <b aria-hidden>15</b>
        </button>
      </div>

      <span className="mini-tempo mini-so-desk num">
        {relogio(posicao)} / {relogio(estado.duracao)}
      </span>
      {video && pip.pode && (
        <button type="button" className={cn("mini-pip mini-so-desk")} onClick={pip.abrir} aria-label="Imagem no canto" title="Imagem no canto">
          <PictureInPicture2 size={18} strokeWidth={1.75} aria-hidden />
        </button>
      )}
      <button type="button" className="mini-fechar" onClick={controle.limpar} aria-label={`Fechar player e parar ${video ? "vídeo" : "áudio"}`} title="Fechar player">
        <X size={18} strokeWidth={1.8} aria-hidden />
      </button>

      <span className="mini-prog" aria-hidden>
        <i style={{ width: `${pct}%` }} />
      </span>
    </div>
  );
}
