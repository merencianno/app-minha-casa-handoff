/* Linha do tempo do Charlie (T-024, lote G, item 7). A página de vendas promete "Timelines" e nem o zip tinha: o
   desenho é nosso, na linguagem do mapa mental (cards com a cor do tom, nota curta, texto no balão, imagem, vídeo e
   link, exportar e importar). Aqui ficam o modelo, as datas (ano, mês ou dia, também a.C.), a escala com saltos e a
   leitura das datas de um texto ("Gerar linha do tempo do texto", de exemplo). */

import { escaparXml, novoIdNo, rgbDo, TONS_RAMO, type Tom } from "./modelo";

/** Ano histórico (sem ano zero: -600 = 600 a.C.), com mês e dia opcionais. */
export type Data = { ano: number; mes?: number | null; dia?: number | null };

type Campos = {
  id: string;
  titulo: string;
  color: Tom;
  /** Nota curta no card, até 140 caracteres. */
  subtitle?: string | null;
  /** Texto completo, no balão. */
  note?: string | null;
  noteTitle?: string | null;
  img?: string | null;
  video?: string | null;
  link?: string | null;
  /** Frase do documento de onde veio ("Trecho de origem"). */
  sourceRef?: string | null;
};
export type Evento = Campos & { data: Data };
export type Periodo = Campos & { inicio: Data; fim: Data };
export type Linha = { eventos: Evento[]; periodos: Periodo[] };

export const linhaVazia = (): Linha => ({ eventos: [], periodos: [] });

/* ---------- Datas ---------- */

export const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const MESES_CURTOS = ["jan.", "fev.", "mar.", "abr.", "maio", "jun.", "jul.", "ago.", "set.", "out.", "nov.", "dez."];
const semAcento = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
/** "julho", "jul", "jul." → 7 */
function mesDe(t: string) {
  const s = semAcento(t).replace(/\.$/, "");
  const i = MESES.findIndex((m) => semAcento(m) === s || semAcento(m).slice(0, 3) === s);
  return i >= 0 ? i + 1 : null;
}

/** Ano histórico → "1994" ou "600 a.C.". */
export const textoDoAno = (ano: number) => (ano < 0 ? `${-ano} a.C.` : String(ano));
/** Data → "1994", "jul. 1994", "1º jul. 1994", "600 a.C.". */
export function textoDaData(d: Data) {
  const ano = textoDoAno(d.ano);
  if (!d.mes) return ano;
  const mes = MESES_CURTOS[d.mes - 1];
  if (!d.dia) return `${mes} ${ano}`;
  return `${d.dia === 1 ? "1º" : d.dia} ${mes} ${ano}`;
}
/** Para o campo de edição: "1994", "07/1994", "01/07/1994", "600 a.C.". */
export function campoDaData(d: Data) {
  const ano = d.ano < 0 ? `${-d.ano} a.C.` : String(d.ano);
  if (!d.mes) return ano;
  const mm = String(d.mes).padStart(2, "0");
  return d.dia ? `${String(d.dia).padStart(2, "0")}/${mm}/${ano}` : `${mm}/${ano}`;
}

const valida = (d: Data): Data | null => {
  if (!Number.isFinite(d.ano) || d.ano === 0 || Math.abs(d.ano) > 99999) return null;
  if (d.mes != null && (d.mes < 1 || d.mes > 12)) return null;
  if (d.dia != null && (d.mes == null || d.dia < 1 || d.dia > 31)) return null;
  return { ano: d.ano, mes: d.mes ?? null, dia: d.dia ?? null };
};

/** O que se digita no campo: "1994", "07/1994", "1/7/1994", "jul 1994", "1º de julho de 1994", "600 a.C.". */
export function lerData(t: string): Data | null {
  let s = t.trim().replace(/\s+/g, " ");
  if (!s) return null;
  let ac = false;
  const mAc = s.match(/\s*a\.?\s?c\.?$/i);
  if (mAc) {
    ac = true;
    s = s.slice(0, mAc.index).trim();
  }
  const sinal = (a: number) => (ac ? -a : a);
  let m = s.match(/^(-?\d{1,5})$/);
  if (m) return valida({ ano: sinal(+m[1]) });
  m = s.match(/^(\d{1,2})[/.-](\d{1,5})$/);
  if (m) return valida({ ano: sinal(+m[2]), mes: +m[1] });
  m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{1,5})$/);
  if (m) return valida({ ano: sinal(+m[3]), mes: +m[2], dia: +m[1] });
  m = s.match(/^(?:(\d{1,2})º?\s+(?:de\s+)?)?([a-zç.]+)\s+(?:de\s+)?(\d{1,5})$/i);
  if (m) {
    const mes = mesDe(m[2]);
    if (mes) return valida({ ano: sinal(+m[3]), mes, dia: m[1] ? +m[1] : null });
  }
  return null;
}

/** Posição contínua no tempo, em anos (o ano zero existe aqui: 1 a.C. = 0). */
export const tempoDe = (d: Data) => (d.ano > 0 ? d.ano : d.ano + 1) + ((d.mes ?? 1) - 1) / 12 + ((d.dia ?? 1) - 1) / 372;
/** O fim de um período vai até o fim da unidade escrita (1994 → fim de 1994). */
export const fimDe = (d: Data) => tempoDe(d) + (d.dia ? 1 / 372 : d.mes ? 1 / 12 : 1);
const anoDoTempo = (t: number) => {
  const a = Math.floor(t);
  return a > 0 ? a : a - 1;
};
export const ordenarEventos = (l: Evento[]) => [...l].sort((a, b) => tempoDe(a.data) - tempoDe(b.data));

/* ---------- Escala com saltos ---------- */

/** Intervalos de tempo desenhados na proporção; entre eles, um salto (≈) de largura fixa. */
export type Trecho = { a: number; b: number };
export const SALTO = 56;

/** Um vão maior que 40% do tempo desenhado (e de pelo menos 25 anos) vira salto, até quatro vezes. Assim 600 a.C. e
    1994 cabem na mesma tela sem que tudo depois de 1900 vire um ponto só. */
export function trechosDe(tempos: number[]): Trecho[] {
  const ts = [...new Set(tempos.map((t) => Math.round(t * 1000) / 1000))].sort((a, b) => a - b);
  if (!ts.length) {
    const hoje = new Date().getFullYear();
    return [{ a: hoje - 10, b: hoje + 10 }];
  }
  let tr: Trecho[] = [{ a: ts[0], b: ts[ts.length - 1] }];
  for (let volta = 0; volta < 4; volta++) {
    const total = tr.reduce((s, x) => s + (x.b - x.a), 0);
    let melhor: { g: number; ini: number; fim: number } | null = null;
    for (let i = 1; i < ts.length; i++) {
      const g = ts[i] - ts[i - 1];
      const dentro = tr.some((x) => x.a <= ts[i - 1] && ts[i] <= x.b);
      if (dentro && (!melhor || g > melhor.g)) melhor = { g, ini: ts[i - 1], fim: ts[i] };
    }
    if (!melhor || melhor.g < 25 || melhor.g <= 0.4 * total) break;
    const m = melhor;
    tr = tr.flatMap((x) => (x.a <= m.ini && m.fim <= x.b ? [{ a: x.a, b: m.ini }, { a: m.fim, b: x.b }] : [x]));
  }
  return tr;
}

/** Tempo → x (px), com `k` px por ano. */
export function xDe(t: number, tr: Trecho[], k: number) {
  let x = 0;
  for (let i = 0; i < tr.length; i++) {
    const s = tr[i];
    if (t < s.a) {
      if (i === 0) return (t - s.a) * k;
      const p = tr[i - 1];
      return x - SALTO + ((t - p.b) / (s.a - p.b)) * SALTO;
    }
    if (t <= s.b) return x + (t - s.a) * k;
    x += (s.b - s.a) * k;
    if (i < tr.length - 1) x += SALTO;
  }
  const u = tr[tr.length - 1];
  return x + (t - u.b) * k;
}
/** x (px) → tempo. */
export function tempoDoX(x: number, tr: Trecho[], k: number) {
  let base = 0;
  for (let i = 0; i < tr.length; i++) {
    const s = tr[i],
      larg = (s.b - s.a) * k;
    if (x < base) {
      if (i === 0) return s.a + x / k;
      const p = tr[i - 1];
      return p.b + ((x - (base - SALTO)) / SALTO) * (s.a - p.b);
    }
    if (x <= base + larg) return s.a + (x - base) / k;
    base += larg + (i < tr.length - 1 ? SALTO : 0);
  }
  const u = tr[tr.length - 1];
  return u.b + (x - base) / k;
}
/** Largura total desenhada. */
export const larguraDe = (tr: Trecho[], k: number) => tr.reduce((s, x) => s + (x.b - x.a) * k, 0) + SALTO * (tr.length - 1);

/** Marcas da régua: anos (1, 2, 5, 10… 1000) ou meses, com pelo menos ~84 px entre elas. */
export function marcasDe(tr: Trecho[], k: number, de: number, ate: number) {
  const marcas: { x: number; rotulo: string; forte: boolean }[] = [];
  const porMes = k / 12;
  const passoMes = [1, 3, 6].find((p) => p * porMes >= 64);
  const passoAno = passoMes ? 1 : ([1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000].find((p) => p * k >= 84) ?? 10000);
  for (const s of tr) {
    const x0 = xDe(s.a, tr, k),
      x1 = xDe(s.b, tr, k);
    if (x1 < de || x0 > ate) continue;
    if (s.b - s.a < 1e-6) {
      marcas.push({ x: x0, rotulo: textoDoAno(anoDoTempo(s.a)), forte: true });
      continue;
    }
    const t0 = Math.max(s.a, tempoDoX(de, tr, k)),
      t1 = Math.min(s.b, tempoDoX(ate, tr, k));
    if (passoMes) {
      const passo = passoMes / 12;
      let t = Math.ceil(t0 / passo - 1e-9) * passo;
      for (let n = 0; t <= t1 + 1e-9 && n < 400; t += passo, n++) {
        const mes = Math.round((t - Math.floor(t)) * 12) % 12;
        const ano = anoDoTempo(Math.floor(t + 1e-9));
        marcas.push({ x: xDe(t, tr, k), rotulo: mes === 0 ? textoDoAno(ano) : `${MESES_CURTOS[mes]} ${textoDoAno(ano)}`, forte: mes === 0 });
      }
    } else {
      let t = Math.ceil(t0 / passoAno - 1e-9) * passoAno;
      for (let n = 0; t <= t1 + 1e-9 && n < 400; t += passoAno, n++) marcas.push({ x: xDe(t, tr, k), rotulo: textoDoAno(anoDoTempo(t)), forte: t % (passoAno * 5) === 0 });
    }
  }
  return marcas;
}

/* ---------- Arrumação dos cards ---------- */

export const CARD_L = 184;
export const CARD_L_IMG = 228;
export const CARD_A = 72;
const VAO_V = 14;
const DO_EIXO = 34;

export type Arranjo = {
  eventos: Record<string, { x: number; y: number; w: number; acima: boolean }>;
  periodos: Record<string, { x0: number; x1: number; y: number }>;
  faixa: number;
};

/** Períodos em faixas logo abaixo da régua; eventos em fileiras acima e abaixo (a primeira que couber, alternando). */
export function arranjar(l: Linha, tr: Trecho[], k: number): Arranjo {
  const periodos: Arranjo["periodos"] = {};
  const fimDasFaixas: number[] = [];
  [...l.periodos]
    .sort((a, b) => tempoDe(a.inicio) - tempoDe(b.inicio))
    .forEach((p) => {
      const x0 = xDe(tempoDe(p.inicio), tr, k),
        x1 = Math.max(x0 + 8, xDe(fimDe(p.fim), tr, k));
      let f = fimDasFaixas.findIndex((fim) => fim + 6 < x0);
      if (f < 0) f = fimDasFaixas.push(0) - 1;
      fimDasFaixas[f] = Math.max(x1, x0 + 90);
      periodos[p.id] = { x0, x1, y: 12 + f * 28 };
    });
  const faixa = fimDasFaixas.length ? 12 + fimDasFaixas.length * 28 : 0;
  const eventos: Arranjo["eventos"] = {};
  const fim: Record<number, number> = {};
  ordenarEventos(l.eventos).forEach((e) => {
    const x = xDe(tempoDe(e.data), tr, k),
      w = e.img ? CARD_L_IMG : CARD_L;
    let fileira = 0;
    for (let i = 1; i < 60; i++) {
      const f = i % 2 ? -Math.ceil(i / 2) : i / 2;
      if ((fim[f] ?? -Infinity) + 12 < x - w / 2) {
        fileira = f;
        break;
      }
    }
    fim[fileira] = x + w / 2;
    const acima = fileira < 0,
      n = Math.abs(fileira) - 1;
    const y = acima ? -(DO_EIXO + n * (CARD_A + VAO_V) + CARD_A) : faixa + DO_EIXO + n * (CARD_A + VAO_V);
    eventos[e.id] = { x, y, w, acima };
  });
  return { eventos, periodos, faixa };
}

/* ---------- Exportar e importar ---------- */

export const jsonDaLinha = (l: Linha, titulo: string) => JSON.stringify({ version: 1, tipo: "linha-do-tempo", title: titulo, eventos: l.eventos, periodos: l.periodos }, null, 2);

const TONS_OK = ["t0", "t2", "t3", "t4", "t5", "t6", "t7"];
function campos(x: Record<string, unknown>): Omit<Campos, "id"> {
  const s = (v: unknown) => (typeof v == "string" ? v : null);
  return {
    titulo: (s(x.titulo) ?? "").trim().slice(0, 140) || "…",
    color: (TONS_OK.includes(x.color as string) ? x.color : "t3") as Tom,
    subtitle: s(x.subtitle)?.slice(0, 140) ?? null,
    note: s(x.note),
    noteTitle: s(x.noteTitle),
    img: s(x.img),
    video: s(x.video),
    link: s(x.link),
    sourceRef: s(x.sourceRef),
  };
}
const dataDe = (v: unknown): Data | null => {
  if (!v || typeof v != "object") return null;
  const d = v as Record<string, unknown>;
  return typeof d.ano == "number" ? valida({ ano: d.ano, mes: typeof d.mes == "number" ? d.mes : null, dia: typeof d.dia == "number" ? d.dia : null }) : null;
};

/** "Importar JSON" da linha do tempo: confere cada evento e período, ids novos. */
export function importarLinha(texto: string): Linha {
  const r = String(texto);
  const a = r.indexOf("{"),
    b = r.lastIndexOf("}");
  if (a < 0 || b < a) throw new Error("O arquivo não contém JSON."); // proposta de texto
  let u: { eventos?: unknown; periodos?: unknown };
  try {
    u = JSON.parse(r.slice(a, b + 1));
  } catch {
    throw new Error("JSON inválido."); // proposta de texto
  }
  if (!Array.isArray(u.eventos) && !Array.isArray(u.periodos)) throw new Error("O arquivo não é uma linha do tempo."); // proposta de texto
  const eventos: Evento[] = [];
  for (const x of (u.eventos as Record<string, unknown>[]) ?? []) {
    const d = x && dataDe(x.data);
    if (d) eventos.push({ id: novoIdNo(), data: d, ...campos(x) });
  }
  const periodos: Periodo[] = [];
  for (const x of (u.periodos as Record<string, unknown>[]) ?? []) {
    const i = x && dataDe(x.inicio),
      f = x && dataDe(x.fim);
    if (i && f && tempoDe(i) <= tempoDe(f)) periodos.push({ id: novoIdNo(), inicio: i, fim: f, ...campos(x) });
  }
  if (!eventos.length && !periodos.length) throw new Error("Nenhum evento com data válida."); // proposta de texto
  return { eventos: eventos.slice(0, 200), periodos: periodos.slice(0, 60) };
}

/** "Exportar SVG": a linha inteira na escala atual, fundo branco. */
export function svgDaLinha(l: Linha, tr: Trecho[], k: number) {
  const ar = arranjar(l, tr, k);
  const xs = [...Object.values(ar.eventos).flatMap((e) => [e.x - e.w / 2, e.x + e.w / 2]), ...Object.values(ar.periodos).flatMap((p) => [p.x0, p.x1]), 0, larguraDe(tr, k)];
  const ys = [...Object.values(ar.eventos).flatMap((e) => [e.y, e.y + CARD_A]), ar.faixa, -40, 40];
  const M = 40,
    x0 = Math.min(...xs) - M,
    y0 = Math.min(...ys) - M,
    W = Math.max(...xs) - x0 + M,
    H = Math.max(...ys) - y0 + M + 24;
  let p = `<line x1="${0 - x0 - 20}" y1="${-y0}" x2="${larguraDe(tr, k) - x0 + 20}" y2="${-y0}" stroke="#9aa1a9" stroke-width="1.5"/>`;
  marcasDe(tr, k, -1e9, 1e9).forEach((m) => {
    p += `<line x1="${m.x - x0}" y1="${-y0 - 5}" x2="${m.x - x0}" y2="${-y0 + 5}" stroke="#9aa1a9"/><text x="${m.x - x0}" y="${-y0 + 18 + ar.faixa}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.5" fill="#6b7280">${escaparXml(m.rotulo)}</text>`;
  });
  l.periodos.forEach((q) => {
    const a = ar.periodos[q.id],
      c = rgbDo(q.color).replace(/\s/g, "");
    p += `<rect x="${a.x0 - x0}" y="${a.y - y0}" width="${a.x1 - a.x0}" height="20" rx="10" fill="rgba(${c},.18)" stroke="rgb(${c})"/><text x="${a.x0 - x0 + 10}" y="${a.y - y0 + 14}" font-family="system-ui, sans-serif" font-size="11" fill="#1c2024">${escaparXml(q.titulo)}</text>`;
  });
  l.eventos.forEach((e) => {
    const a = ar.eventos[e.id],
      c = rgbDo(e.color).replace(/\s/g, "");
    const ponta = a.acima ? a.y + CARD_A : a.y;
    p += `<line x1="${a.x - x0}" y1="${-y0}" x2="${a.x - x0}" y2="${ponta - y0}" stroke="rgba(${c},.6)" stroke-width="1.5"/><circle cx="${a.x - x0}" cy="${-y0}" r="4.5" fill="rgb(${c})"/>`;
    p += `<rect x="${a.x - a.w / 2 - x0}" y="${a.y - y0}" width="${a.w}" height="${CARD_A}" rx="10" fill="#ffffff" stroke="rgb(${c})" stroke-width="1.5"/>`;
    p += `<text x="${a.x - a.w / 2 - x0 + 12}" y="${a.y - y0 + 20}" font-family="system-ui, sans-serif" font-size="10.5" font-weight="600" fill="rgb(${c})">${escaparXml(textoDaData(e.data))}</text>`;
    p += `<text x="${a.x - a.w / 2 - x0 + 12}" y="${a.y - y0 + 40}" font-family="system-ui, sans-serif" font-size="13" fill="#1c2024">${escaparXml(e.titulo.length > 28 ? `${e.titulo.slice(0, 27)}…` : e.titulo)}</text>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(W)}" height="${Math.round(H)}" viewBox="0 0 ${Math.round(W)} ${Math.round(H)}"><rect width="100%" height="100%" fill="#ffffff"/>${p}</svg>`;
}

/* ---------- "Gerar linha do tempo do texto" (exemplo) ---------- */

const NOME_MES = "janeiro|fevereiro|março|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro";
const ANO = "(\\d{3,4})(\\s*a\\.\\s?C\\.)?";
const RE_PERIODO = new RegExp(`\\b(?:de|entre)\\s+${ANO}\\s+(?:a|até|e)\\s+${ANO}`, "i");
const RE_DIA = new RegExp(`\\b(\\d{1,2})º?\\s+de\\s+(${NOME_MES})\\s+de\\s+${ANO}`, "i");
const RE_MES = new RegExp(`\\b(${NOME_MES})\\s+de\\s+${ANO}`, "i");
const RE_AC = /\b(\d{1,4})\s*a\.\s?C\./i;
const RE_ANO = /(?<![\d.,/R$])\b(1\d{3}|20\d{2})\b(?![.,]\d|\s*%)/;

const anoLido = (n: string, ac?: string) => (ac ? -+n : +n);
const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** O título do evento: o negrito da frase; sem ele, a frase sem a data, até a primeira vírgula, em até 9 palavras. */
function tituloDaFrase(frase: string, data: string, negritos: string[]) {
  const n = negritos.find((b) => frase.includes(b));
  if (n) return maiuscula(n.trim());
  let s = frase.replace(data, " ").replace(/\s+/g, " ").trim();
  s = s.replace(/^(?:por volta de|no ano de|em|no|na|desde|até|a partir de|de)\b\s*/i, "").replace(/^[,:;–—-]\s*/, "");
  const c = s.split(/[,;:]/)[0].trim();
  if (c.split(" ").length >= 3) s = c;
  s = s.replace(/[.!?]+$/, "");
  const p = s.split(" ");
  return maiuscula(p.length > 9 ? `${p.slice(0, 9).join(" ")}…` : s);
}

/** Lê as datas do documento: um evento por frase (a primeira data dela) e um período por "de X a Y" / "entre X e Y". */
export function linhaDoHtml(html: string): Linha {
  const corpo = new DOMParser().parseFromString(`<div>${html}</div>`, "text/html").body.firstElementChild!;
  const blocos = [...corpo.querySelectorAll("p, li, blockquote, h1, h2, h3")].filter((b) => !b.querySelector("p, li"));
  const eventos: Evento[] = [],
    periodos: Periodo[] = [];
  let cor = 0;
  const vistos = new Set<string>();
  for (const b of blocos) {
    const texto = (b.textContent ?? "").replace(/\s+/g, " ").trim();
    if (!texto) continue;
    const negritos = [...b.querySelectorAll("strong, b")].map((x) => x.textContent?.trim() ?? "").filter(Boolean);
    const frases = texto.split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÂÊÔÃÕÇ0-9"“(])/);
    for (const frase of frases) {
      const pe = frase.match(RE_PERIODO);
      /* "de 200 a 300 reais" não é período: ano de três dígitos só com a.C. */
      if (pe && (pe[1].length === 4 || pe[2]) && (pe[3].length === 4 || pe[4])) {
        const i = { ano: anoLido(pe[1], pe[2]) },
          f = { ano: anoLido(pe[3], pe[4]) };
        if (tempoDe(i) < tempoDe(f)) {
          const titulo = tituloDaFrase(frase, pe[0], negritos);
          const chave = `p${i.ano}-${f.ano}-${titulo}`;
          if (!vistos.has(chave)) {
            vistos.add(chave);
            periodos.push({ id: novoIdNo(), inicio: i, fim: f, titulo, color: TONS_RAMO[cor++ % TONS_RAMO.length], sourceRef: frase });
          }
        }
        continue;
      }
      let data: Data | null = null,
        trecho = "";
      const d = frase.match(RE_DIA),
        m = frase.match(RE_MES),
        ac = frase.match(RE_AC),
        a = frase.match(RE_ANO);
      if (d) {
        data = { ano: anoLido(d[3], d[4]), mes: mesDe(d[2]), dia: +d[1] };
        trecho = d[0];
      } else if (m) {
        data = { ano: anoLido(m[2], m[3]), mes: mesDe(m[1]) };
        trecho = m[0];
      } else if (ac) {
        data = { ano: -+ac[1] };
        trecho = ac[0];
      } else if (a) {
        data = { ano: +a[1] };
        trecho = a[0];
      }
      const ok = data && valida(data);
      if (!ok) continue;
      const titulo = tituloDaFrase(frase, trecho, negritos);
      const chave = `${campoDaData(ok)}-${titulo}`;
      if (vistos.has(chave)) continue;
      vistos.add(chave);
      eventos.push({ id: novoIdNo(), data: ok, titulo, color: TONS_RAMO[cor++ % TONS_RAMO.length], sourceRef: frase.length > 220 ? `${frase.slice(0, 217)}…` : frase });
    }
  }
  return { eventos: eventos.slice(0, 200), periodos: periodos.slice(0, 60) };
}
