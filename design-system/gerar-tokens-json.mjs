// Gera tokens.json a partir de tokens.css (a fonte da verdade). Rode: node design-system/gerar-tokens-json.mjs
import fs from "node:fs";
import path from "node:path";

const dir = path.dirname(new URL(import.meta.url).pathname);
const css = fs.readFileSync(path.join(dir, "tokens.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

function vars(bloco) {
  const out = {};
  for (const m of bloco.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gi)) out[m[1].slice(2)] = m[2].replace(/\s+/g, " ").trim();
  return out;
}
function bloco(seletor) {
  const i = css.indexOf(seletor);
  if (i < 0) throw new Error("não achei " + seletor);
  const a = css.indexOf("{", i), b = css.indexOf("}", a);
  return css.slice(a + 1, b);
}

const fixos = vars(bloco(":root {"));
const grupo = (prefixos) => Object.fromEntries(Object.entries(fixos).filter(([k]) => prefixos.some((p) => k.startsWith(p))));
const temas = {};
for (const t of ["papel", "casa-noite", "charlie-dia", "charlie-noite", "forum-dia", "forum-noite"]) {
  temas[t] = vars(bloco(t === "papel" ? '[data-tema="papel"]' : `[data-tema="${t}"]`));
}
const json = {
  _sobre: "Tokens do app Minha Casa (Casa, Charlie, Fórum). Gerado de tokens.css; não edite à mão.",
  versao: "0.1.0",
  tipo: grupo(["sf", "display", "leitura", "t-"]),
  espaco: grupo(["e-", "gutter", "conteudo-max", "topo-h", "alvo-min"]),
  raio: grupo(["radius", "r-"]),
  vidro: grupo(["glass-"]),
  movimento: grupo(["dur-", "ease-", "tf-ease"]),
  marca: grupo(["cor-", "ouro", "tf-casa", "tf-charlie", "tf-forum"]),
  marcaTexto: grupo(["hl-"]),
  temas,
};
fs.writeFileSync(path.join(dir, "tokens.json"), JSON.stringify(json, null, 2) + "\n");
console.log("tokens.json:", Object.keys(temas).length, "temas,", Object.keys(fixos).length, "tokens fixos");
