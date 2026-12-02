"use client";

import { useCallback, useSyncExternalStore } from "react";
import { capa } from "./catalogo";
import type { Conteudo } from "./tipos";

/* Sequências Proibidas em stories (T-024, #23, pedido 129). As regras são as do app atual (lidas do bundle salvo de
   app.appaminhacasa.com.br/serie/sequencias-proibidas): a ordem do visor é a cronológica (1 → 29) e a grade mostra a
   mais nova primeiro; "N de 29 vistas"; uma sequência está vista quando a última página dela passou pela tela; cada
   página fica 30 s; o que foi visto mora no navegador ({ v: 1, vistos: { id: maior página vista } }).

   As páginas: o pacote do CTO (arquivo-local/briefing-bruto/2026-10-11/AMC-design-plataformas/amc-desktop/dados/
   api__conteudos__<slug>.json, metadata.paginas) diz quantas páginas cada sequência tem, mas não trouxe as imagens
   (stories/<id>/<n>.jpg) nem os PDFs (edm-<n>.pdf). As contagens abaixo são literais; cada página é um slot rotulado
   até as imagens chegarem. Quando chegarem: public/casa/proposta/inicio/stories/<id>/<n>.webp e o id em COM_IMAGENS. */

/** Páginas de cada sequência (metadata.paginas do pacote), por id. */
const PAGINAS: Record<string, number> = {
  "100": 23, "99": 11, "98": 55, "97": 49, "96": 6, "95": 8, "94": 6, "93": 13, "92": 26, "91": 18,
  "90": 6, "89": 12, "88": 5, "87": 15, "86": 11, "85": 5, "84": 9, "83": 8, "82": 6, "81": 26,
  "80": 5, "79": 15, "78": 7, "77": 7, "76": 2, "75": 6, "74": 14, "73": 4, "72": 12,
};
/** Sequências cujas páginas já estão em public/casa/proposta/inicio/stories/<id>/ (nenhuma, por ora). */
const COM_IMAGENS = new Set<string>();
/** PDF de cada sequência (o anexo do pacote), quando chegar a public/casa/proposta/inicio/stories/pdf/<id>.pdf. */
const COM_PDF = new Set<string>();

/** A capa de 1280 px da série: veio da página salva do app atual (/api/media/71/capa); o pacote só trouxe a de 640. */
const CAPA_GRANDE: Record<string, string> = { "71": "/casa/proposta/inicio/grandes/71.webp" };
export const capaDaSerie = (serie: Conteudo) => CAPA_GRANDE[serie.id] ?? capa(serie);

/** Tempo de cada página (o mesmo do app atual). */
export const MS_POR_PAGINA = 30_000;
/** Segurar a página por mais do que isto pausa (o mesmo do app atual). */
export const MS_SEGURAR = 220;

export type Sequencia = {
  id: string;
  /** "Estoicismo": o nome sem o número (a grade) */
  nome: string;
  /** "12) Estoicismo": o nome do catálogo (o visor e os rótulos) */
  nomeCompleto: string;
  capa: string;
  /** endereço de cada página, ou null quando a imagem ainda não chegou (slot) */
  paginas: (string | null)[];
  total: number;
  pdf: string | null;
  /** concluída no catálogo (o progresso que veio do pacote) */
  concluida: boolean;
};

/** "12) Estoicismo" → "Estoicismo" (a mesma regra do app atual). */
export const semNumeroSeq = (nome: string) => nome.replace(/^\s*\d+\s*[)\].:-]\s*/, "").trim() || nome.trim();

/** As sequências da série, na ordem do visor (cronológica: a 1 primeiro). */
export function sequenciasDe(serie: Conteudo): Sequencia[] {
  return (serie.filhos ?? []).map((f) => {
    const total = Math.max(1, PAGINAS[f.id] ?? 1);
    const img = COM_IMAGENS.has(f.id);
    return {
      id: f.id,
      nome: semNumeroSeq(f.nome),
      nomeCompleto: f.nome,
      capa: capa(f),
      paginas: Array.from({ length: total }, (_, i) => (img ? `/casa/proposta/inicio/stories/${f.id}/${i + 1}.webp` : null)),
      total,
      pdf: COM_PDF.has(f.id) ? `/casa/proposta/inicio/stories/pdf/${f.id}.pdf` : null,
      concluida: !!f.progresso?.concluida,
    };
  });
}

/* ---------- O que foi visto (no navegador) ---------- */

type Vistos = Record<string, number>;
const CHAVE = "casa:stories-vistos";
const VAZIO: Vistos = {};
let atual: Vistos | null = null;
const ouvintes = new Set<() => void>();

function ler(): Vistos {
  if (atual) return atual;
  try {
    const v = JSON.parse(window.localStorage.getItem(CHAVE) ?? "null")?.vistos;
    atual = v && typeof v === "object" && !Array.isArray(v) ? v : {};
  } catch {
    atual = {};
  }
  return atual!;
}
function assinar(f: () => void) {
  ouvintes.add(f);
  const outraAba = (e: StorageEvent) => {
    if (e.key !== CHAVE) return;
    atual = null;
    f();
  };
  window.addEventListener("storage", outraAba);
  return () => {
    ouvintes.delete(f);
    window.removeEventListener("storage", outraAba);
  };
}

/** As páginas vistas de cada sequência e a função que marca uma página. */
export function useVistos() {
  const vistos = useSyncExternalStore(assinar, ler, () => VAZIO);
  const marcar = useCallback((id: string, pag: number) => {
    const v = ler();
    if (Number.isInteger(v[id]) && v[id]! >= pag) return;
    atual = { ...v, [id]: pag };
    try {
      window.localStorage.setItem(CHAVE, JSON.stringify({ v: 1, vistos: atual }));
    } catch {}
    ouvintes.forEach((f) => f());
  }, []);
  return { vistos, marcar };
}

export const foiVista = (s: Sequencia, v: Vistos) => s.concluida || (Number.isInteger(v[s.id]) && v[s.id]! >= s.total - 1);
export const contarVistas = (lista: Sequencia[], v: Vistos) => lista.filter((s) => foiVista(s, v)).length;

/** Onde abrir uma sequência: do começo, se já foi vista; senão, na página seguinte à última vista. */
export function paginaInicial(s: Sequencia, v: Vistos) {
  if (foiVista(s, v)) return 0;
  const p = v[s.id];
  return Number.isInteger(p) ? Math.min(p! + 1, s.total - 1) : 0;
}

/** O botão da série: "Começar: X", "Continuar: X" ou "Ver de novo: X" (a primeira não vista, na ordem do visor). */
export function continuarDe(lista: Sequencia[], v: Vistos): { indice: number; texto: string } | null {
  if (!lista.length) return null;
  const i = lista.findIndex((s) => !foiVista(s, v));
  const indice = i === -1 ? 0 : i;
  const n = contarVistas(lista, v);
  const nome = lista[indice]!.nome;
  if (n === 0) return { indice, texto: `Começar: ${nome}` };
  if (n >= lista.length) return { indice, texto: `Ver de novo: ${nome}` };
  return { indice, texto: `Continuar: ${nome}` };
}
