/* O texto formatado do Fórum, como no original (texto-rico.js; spec §3.2): Markdown restrito, sempre string e nunca HTML.
   **forte**, *ênfase*, __sublinhado__, ~~risco~~; "- " lista com marcador, "1. " lista numerada (sem aninhar); cada
   linha é um parágrafo e a linha em branco some. Aqui ficam as operações da régua (ligar e desligar uma marca ou uma
   lista sobre a seleção) e a leitura em blocos que o cartão desenha (TextoRico.tsx). Também o travessão: "--" vira "—"
   em todo campo de escrita, menos em endereço (tipografia.js). */

export type Marca = "forte" | "enfase" | "sublinhado" | "risco";
export type Lista = "marcador" | "numerada";

export const MARCADOR: Record<Marca, string> = { forte: "**", enfase: "*", sublinhado: "__", risco: "~~" };

export type Edicao = { texto: string; inicio: number; fim: number };

const envolvido = (texto: string, i: number, f: number, m: string) => {
  const antes = texto.slice(Math.max(0, i - m.length), i);
  const depois = texto.slice(f, f + m.length);
  if (antes !== m || depois !== m) return false;
  // "*" não confunde com "**": a ênfase só vale com um asterisco solto (ou com três, forte + ênfase)
  if (m === "*") {
    const a2 = texto.slice(Math.max(0, i - 3), i);
    const d2 = texto.slice(f, f + 3);
    const duploAntes = texto.slice(Math.max(0, i - 2), i) === "**";
    const duploDepois = texto.slice(f, f + 2) === "**";
    if ((duploAntes || duploDepois) && !(a2 === "***" && d2 === "***")) return false;
  }
  return true;
};

/** A marca está ligada na seleção? (para o estado aceso da régua) */
export function marcaLigada(texto: string, inicio: number, fim: number, marca: Marca) {
  const m = MARCADOR[marca];
  if (envolvido(texto, inicio, fim, m)) return true;
  const sel = texto.slice(inicio, fim);
  return sel.length > m.length * 2 && sel.startsWith(m) && sel.endsWith(m) && !(m === "*" && sel.startsWith("**") && !sel.startsWith("***"));
}

/** Liga ou desliga a marca na seleção. Sem seleção, cria o par e põe o cursor no meio. Apara os espaços das bordas. */
export function alternarMarca(texto: string, inicio: number, fim: number, marca: Marca): Edicao {
  const m = MARCADOR[marca];
  let i = inicio;
  let f = fim;
  while (i < f && /\s/.test(texto[i])) i++;
  while (f > i && /\s/.test(texto[f - 1])) f--;
  if (i === f) {
    if (envolvido(texto, i, i, m)) return { texto: texto.slice(0, i - m.length) + texto.slice(i + m.length), inicio: i - m.length, fim: i - m.length };
    return { texto: texto.slice(0, i) + m + m + texto.slice(i), inicio: i + m.length, fim: i + m.length };
  }
  if (envolvido(texto, i, f, m)) {
    const novo = texto.slice(0, i - m.length) + texto.slice(i, f) + texto.slice(f + m.length);
    return { texto: novo, inicio: i - m.length, fim: f - m.length };
  }
  const sel = texto.slice(i, f);
  if (sel.length > m.length * 2 && sel.startsWith(m) && sel.endsWith(m)) {
    const miolo = sel.slice(m.length, -m.length);
    return { texto: texto.slice(0, i) + miolo + texto.slice(f), inicio: i, fim: i + miolo.length };
  }
  return { texto: texto.slice(0, i) + m + sel + m + texto.slice(f), inicio: i + m.length, fim: f + m.length };
}

const RE_MARCADOR = /^\s{0,3}- /;
const RE_NUMERO = /^\s{0,3}\d+\. /;

function linhasDaSelecao(texto: string, inicio: number, fim: number) {
  const a = texto.lastIndexOf("\n", inicio - 1) + 1;
  let b = texto.indexOf("\n", fim);
  if (b === -1) b = texto.length;
  return { a, b, linhas: texto.slice(a, b).split("\n") };
}

/** A lista está ligada em todas as linhas úteis da seleção? */
export function listaLigada(texto: string, inicio: number, fim: number, lista: Lista) {
  const { linhas } = linhasDaSelecao(texto, inicio, fim);
  const uteis = linhas.filter((l) => l.trim());
  const re = lista === "marcador" ? RE_MARCADOR : RE_NUMERO;
  return uteis.length > 0 && uteis.every((l) => re.test(l));
}

/** Liga ou desliga a lista em cada linha não vazia; numerada ↔ marcador converte; a numeração recomeça em 1. */
export function alternarLista(texto: string, inicio: number, fim: number, lista: Lista): Edicao {
  const { a, b, linhas } = linhasDaSelecao(texto, inicio, fim);
  const ligada = listaLigada(texto, inicio, fim, lista);
  let n = 0;
  const novas = linhas.map((l) => {
    if (!l.trim()) return l;
    const limpa = l.replace(RE_MARCADOR, "").replace(RE_NUMERO, "");
    if (ligada) return limpa;
    n += 1;
    return (lista === "marcador" ? "- " : `${n}. `) + limpa;
  });
  const bloco = novas.join("\n");
  return { texto: texto.slice(0, a) + bloco + texto.slice(b), inicio: a, fim: a + bloco.length };
}

/** "--" vira "—" logo antes do cursor, menos em "---" e em texto com cara de endereço até o cursor. */
export function travessao(texto: string, cursor: number): Edicao | null {
  if (texto.slice(cursor - 2, cursor) !== "--" || texto[cursor - 3] === "-") return null;
  const ate = texto.slice(0, cursor);
  const palavra = ate.slice(ate.search(/\S*$/));
  if (/https?:\/\/|www\.|xn--/i.test(palavra)) return null;
  const novo = texto.slice(0, cursor - 2) + "—" + texto.slice(cursor);
  return { texto: novo, inicio: cursor - 1, fim: cursor - 1 };
}

/* --------------------------------------------------------------- leitura */

export type Trecho = { tipo: "texto"; texto: string } | { tipo: Marca; filhos: Trecho[] };
export type Bloco = { tipo: "p"; trechos: Trecho[] } | { tipo: "ul"; itens: Trecho[][] } | { tipo: "ol"; inicio: number; itens: Trecho[][] };

const ORDEM: [string, Marca][] = [
  ["**", "forte"],
  ["__", "sublinhado"],
  ["~~", "risco"],
  ["*", "enfase"],
];

/** Marcas em linha, com aninhamento até 6; marca sem fechamento sai literal. */
export function lerTrechos(texto: string, prof = 0): Trecho[] {
  if (prof > 6 || !/[*_~]/.test(texto)) return texto ? [{ tipo: "texto", texto }] : [];
  for (let i = 0; i < texto.length; i++) {
    for (const [m, marca] of ORDEM) {
      if (!texto.startsWith(m, i)) continue;
      if (/\s/.test(texto[i + m.length] ?? " ")) continue;
      // "*" e "__" pedem fronteira de palavra (2*3*4 continua conta)
      if ((m === "*" || m === "__") && i > 0 && /[\p{L}\p{N}]/u.test(texto[i - 1])) continue;
      let j = texto.indexOf(m, i + m.length + 1);
      while (j !== -1 && (/\s/.test(texto[j - 1]) || (m === "*" && texto[j + 1] === "*" && texto[j - 1] !== "*"))) j = texto.indexOf(m, j + 1);
      if (j === -1) continue;
      const antes = texto.slice(0, i);
      const miolo = texto.slice(i + m.length, j);
      const depois = texto.slice(j + m.length);
      return [...(antes ? [{ tipo: "texto" as const, texto: antes }] : []), { tipo: marca, filhos: lerTrechos(miolo, prof + 1) }, ...lerTrechos(depois, prof)];
    }
  }
  return [{ tipo: "texto", texto }];
}

export function lerBlocos(texto: string): Bloco[] {
  const blocos: Bloco[] = [];
  for (const linha of texto.split("\n")) {
    if (!linha.trim()) continue;
    const ul = linha.match(/^\s{0,3}- (.*)$/);
    const ol = linha.match(/^\s{0,3}(\d+)\. (.*)$/);
    const ultimo = blocos[blocos.length - 1];
    if (ul) {
      if (ultimo?.tipo === "ul") ultimo.itens.push(lerTrechos(ul[1]));
      else blocos.push({ tipo: "ul", itens: [lerTrechos(ul[1])] });
    } else if (ol) {
      if (ultimo?.tipo === "ol") ultimo.itens.push(lerTrechos(ol[2]));
      else blocos.push({ tipo: "ol", inicio: Number(ol[1]), itens: [lerTrechos(ol[2])] });
    } else blocos.push({ tipo: "p", trechos: lerTrechos(linha) });
  }
  return blocos;
}

/** Texto sem as marcas (para o aria e os resumos). */
export const textoPuro = (texto: string) => texto.replace(/(\*\*|__|~~|\*)/g, "").replace(/^\s{0,3}(- |\d+\. )/gm, "");
