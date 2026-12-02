// Mapas mentais e linhas do tempo (T-024, lote G, item 7; "Meus mapas", §146). No zip, o mapa ia junto com o estudo
// para o servidor (`meta.mindmap`). Aqui, desde o auto-save (lote G, item 9), cada mapa e cada linha ficam guardados
// neste navegador (`mapa:<id>`, `linha:<id>`, sob o prefixo `charlie:v1:`): o mapa feito na tela do mapa e o do painel
// do editor são o mesmo, e voltam ao recarregar.
//
// "Meus mapas" (§146, o dashboard do MindMeister): um índice (`mapas:indice`) com o título, a pasta, a estrela, a
// lixeira e as datas de cada mapa, e as pastas do usuário. O conteúdo continua em `mapa:<id>`, no mesmo formato:
// - o mapa de um estudo tem o id do estudo (o painel "Mapa" do editor do estudo abre o mesmo);
// - o mapa novo, sem estudo, tem um id próprio (`m-…`).
// Migração sem perda: todo `mapa:<id>` que já estava salvo e não está no índice entra nele ao abrir "Meus mapas"
// (`sincronizarIndice`), com o título da raiz e a data do último salvamento.
import { useSyncExternalStore } from "react";
import type { Linha } from "../_ui/mapa/linha";
import type { No } from "../_ui/mapa/modelo";
import { assinar, chavesCom, esquecer, guardar, ler, registroDe } from "./guardado";
import { porId } from "./biblioteca";
import { novoId } from "./importados";

export const chaveDoMapa = (id: string) => `mapa:${id}`;
export const chaveDaLinha = (id: string) => `linha:${id}`;

export const mapaDe = (id: string) => ler<No[]>(chaveDoMapa(id)) ?? null;
export function guardarMapa(id: string, nos: No[]) {
  guardar(chaveDoMapa(id), nos, { avisarAqui: false });
  tocar(id, nos);
}

export const linhaDe = (id: string) => ler<Linha>(chaveDaLinha(id)) ?? null;
export function guardarLinha(id: string, l: Linha) {
  guardar(chaveDaLinha(id), l, { avisarAqui: false });
  tocar(id);
}

/* ---------- O índice de "Meus mapas" ---------- */

export type MetaMapa = {
  id: string;
  titulo: string;
  /** O estudo de onde o mapa nasceu (para "Gerar do texto" e "Abrir o estudo"). */
  estudoId: string | null;
  pasta: string | null;
  favorito: boolean;
  lixeira: boolean;
  criadoEm: number;
  modificadoEm: number;
};
export type Pasta = { id: string; nome: string };
export type IndiceMapas = { mapas: MetaMapa[]; pastas: Pasta[] };

export const CHAVE_INDICE = "mapas:indice";
const VAZIO: IndiceMapas = { mapas: [], pastas: [] };

const tituloDaRaiz = (nos: No[] | null | undefined) => (nos?.find((n) => n.id === "root") ?? nos?.find((n) => !n.parentId))?.text?.trim() || null;

export const indiceMapas = (): IndiceMapas => ler<IndiceMapas>(CHAVE_INDICE) ?? VAZIO;
const gravarIndice = (i: IndiceMapas) => guardar(CHAVE_INDICE, i);
export const metaDe = (id: string) => indiceMapas().mapas.find((m) => m.id === id) ?? null;

/** O índice, reativo (muda quando qualquer parte desta aba ou a outra aba grava). */
export function useIndiceMapas(): IndiceMapas {
  return useSyncExternalStore(
    (f) => assinar(CHAVE_INDICE, f),
    () => ler<IndiceMapas>(CHAVE_INDICE) ?? VAZIO,
    () => VAZIO,
  );
}

/** Marca o mapa como editado agora (e o põe no índice se ainda não estiver); o título acompanha a raiz. */
function tocar(id: string, nos?: No[]) {
  const i = indiceMapas();
  const agora = Date.now();
  const m = i.mapas.find((x) => x.id === id);
  const titulo = tituloDaRaiz(nos);
  if (m) {
    gravarIndice({ ...i, mapas: i.mapas.map((x) => (x.id === id ? { ...x, modificadoEm: agora, titulo: titulo ?? x.titulo } : x)) });
    return;
  }
  const estudo = porId(id);
  gravarIndice({
    ...i,
    mapas: [
      { id, titulo: titulo ?? estudo?.titulo ?? "Mapa sem título", estudoId: estudo ? id : null, pasta: null, favorito: false, lixeira: false, criadoEm: agora, modificadoEm: agora },
      ...i.mapas,
    ],
  });
}

/** Põe no índice os mapas que já estavam salvos e ainda não estão nele (a migração do formato antigo). Devolve true
    na primeira visita (sem índice e sem nenhum mapa salvo): "Meus mapas" semeia os exemplos. */
export function sincronizarIndice(): boolean {
  const salvo = ler<IndiceMapas>(CHAVE_INDICE);
  const i = salvo ?? VAZIO;
  const conhecidos = new Set(i.mapas.map((m) => m.id));
  const novos: MetaMapa[] = [];
  for (const chave of chavesCom("mapa:")) {
    const id = chave.slice("mapa:".length);
    if (conhecidos.has(id)) continue;
    const nos = ler<No[]>(chave);
    if (!Array.isArray(nos) || !nos.length) continue;
    const at = registroDe(chave)?.at ?? Date.now();
    const estudo = porId(id);
    novos.push({ id, titulo: tituloDaRaiz(nos) ?? estudo?.titulo ?? "Mapa sem título", estudoId: estudo ? id : null, pasta: null, favorito: false, lixeira: false, criadoEm: at, modificadoEm: at });
  }
  if (novos.length) gravarIndice({ ...i, mapas: [...i.mapas, ...novos] });
  return !salvo && !novos.length;
}

/** Cria um mapa (em branco, de modelo ou gerado) e devolve o id. O mapa de um estudo usa o id do estudo quando ele
    ainda não tem mapa (o painel do editor do estudo abre o mesmo). */
export function criarMapa({ nos, estudoId = null, pasta = null, titulo }: { nos: No[]; estudoId?: string | null; pasta?: string | null; titulo?: string }) {
  const livre = !!estudoId && !mapaDe(estudoId) && !metaDe(estudoId);
  const id = livre ? estudoId! : novoId("m");
  const agora = Date.now();
  guardar(chaveDoMapa(id), nos, { avisarAqui: false });
  const i = indiceMapas();
  gravarIndice({
    ...i,
    mapas: [
      { id, titulo: titulo ?? tituloDaRaiz(nos) ?? "Mapa sem título", estudoId, pasta, favorito: false, lixeira: false, criadoEm: agora, modificadoEm: agora },
      ...i.mapas.filter((m) => m.id !== id),
    ],
  });
  return id;
}

function mudarMeta(id: string, p: Partial<MetaMapa>) {
  const i = indiceMapas();
  gravarIndice({ ...i, mapas: i.mapas.map((m) => (m.id === id ? { ...m, ...p } : m)) });
}

/** Renomear muda também o texto do tópico central (no MindMeister, o título do mapa é a raiz). */
export function renomearMapa(id: string, titulo: string) {
  const t = titulo.trim() || "Mapa sem título";
  const nos = mapaDe(id);
  if (nos) guardar(chaveDoMapa(id), nos.map((n) => (n.id === "root" ? { ...n, text: t } : n)));
  mudarMeta(id, { titulo: t, modificadoEm: Date.now() });
}
export const moverMapa = (id: string, pasta: string | null) => mudarMeta(id, { pasta, lixeira: false });
export const favoritarMapa = (id: string, sim?: boolean) => mudarMeta(id, { favorito: sim ?? !metaDe(id)?.favorito });
export const paraLixeira = (id: string) => mudarMeta(id, { lixeira: true, favorito: false });
export const restaurarMapa = (id: string) => mudarMeta(id, { lixeira: false });
export function apagarMapaDeVez(id: string) {
  esquecer(chaveDoMapa(id));
  const i = indiceMapas();
  gravarIndice({ ...i, mapas: i.mapas.filter((m) => m.id !== id) });
}
export function duplicarMapa(id: string) {
  const m = metaDe(id);
  const nos = mapaDe(id);
  if (!m || !nos) return null;
  const titulo = `${m.titulo} (cópia)`; /* texto proposto */
  return criarMapa({ nos: nos.map((n) => (n.id === "root" ? { ...n, text: titulo } : n)), estudoId: m.estudoId, pasta: m.pasta, titulo });
}

export function criarPasta(nome: string) {
  const i = indiceMapas();
  const p = { id: novoId("p"), nome: nome.trim() || "Nova pasta" };
  gravarIndice({ ...i, pastas: [...i.pastas, p] });
  return p.id;
}
export function renomearPasta(id: string, nome: string) {
  const i = indiceMapas();
  gravarIndice({ ...i, pastas: i.pastas.map((p) => (p.id === id ? { ...p, nome: nome.trim() || p.nome } : p)) });
}
/** Apagar a pasta não apaga os mapas: eles voltam para "Meus mapas". */
export function apagarPasta(id: string) {
  const i = indiceMapas();
  gravarIndice({ pastas: i.pastas.filter((p) => p.id !== id), mapas: i.mapas.map((m) => (m.pasta === id ? { ...m, pasta: null } : m)) });
}
/** Semeia o índice de uma vez (a primeira visita), com pastas e mapas prontos. */
export function semearIndice(pastas: Pasta[], mapas: { meta: Omit<MetaMapa, "criadoEm" | "modificadoEm">; nos: No[] }[]) {
  const agora = Date.now();
  mapas.forEach((m) => guardar(chaveDoMapa(m.meta.id), m.nos, { avisarAqui: false }));
  gravarIndice({ pastas, mapas: mapas.map((m, k) => ({ ...m.meta, criadoEm: agora - (k + 1) * 3.6e6, modificadoEm: agora - (k + 1) * 3.6e6 })) });
}
