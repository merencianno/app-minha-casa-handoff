import type { TranscricaoBruta } from "../../_player/transcricao";
import { previa } from "./catalogo";
import type { Conteudo } from "./tipos";

/* A mídia de cada conteúdo na proposta (T-025, #24): DADOS DE EXEMPLO. O pacote não trouxe os áudios nem os vídeos das
   aulas; no lugar deles tocam as prévias reais que já estão no projeto (20 s com som). No original, "tem vídeo" é o asset
   do Gumlet e "tem áudio" é o `audio_path` (spec-aula.md, "Dados"); aqui:
   · Pensando Alto (série 49, todos os episódios): áudio e vídeo = o trecho do Pensando Alto #18 (prévia 159), com a
     transcrição dele. O episódio 160 é a versão em áudio da transmissão 159; nos outros o trecho é substituto.
   · Transcrição Aposente-se em 8 Anos (148: aulas 149 e 150): só áudio (aula em áudio, #215) = o trecho de
     Aposente-se em 8 anos (prévia 34), com a transcrição dele. O 148 é a transcrição das aulas do 34.
   · Aposente-se em 8 anos (34: aulas 35 a 37) e a transmissão 159: vídeo com transcrição (a aula em vídeo com a
     transcrição ao lado, decisão de 15/10).
   · O resto: o vídeo da prévia, como antes, sem áudio nem transcrição.
   As transcrições abaixo foram geradas por máquina (Whisper) dos trechos de 20 s, no formato da AssemblyAI que o
   original usa, com o tempo de cada frase medido à mão; ficam como fala, sem formalizar (#230). Não é copy. */

const BASE = "/casa/proposta/inicio";

const TRECHO_159: TranscricaoBruta = {
  versao: 1,
  idioma: "pt",
  duracao_ms: 20000,
  frases: [
    { inicio_ms: 430, fim_ms: 2950, texto: "Eu não quero que meus filhos briguem," },
    { inicio_ms: 5360, fim_ms: 8880, texto: "porque eles vão definir como é que eles vão ficar," },
    { inicio_ms: 9070, fim_ms: 10540, texto: "quem é que vai ficar com o pai essa semana?" },
    { inicio_ms: 11650, fim_ms: 12890, texto: "Quem é que vai cuidar do pai essa semana?" },
    { inicio_ms: 13180, fim_ms: 14270, texto: "Porque o pai já está muito velho" },
    { inicio_ms: 14560, fim_ms: 16040, texto: "dando trabalho." },
    { inicio_ms: 16460, fim_ms: 17200, texto: "Não, eu tenho meu dinheiro," },
    { inicio_ms: 17300, fim_ms: 19440, texto: "eu falo pra alguém, vou pra um lugar, não sei." },
    { inicio_ms: 19660, fim_ms: 20000, texto: "Eles não vão." },
  ],
};

const TRECHO_34: TranscricaoBruta = {
  versao: 1,
  idioma: "pt",
  duracao_ms: 20020,
  frases: [
    { inicio_ms: 0, fim_ms: 1500, texto: "Como é que eu vou sustentar minha mãe?" },
    { inicio_ms: 1500, fim_ms: 3000, texto: "Meu pai faleceu, minha mãe sobrou," },
    { inicio_ms: 3000, fim_ms: 4600, texto: "ela vai pra dentro da minha casa," },
    { inicio_ms: 4600, fim_ms: 6900, texto: "mas ela recebe menos de aposentadoria" },
    { inicio_ms: 6900, fim_ms: 8700, texto: "do que os remédios custam," },
    { inicio_ms: 8700, fim_ms: 10300, texto: "e aí o casamento começa a balançar," },
    { inicio_ms: 10300, fim_ms: 12200, texto: "porque talvez o seu marido, talvez a sua esposa" },
    { inicio_ms: 12200, fim_ms: 14790, texto: "não queira o sogro, a sogra dentro de casa." },
    { inicio_ms: 15230, fim_ms: 16090, texto: "Eu não quero nada disso." },
    { inicio_ms: 16620, fim_ms: 18000, texto: "Eu quero criar meus filhos com amor," },
    { inicio_ms: 18000, fim_ms: 20020, texto: "eu quero estar presente durante a infância dele." },
  ],
};

export type MidiaDoConteudo = {
  audio: string | null;
  video: string | null;
  /** a duração da mídia de exemplo (uma só para áudio e vídeo, #179) */
  duracaoS: number | null;
  transcricao: TranscricaoBruta | null;
  /** a nota da proposta sobre o que toca no lugar da aula (rótulo de protótipo, não é copy) */
  nota: string | null;
};

const PENSANDO_ALTO = "49";
const TRANSCRICAO_APOSENTE = "148";
const APOSENTE = "34";

export function midiaDe(item: Conteudo, raiz: Conteudo): MidiaDoConteudo {
  if (raiz.id === PENSANDO_ALTO || item.id === "160") {
    return { audio: `${BASE}/audios/159.m4a`, video: `${BASE}/previas/159.mp4`, duracaoS: 20, transcricao: TRECHO_159, nota: "exemplo: trecho real de 20 s do Pensando Alto #18" };
  }
  if (raiz.id === TRANSCRICAO_APOSENTE) {
    return { audio: `${BASE}/audios/34.m4a`, video: null, duracaoS: 20, transcricao: TRECHO_34, nota: "exemplo: trecho real de 20 s da aula" };
  }
  if (raiz.id === APOSENTE) {
    return { audio: null, video: `${BASE}/previas/34.mp4`, duracaoS: 20, transcricao: TRECHO_34, nota: "exemplo: trecho real de 20 s da aula" };
  }
  if (item.id === "159") {
    return { audio: null, video: `${BASE}/previas/159.mp4`, duracaoS: 20, transcricao: TRECHO_159, nota: "exemplo: trecho real de 20 s da transmissão" };
  }
  const v = previa(item) ?? previa(raiz);
  return { audio: null, video: v, duracaoS: null, transcricao: null, nota: v ? "exemplo: prévia real no lugar do vídeo" : null };
}

/** A tela de áudio (o "modo Spotify"): episódio de podcast, ou aula sem vídeo e com áudio (#215). */
export function abreNaTelaDeAudio(item: Conteudo, m: MidiaDoConteudo) {
  if (!m.audio) return false;
  return item.tipo === "episodio_audio" || !m.video;
}
