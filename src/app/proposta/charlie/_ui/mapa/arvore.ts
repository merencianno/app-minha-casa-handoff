/* Mapa mental no jeito do MindMeister (§146; especificação em
   modulos/charlie/referencias/2026-10-14-mindmeister-engenharia-reversa.md, P1).
   - Organização automática sempre ligada: as posições não são do usuário; saem de `layoutMapa` a cada mudança, com a
     largura e a altura medidas de cada tópico. O ramo de nível 1 guarda o lado (`lado`) para não pular quando cresce.
   - Cor por ramo: a paleta dos ramos (sem dourado, Charlie verde com detalhes roxos, §80) é dada em ordem aos tópicos de
     nível 1 e herdada pelos descendentes no desenho; `cor` no nível 1 é a escolha à mão.
   - Uma nota só por tópico: `normalizar` junta a "nota curta" (`subtitle`) e o título do texto (`noteTitle`) do editor
     antigo na nota (`note`) e larga o cadeado (`lock`) e a forma global (`shape`). Roda em tudo o que entra no editor
     (o salvo, o gerado, o importado): nada do que já estava guardado se perde. */

import { escaparXml, filhos, rgbDo, type No, type Tom } from "./modelo";

/** A paleta dos ramos, em ordem: verde, roxo, azul, rosa, laranja (sem o amarelo, que lia como dourado). */
export const CORES_RAMO: Tom[] = ["t2", "t6", "t3", "t5", "t7"];
export const NOME_COR: Record<Tom, string> = { t0: "Cinza", t2: "Verde", t3: "Azul", t4: "Amarelo", t5: "Rosa", t6: "Roxo", t7: "Laranja" };

export type Lado = 1 | -1;
export type Caixa = { x: number; y: number; w: number; h: number; nivel: number; lado: Lado; cor: Tom };
export type Medida = { w: number; h: number };

/** Gaps: entre o pai e os filhos (por nível do pai) e entre irmãos (por nível dos filhos). */
const GAP_H = [76, 64, 58];
const GAP_V = [26, 12, 8];
const gapH = (nivelPai: number) => GAP_H[Math.min(nivelPai, GAP_H.length - 1)];
const gapV = (nivelFilhos: number) => GAP_V[Math.min(nivelFilhos - 1, GAP_V.length - 1)];
const ENTRE_ARVORES = 110;

/** A raiz principal: "root" se existir; senão, o primeiro tópico sem pai. */
export const raizDe = (nos: No[]) => nos.find((n) => n.id === "root") ?? nos.find((n) => !n.parentId) ?? null;

/** Os ids escondidos por ramos recolhidos. */
export function escondidos(nos: No[]) {
  const s = new Set<string>();
  const porPai = new Map<string, No[]>();
  nos.forEach((n) => n.parentId && (porPai.get(n.parentId) ?? porPai.set(n.parentId, []).get(n.parentId)!).push(n));
  const esconder = (id: string) =>
    porPai.get(id)?.forEach((c) => {
      if (s.has(c.id)) return;
      s.add(c.id);
      esconder(c.id);
    });
  nos.forEach((n) => n.collapsed && esconder(n.id));
  return s;
}

/** Medida estimada (antes da primeira medição, e na miniatura). */
export function estimar(n: No, nivel: number): Medida {
  const t = (n.emoji ? "  " : "") + (n.text || "Novo tópico");
  const max = nivel === 0 ? 260 : nivel === 1 ? 220 : 240;
  const letra = nivel === 0 ? 10.5 : nivel === 1 ? 8.2 : 7.6;
  const pad = nivel === 0 ? 44 : nivel === 1 ? 30 : 10;
  const w = Math.min(max, pad + t.length * letra);
  const linhas = Math.max(1, Math.ceil((pad + t.length * letra) / max));
  const lh = nivel === 0 ? 27 : nivel === 1 ? 21 : 20;
  const h = linhas * lh + (nivel === 0 ? 26 : nivel === 1 ? 14 : 8) + (n.img ? (nivel === 0 ? 150 : 110) : 0);
  return { w: n.img ? Math.max(w, nivel === 0 ? 220 : 180) : w, h };
}

/** O lado de cada ramo de nível 1: o guardado ou, se faltar, o mais leve (como o "Reorganizar" do zip). */
export function ladosDosRamos(nos: No[], raizId: string): Record<string, Lado> {
  const tamanho = (id: string): number => 1 + filhos(nos, id).reduce((s, c) => s + tamanho(c.id), 0);
  const r: Record<string, Lado> = {};
  let d = 0,
    e = 0;
  filhos(nos, raizId).forEach((c) => {
    const t = tamanho(c.id);
    const l: Lado = c.lado ?? (d <= e ? 1 : -1);
    r[c.id] = l;
    if (l === 1) d += t;
    else e += t;
  });
  return r;
}

/** A cor para um ramo novo de nível 1: a da paleta menos usada (na ordem, no empate). */
export function corLivre(nos: No[], raizId: string): Tom {
  const uso = new Map<Tom, number>(CORES_RAMO.map((c) => [c, 0]));
  const cores = coresDosRamos(nos, raizId);
  Object.values(cores).forEach((c) => uso.has(c) && uso.set(c, uso.get(c)! + 1));
  return CORES_RAMO.reduce((a, c) => (uso.get(c)! < uso.get(a)! ? c : a), CORES_RAMO[0]);
}

/** A cor de cada ramo de nível 1 (a guardada no ramo ou, nos mapas antigos, a da paleta, na ordem). */
export function coresDosRamos(nos: No[], raizId: string): Record<string, Tom> {
  const r: Record<string, Tom> = {};
  filhos(nos, raizId).forEach((c, i) => (r[c.id] = c.cor ?? CORES_RAMO[i % CORES_RAMO.length]));
  return r;
}

/** O layout do mapa: a raiz no centro (0, 0), os ramos de nível 1 à direita e à esquerda, cada subárvore empilhada e
    centrada no pai. Devolve a caixa (canto de cima à esquerda, largura, altura) de cada tópico visível. Tópicos sem
    pai além da raiz (o "Novo card pai" do editor antigo) viram árvores soltas abaixo do mapa. */
export function layoutMapa(nos: No[], medida: (n: No, nivel: number) => Medida): Record<string, Caixa> {
  const raiz = raizDe(nos);
  if (!raiz) return {};
  const ocultos = escondidos(nos);
  const vis = (id: string) => filhos(nos, id).filter((c) => !ocultos.has(c.id));
  const med: Record<string, Medida> = {};
  const m = (n: No, nivel: number) => (med[n.id] ??= medida(n, nivel));
  const alt: Record<string, number> = {};
  const altura = (n: No, nivel: number): number => {
    if (alt[n.id] != null) return alt[n.id];
    const f = vis(n.id);
    const proprio = m(n, nivel).h;
    const bloco = f.reduce((s, c) => s + altura(c, nivel + 1), 0) + gapV(nivel + 1) * Math.max(0, f.length - 1);
    return (alt[n.id] = Math.max(proprio, bloco));
  };
  const out: Record<string, Caixa> = {};
  const colocar = (n: No, nivel: number, borda: number, topo: number, lado: Lado, cor: Tom) => {
    const { w, h } = m(n, nivel);
    const H = altura(n, nivel);
    const x = lado === 1 ? borda : borda - w;
    out[n.id] = { x, y: topo + H / 2 - h / 2, w, h, nivel, lado, cor };
    const f = vis(n.id);
    const bloco = f.reduce((s, c) => s + altura(c, nivel + 1), 0) + gapV(nivel + 1) * Math.max(0, f.length - 1);
    let y = topo + H / 2 - bloco / 2;
    const prox = lado === 1 ? x + w + gapH(nivel) : x - gapH(nivel);
    f.forEach((c) => {
      colocar(c, nivel + 1, prox, y, lado, cor);
      y += altura(c, nivel + 1) + gapV(nivel + 1);
    });
  };

  const arvore = (r: No, base: number) => {
    const lados = ladosDosRamos(nos, r.id);
    const cores = coresDosRamos(nos, r.id);
    const { w, h } = m(r, 0);
    const f = vis(r.id);
    const dir = f.filter((c) => lados[c.id] === 1),
      esq = f.filter((c) => lados[c.id] === -1);
    const soma = (l: No[]) => l.reduce((s, c) => s + altura(c, 1), 0) + gapV(1) * Math.max(0, l.length - 1);
    const H = Math.max(h, soma(dir), soma(esq));
    const cy = base + H / 2;
    out[r.id] = { x: -w / 2, y: cy - h / 2, w, h, nivel: 0, lado: 1, cor: "t0" };
    const lado = (l: No[], s: Lado) => {
      let y = cy - soma(l) / 2;
      l.forEach((c) => {
        colocar(c, 1, s === 1 ? w / 2 + gapH(0) : -w / 2 - gapH(0), y, s, cores[c.id]);
        y += altura(c, 1) + gapV(1);
      });
    };
    lado(dir, 1);
    lado(esq, -1);
    return H;
  };
  /* a raiz principal centrada em (0, 0) */
  const H0 = arvore(raiz, 0);
  const dy = -(out[raiz.id].y + out[raiz.id].h / 2);
  Object.values(out).forEach((c) => (c.y += dy));
  let base = H0 / 2 + ENTRE_ARVORES;
  nos
    .filter((n) => !n.parentId && n.id !== raiz.id)
    .forEach((r) => {
      base += arvore(r, base) + ENTRE_ARVORES;
    });
  return out;
}

/** O ponto de onde saem as linhas para os filhos (a ponta do sublinhado, no nível 2 em diante). */
export function saida(c: Caixa, lado: Lado) {
  const x = lado === 1 ? c.x + c.w : c.x;
  return { x, y: c.nivel >= 2 ? c.y + c.h : c.y + c.h / 2 };
}
/** O ponto onde a linha do pai chega ao filho (o começo do sublinhado, no nível 2 em diante). */
export function entrada(c: Caixa) {
  const x = c.lado === 1 ? c.x : c.x + c.w;
  return { x, y: c.nivel >= 2 ? c.y + c.h : c.y + c.h / 2 };
}
/** A espessura da linha que chega a um tópico do nível dado. */
export const espessura = (nivel: number) => (nivel <= 1 ? 3.2 : nivel === 2 ? 2.2 : 1.6);

/** O caminho da linha pai → filho: a curva e, do nível 2 em diante, o sublinhado do texto. */
export function caminho(pai: Caixa, filho: Caixa) {
  const a = saida(pai, filho.lado),
    b = entrada(filho);
  const dx = (b.x - a.x) * 0.55;
  let d = `M ${a.x} ${a.y} C ${a.x + dx} ${a.y}, ${b.x - dx} ${b.y}, ${b.x} ${b.y}`;
  if (filho.nivel >= 2) d += ` L ${filho.lado === 1 ? filho.x + filho.w : filho.x} ${b.y}`;
  return d;
}

/** O caminho de uma ligação (tracejada) entre dois tópicos, saindo e chegando pelos lados mais próximos. */
export function caminhoLigacao(a: Caixa, b: Caixa) {
  const ac = { x: a.x + a.w / 2, y: a.y + a.h / 2 },
    bc = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
  const horizontal = Math.abs(bc.x - ac.x) > Math.abs(bc.y - ac.y);
  const p = horizontal ? { x: bc.x > ac.x ? a.x + a.w : a.x, y: ac.y } : { x: ac.x, y: bc.y > ac.y ? a.y + a.h : a.y };
  const q = horizontal ? { x: bc.x > ac.x ? b.x : b.x + b.w, y: bc.y } : { x: bc.x, y: bc.y > ac.y ? b.y : b.y + b.h };
  const curva = Math.max(40, Math.hypot(q.x - p.x, q.y - p.y) * 0.3);
  const c1 = horizontal ? { x: p.x + Math.sign(q.x - p.x) * curva, y: p.y - curva * 0.6 } : { x: p.x + curva * 0.6, y: p.y + Math.sign(q.y - p.y) * curva };
  const c2 = horizontal ? { x: q.x - Math.sign(q.x - p.x) * curva, y: q.y - curva * 0.6 } : { x: q.x + curva * 0.6, y: q.y - Math.sign(q.y - p.y) * curva };
  return `M ${p.x} ${p.y} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${q.x} ${q.y}`;
}

/** Os limites das caixas (para caber na tela, a miniatura e o SVG). */
export function limites(cx: Record<string, Caixa>) {
  const l = Object.values(cx);
  if (!l.length) return { x0: -100, y0: -50, x1: 100, y1: 50 };
  return {
    x0: Math.min(...l.map((c) => c.x)),
    y0: Math.min(...l.map((c) => c.y)),
    x1: Math.max(...l.map((c) => c.x + c.w)),
    y1: Math.max(...l.map((c) => c.y + c.h)),
  };
}

/* ---------- Migração: do editor antigo (porta do zip) para o modelo do MindMeister ---------- */

const escapa = (s: string) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!);

/** Junta as duas notas numa só, larga o cadeado e a forma global e fixa o lado e a cor dos ramos de nível 1 (para eles
    não pularem de lado nem trocarem de cor quando o mapa muda). Idempotente. */
export function normalizar(nos: No[]): No[] {
  if (!nos.length) return nos;
  const raiz = raizDe(nos);
  const lados = raiz ? ladosDosRamos(nos, raiz.id) : {};
  const cores = raiz ? coresDosRamos(nos, raiz.id) : {};
  let mudou = false;
  const out = nos.map((n) => {
    const tinhaSub = n.subtitle != null && n.subtitle !== "";
    const tinhaTit = n.noteTitle != null && n.noteTitle !== "";
    const precisaLado = raiz && n.parentId === raiz.id && n.lado == null;
    const precisaCor = raiz && n.parentId === raiz.id && n.cor == null;
    if (!tinhaSub && !tinhaTit && n.lock == null && n.shape == null && n.subtitle === undefined && n.noteTitle === undefined && !precisaLado && !precisaCor) return n;
    mudou = true;
    const partes = [tinhaTit ? `<p><b>${escapa(n.noteTitle!)}</b></p>` : "", tinhaSub ? `<p>${escapa(n.subtitle!).replace(/\n/g, "<br>")}</p>` : "", n.note ?? ""].filter(Boolean);
    const r: No = { ...n, note: partes.length ? partes.join("") : null };
    delete r.subtitle;
    delete r.noteTitle;
    delete r.lock;
    delete r.shape;
    if (precisaLado) r.lado = lados[n.id];
    if (precisaCor) r.cor = cores[n.id];
    return r;
  });
  return mudou ? out : nos;
}

/** Profundidade de cada tópico (0 = raiz). */
export function niveis(nos: No[]) {
  const porId = new Map(nos.map((n) => [n.id, n]));
  const memo: Record<string, number> = {};
  const nivel = (n: No, guarda = 0): number => {
    if (memo[n.id] != null) return memo[n.id];
    if (!n.parentId || guarda > 50) return (memo[n.id] = 0);
    const p = porId.get(n.parentId);
    return (memo[n.id] = p ? 1 + nivel(p, guarda + 1) : 0);
  };
  nos.forEach((n) => nivel(n));
  return memo;
}

/* ---------- Exportar ---------- */

/** O mapa em lista indentada (Markdown), com as notas em texto como sublinha. */
export function markdownDoMapa(nos: No[]) {
  const raiz = raizDe(nos);
  if (!raiz) return "";
  const texto = (h: string) => h.replace(/<br\s*\/?>/gi, " ").replace(/<\/p>\s*<p>/gi, " ").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").trim();
  let s = `# ${raiz.emoji ? `${raiz.emoji} ` : ""}${raiz.text}\n\n`;
  const ir = (id: string, prof: number) =>
    filhos(nos, id).forEach((c) => {
      s += `${"  ".repeat(prof)}- ${c.emoji ? `${c.emoji} ` : ""}${c.text}${c.link ? ` (${c.link})` : ""}\n`;
      if (c.note) s += `${"  ".repeat(prof + 1)}> ${texto(c.note)}\n`;
      ir(c.id, prof + 1);
    });
  ir(raiz.id, 0);
  return s;
}

/** O mapa como SVG, no desenho novo (linhas por ramo, raiz em caixa, nível 1 em pílula, o resto em texto sublinhado). */
export function svgDoMapaNovo(nos: No[], cx: Record<string, Caixa>) {
  const { x0, y0, x1, y1 } = limites(cx);
  const M = 48,
    W = Math.ceil(x1 - x0 + 2 * M),
    H = Math.ceil(y1 - y0 + 2 * M);
  const tx = (x: number) => x - x0 + M,
    ty = (y: number) => y - y0 + M;
  let p = "";
  nos.forEach((n) => {
    const c = cx[n.id];
    const pai = n.parentId ? cx[n.parentId] : null;
    if (!c || !pai) return;
    const d = caminho(pai, c).replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, a, b) => `${tx(+a)} ${ty(+b)}`);
    p += `<path d="${d}" fill="none" stroke="rgb(${rgbDo(c.cor).replace(/\s/g, "")})" stroke-width="${espessura(c.nivel)}" stroke-linecap="round"/>`;
  });
  nos.forEach((n) => {
    const c = cx[n.id];
    if (!c) return;
    const rgb = rgbDo(c.cor).replace(/\s/g, "");
    const t = escaparXml(`${n.emoji ? `${n.emoji} ` : ""}${n.text}`);
    if (c.nivel === 0) {
      p += `<rect x="${tx(c.x)}" y="${ty(c.y)}" width="${c.w}" height="${c.h}" rx="16" fill="#ffffff" stroke="#3f7d4e" stroke-width="2"/>`;
      p += `<text x="${tx(c.x + c.w / 2)}" y="${ty(c.y + c.h / 2) + 6}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="18" font-weight="700" fill="#1c2024">${t}</text>`;
    } else if (c.nivel === 1) {
      p += `<rect x="${tx(c.x)}" y="${ty(c.y)}" width="${c.w}" height="${c.h}" rx="${Math.min(16, c.h / 2)}" fill="rgba(${rgb},.18)"/>`;
      p += `<text x="${tx(c.x + c.w / 2)}" y="${ty(c.y + c.h / 2) + 5}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="14.5" font-weight="600" fill="#1c2024">${t}</text>`;
    } else {
      p += `<text x="${tx(c.lado === 1 ? c.x + 4 : c.x + c.w - 4)}" y="${ty(c.y + c.h - 7)}" text-anchor="${c.lado === 1 ? "start" : "end"}" font-family="system-ui, sans-serif" font-size="14" fill="#1c2024">${t}</text>`;
    }
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#ffffff"/>${p}</svg>`;
}
