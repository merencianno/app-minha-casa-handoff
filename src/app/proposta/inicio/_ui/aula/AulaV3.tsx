"use client";

import { abreNaTelaDeAudio, midiaDe } from "../../_dados/midia";
import type { Conteudo } from "../../_dados/tipos";
import { SecaoComentarios } from "./Comentarios";
import { TelaAudio } from "./TelaAudio";
import { TelaVideo } from "./TelaVideo";
import { CartaoTranscricao } from "./Transcricao";
import { semNumero } from "../../_dados/catalogo";

/* A aula v3 (T-025, #24, call de 14/10), a partir do original: a tela é escolhida pelo CONTEÚDO, não pelo tipo, como no
   web do original (lib/rotas.js): episódio de podcast, ou aula sem vídeo e com áudio (#215), abre na tela de áudio, o
   "modo Spotify"; o resto, na página da aula em vídeo. */
export function AulaV3({ item, raiz }: { item: Conteudo; raiz: Conteudo }) {
  const midia = midiaDe(item, raiz);
  if (abreNaTelaDeAudio(item, midia))
    return (
      <TelaAudio
        item={item}
        raiz={raiz}
        lado={(v) => <CartaoTranscricao id={item.id} titulo={semNumero(item.nome) || item.nome} bruto={midia.transcricao} vista={v} />}
        fim={(v) => <SecaoComentarios duracao={item.duracaoS} aoMinuto={(f) => v.tocarDe(f * v.duracao)} />}
      />
    );
  return <TelaVideo item={item} raiz={raiz} />;
}
