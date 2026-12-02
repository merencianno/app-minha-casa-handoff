/* "Texto inteligente (I.A)" (T-024, lote G, item 5): "limpa cabeçalhos, corrige erros e deixa a leitura fluida".
   No zip (`Yc`, `ds`, `Kc`), o texto reconhecido ia para a I.A em lotes de até 4.000 caracteres ("Deixando o texto
   redondo com I.A… (3/12)"), com cancelar; a I.A da demonstração era falsa e estava desligada. Aqui a I.A também é
   de exemplo, e é honesta sobre isso: o que dá para fazer sem modelo é feito de verdade, de forma determinística —
   - cabeçalho e rodapé que se repetem no alto ou no pé das páginas, e número de página solto, saem;
   - parágrafo partido pela troca de página ou por quebra de linha volta a ser um só;
   - hifenização de fim de linha ("economi- zar") se junta;
   - espaço antes de pontuação, espaço duplo e trocas típicas do OCR dentro de palavras (| por l, 0 por o, 1 por l);
   - linhas de sujeira (sem letra nem número) saem.
   A reescrita por modelo (corrigir palavra mal lida, ajustar frase) fica SIMULADA: não acontece, e a tela diz isso. */
import { cancelado, htmlDosBlocos, juntar, type Bloco, type Convertido, type Progresso } from "./converter";

/** Tamanho do lote, como no zip. */
const LOTE = 4000;

export type Relatorio = { cabecalhos: number; numeros: number; paragrafos: number; hifens: number; espacos: number; ocr: number; sujeira: number };
export type Inteligente = { html: string; falhas: number; total: number; relatorio: Relatorio };

const ehTexto = (b: Bloco): b is Extract<Bloco, { texto: string }> => b.tipo === "p" || b.tipo === "h1" || b.tipo === "h2" || b.tipo === "h3";
const FIM_DE_FRASE = /[.!?:;…"”')\]]$/;
const NUMERO_DE_PAGINA = /^(p(á|a)g(ina)?\.?\s*)?[-–—]?\s*\d{1,4}\s*[-–—]?(\s*(de|of|\/)\s*\d{1,4})?$/i;

/** Quantos lotes o texto rende (o `ds` + `Kc` do zip): blocos de texto agrupados até 4.000 caracteres. */
export function lotes(blocos: Bloco[]) {
  const out: number[][] = [];
  let atual: number[] = [];
  let tam = 0;
  blocos.forEach((b, i) => {
    if (!ehTexto(b) && b.tipo !== "lista") {
      if (atual.length) out.push(atual);
      atual = [];
      tam = 0;
      return;
    }
    const n = ehTexto(b) ? b.texto.length : b.itens.join(" ").length;
    if (atual.length && tam + n + 1 > LOTE) {
      out.push(atual);
      atual = [];
      tam = 0;
    }
    atual.push(i);
    tam += n + 1;
  });
  if (atual.length) out.push(atual);
  return out;
}

/** Cabeçalho e rodapé: o texto curto que aparece no começo ou no fim de pelo menos duas páginas e de metade delas
    (com números trocados por "#", para "página 1 de 2" e "página 2 de 2" contarem juntos). */
function repetidosNasBordas(blocos: Bloco[]) {
  const paginas: Bloco[][] = [[]];
  for (const b of blocos) {
    if (b.tipo === "pagina") paginas.push([]);
    else paginas[paginas.length - 1].push(b);
  }
  const reais = paginas.filter((p) => p.length);
  const conta = new Map<string, number>();
  const chave = (t: string) => t.replace(/\d+/g, "#").replace(/\s+/g, " ").trim().toLowerCase();
  for (const p of reais) {
    const textos = p.filter(ehTexto);
    const bordas = new Set([...textos.slice(0, 2), ...textos.slice(-2)].filter((b) => b.texto.length <= 90).map((b) => chave(b.texto)));
    bordas.forEach((k) => conta.set(k, (conta.get(k) ?? 0) + 1));
  }
  const minimo = Math.max(2, Math.ceil(reais.length * 0.5));
  return { repetidos: new Set([...conta].filter(([, n]) => n >= minimo).map(([k]) => k)), chave };
}

function limparTexto(t: string, r: Relatorio) {
  let s = t;
  const conta = (re: RegExp, por: string, campo: keyof Relatorio) => {
    s = s.replace(re, (...m) => {
      r[campo]++;
      return por.replace(/\$(\d)/g, (_, i) => m[+i] ?? "");
    });
  };
  conta(/(\p{L})- (\p{Ll})/gu, "$1$2", "hifens");
  conta(/(?<=\p{L})\|(?=\p{L})/gu, "l", "ocr");
  conta(/(?<=\p{Ll})0(?=\p{Ll})/gu, "o", "ocr");
  conta(/(?<=\p{Ll})1(?=\p{Ll})/gu, "l", "ocr");
  conta(/(^|\s)\|(?=\s)/g, "$1I", "ocr");
  conta(/\s+([,.;:!?)\]])/g, "$1", "espacos");
  conta(/([(\[“])\s+/g, "$1", "espacos");
  conta(/ {2,}/g, " ", "espacos");
  return s.trim();
}

/** A limpeza inteira, em lotes, com progresso e cancelar. */
export async function textoInteligente(conv: Convertido, progresso?: Progresso, sinal?: AbortSignal): Promise<Inteligente> {
  const r: Relatorio = { cabecalhos: 0, numeros: 0, paragrafos: 0, hifens: 0, espacos: 0, ocr: 0, sujeira: 0 };
  if (!conv.blocos.some((b) => ehTexto(b) || b.tipo === "lista")) throw new Error("Não há texto para o polimento inteligente.");

  /* 1. O documento inteiro: bordas repetidas, números de página, sujeira */
  const { repetidos, chave } = repetidosNasBordas(conv.blocos);
  let blocos: Bloco[] = [];
  for (const b of conv.blocos) {
    if (ehTexto(b)) {
      const t = b.texto.trim();
      if (repetidos.has(chave(t))) {
        r.cabecalhos++;
        continue;
      }
      if (NUMERO_DE_PAGINA.test(t)) {
        r.numeros++;
        continue;
      }
      if (t.length <= 3 && !/[\p{L}\p{N}]{2}/u.test(t)) {
        r.sujeira++;
        continue;
      }
    }
    blocos.push(ehTexto(b) ? { ...b } : b.tipo === "lista" ? { ...b, itens: [...b.itens] } : b);
  }

  /* 2. Em lotes (o ritmo do zip): limpa o texto de cada bloco */
  const grupos = lotes(blocos);
  for (let g = 0; g < grupos.length; g++) {
    if (sinal?.aborted) throw cancelado();
    progresso?.(`Deixando o texto redondo com I.A… (${g + 1}/${grupos.length})`, 0.5 + ((g + 1) / grupos.length) * 0.45);
    for (const i of grupos[g]) {
      const b = blocos[i];
      if (ehTexto(b)) b.texto = limparTexto(b.texto, r);
      else if (b.tipo === "lista") b.itens = b.itens.map((t) => limparTexto(t, r));
    }
    // a I.A de exemplo leva um instante por lote (simulado), para o progresso e o cancelar serem de verdade
    await new Promise((ok) => setTimeout(ok, 220));
  }

  /* 3. Leitura fluida: sem marcas de página, e o parágrafo partido (sem ponto final, o seguinte em minúscula) volta
        a ser um */
  const fluido: Bloco[] = [];
  for (const b of blocos) {
    if (b.tipo === "pagina") continue;
    const a = fluido[fluido.length - 1];
    if (a?.tipo === "p" && b.tipo === "p" && !FIM_DE_FRASE.test(a.texto) && /^[\p{Ll}(“"]/u.test(b.texto)) {
      a.texto = juntar(a.texto, b.texto);
      r.paragrafos++;
      continue;
    }
    fluido.push(b);
  }
  if (sinal?.aborted) throw cancelado();
  // o título do documento (o H1 reconhecido) abre o texto; sem ele, o nome do arquivo, como no zip
  return { html: htmlDosBlocos(fluido, conv.titulo || "Documento"), falhas: 0, total: grupos.length, relatorio: r };
}

/** O resumo para o aviso final. */
export function resumo(r: Relatorio) {
  const partes: string[] = [];
  const n = (q: number, um: string, varios: string) => q && partes.push(`${q} ${q === 1 ? um : varios}`);
  n(r.cabecalhos, "cabeçalho ou rodapé", "cabeçalhos e rodapés");
  n(r.numeros, "número de página", "números de página");
  n(r.paragrafos, "parágrafo juntado", "parágrafos juntados");
  n(r.hifens, "hifenização", "hifenizações");
  n(r.ocr + r.espacos, "ajuste de OCR e espaço", "ajustes de OCR e espaço");
  n(r.sujeira, "linha de sujeira", "linhas de sujeira");
  return partes.length ? partes.join(" · ") : "nada a limpar";
}
