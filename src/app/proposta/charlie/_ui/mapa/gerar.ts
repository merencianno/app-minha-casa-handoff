/* "Gerar mapa do texto" de exemplo (T-024, lote G, item 7). No zip, o botão chamava a I.A ("mindmap") e estava
   desligado na demonstração ("O Mapa Mental por I.A. não está ativo nesta demonstração do Charlie."). Aqui funciona,
   como exemplo rotulado e sem modelo nenhum: a árvore sai do próprio documento, de forma determinística.
   - H1 (ou o título do estudo) é a raiz; H2 são os ramos; H3 ficam sob o H2 de cima;
   - cada item de lista vira um nó sob o título mais próximo acima dele;
   - os trechos marcados (marca-texto, comentário, anotação, negrito) do parágrafo viram a nota curta do nó (140);
   - os parágrafos viram o texto completo do nó (o balão), e a primeira frase vira o "Trecho de origem";
   - documento sem H2, H3 nem lista: cada parágrafo vira um ramo, pela primeira frase.
   As regras do zip valem: até 40 nós, 12 palavras por nó, cores dos ramos na ordem do zip, raiz verde. */

import { linhaDoHtml, type Linha } from "./linha";
import { aplicarLayout, novoIdNo, TONS_RAMO, type No, type Tom } from "./modelo";

const PALAVRAS = 12;
const corta = (t: string, n = PALAVRAS) => {
  const p = t.replace(/\s+/g, " ").trim().split(" ");
  return p.length > n ? `${p.slice(0, n).join(" ")}…` : p.join(" ");
};
const limpaItem = (t: string) => t.replace(/\s+/g, " ").trim().replace(/[;.,:]+$/, "");
const escapa = (s: string) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!);

/** Primeira frase (sem cortar em "a.C.", "p." ou número com ponto). */
export function primeiraFrase(t: string) {
  const s = t.replace(/\s+/g, " ").trim();
  const m = s.match(/^.+?[.!?](?=\s+[A-ZÁÉÍÓÚÂÊÔÃÕÇ"“(]|$)/);
  const f = (m ? m[0] : s).trim();
  return f.length > 220 ? `${f.slice(0, 217).trimEnd()}…` : f;
}

/** Parágrafo → HTML simples do balão (negrito e itálico mantidos). */
function htmlDoParagrafo(p: Element) {
  let h = "";
  p.childNodes.forEach((n) => {
    if (n.nodeType === 3) h += escapa(n.textContent ?? "");
    else if (n instanceof Element) {
      const t = escapa(n.textContent ?? "");
      h += /^(STRONG|B)$/.test(n.tagName) ? `<b>${t}</b>` : /^(EM|I)$/.test(n.tagName) ? `<i>${t}</i>` : t;
    }
  });
  return `<p>${h.trim()}</p>`;
}

type Ramo = { no: No; paragrafos: Element[]; marcados: string[] };

export function textoDoHtml(html: string) {
  if (typeof window === "undefined") return "";
  return new DOMParser().parseFromString(html, "text/html").body.textContent?.replace(/\s+/g, " ").trim() ?? "";
}

/** O mapa do documento, já com o layout do zip. */
export function mapaDoHtml(html: string, titulo: string): No[] {
  const corpo = new DOMParser().parseFromString(`<div>${html}</div>`, "text/html").body.firstElementChild!;
  const blocos = [...corpo.children];
  const h1 = blocos.find((b) => b.tagName === "H1");
  const raiz: Ramo = {
    no: { id: "root", parentId: null, order: 0, collapsed: false, text: corta(h1?.textContent || titulo || "Tema central"), x: 0, y: 0, color: "t2", sourceRef: null },
    paragrafos: [],
    marcados: [],
  };
  const ramos: Ramo[] = [raiz];
  let n2: Ramo | null = null,
    n3: Ramo | null = null,
    ordem = 0,
    corRamo = 0;
  const novo = (pai: Ramo, texto: string): Ramo => {
    const cor: Tom = pai.no.id === "root" ? TONS_RAMO[corRamo++ % TONS_RAMO.length] : pai.no.color;
    const r: Ramo = { no: { id: novoIdNo(), parentId: pai.no.id, order: ordem++, collapsed: false, text: corta(texto), x: 0, y: 0, color: cor, sourceRef: null }, paragrafos: [], marcados: [] };
    ramos.push(r);
    return r;
  };
  const temEstrutura = blocos.some((b) => /^(H2|H3|UL|OL)$/.test(b.tagName) || (b.tagName === "H1" && b !== h1));
  for (const b of blocos) {
    const t = b.textContent?.trim() ?? "";
    if (!t || b === h1) continue;
    if (b.tagName === "H1" || b.tagName === "H2") {
      n2 = novo(raiz, t);
      n3 = null;
    } else if (b.tagName === "H3") n3 = novo(n2 ?? raiz, t);
    else if (b.tagName === "UL" || b.tagName === "OL") {
      const pai = n3 ?? n2 ?? raiz;
      b.querySelectorAll(":scope > li").forEach((li) => {
        const tx = limpaItem(li.textContent ?? "");
        if (tx) novo(pai, tx).no.sourceRef = tx.length > 220 ? `${tx.slice(0, 217)}…` : tx;
      });
    } else if (/^(P|BLOCKQUOTE|DIV)$/.test(b.tagName)) {
      if (!temEstrutura) {
        /* sem títulos nem listas: o parágrafo vira um ramo pela primeira frase */
        const f = primeiraFrase(t);
        const r = novo(raiz, f.replace(/[.!?]$/, ""));
        r.paragrafos.push(b);
        r.no.sourceRef = f;
        r.marcados.push(...[...b.querySelectorAll("mark, .cmt, .ann, strong")].map((m) => m.textContent?.trim() ?? "").filter(Boolean));
        continue;
      }
      const alvo = n3 ?? n2 ?? raiz;
      alvo.paragrafos.push(b);
      alvo.marcados.push(...[...b.querySelectorAll("mark, .cmt, .ann, strong")].map((m) => m.textContent?.trim() ?? "").filter(Boolean));
    }
  }
  const nos = ramos.slice(0, 40).map(({ no, paragrafos, marcados }) => {
    if (paragrafos.length) {
      no.note = paragrafos.slice(0, 3).map(htmlDoParagrafo).join("");
      no.sourceRef ??= primeiraFrase(paragrafos[0].textContent ?? "");
    }
    const unicos = [...new Set(marcados)];
    if (unicos.length) {
      let s = "";
      for (const m of unicos) {
        const prox = s ? `${s} · ${m}` : m;
        if (prox.length > 140) break;
        s = prox;
      }
      if (s) no.subtitle = s;
    }
    return no;
  });
  return aplicarLayout(nos);
}

/** O "gerar" do MapaMental: confere o texto (a regra e a mensagem do zip), espera um instante e monta o mapa. */
export function geradorDeExemplo(lerHtml: () => string, titulo: string) {
  return {
    lerTexto: () => textoDoHtml(lerHtml()),
    gerar: (sinal: AbortSignal) =>
      new Promise<No[]>((ok, erro) => {
        const t = setTimeout(() => {
          try {
            ok(mapaDoHtml(lerHtml(), titulo));
          } catch (e) {
            erro(e);
          }
        }, 1200);
        sinal.addEventListener("abort", () => {
          clearTimeout(t);
          erro(new DOMException("Cancelado", "AbortError"));
        });
      }),
  };
}

/** O "gerar" da linha do tempo: as datas escritas no documento (./linha), depois de um instante. */
export function geradorDaLinha(lerHtml: () => string) {
  return {
    lerTexto: () => textoDoHtml(lerHtml()),
    gerar: (sinal: AbortSignal) =>
      new Promise<Linha>((ok, erro) => {
        const t = setTimeout(() => {
          try {
            ok(linhaDoHtml(lerHtml()));
          } catch (e) {
            erro(e);
          }
        }, 900);
        sinal.addEventListener("abort", () => {
          clearTimeout(t);
          erro(new DOMException("Cancelado", "AbortError"));
        });
      }),
  };
}
