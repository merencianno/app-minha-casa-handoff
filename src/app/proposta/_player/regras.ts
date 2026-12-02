/* As regras puras do consumo de aula (T-025, #24, tarefas 14–17 da call de 14/10), portadas do web do original
   (platform/web/src/lib/modo-episodio.js, context/PlayerAudioContext.jsx e lib/relogio.js; ver
   arquivo-local/repos-cliente/_analise/spec-aula.md §2, §3 e §4). Puras de propósito: são decisões do dono que se
   contradizem se ficarem espalhadas pela tela.
     #173  todo episódio tem áudio, o vídeo é opcional; a troca só existe com os dois
     #179  áudio e vídeo dividem UMA duração e UMA posição: trocar no 12 continua do 12
     #181  com os dois, abre em ÁUDIO
     #215  a aula sem vídeo e com áudio abre na tela de áudio, e os textos dizem "aula" */

export type Modo = "audio" | "video";
export type Midias = { audio: boolean; video: boolean };

/** 15 s: o passo de podcast, o mesmo do app e da Media Session quando o sistema não diz. */
export const PASSO_SALTO_S = 15;
/** A ordem do mockup: passa pelas rápidas e só então pela lenta. */
export const VELOCIDADES = [1, 1.25, 1.5, 2, 0.75] as const;
/** Abaixo de 3 s, do zero: mandar o aluno para o segundo 2 é pior que começar do começo. */
export const LIMIAR_RETOMADA_S = 3;
/** O artista da tela de bloqueio quando o conteúdo não traz (#217). */
export const ARTISTA_PADRAO = "Ícaro de Carvalho";
/** Avisado a cada play do player global: outro som que estiver tocando pausa. */
export const EVENTO_TOCOU = "amc:audio-global-tocou";

/** O modo com que o conteúdo abre: áudio quando existe (#181), senão vídeo, senão nada. */
export function modoInicial(m: Midias): Modo | null {
  if (m.audio) return "audio";
  if (m.video) return "video";
  return null;
}
/** A troca só existe com os dois formatos (#173). */
export const podeTrocar = (m: Midias) => m.audio && m.video;
/** Só áudio: no lugar da troca, "… é só em áudio". */
export const soEmAudio = (m: Midias) => m.audio && !m.video;
/** O modo que vale agora: o escolhido na troca, se o formato existe; senão o de abertura. */
export function modoEfetivo(escolhido: Modo | null, m: Midias): Modo | null {
  if (escolhido === "audio" && m.audio) return "audio";
  if (escolhido === "video" && m.video) return "video";
  return modoInicial(m);
}
/** O rótulo do formato na lista "Nesta série" / "Neste curso". */
export function rotuloDoFormato(m: Midias) {
  if (m.audio && m.video) return "Áudio e vídeo";
  if (m.audio) return "Áudio";
  if (m.video) return "Vídeo";
  return null;
}

/** De onde o player que ENTRA começa (#179): a posição de agora vence a salva; além do fim, volta para dentro. */
export function posicaoDeRetomada({ posicaoAtual, posicaoSalva, duracao }: { posicaoAtual?: number | null; posicaoSalva?: number | null; duracao?: number }) {
  const valida = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v > 0;
  let alvo = valida(posicaoAtual) ? posicaoAtual : valida(posicaoSalva) ? posicaoSalva : 0;
  if (duracao && Number.isFinite(duracao) && duracao > 0 && alvo > duracao - 1) alvo = Math.max(0, duracao - 1);
  return Math.floor(alvo);
}

/** De onde um conteúdo começa ao carregar: abaixo de 3 s, do zero; no último segundo, também (recomeça, como no app). */
export function posicaoParaAbrir(posicao: number, duracao: number) {
  const p = Number.isFinite(posicao) ? posicao : 0;
  if (p <= LIMIAR_RETOMADA_S) return 0;
  if (duracao > 0 && p >= duracao - 1) return 0;
  return p;
}

/** O caminho sem barra no fim, query ou hash, decodificado: para comparar a rota com a do item. */
export function caminhoLimpo(caminho: string | null | undefined) {
  if (!caminho) return null;
  let limpo = caminho.split(/[?#]/)[0]!;
  try {
    limpo = decodeURIComponent(limpo);
  } catch {
    /* mal codificado: compara como veio */
  }
  return limpo.replace(/\/+$/, "") || "/";
}

/** O mini player aparece com um item carregado e fora da tela DELE (na tela de outro conteúdo, aparece). */
export function miniPlayerVisivel(rotaDoItem: string | null | undefined, caminho: string | null | undefined) {
  if (!rotaDoItem) return false;
  const a = caminhoLimpo(caminho);
  const b = caminhoLimpo(rotaDoItem);
  return !(a && b && a === b);
}

/* ---------- Relógio (lib/relogio.js do original) ---------- */

/** "0:42", "20:31", "1:03:07" */
export function relogio(segundos: number) {
  const s = Math.max(0, Math.floor(Number(segundos) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  const p = (n: number) => String(n).padStart(2, "0");
  return h ? `${h}:${p(m)}:${p(ss)}` : `${m}:${p(ss)}`;
}

/** "20 minutos e 31 segundos" (o aria-valuetext da trilha). */
export function tempoPorExtenso(segundos: number) {
  const s = Math.max(0, Math.floor(Number(segundos) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  const parte = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
  const partes = [h ? parte(h, "hora", "horas") : null, m ? parte(m, "minuto", "minutos") : null, ss || (!h && !m) ? parte(ss, "segundo", "segundos") : null].filter(
    Boolean,
  ) as string[];
  return partes.length > 1 ? `${partes.slice(0, -1).join(", ")} e ${partes.at(-1)}` : partes[0]!;
}

/** "1×", "1,25×" (vírgula, como no original). */
export const velocidadeCurta = (v: number) => `${v.toLocaleString("pt-BR")}×`;
/** "Velocidade: 1,5 vez" / "2 vezes". */
export const velocidadeFalada = (v: number) => `${v.toLocaleString("pt-BR")} ${v >= 2 ? "vezes" : "vez"}`;
