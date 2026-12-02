/* Resposta da Expansão I.A dentro do texto (lote G, item 4). No zip a resposta fica guardada no documento numa
   caixa "<Ação> — resposta da IA", logo abaixo do parágrafo do trecho: faísca, a ação, o selo "Produzido por
   inteligência artificial", o trecho entre aspas (até 160) e o corpo. Aqui a resposta segue sendo de exemplo,
   rotulada. A caixa é HTML do documento (não editável), então vai junto ao salvar, exportar e imprimir. */

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const FAISCA = '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3l1.8 4.9L18.7 9.7l-4.9 1.8L12 16.4l-1.8-4.9L5.3 9.7l4.9-1.8L12 3Z"/></svg>';
const FECHAR = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

/* A resposta de exemplo da Expansão I.A (§379): um texto plausível sobre o trecho, em vez do slot. Os juros compostos
   (o estudo c01, o da apresentação) têm resposta própria por ação; os outros textos recebem uma resposta montada com o
   próprio trecho. Continua sendo exemplo (o rótulo "resposta de exemplo" some só no modo de apresentação). */
const JUROS: Record<string, string[]> = {
  Explicar: [
    "O trecho mostra o efeito que dá nome aos juros compostos: o rendimento de cada período entra na base do período seguinte. Por isso o crescimento não é uma linha reta, é uma curva que acelera.",
    "Na prática, mil reais a 1% ao mês não viram 1.240 em vinte anos, como seria com juros simples, e sim perto de 10.900. A diferença inteira vem do juro rendendo sobre o próprio juro.",
  ],
  Resumir: [
    "Em vinte anos, mil reais a 1% ao mês chegam perto de 10.900 reais, onze vezes o valor inicial, sem nenhum aporte novo. O número surpreende porque a intuição espera crescimento linear.",
  ],
  Expandir: [
    "Vale olhar o mesmo cálculo por outro ângulo: o tempo pesa mais do que a taxa. Começar dez anos antes, com o mesmo valor, costuma render mais do que dobrar a taxa e começar tarde.",
    "E a regra vale nos dois sentidos. A mesma curva que faz a reserva crescer faz a dívida do rotativo dobrar em poucos meses; por isso o texto segue para o lado da dívida logo em seguida.",
  ],
};

export function respostaMockIA(acao: string, trecho: string): string[] {
  const t = trecho.replace(/\s+/g, " ").trim();
  if (/juro|vinte anos|10\.900|rende|dívida|valor inicial/i.test(t) && JUROS[acao]) return JUROS[acao];
  const curto = t.length > 90 ? `${t.slice(0, 90).replace(/\s+\S*$/, "")}…` : t;
  if (acao === "Resumir") return [`A ideia do trecho em uma frase: “${curto}” é o ponto que sustenta o argumento do parágrafo, e o resto do texto se apoia nele.`];
  if (acao === "Expandir")
    return [
      `A partir de “${curto}”, dá para puxar duas consequências: o que muda na rotina de quem leva isso a sério e o que acontece com quem ignora.`,
      "Um bom próximo passo é anotar um exemplo da sua própria vida que confirme ou contradiga o trecho; é isso que transforma a leitura em estudo.",
    ];
  return [`Em outras palavras: “${curto}”. O autor afirma isso para preparar o argumento seguinte, e vale reler o parágrafo com essa ideia em mente.`];
}

export function htmlRespostaIA(acao: string, trecho: string) {
  const t = trecho.length > 160 ? `${trecho.slice(0, 160)}…` : trecho;
  return (
    `<div class="ia-caixa" contenteditable="false" role="region" aria-label="${esc(acao)} — resposta da IA">` +
    `<div class="ia-caixa-topo"><span class="ia-faisca">${FAISCA}</span>` +
    `<div class="ia-caixa-nome"><div class="ia-acao">${esc(acao)}</div><div class="ia-selo">Produzido por inteligência artificial</div></div>` +
    `<button type="button" class="ia-remover nao-imprime" title="Remover" aria-label="Remover esta resposta">${FECHAR}</button></div>` +
    `<div class="ia-trecho">"${esc(t)}"</div>` +
    // resposta de exemplo (proposta), rotulada até a I.A de verdade (§379: um texto plausível no lugar do slot)
    `<div class="ia-corpo"><p class="ia-exemplo" data-rotulo-exemplo>resposta de exemplo</p>${respostaMockIA(acao, trecho).map((p) => `<p>${esc(p)}</p>`).join("")}</div>` +
    `</div>`
  );
}
