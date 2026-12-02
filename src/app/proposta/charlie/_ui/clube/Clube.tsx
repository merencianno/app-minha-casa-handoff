"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef } from "react";
import { acharMaterial, painelInicial, type Clube as TClube, type Painel } from "../../_dados/clube";
import { useGuardado } from "../../_dados/guardado";
import { DESCARTAR } from "./pecas";
import { Chamada } from "./chamada/Chamada";
import { CascaClube } from "./casca/CascaClube";

/* Clube de estudos do Charlie (proposta T-024, lote G item 10). O do zip (`ClubeReal`, rota /salas-de-estudo):
   os clubes, as salas, os materiais em PDF e YouTube com comentários em árvore, os convites por @ e os papéis. O estado
   é um mock (como a API falsa do zip), guardado neste navegador desde o auto-save: recarregar não perde nada;
   "Restaurar exemplos" (Configurações) volta ao início. A URL guarda onde se está (?clube=…), para dar para abrir cada
   parte direto.

   Formato Discord e Meet (pedidos 121 e 122), enxugado em bento (pedido 126): a casca (casca/CascaClube) tem a cabeça
   do clube (o nome é o seletor de clube), as salas, o cronograma e você à esquerda, a sala e os comentários no centro e
   os membros à direita, cada parte num bloco; a chamada ocupa a tela no jeito do Meet (com os comentários, sem chat); a
   "Sala de leitura" mostra as salas como mesas vistas de cima. A lógica do Ícaro é a mesma. */

export type Destino = {
  clube?: string | null;
  material?: string | null;
  aoVivo?: boolean;
  /** a sala aberta como canal ou, com `chamada`, a chamada do clube nela */
  sala?: string | null;
  chamada?: boolean;
  /** uma gravação de chamada */
  gravacao?: string | null;
  /** "mesas": a Sala de leitura (as salas como mesas); sem ela, os canais */
  vista?: "canais" | "mesas";
};

type Ctx = {
  painel: Painel;
  /** muda uma cópia do painel (mock em memória) */
  mudar: (f: (p: Painel) => void) => void;
  /** navega sem sair da página (history.pushState; o Next sincroniza o useSearchParams) */
  ir: (destino: Destino) => void;
  /** há texto não enviado em algum campo do clube: sair dele pede confirmação (texto do zip) */
  rascunho: React.RefObject<boolean>;
};
const ClubeCtx = createContext<Ctx | null>(null);
export function useClube() {
  const c = useContext(ClubeCtx);
  if (!c) throw new Error("useClube fora do Clube");
  return c;
}

/** A URL de um destino do clube (a mesma que `ir` usa). */
export function urlDoClube(d: Destino) {
  const q = new URLSearchParams();
  if (d.clube) q.set("clube", d.clube);
  if (d.clube && d.sala && !d.material) q.set("sala", d.sala);
  if (d.clube && d.material) q.set("material", d.material);
  if (d.clube && d.material && d.aoVivo && !d.chamada) q.set("aovivo", "1");
  if (d.clube && (d.sala || d.material) && d.chamada) q.set("chamada", "1");
  if (d.clube && d.gravacao) q.set("gravacao", d.gravacao);
  if (d.clube && d.vista === "mesas" && !d.material && !d.chamada && !d.gravacao) q.set("vista", "mesas");
  const qs = q.toString();
  return `/proposta/charlie/clube${qs ? `?${qs}` : ""}`;
}

export function Clube({
  clubeId = null,
  materialId = null,
  aoVivo = false,
  salaId = null,
  chamada = false,
  gravacaoId = null,
  vista = "canais",
}: {
  clubeId?: string | null;
  materialId?: string | null;
  aoVivo?: boolean;
  salaId?: string | null;
  chamada?: boolean;
  gravacaoId?: string | null;
  vista?: "canais" | "mesas";
}) {
  /* auto-save (lote G, item 9): o painel inteiro (clubes, salas, materiais, comentários, convites, cronograma,
     gravações, status e a página de leitura de cada um) fica guardado neste navegador. A chave subiu para "-v2" com o
     formato Discord (pedido 122): o salvo do formato anterior fica onde está e não quebra o novo. */
  const [painel, setPainel] = useGuardado<Painel>("clube:painel-v2", painelInicial);
  const rascunho = useRef(false);
  const mudar = useCallback(
    (f: (p: Painel) => void) => {
      setPainel((p) => {
        const n = structuredClone(p);
        f(n);
        return n;
      });
    },
    [setPainel],
  );
  const ir = useCallback((d: Destino) => {
    if (rascunho.current && !window.confirm(DESCARTAR)) return;
    rascunho.current = false;
    window.history.pushState(null, "", urlDoClube(d));
    window.scrollTo({ top: 0 });
  }, []);
  const ctx = useMemo(() => ({ painel, mudar, ir, rascunho }), [painel, mudar, ir]);

  const clube: TClube | null = (clubeId && (painel.clubes.find((c) => c.id === clubeId) ?? painel.comunidade.find((c) => c.id === clubeId))) || null;
  const achado = clube ? acharMaterial(clube, materialId) : null;
  /* A sala da chamada: a do material ou a da URL. */
  const salaDaChamada = chamada && clube ? (achado?.sala ?? clube.salas.find((s) => s.id === salaId) ?? null) : null;
  const gravacao = clube && gravacaoId ? (clube.salas.flatMap((s) => (s.gravacoes ?? []).map((g) => ({ sala: s, g }))).find((x) => x.g.id === gravacaoId) ?? null) : null;

  /* Clube que deixou de existir (saiu, recusou): volta ao início do clube. */
  useEffect(() => {
    if (clubeId && !clube) window.history.replaceState(null, "", "/proposta/charlie/clube");
  }, [clubeId, clube]);

  return (
    <ClubeCtx.Provider value={ctx}>
      {clube && salaDaChamada ? (
        <Chamada key={`${clube.id}-${salaDaChamada.id}`} clube={clube} sala={salaDaChamada} materialId={achado?.material.id ?? null} />
      ) : (
        <CascaClube clube={clube} salaId={salaId} achado={achado} gravacao={gravacao} aoVivo={aoVivo} vista={vista} />
      )}
    </ClubeCtx.Provider>
  );
}
