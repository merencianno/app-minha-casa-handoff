/* A transcrição sincronizada (T-025, #24, tarefa 14), portada de platform/web/src/lib/transcricao.js do original
   (spec-aula.md §1.4). "Como a letra no Spotify: a linha atual acende e tocar numa linha leva o áudio até ela" (#172,
   #186, Hericlis). O contrato é o JSON da AssemblyAI:
     { versao, idioma, duracao_ms, falantes?, frases: [{ inicio_ms, fim_ms, texto, falante? }] }
   `falantes` é um mapa { "A": "Ícaro" } ou uma lista [{ id, nome }]; letra sozinha sem nome é descartada. */

import { relogio } from "./regras";

export type FraseBruta = { inicio_ms: number; fim_ms?: number; texto: string; falante?: string };
export type TranscricaoBruta = {
  versao?: number | string;
  idioma?: string;
  duracao_ms?: number;
  falantes?: Record<string, string> | { id: string; nome: string }[];
  frases: FraseBruta[];
};
export type Frase = { inicioMs: number; fimMs: number; texto: string; falante: string | null };
export type Transcricao = { idioma: string | null; duracaoMs: number; frases: Frase[] };

/** Depois de a pessoa rolar à mão, a transcrição inteira volta a seguir o áudio após este tempo. */
export const PRAZO_RETOMAR_SEGUIR_MS = 4000;
/** O cartão mostra 1 linha antes da atual e 2 depois (a janela do app)… */
export const JANELA_DO_CARTAO = { antes: 1, depois: 2 } as const;
/** … e, no desktop, 2 antes e 9 depois (a do celular fica sempre dentro desta). */
export const JANELA_DO_DESKTOP = { antes: 2, depois: 9 } as const;
/** Na transcrição inteira, a linha atual fica a 30% do topo. */
export const POSICAO_DA_ATUAL = 0.3;

const numero = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

function mapaDeFalantes(f: TranscricaoBruta["falantes"]): Record<string, string> {
  if (!f) return {};
  if (Array.isArray(f)) return Object.fromEntries(f.filter((x) => x && x.id != null && x.nome?.trim()).map((x) => [String(x.id), x.nome.trim()]));
  return Object.fromEntries(Object.entries(f).filter(([, n]) => typeof n === "string" && n.trim()).map(([k, v]) => [k, v.trim()]));
}
function nomeDoFalante(rotulo: unknown, mapa: Record<string, string>) {
  if (rotulo == null) return null;
  const chave = String(rotulo).trim();
  if (!chave) return null;
  return mapa[chave] ?? (chave.length > 1 ? chave : null);
}

/** O JSON em frases prontas, em ordem de tempo, sem frase vazia; `null` quando não há o que mostrar (o cartão não nasce). */
export function normalizarTranscricao(bruto: TranscricaoBruta | null | undefined): Transcricao | null {
  if (!bruto || typeof bruto !== "object" || !Array.isArray(bruto.frases)) return null;
  const mapa = mapaDeFalantes(bruto.falantes);
  const frases: Frase[] = [];
  for (const f of bruto.frases) {
    if (!f || typeof f !== "object") continue;
    const texto = typeof f.texto === "string" ? f.texto.trim() : "";
    const inicioMs = numero(f.inicio_ms);
    if (!texto || inicioMs == null || inicioMs < 0) continue;
    const fim = numero(f.fim_ms);
    frases.push({ inicioMs, fimMs: fim != null && fim >= inicioMs ? fim : inicioMs, texto, falante: nomeDoFalante(f.falante, mapa) });
  }
  if (!frases.length) return null;
  frases.sort((a, b) => a.inicioMs - b.inicioMs);
  return { idioma: typeof bruto.idioma === "string" ? bruto.idioma : null, duracaoMs: numero(bruto.duracao_ms) ?? frases.at(-1)!.fimMs, frases };
}

/** A frase que toca em `posicaoMs`: a ÚLTIMA cujo início já passou (no silêncio a anterior continua acesa); -1 antes da primeira. */
export function fraseAtual(frases: Frase[] | null | undefined, posicaoMs: number) {
  if (!frases?.length || !Number.isFinite(posicaoMs)) return -1;
  let lo = 0;
  let hi = frases.length - 1;
  let achado = -1;
  while (lo <= hi) {
    const meio = (lo + hi) >> 1;
    if (frases[meio]!.inicioMs <= posicaoMs) {
      achado = meio;
      lo = meio + 1;
    } else hi = meio - 1;
  }
  return achado;
}

/** A fatia de linhas em volta da atual, `[inicio, fim)`, presa às bordas e sempre do mesmo tamanho. */
export function janelaDeLinhas(total: number, indice: number, { antes, depois }: { antes: number; depois: number } = JANELA_DO_CARTAO) {
  const n = Math.max(0, total || 0);
  if (!n) return { inicio: 0, fim: 0 };
  const tamanho = Math.min(n, antes + 1 + depois);
  const atual = Math.max(0, Math.min(n - 1, Number.isFinite(indice) ? indice : 0));
  const inicio = Math.max(0, Math.min(atual - antes, n - tamanho));
  return { inicio, fim: inicio + tamanho };
}

/** Para onde o toque numa frase leva o player, em segundos. */
export const alvoDoToque = (f: Frase) => Math.max(0, f.inicioMs / 1000);
/** "Ir para 0:12" (o leitor de tela ouve antes do texto da linha). */
export const rotuloIrPara = (f: Frase) => `Ir para ${relogio(alvoDoToque(f))}`;
/** O nome do falante aparece só quando a voz troca. */
export function mostrarFalante(frases: Frase[], i: number) {
  const f = frases[i];
  if (!f?.falante) return false;
  const anterior = frases[i - 1];
  return !anterior || anterior.falante !== f.falante;
}
/** A linha diante da atual: acesa, já passou, ou ainda vem. */
export const estadoDaLinha = (i: number, atual: number): "agora" | "passou" | "" => (i === atual ? "agora" : i < atual ? "passou" : "");
