"use client";

import { useEffect } from "react";

/* O modo de captura da apresentação (T-040, pedido do coordenador em 2026-10-26): `?apresentacao=1` liga e grava na
   sessão (`casa:apresentacao`), `?apresentacao=0` desliga. Ligado, o <html> ganha `data-apresentacao` e somem os
   rótulos de protótipo (RotuloExemplo, os "exemplo", "imagem de exemplo", "exemplo: trecho real…", "… simulada nesta
   proposta" etc.): o CSS esconde o que tem `data-rotulo-exemplo` e um observador marca as folhas de texto que batem
   nos padrões abaixo. Nos posts de demonstração, a frase que avisa "é exemplo" sai do texto. Fora do modo, nada muda:
   o protótipo continua rotulado, como manda a regra do projeto. */

const CHAVE = "casa:apresentacao";

/** Folhas de texto que são aviso de protótipo, inteiras. */
const ROTULO = [
  /^exemplo\.?$/i,
  /^exemplo:/i,
  /de exemplo, fictíci/i,
  /dados de demonstração/i,
  /^(imagem|resposta|transcrição|presença|i\.a) de exemplo/i,
  /^presença simulada/i,
  /, simulada\.?$/i,
  /simulad[ao]s? nesta proposta/i,
  /\(protótipo\)/i,
  /^arquivos de exemplo/i,
  /^tipo e tamanho:/i,
  /^slot:/i,
];

/** Trechos de texto que avisam "é exemplo" no meio de um texto de demonstração. */
const TROCAS: [RegExp, string][] = [
  [/\s*\(exemplo\)/g, ""],
  [/\s*·\s*resposta de exemplo/g, ""],
  [/ — PDF de teste do protótipo do Clube\./g, "."],
  [/Título da aula \(slot\)/g, "Pensando Alto #18 · O Futuro do Brasil"],
  [/\s*\(slot\)/g, ""],
  [/É um exemplo de link do YouTube incorporado ao post; podemos/g, "Podemos"],
  [/Vídeo de exemplo do catálogo da casa\. Queria mostrar como a prévia de um vídeo enviado aparece no feed\./g, "Um trecho da aula, para quem ainda não viu."],
  [/\s*Estudo de exemplo para a linha do tempo\./g, ""],
  [/Álbum de exemplo para ver como quatro imagens se organizam no post\. /g, ""],
];

export function ligadoModoApresentacao() {
  try {
    return sessionStorage.getItem(CHAVE) === "1";
  } catch {
    return false;
  }
}

function limpar(raiz: Node) {
  const el = raiz.nodeType === 1 ? (raiz as Element) : raiz.parentElement;
  if (!el) return;
  const andar = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let n = andar.nextNode(); n; n = andar.nextNode()) {
    const t = n.nodeValue ?? "";
    let novo = t;
    for (const [re, por] of TROCAS) novo = novo.replace(re, por);
    if (novo !== t) n.nodeValue = novo;
    const pai = n.parentElement;
    if (!pai || pai.hasAttribute("data-rotulo-exemplo")) continue;
    const todo = (pai.textContent ?? "").trim();
    if (todo && todo.length < 260 && ROTULO.some((re) => re.test(todo))) pai.setAttribute("data-rotulo-exemplo", "");
  }
}

export function ModoApresentacao() {
  useEffect(() => {
    try {
      const q = new URLSearchParams(window.location.search).get("apresentacao");
      if (q === "1") sessionStorage.setItem(CHAVE, "1");
      if (q === "0") sessionStorage.removeItem(CHAVE);
    } catch {}
    if (!ligadoModoApresentacao()) return;
    document.documentElement.setAttribute("data-apresentacao", "");
    limpar(document.body);
    const mo = new MutationObserver((ms) => {
      for (const m of ms) {
        if (m.type === "characterData") limpar(m.target);
        else m.addedNodes.forEach((n) => limpar(n));
      }
    });
    mo.observe(document.body, { childList: true, subtree: true, characterData: true });
    return () => mo.disconnect();
  }, []);
  return null;
}
