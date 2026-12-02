/* Mapa mental do Charlie (T-024, lote G, item 7): o modelo do editor de mapa do zip (`Tm` em Charlie-*.js), sem
   mudar as regras. Cada nó guarda posição, cor, nota curta (140), texto completo (balão), imagem, vídeo e link; o
   pai é `parentId` e a ordem entre irmãos é `order`. As contas de layout (`reorganizar`), a leitura do JSON
   (`lerJsonDoMapa`) e a exportação (JSON e SVG) são as do zip. Os tons são os sete do zip (t0 Cinza, t2 Verde, t3
   Azul, t4 Amarelo, t5 Rosa, t6 Roxo, t7 Laranja) nas cores das notas da proposta, que leem no papel. */

export type Tom = "t0" | "t2" | "t3" | "t4" | "t5" | "t6" | "t7";

export type No = {
  id: string;
  parentId: string | null;
  order: number;
  collapsed: boolean;
  text: string;
  x: number;
  y: number;
  color: Tom;
  /** Trecho do documento de onde o nó veio (o zip mostra no rodapé: "Trecho de origem"). */
  sourceRef: string | null;
  /** Texto completo, no balão (HTML simples: negrito, itálico, sublinhado). */
  note?: string | null;
  noteTitle?: string | null;
  /** Nota curta no card, até 140 caracteres. */
  subtitle?: string | null;
  /** Só na raiz: bordas quadradas em todos os cards. */
  shape?: "square";
  /** Cadeado fechado: arrastar o card leva os gerados junto. */
  lock?: boolean;
  link?: string | null;
  img?: string | null;
  video?: string | null;
  /** MindMeister (§146): a cor do ramo escolhida à mão (só no tópico de nível 1; os descendentes herdam no desenho). */
  cor?: Tom | null;
  /** MindMeister (§146): o lado do ramo de nível 1 (1 direita, -1 esquerda), para ele não pular quando o mapa cresce. */
  lado?: 1 | -1;
  /** Um ícone (emoji) antes do texto. */
  emoji?: string | null;
  /** Ligações deste tópico para outros (ids), a linha tracejada com seta. */
  ligacoes?: string[];
};

/** As cores da barra do nó, na ordem do zip (`Dl`). */
export const TONS: Tom[] = ["t0", "t4", "t7", "t2", "t3", "t5", "t6"];
/** As cores dos ramos do primeiro nível, na ordem do zip (`un`). */
export const TONS_RAMO: Tom[] = ["t4", "t7", "t2", "t3", "t5", "t6"];
export const NOME_TOM: Record<Tom, string> = { t0: "Cinza", t2: "Verde", t3: "Azul", t4: "Amarelo", t5: "Rosa", t6: "Roxo", t7: "Laranja" };
/** "r, g, b" de cada tom. Cinza do zip; os outros seis são os pontos das notas da proposta (COR_NOTA). */
export const TOM_RGB: Record<Tom, string> = {
  t0: "121, 129, 138",
  t2: "63, 154, 86",
  t3: "61, 119, 199",
  t4: "212, 165, 20",
  t5: "192, 80, 127",
  t6: "122, 91, 201",
  t7: "209, 128, 31",
};
export const rgbDo = (t: Tom | undefined) => TOM_RGB[t ?? "t3"] ?? TOM_RGB.t3;

let cont = 0;
/** O `ro` do zip: id único na sessão. */
export const novoIdNo = () => `id_${++cont}_${Date.now().toString(36)}`;

export const raizInicial = (titulo: string): No[] => [
  { id: "root", parentId: null, order: 0, collapsed: false, text: titulo || "Tema central", x: 0, y: 0, color: "t0", sourceRef: null },
];

/** Filhos em ordem (`tn`). */
export const filhos = (nos: No[], id: string) => nos.filter((n) => n.parentId === id).sort((a, b) => (a.order || 0) - (b.order || 0));

/** Todos os descendentes (`xi`). */
export function descendentes(nos: No[], id: string) {
  const s = new Set<string>();
  const ir = (p: string) =>
    nos.forEach((n) => {
      if (n.parentId === p && !s.has(n.id)) {
        s.add(n.id);
        ir(n.id);
      }
    });
  ir(id);
  return s;
}

/** "Reorganizar" (`bi` do zip): cada raiz no centro, os ramos repartidos à direita e à esquerda pelo tamanho,
    250 px entre níveis, 58 px de altura mínima por nó, 16 entre irmãos, 90 entre árvores.
    Decisão nossa: com `alturas` (a altura medida de cada card), o card alto (imagem, nota) ganha o espaço dele; no
    zip todo card contava 58 px e o card com imagem cobria o vizinho. */
export function reorganizar(nos: No[], alturas: Record<string, number> = {}): Record<string, { x: number; y: number }> {
  const raizes = nos.filter((n) => !n.parentId);
  if (!raizes.length) return {};
  const ALTURA = 58,
    ENTRE = 16,
    NIVEL = 250,
    ENTRE_ARVORES = 90;
  const alt: Record<string, number> = {};
  const altura = (id: string): number => {
    if (alt[id] != null) return alt[id];
    const f = filhos(nos, id);
    const proprio = Math.max(ALTURA, (alturas[id] ?? 0) + 20);
    const h = f.length ? Math.max(proprio, f.reduce((s, c) => s + altura(c.id), 0) + ENTRE * (f.length - 1)) : proprio;
    return (alt[id] = h);
  };
  const tamanho = (id: string): number => 1 + filhos(nos, id).reduce((s, c) => s + tamanho(c.id), 0);
  const pos: Record<string, { x: number; y: number }> = {};
  const colocar = (id: string, x: number, topo: number, lado: number) => {
    pos[id] = { x, y: topo + altura(id) / 2 };
    let y = topo;
    filhos(nos, id).forEach((c) => {
      colocar(c.id, x + lado * NIVEL, y, lado);
      y += altura(c.id) + ENTRE;
    });
  };
  const soma = (l: No[]) => l.reduce((s, c) => s + altura(c.id), 0) + ENTRE * Math.max(0, l.length - 1);
  let base = 0;
  raizes.forEach((r) => {
    const dir: No[] = [],
      esq: No[] = [];
    let td = 0,
      te = 0;
    filhos(nos, r.id).forEach((c) => {
      const t = tamanho(c.id);
      if (td <= te) {
        dir.push(c);
        td += t;
      } else {
        esq.push(c);
        te += t;
      }
    });
    const h = Math.max(ALTURA, (alturas[r.id] ?? 0) + 20, soma(dir), soma(esq));
    const cy = base + h / 2;
    pos[r.id] = { x: 0, y: cy };
    const lado = (l: No[], s: number) => {
      let y = cy - soma(l) / 2;
      l.forEach((c) => {
        colocar(c.id, s * NIVEL, y, s);
        y += altura(c.id) + ENTRE;
      });
    };
    lado(dir, 1);
    lado(esq, -1);
    base += h + ENTRE_ARVORES;
  });
  return pos;
}

/** Aplica o layout mantendo a primeira raiz onde estava (no zip ela descia para a metade da altura da árvore e o mapa
    saía do centro da vista). */
export const aplicarLayout = (nos: No[], alturas?: Record<string, number>) => {
  const p = reorganizar(nos, alturas);
  const r = nos.find((n) => !n.parentId);
  const dx = r && p[r.id] ? r.x - p[r.id].x : 0,
    dy = r && p[r.id] ? r.y - p[r.id].y : 0;
  return nos.map((n) => (p[n.id] ? { ...n, x: p[n.id].x + dx, y: p[n.id].y + dy } : n));
};

/** Recorta o JSON entre a primeira chave e a última e fecha a lista de nós se vier cortada (`Sm` do zip). */
function repararNos(t: string) {
  const n = t.indexOf('"nodes"');
  if (n < 0) return null;
  const r = t.indexOf("[", n);
  if (r < 0) return null;
  let prof = 0,
    fim = -1,
    str = false,
    esc = false;
  for (let j = r; j < t.length; j++) {
    const g = t[j];
    if (str) {
      if (esc) esc = false;
      else if (g === "\\") esc = true;
      else if (g === '"') str = false;
      continue;
    }
    if (g === '"') str = true;
    else if (g === "{") prof += 1;
    else if (g === "}") {
      prof -= 1;
      if (prof === 0) fim = j;
    }
  }
  return fim < 0 ? null : t.slice(0, fim + 1) + "]}";
}

type NoCru = Partial<No> & { id: string; text: string; media?: { kind: string; url: string } };

/** Lê e valida o JSON de um mapa (`Hl` do zip, com as mesmas mensagens): uma raiz (ou várias, ao importar), sem
    ciclo, até 4 níveis e 40 nós, texto até 12 palavras. */
export function lerJsonDoMapa(texto: string, { multi = false } = {}): { title: string; nodes: NoCru[] } {
  const r = String(texto).replace(/```json|```/g, "");
  const a = r.indexOf("{"),
    s = r.lastIndexOf("}");
  if (a < 0) throw new Error("A resposta não contém JSON.");
  let u: { title?: unknown; nodes?: unknown } | null = null;
  if (s > a)
    try {
      u = JSON.parse(r.slice(a, s + 1));
    } catch {}
  if (!u) {
    const k = repararNos(r.slice(a));
    if (k)
      try {
        u = JSON.parse(k);
      } catch {}
  }
  if (!u) throw new Error("JSON inválido na resposta da IA (mesmo após reparo).");
  let m = Array.isArray(u.nodes) ? (u.nodes as NoCru[]) : null;
  if (!m || !m.length) throw new Error("A resposta não contém nós.");
  m = m.filter((k) => k && k.id && typeof k.text == "string");
  const ids = new Set<string>();
  m = m.filter((k) => (ids.has(k.id) ? false : (ids.add(k.id), true)));
  const raizes = m.filter((k) => k.parentId == null);
  if (raizes.length === 0) throw new Error("A árvore precisa de pelo menos uma raiz.");
  if (raizes.length !== 1 && !multi) throw new Error(`A árvore precisa de exatamente uma raiz (veio ${raizes.length}).`);
  m = m.filter((k) => k.parentId == null || ids.has(k.parentId));
  const prof: Record<string, number> = {};
  const lista = m;
  const nivel = (k: NoCru, vistos: Set<string>): number => {
    if (k.parentId == null) return 0;
    if (vistos.has(k.id)) throw new Error("Ciclo detectado na hierarquia.");
    vistos.add(k.id);
    if (prof[k.id] != null) return prof[k.id];
    const pai = lista.find((q) => q.id === k.parentId)!;
    return (prof[k.id] = 1 + nivel(pai, vistos));
  };
  m.forEach((k) => nivel(k, new Set()));
  m = m.filter((k) => (prof[k.id] || 0) <= 4).slice(0, 40);
  m.forEach((k) => {
    k.text = k.text.trim().split(/\s+/).slice(0, 12).join(" ");
  });
  return { title: typeof u.title == "string" ? u.title.trim() : "", nodes: m };
}

/** "Importar JSON" (o `Me` do zip): ids novos, a primeira raiz vira "root", campos conferidos; sem posições, reorganiza. */
export function importarMapa(texto: string): No[] {
  const $ = lerJsonDoMapa(texto, { multi: true });
  const ids: Record<string, string> = {};
  let raiz: string | null = null;
  $.nodes.forEach((e) => {
    if (e.parentId == null && raiz == null) {
      raiz = e.id;
      ids[e.id] = "root";
    } else ids[e.id] = novoIdNo();
  });
  const comPosicao = $.nodes.every((e) => typeof e.x == "number" && typeof e.y == "number");
  const nos: No[] = $.nodes.map((e, i) => ({
    id: ids[e.id],
    parentId: e.parentId == null ? null : ids[e.parentId],
    order: e.order ?? i,
    collapsed: !!e.collapsed,
    text: e.text,
    x: e.x || 0,
    y: e.y || 0,
    color: TONS.includes(e.color as Tom) ? (e.color as Tom) : "t3",
    sourceRef: e.sourceRef || null,
    note: typeof e.note == "string" ? e.note : null,
    noteTitle: typeof e.noteTitle == "string" ? e.noteTitle : null,
    subtitle: typeof e.subtitle == "string" ? e.subtitle.slice(0, 140) : null,
    shape: e.shape === "square" ? "square" : undefined,
    lock: !!e.lock,
    link: typeof e.link == "string" ? e.link : null,
    img: typeof e.img == "string" ? e.img : e.media && e.media.kind === "image" ? e.media.url : null,
    video: typeof e.video == "string" ? e.video : e.media && e.media.kind === "video" ? e.media.url : null,
  }));
  return comPosicao ? nos : aplicarLayout(nos);
}

/** Baixa um arquivo (o `xr` do zip). */
export function baixar(nome: string, tipo: string, conteudo: string | Blob) {
  const blob = conteudo instanceof Blob ? conteudo : new Blob([conteudo], { type: tipo });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  a.rel = "noopener";
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    a.remove();
    URL.revokeObjectURL(url);
  }, 1000);
}

export const escaparXml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** "Exportar JSON": `mapa-mental.json`, versão 1, com o título da raiz. */
export const jsonDoMapa = (nos: No[], titulo: string) =>
  JSON.stringify({ version: 1, title: nos.find((n) => n.id === "root")?.text || titulo, nodes: nos }, null, 2);

/** "Exportar SVG" (o `ae` do zip): fundo branco, curvas na cor do ramo, cards com o texto. */
export function svgDoMapa(nos: No[]) {
  const larg = (t: string) => Math.min(260, Math.max(70, 22 + t.length * 7.2));
  const xs = nos.map((n) => n.x),
    ys = nos.map((n) => n.y),
    M = 160;
  const x0 = Math.min(...xs) - M,
    y0 = Math.min(...ys) - M,
    W = Math.max(...xs) - x0 + M,
    H = Math.max(...ys) - y0 + M;
  const porId = new Map(nos.map((n) => [n.id, n]));
  let p = "";
  nos.forEach((n) => {
    if (!n.parentId) return;
    const pai = porId.get(n.parentId);
    if (!pai) return;
    const c = rgbDo(n.color).replace(/\s/g, "");
    const mx = (pai.x + n.x) / 2 - x0;
    p += `<path d="M ${pai.x - x0} ${pai.y - y0} C ${mx} ${pai.y - y0}, ${mx} ${n.y - y0}, ${n.x - x0} ${n.y - y0}" fill="none" stroke="rgba(${c},.6)" stroke-width="1.8"/>`;
  });
  nos.forEach((n) => {
    const w = larg(n.text),
      c = rgbDo(n.color).replace(/\s/g, "");
    p += `<rect x="${n.x - x0 - w / 2}" y="${n.y - y0 - 19}" width="${w}" height="38" rx="${n.parentId ? 10 : 19}" fill="#ffffff" stroke="rgb(${c})" stroke-width="1.5"/>`;
    p += `<text x="${n.x - x0}" y="${n.y - y0 + 4.5}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" fill="#1c2024">${escaparXml(n.text)}</text>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#ffffff"/>${p}</svg>`;
}

/** "--" vira travessão nos campos de texto (o `Jo` do zip). Devolve true quando trocou. */
export function travessaoNoCampo(e: React.KeyboardEvent<HTMLTextAreaElement | HTMLInputElement>, aplicar?: (v: string) => void) {
  if (e.key !== "-") return false;
  const r = e.currentTarget;
  const a = r.selectionStart ?? 0,
    s = r.selectionEnd ?? 0,
    v = r.value;
  if (a !== s || a < 1 || v[a - 1] !== "-") return false;
  e.preventDefault();
  const novo = v.slice(0, a - 1) + "—" + v.slice(s);
  if (aplicar) aplicar(novo);
  else r.value = novo;
  requestAnimationFrame(() => {
    try {
      r.setSelectionRange(a, a);
    } catch {}
  });
  return true;
}

/** O mesmo no texto rico (o `Tn` do zip). */
export function travessaoNoTexto(e: React.KeyboardEvent) {
  if (e.key !== "-") return false;
  const sel = window.getSelection();
  if (!sel || !sel.isCollapsed || !sel.anchorNode || sel.anchorNode.nodeType !== 3) return false;
  const o = sel.anchorOffset;
  if (o < 1 || sel.anchorNode.textContent?.[o - 1] !== "-") return false;
  e.preventDefault();
  const r = document.createRange();
  r.setStart(sel.anchorNode, o - 1);
  r.setEnd(sel.anchorNode, o);
  sel.removeAllRanges();
  sel.addRange(r);
  document.execCommand("insertText", false, "—");
  return true;
}

/** Texto rico do balão: só negrito, itálico, sublinhado, quebra e parágrafo (sem atributos). */
export function limparTextoDoNo(html: string): string {
  if (typeof window === "undefined") return html;
  const d = new DOMParser().parseFromString(`<div>${html}</div>`, "text/html");
  const PODE = new Set(["B", "STRONG", "I", "EM", "U", "BR", "DIV", "P"]);
  const limpar = (el: Element) => {
    [...el.children].forEach((c) => {
      limpar(c);
      if (!PODE.has(c.tagName)) c.replaceWith(...c.childNodes);
      else [...c.attributes].forEach((a) => c.removeAttribute(a.name));
    });
  };
  const raiz = d.body.firstElementChild!;
  limpar(raiz);
  return raiz.innerHTML;
}

/** Imagem do nó: reduzida a 1200 px, JPEG .8 (o `Sr` do zip); acima de 1,2 MB não cabe no mapa. */
export async function imagemDoNo(f: File): Promise<string | "grande" | null> {
  if (!f.type.startsWith("image/")) return null;
  const url = URL.createObjectURL(f);
  try {
    const img = await new Promise<HTMLImageElement>((ok, erro) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = erro;
      i.src = url;
    });
    const k = Math.min(1, 1200 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * k);
    c.height = Math.round(img.naturalHeight * k);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    const dado = c.toDataURL("image/jpeg", 0.8);
    return dado.length * 0.75 > 1.2e6 ? "grande" : dado;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}
