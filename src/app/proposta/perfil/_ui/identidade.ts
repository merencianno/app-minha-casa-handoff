"use client";

import { useSyncExternalStore } from "react";
import { autor } from "../../forum/_ui/formato";
import { EU_ID } from "../../forum/_dados/forum";

/* A identidade de quem está logado (mock): nome, @, bio e foto. Uma fonte só para o Perfil ("Editar minha casa") e
   para Configurações › Informações da conta, para o nome e a foto não divergirem (T-024, item 49, §84). Guardada na
   sessão do navegador: some ao fechar a aba, como todo o resto do mock. */

export type Identidade = { nome: string; arroba: string; bio: string; foto: string | null };

const CHAVE = "casa:identidade";
export const BIO_MAX = 140;

function inicial(): Identidade {
  const eu = autor(EU_ID);
  return { nome: eu.nome, arroba: eu.arroba, bio: eu.bio ?? "", foto: null };
}

const SERVIDOR = inicial();
let estado: Identidade = SERVIDOR;
let lido = false;
const ouvintes = new Set<() => void>();

function ler(): Identidade {
  if (!lido && typeof window !== "undefined") {
    lido = true;
    try {
      const s = window.sessionStorage.getItem(CHAVE);
      if (s) estado = { ...estado, ...(JSON.parse(s) as Partial<Identidade>) };
    } catch {}
  }
  return estado;
}

export function mudarIdentidade(p: Partial<Identidade>) {
  estado = { ...ler(), ...p };
  try {
    window.sessionStorage.setItem(CHAVE, JSON.stringify(estado));
  } catch {
    /* foto grande demais para a sessão: fica só na memória */
  }
  ouvintes.forEach((o) => o());
}

export function useIdentidade(): Identidade {
  return useSyncExternalStore(
    (o) => {
      ouvintes.add(o);
      return () => ouvintes.delete(o);
    },
    ler,
    () => SERVIDOR,
  );
}

/** Lê um arquivo de imagem como data URL (sobrevive à troca de página, ao contrário do blob). */
export function lerImagem(arquivo: File): Promise<string> {
  return new Promise((ok, erro) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result));
    r.onerror = () => erro(r.error);
    r.readAsDataURL(arquivo);
  });
}
