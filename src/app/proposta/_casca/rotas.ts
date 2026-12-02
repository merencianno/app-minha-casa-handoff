import type { Frente } from "@/components/casa";

/* Rotas da proposta (T-011, T-017). A casca mora em src/app/proposta/layout.tsx e escolhe a frente
   pelo caminho: /proposta/<frente>/… . A vitrine dos átomos fica em /proposta/atomos/<frente>.
   Sem route group: cada frente é uma pasta literal. */

export const FRENTES_PROPOSTA: Frente[] = ["inicio", "explorar", "charlie", "forum", "perfil"];

/** Endereço de cada frente (o que a <CascaApp> recebe em `rotas`). */
export const ROTAS_PROPOSTA: Record<Frente, string> = {
  inicio: "/proposta/inicio",
  explorar: "/proposta/explorar",
  charlie: "/proposta/charlie",
  forum: "/proposta/forum",
  perfil: "/proposta/perfil",
  salvos: "/proposta/salvos",
};

/** Na vitrine, as frentes trocam dentro da própria vitrine (crossfade com o conteúdo parado). */
export const ROTAS_ATOMOS: Record<Frente, string> = {
  inicio: "/proposta/atomos/inicio",
  explorar: "/proposta/explorar", // sem vitrine própria
  charlie: "/proposta/atomos/charlie",
  forum: "/proposta/atomos/forum",
  perfil: "/proposta/atomos/perfil",
  salvos: "/proposta/salvos", // sem vitrine própria
};

/** Pontes entre frentes (log §23). Quem constrói a frente de destino honra estes endereços. */
export const PONTES = {
  /** post que cita uma aula → a aula no Início */
  aula: (id: string) => `/proposta/inicio/aula/${id}`,
  /** estudo publicado → o estudo no Charlie */
  estudo: (id: string) => `/proposta/charlie/estudo/${id}`,
  /** "Publicar um estudo" e "Abrir o caderno" → o caderno no Charlie */
  caderno: "/proposta/charlie",
  /** Charlie → "Publicar um estudo" já com o texto escolhido (abre no Perfil) */
  publicarEstudo: (textoId: string) => `/proposta/perfil?publicar=${encodeURIComponent(textoId)}`,
  /** perfil de alguém (o perfil é um só, da casa) */
  perfil: (arroba?: string) => (arroba ? `/proposta/perfil/${arroba}` : "/proposta/perfil"),
  /** Salvos (pedido 132): a tela única, fora do Perfil, com os salvos da Minha Casa, do Charlie e do Fórum.
      O endereço antigo (/proposta/perfil/sua-lista) leva para cá. */
  salvos: "/proposta/salvos",
} as const;

export type LeituraDoCaminho = { frente: Frente; atomos: boolean; resto: string[] };

/** /proposta/forum/c/p01 → { frente: "forum", resto: ["c", "p01"] } */
export function lerCaminho(pathname: string): LeituraDoCaminho {
  const partes = pathname.split("/").filter(Boolean); // ["proposta", …]
  const atomos = partes[1] === "atomos";
  const base = atomos ? partes[2] : partes[1];
  const resto = partes.slice(atomos ? 3 : 2).map(decodeURIComponent);
  /* Os Salvos moram fora das frentes do menu; o endereço antigo do Perfil já abre no escuro deles (pedido 132). */
  if (!atomos && (base === "salvos" || (base === "perfil" && resto[0] === "sua-lista"))) return { frente: "salvos", atomos, resto };
  const frente = FRENTES_PROPOSTA.includes(base as Frente) ? (base as Frente) : "charlie";
  return { frente, atomos, resto };
}
