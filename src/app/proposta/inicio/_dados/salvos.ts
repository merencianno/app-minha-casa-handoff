"use client";

import { useCallback, useSyncExternalStore } from "react";
import { toast } from "sonner";

/* Os Salvos da Minha Casa (T-024, #23, pedidos 131 e 132): as aulas e as coleções (cursos, séries) que a pessoa salvou.
   Um lugar só, no navegador, como os stories vistos (sequencias.ts): o botão Salvar da aula, o do painel das Aulas, o
   do destaque do Início e o da página das Sequências gravam aqui; a tela de Salvos e a aba Salvos das Aulas leem daqui.
   Guarda só os ids, do mais recente ao mais antigo. Os toasts são os do Fórum ("Guardado nos seus salvos."). */

const CHAVE = "casa:salvos";
const VAZIO: string[] = [];
let atual: string[] | null = null;
const ouvintes = new Set<() => void>();

function ler(): string[] {
  if (atual) return atual;
  try {
    const v = JSON.parse(window.localStorage.getItem(CHAVE) ?? "null")?.ids;
    atual = Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    atual = [];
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
function gravar(ids: string[]) {
  atual = ids;
  try {
    window.localStorage.setItem(CHAVE, JSON.stringify({ v: 1, ids }));
  } catch {}
  ouvintes.forEach((f) => f());
}

/** Os ids salvos (do mais recente ao mais antigo), se um id está salvo e a troca. */
export function useSalvos() {
  const ids = useSyncExternalStore(assinar, ler, () => VAZIO);
  const salvo = useCallback((id: string) => ids.includes(id), [ids]);
  const alternar = useCallback((id: string, avisar = true) => {
    const v = ler();
    const agora = !v.includes(id);
    gravar(agora ? [id, ...v] : v.filter((x) => x !== id));
    if (avisar) toast(agora ? "Guardado nos seus salvos." : "Tirado dos salvos.");
    return agora;
  }, []);
  return { ids, salvo, alternar };
}
