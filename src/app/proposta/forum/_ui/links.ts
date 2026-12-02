import type { MidiaDoPost } from "../_dados/forum";

/* Endereços no compositor (video-fontes.js e Compositor.jsx do original): o YouTube que vira vídeo no cartão, a primeira
   URL externa do texto que vira cartão de link e a prévia desse cartão. A prévia de verdade vem do servidor (D-061); na
   proposta, sem servidor, ela sai de uma tabela de exemplo e, fora dela, do próprio endereço. */

const RE_URL = /\b(?:https?:\/\/|www\.)[^\s<>"']+/i;

/** A primeira URL externa do texto, normalizada para https. */
export function primeiraUrl(texto: string): string | null {
  const m = texto.match(RE_URL);
  if (!m) return null;
  const bruta = m[0].replace(/[).,;:!?]+$/, "");
  return /^https?:\/\//i.test(bruta) ? bruta.replace(/^http:\/\//i, "https://") : `https://${bruta}`;
}

export function urlValida(u: string) {
  if (u.length > 2048) return false;
  try {
    const x = new URL(u);
    return x.protocol === "https:" || x.protocol === "http:";
  } catch {
    return false;
  }
}

const segundos = (t: string | null) => {
  if (!t) return undefined;
  if (/^\d+$/.test(t)) return Number(t);
  const m = t.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
  if (!m) return undefined;
  return Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0) || undefined;
};

/** YouTube: watch, youtu.be, shorts, live, embed, m., music., -nocookie; id de 11 caracteres; t= vira início. */
export function youtubeDe(u: string): { id: string; inicio?: number } | null {
  let x: URL;
  try {
    x = new URL(u);
  } catch {
    return null;
  }
  const host = x.hostname.replace(/^(www|m|music)\./, "");
  let id: string | null = null;
  if (host === "youtu.be") id = x.pathname.slice(1, 12);
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (x.pathname === "/watch") id = x.searchParams.get("v");
    else {
      const m = x.pathname.match(/^\/(?:shorts|live|embed)\/([\w-]{11})/);
      id = m?.[1] ?? null;
    }
  }
  if (!id || !/^[\w-]{11}$/.test(id)) return null;
  return { id, inicio: segundos(x.searchParams.get("t") ?? x.searchParams.get("start")) };
}

export const dominioDe = (u: string) => {
  try {
    return new URL(u).hostname.replace(/^www\./, "");
  } catch {
    return u;
  }
};

/** Prévias de exemplo (o que o servidor devolveria). */
const PREVIAS: Record<string, { titulo: string; descricao: string; imagem?: string }> = {
  "learningscientists.org/blog/2023/11/16": {
    titulo: "Spaced Practice and Working Memory",
    descricao: "Artigo de Megan Sumeracki sobre revisão espaçada, memória de trabalho e prática de recuperação.",
    // Capa local ilustrativa para o mock; não é a imagem OG do site externo.
    imagem: "/charlie/proposta/imagem/01-mesa-caderno-16x9-v1-codex.webp",
  },
};

/** A prévia do cartão de link para um endereço: a da tabela de exemplo ou, fora dela, a montada do próprio endereço
    (o domínio em cima, o fim do caminho como título e a URL curta no lugar da descrição). */
export function previaDoLink(u: string): Extract<MidiaDoPost, { tipo: "link" }> {
  const x = new URL(u);
  const chave = `${x.hostname.replace(/^www\./, "")}${x.pathname}`.replace(/\/$/, "");
  const conhecida = PREVIAS[chave];
  const fim = decodeURIComponent(x.pathname.split("/").filter(Boolean).pop() ?? "")
    .replace(/\.[a-z0-9]{2,5}$/i, "")
    .replace(/[-_]+/g, " ")
    .trim();
  const titulo = conhecida?.titulo ?? (fim ? fim.charAt(0).toUpperCase() + fim.slice(1) : dominioDe(u));
  return {
    tipo: "link",
    url: u,
    dominio: dominioDe(u),
    titulo,
    descricao: conhecida?.descricao ?? "",
    imagem: conhecida?.imagem ? { id: `og-${chave}`, largura: 1672, altura: 941, alt: "Capa ilustrativa da prévia de artigo", src: conhecida.imagem } : null,
    nativo: false,
    charlie: null,
  };
}
