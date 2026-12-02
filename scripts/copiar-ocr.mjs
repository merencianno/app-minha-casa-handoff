// PDF e OCR do Charlie (T-024, lote G, itens 4 e 5): copia do node_modules para public/charlie/ocr/ o que o
// navegador baixa sob demanda — o worker do pdf.js, o worker e o núcleo WASM do Tesseract e os dados de idioma
// (português e inglês, "best_int"). Servidos do próprio app, sem CDN. A pasta é gerada (fica no .gitignore) e
// sai de novo a cada `npm install` (postinstall), com as versões travadas no package-lock.
//
// Peso no deploy: ~17 MB em disco, mas cada navegador baixa só um núcleo (~3,9 MB), os dois idiomas (~4,3 MB)
// e o worker do pdf.js (~1,3 MB), e só quando abre um PDF ou pede OCR.
import fs from "node:fs";
import path from "node:path";

const raiz = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const nm = path.join(raiz, "node_modules");
const destino = path.join(raiz, "public/charlie/ocr");

const copias = [
  ["pdfjs-dist/build/pdf.worker.min.mjs", "pdf.worker.min.js"],
  ["tesseract.js/dist/worker.min.js", "tesseract/worker.min.js"],
  // O Tesseract escolhe o núcleo pelo navegador (relaxed SIMD, SIMD ou sem SIMD); com LSTM_ONLY, só os -lstm.
  ["tesseract.js-core/tesseract-core-relaxedsimd-lstm.wasm.js", "tesseract/core/tesseract-core-relaxedsimd-lstm.wasm.js"],
  ["tesseract.js-core/tesseract-core-simd-lstm.wasm.js", "tesseract/core/tesseract-core-simd-lstm.wasm.js"],
  ["tesseract.js-core/tesseract-core-lstm.wasm.js", "tesseract/core/tesseract-core-lstm.wasm.js"],
  ["@tesseract.js-data/por/4.0.0_best_int/por.traineddata.gz", "tesseract/lang/por.traineddata.gz"],
  ["@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz", "tesseract/lang/eng.traineddata.gz"],
];

let faltou = 0;
for (const [de, para] of copias) {
  const origem = path.join(nm, de);
  if (!fs.existsSync(origem)) {
    console.warn(`copiar-ocr: não achei ${de} (rode npm install)`);
    faltou++;
    continue;
  }
  const alvo = path.join(destino, para);
  fs.mkdirSync(path.dirname(alvo), { recursive: true });
  fs.copyFileSync(origem, alvo);
}
if (!faltou) console.log(`copiar-ocr: ${copias.length} arquivos em public/charlie/ocr/`);
