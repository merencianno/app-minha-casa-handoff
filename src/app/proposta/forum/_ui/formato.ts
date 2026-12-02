import type { CSSProperties } from "react";
import {
  AREAS,
  AUTORES,
  COR_PADRAO,
  DISCUSSOES,
  PERFIS,
  PRESENCA,
  LIMITES,
  type AreaDoForum,
  type AreaSlug,
  type AutorDoForum,
  type DiscussaoDoForum,
  type Genero,
} from "../_dados/forum";

/* Formatação do código (dados.js), modulos/forum/briefing/modelo-do-codigo.md §5. */

/** "agora", "há N min", "há N h", "ontem", "há N dias", "há N semana(s)", "há N mês/meses" */
export function tempo(min: number): string {
  if (min < 1) return "agora";
  if (min < 60) return `há ${Math.round(min)} min`;
  if (min < 1440) return `há ${Math.floor(min / 60)} h`;
  if (min < 2880) return "ontem";
  const dias = Math.floor(min / 1440);
  if (dias < 7) return `há ${dias} dias`;
  if (dias < 30) {
    const s = Math.floor(dias / 7);
    return `há ${s} ${s === 1 ? "semana" : "semanas"}`;
  }
  const m = Math.max(1, Math.floor(dias / 30));
  return `há ${m} ${m === 1 ? "mês" : "meses"}`;
}

/** "há 12 meses" sem o "há" para "no Fórum há 12 meses" */
export const tempoDeCasa = (min: number) => tempo(min);

/** 999, "1,2 mil", "12 mil", "1,2 mi" */
export function contagem(n: number): string {
  if (n < 1000) return String(n);
  if (n < 10000) return `${(n / 1000).toFixed(1).replace(".", ",").replace(",0", "")} mil`;
  if (n < 1_000_000) return `${Math.floor(n / 1000)} mil`;
  return `${(n / 1_000_000).toFixed(1).replace(".", ",").replace(",0", "")} mi`;
}

/** encerra em N min/h/dia(s) · encerrada */
export function encerra(min: number): string {
  if (min <= 0) return "encerrada";
  if (min < 60) return `encerra em ${min} min`;
  if (min < 1440) return `encerra em ${Math.floor(min / 60)} h`;
  const d = Math.floor(min / 1440);
  return `encerra em ${d} ${d === 1 ? "dia" : "dias"}`;
}

const LIGAS = new Set(["de", "da", "do", "das", "dos", "e"]);
/** iniciais ignoram "de, da, do, das, dos, e" */
export function iniciais(nome: string): string {
  const p = nome.split(/\s+/).filter((x) => x && !LIGAS.has(x.toLowerCase()));
  return ((p[0]?.[0] ?? "") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
}

/* Avatar de iniciais com matiz por hash do id. O código usava pastéis quase iguais (crítica do
   inventário): aqui são oito tons médios do papel, com iniciais claras, contraste ≥ 4,5:1. */
const TONS = ["#6a4bc4", "#1f6f8b", "#8a5a2b", "#2f7a55", "#a3453a", "#4f5aa8", "#7a6420", "#9a3f74"];
export function tomDoAvatar(id: string): string {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return TONS[h % TONS.length];
}

export const autor = (id: string): AutorDoForum =>
  AUTORES.find((a) => a.id === id) ?? { id, nome: "Pessoa", arroba: id, genero: null, naPracaDesdeMin: 0, presencaVisivel: false };
export const autorPorArroba = (arroba: string) => AUTORES.find((a) => a.arroba === arroba);
export const discussao = (id: string): DiscussaoDoForum | undefined => DISCUSSOES.find((d) => d.id === id);
export const area = (slug: AreaSlug | string): AreaDoForum | undefined => AREAS.find((a) => a.slug === slug);
export const corDa = (slug?: string) => (slug && area(slug)?.cor) || COR_PADRAO;
export const perfil = (autorId: string) => PERFIS.find((p) => p.autorId === autorId);
export const presenca = (autorId: string) => PRESENCA.find((p) => p.autorId === autorId);

/** online (verde) · ausente há 15 min+ (âmbar) · null = não aparece */
export function estadoDePresenca(autorId: string): "ativo" | "ausente" | null {
  const a = autor(autorId);
  const p = presenca(autorId);
  if (!a.presencaVisivel || !p) return null;
  return p.inativoMin >= LIMITES.minutosParaAusente ? "ausente" : "ativo";
}

/** "dela" / "dele" / neutro */
export const flexao = (g: Genero) => (g === "f" ? "dela" : g === "m" ? "dele" : "de quem escreveu");
export const primeiroNome = (nome: string) => nome.split(" ")[0];

/** "Em alta": log10(max(apoios + 3 × respostas, 1)) − minutosDeIdade / 1500 */
export const chaveEmAlta = (p: { apoios: number; respostas: number; criadoMin: number }) =>
  Math.log10(Math.max(p.apoios + 3 * p.respostas, 1)) - p.criadoMin / 1500;

/** Agrupa avisos por dia: HOJE, ONTEM, ANTES (minutos atrás, dia de 1440). */
export const grupoDoDia = (min: number) => (min < 1440 ? "Hoje" : min < 2880 ? "Ontem" : "Antes");

/** Cor da área como variáveis (tinta no claro, viva no escuro, pela classe .cor-area do ui-casa.css; T-024). */
export const estiloArea = (slug?: string) => {
  const c = corDa(slug);
  return { "--area-tinta": c.tinta, "--area-viva": c.viva } as CSSProperties;
};
