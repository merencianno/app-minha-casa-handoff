/* OCR no navegador (T-024, lote G, item 4): Tesseract com português e inglês, como no zip (`Wc`, `Rm`, `Il`, `ta`).
   O worker, o núcleo WASM e os dados de idioma vêm de public/charlie/ocr/ (scripts/copiar-ocr.mjs), sem CDN.
   Diferença do zip, decisão nossa: o zip guardava só o texto corrido de cada página (uma linha por quebra, sem
   posição), e a página inteira virava um parágrafo; aqui cada linha leva a caixa e a altura que o Tesseract mede, e
   a montagem do converter separa títulos, parágrafos e listas como faz com o PDF de texto. */
import type Tesseract from "tesseract.js";
import { comPrazo, renderizar, type DocPdf, type Linha, type LinhaTexto, type Progresso } from "./converter";

const CAMINHOS = {
  workerPath: "/charlie/ocr/tesseract/worker.min.js",
  corePath: "/charlie/ocr/tesseract/core",
  langPath: "/charlie/ocr/tesseract/lang",
  workerBlobURL: false,
};
const IDIOMAS = "por+eng";
const PRAZO_WORKER = 30e3;
const PRAZO_PAGINA = 60e3;
const FALHAS_SEGUIDAS = 3;
const ESCALA = 2;

/** Os erros do zip, com as mesmas mensagens. */
export const ERROS_OCR = {
  biblioteca: { codigo: "ocr_biblioteca", mensagem: "Não foi possível preparar o reconhecimento de texto." },
  worker: { codigo: "ocr_worker", mensagem: "Não foi possível iniciar o reconhecimento de texto." },
  pagina: { codigo: "ocr_pagina", mensagem: "Não foi possível processar uma página deste PDF." },
  processo: { codigo: "ocr_processo", mensagem: "Não foi possível reconhecer o texto deste PDF. Tente novamente." },
  cancelado: { codigo: "ocr_cancelado", mensagem: "Reconhecimento de texto cancelado." },
} as const;
type ErroOcr = Error & { codigo?: string };
export function erroOcr(tipo: keyof typeof ERROS_OCR): ErroOcr {
  const e: ErroOcr = new Error(ERROS_OCR[tipo].mensagem);
  e.codigo = ERROS_OCR[tipo].codigo;
  return e;
}
/** A mensagem para a tela (o `Yi` do zip): cancelado, um erro conhecido ou o genérico. */
export function mensagemDoErro(e: unknown) {
  const x = e as ErroOcr | undefined;
  if (x?.name === "AbortError" || x?.codigo === ERROS_OCR.cancelado.codigo) return ERROS_OCR.cancelado.mensagem;
  return Object.values(ERROS_OCR).find((v) => v.codigo === x?.codigo)?.mensagem ?? ERROS_OCR.processo.mensagem;
}

let modulo: typeof Tesseract | null = null;
async function carregar() {
  if (modulo) return modulo;
  try {
    const m = await import("tesseract.js");
    modulo = ((m as unknown as { default?: typeof Tesseract }).default ?? m) as typeof Tesseract;
    return modulo;
  } catch {
    throw erroOcr("biblioteca");
  }
}

/** Um reconhecedor pronto, ou null se não subiu no prazo. `aoProgredir` recebe a fração da página em curso. */
export async function criarReconhecedor(aoProgredir?: (f: number) => void) {
  const T = await carregar();
  return comPrazo(
    T.createWorker(IDIOMAS, T.OEM.LSTM_ONLY, {
      ...CAMINHOS,
      logger: (m) => {
        if (m.status === "recognizing text" && typeof m.progress === "number") aoProgredir?.(m.progress);
      },
    }),
    PRAZO_WORKER,
    null,
  );
}
export type Reconhecedor = NonNullable<Awaited<ReturnType<typeof criarReconhecedor>>>;

/** As linhas que o Tesseract achou, com caixa e altura na escala do PDF (pontos), e o início de cada parágrafo. */
export function linhasDoOcr(pagina: Tesseract.Page, n: number | undefined, escala = ESCALA): LinhaTexto[] {
  const out: LinhaTexto[] = [];
  for (const b of pagina.blocks || [])
    for (const par of b.paragraphs || [])
      par.lines.forEach((l, i) => {
        // o marcador de lista impresso costuma sair como «, », © ou °
        const texto = (l.text || "").replace(/\s+/g, " ").trim().replace(/^[«»©®°¢]\s+/, "• ");
        if (!texto) return;
        // sujeira da digitalização (fios, manchas): confiança baixa, ou média com pouquíssimos caracteres
        if (l.confidence < 50 || (l.confidence < 80 && texto.length <= 8)) return;
        const altura = l.rowAttributes?.rowHeight || l.bbox.y1 - l.bbox.y0;
        out.push({ texto, size: altura / escala / 1.2, x: l.bbox.x0 / escala, y: l.bbox.y0 / escala, pagina: n, quebraAntes: i === 0 });
      });
  if (!out.length && pagina.text?.trim())
    for (const t of pagina.text.split(/\n+/).map((s) => s.trim()).filter(Boolean)) out.push({ texto: t, size: 12, pagina: n });
  return out;
}

/** OCR das páginas marcadas (o `Wc` do zip): renderiza na escala 2, reconhece com prazo, reinicia o reconhecedor
    depois de 3 falhas seguidas e, se ele não volta, guarda o resto como imagem. */
export async function ocrDePaginas(doc: DocPdf, precisa: boolean[], progresso?: Progresso, sinal?: AbortSignal) {
  const porPagina = new Map<number, Linha[]>();
  let puladas = 0;
  const alvo: number[] = [];
  for (let n = 1; n <= doc.numPages; n++) if (precisa[n - 1]) alvo.push(n);
  if (!alvo.length) return { porPagina, puladas };

  const comoImagem = async (n: number) => {
    try {
      const page = await comPrazo(doc.getPage(n), 15e3, null);
      if (!page) return;
      const c = await comPrazo(renderizar(page, ESCALA), 15e3, null);
      if (c) porPagina.set(n, [{ tipo: "img", src: c.toDataURL("image/png"), pagina: n }]);
    } catch {}
  };

  let feitas = 0;
  let atual = 0;
  const msg = (n: number) => `Reconhecendo texto (OCR) na página ${n}… (${feitas}/${alvo.length})`;
  const fracao = (dentro = 0) => 0.5 + ((feitas - 1 + dentro) / alvo.length) * 0.42;
  let w = await criarReconhecedor((f) => progresso?.(msg(atual), fracao(f)));
  if (!w) {
    for (const n of alvo) {
      if (sinal?.aborted) break;
      await comoImagem(n);
      puladas++;
    }
    return { porPagina, puladas };
  }
  try {
    let seguidas = 0;
    for (const n of alvo) {
      if (sinal?.aborted) break;
      feitas++;
      atual = n;
      progresso?.(msg(n), fracao());
      let canvas: HTMLCanvasElement | null = null;
      try {
        canvas = await renderizar(await doc.getPage(n), ESCALA);
        const r = await comPrazo(w.recognize(canvas, {}, { text: true, blocks: true }), PRAZO_PAGINA, null);
        if (!r) throw new Error("ocr-timeout");
        const linhas = linhasDoOcr(r.data, n);
        porPagina.set(n, linhas.length ? linhas : [{ tipo: "img", src: canvas.toDataURL("image/png"), pagina: n }]);
        seguidas = 0;
      } catch {
        puladas++;
        if (canvas) {
          seguidas++;
          try {
            porPagina.set(n, [{ tipo: "img", src: canvas.toDataURL("image/png"), pagina: n }]);
          } catch {}
        }
        if (seguidas >= FALHAS_SEGUIDAS && !sinal?.aborted) {
          progresso?.("Reiniciando o reconhecedor de texto…", fracao());
          try {
            await w.terminate();
          } catch {}
          const novo = await criarReconhecedor((f) => progresso?.(msg(atual), fracao(f)));
          if (!novo) {
            const resto = alvo.slice(alvo.indexOf(n) + 1);
            let k = 0;
            for (const m of resto) {
              if (sinal?.aborted) break;
              k++;
              progresso?.(`Preservando as páginas restantes como imagem… (${k}/${resto.length})`, fracao());
              await comoImagem(m);
              puladas++;
            }
            w = null as unknown as Reconhecedor;
            break;
          }
          w = novo;
          seguidas = 0;
        }
      }
    }
  } finally {
    if (w)
      try {
        await w.terminate();
      } catch {}
  }
  if (sinal?.aborted) throw erroOcr("cancelado");
  return { porPagina, puladas };
}

/** Foto de uma página (T-024, "Transforme fotos em textos"; nem o zip tinha): o mesmo reconhecedor, numa imagem só.
    Cancelar devolve na hora; o reconhecedor só é desligado quando a leitura em curso termina (desligar no meio faz o
    Tesseract falhar por dentro). */
export async function ocrDeImagem(canvas: HTMLCanvasElement, progresso?: Progresso, sinal?: AbortSignal): Promise<LinhaTexto[]> {
  const msg = "Reconhecendo texto (OCR) na foto…"; // proposta de texto
  progresso?.(msg, 0.35);
  const w = await criarReconhecedor((f) => !sinal?.aborted && progresso?.(msg, 0.35 + f * 0.55));
  if (!w) throw erroOcr("worker");
  if (sinal?.aborted) {
    w.terminate().catch(() => {});
    throw erroOcr("cancelado");
  }
  const leitura = w.recognize(canvas, {}, { text: true, blocks: true });
  leitura.catch(() => {}).finally(() => w.terminate().catch(() => {}));
  const cancelou = new Promise<never>((_, nao) => sinal?.addEventListener("abort", () => nao(erroOcr("cancelado")), { once: true }));
  const r = await Promise.race([comPrazo(leitura, PRAZO_PAGINA * 2, null), cancelou]);
  if (!r) throw erroOcr("processo");
  return linhasDoOcr(r.data, undefined, 1);
}
