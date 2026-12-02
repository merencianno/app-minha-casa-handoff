import { etapaAtual, EU, LUGARES_CHAMADA, type Clube, type Material, type Membro, type Sala } from "../../../_dados/clube";

/* Onde cada pessoa está agora no clube (pedidos 121 e 122): a mesma informação para a coluna dos membros ("lendo ·
   cap. 3 · p. 12", "na chamada", "ausente"), para quem está na chamada de cada sala e para as cadeiras das mesas da Sala de
   leitura. Vem do que o clube já sabe: quem está na chamada (`chamada`), quem lê ao vivo (`aoVivo`), o status "Lendo
   agora" e a página de cada um (`progresso`). PRESENÇA DE EXEMPLO: ninguém além de você está de verdade no clube. */

export type Atividade =
  | { tipo: "chamada"; salaId: string; texto: string }
  | { tipo: "lendo"; salaId: string | null; texto: string }
  | { tipo: "online"; salaId: null; texto: string }
  | { tipo: "ausente"; salaId: null; texto: string };

/** "p. 4" no PDF, "1:00" no vídeo; null se a pessoa não começou ou o Charlie não sabe medir. */
function ondeNoMaterial(m: Material | undefined, pessoa: string) {
  if (!m) return null;
  const v = m.progresso?.[pessoa] ?? 0;
  if (!v) return null;
  if (m.tipo === "pdf" && m.paginas) return `p. ${Math.min(v, m.paginas)}`;
  if (m.duracao) return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, "0")}`;
  return null;
}

/** O material que a pessoa lê na sala: o que ela começou e não terminou, ou o primeiro medido. */
function materialEmLeitura(sala: Sala | undefined, pessoa: string) {
  if (!sala) return undefined;
  const medidos = sala.materiais.filter((m) => m.progresso && (m.paginas || m.duracao));
  return medidos.find((m) => {
    const v = m.progresso?.[pessoa] ?? 0;
    const total = (m.tipo === "pdf" ? m.paginas : m.duracao) ?? 0;
    return v > 0 && v < total;
  }) ?? medidos[0];
}

export function atividade(c: Clube, pessoa: string): Atividade {
  if (c.chamada?.pessoas.includes(pessoa)) return { tipo: "chamada", salaId: c.chamada.salaId, texto: "na chamada" }; // proposta de texto
  const salaDe = (id?: string | null) => c.salas.find((s) => s.id === id);
  if (c.aoVivo?.pessoas.includes(pessoa)) {
    const sala = c.salas.find((s) => s.materiais.some((m) => m.id === c.aoVivo?.materialId));
    const m = sala?.materiais.find((x) => x.id === c.aoVivo?.materialId);
    const onde = ondeNoMaterial(m, pessoa);
    return { tipo: "lendo", salaId: sala?.id ?? null, texto: ["lendo", sala?.nome, onde].filter(Boolean).join(" · ") }; // proposta de texto
  }
  if (c.status?.[pessoa]?.tipo === "lendo") {
    const sala = salaDe(etapaAtual(c)?.salaId) ?? c.salas[0];
    const onde = ondeNoMaterial(materialEmLeitura(sala, pessoa), pessoa);
    return { tipo: "lendo", salaId: sala?.id ?? null, texto: ["lendo", sala?.nome, onde].filter(Boolean).join(" · ") }; // proposta de texto
  }
  if (pessoa === EU) return { tipo: "online", salaId: null, texto: "online" }; // proposta de texto
  return { tipo: "ausente", salaId: null, texto: "ausente" }; // proposta de texto
}

/** Quem está em cada mesa (sala): na chamada dela ou lendo nela, até as 8 cadeiras. */
export function sentados(c: Clube, sala: Sala) {
  const ids = c.membros.map((m) => m.id);
  for (const id of c.chamada?.pessoas ?? []) if (!ids.includes(id)) ids.push(id); // quem visita e está na chamada
  return ids
    .map((id) => ({ id, a: atividade(c, id) }))
    .filter((x) => (x.a.tipo === "chamada" || x.a.tipo === "lendo") && x.a.salaId === sala.id)
    .sort((a, b) => (a.a.tipo === b.a.tipo ? 0 : a.a.tipo === "chamada" ? -1 : 1))
    .slice(0, LUGARES_CHAMADA);
}

/** Os grupos dos membros (pedido 126, cara de estudo): quem está estudando agora (na chamada ou lendo), quem está por
    aqui e os ausentes no fim. O papel (criação, moderação) vai num selo ao lado do nome. */
export function gruposDeMembros(c: Clube) {
  const ordem: { id: string; nome: string; filtro: (a: Atividade) => boolean }[] = [
    { id: "estudando", nome: "Estudando agora", filtro: (a) => a.tipo === "chamada" || a.tipo === "lendo" }, // proposta de texto
    { id: "online", nome: "Online", filtro: (a) => a.tipo === "online" }, // proposta de texto
    { id: "ausentes", nome: "Ausentes", filtro: (a) => a.tipo === "ausente" }, // proposta de texto
  ];
  const peso = (m: Membro) => (m.papel === "criador" ? 0 : m.papel === "moderador" ? 1 : 2);
  return ordem
    .map((g) => ({ id: g.id, nome: g.nome, membros: c.membros.filter((m) => g.filtro(atividade(c, m.id))).sort((x, y) => peso(x) - peso(y)) }))
    .filter((g) => g.membros.length);
}

/** As iniciais do clube no seletor de clube (sem capa no clube: as iniciais). */
export function siglaDoClube(nome: string) {
  const palavras = nome.split(/\s+/).filter((p) => p.length > 2 || /^[A-ZÁÉÍÓÚ]/.test(p));
  return (palavras.length ? palavras : nome.split(/\s+/))
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}
