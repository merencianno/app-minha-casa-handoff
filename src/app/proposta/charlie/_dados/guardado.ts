// Auto-save do Charlie (T-024, lote G item 9; "Fila do §100" item 4). No zip, o caderno ia para o servidor com a
// versão-base (`baseVersion`), a posição de leitura (`readPos`) ficava no `localStorage` ("charlie.read"), a edição
// sem conexão ficava guardada no aparelho e duas sessões no mesmo caderno davam o aviso de conflito. Aqui não há
// servidor: o "servidor" é este navegador. Tudo o que a pessoa cria ou muda vai para o IndexedDB (inclusive PDF e
// imagens, como Blob), com a chave versionada `charlie:v1:`; a outra aba do mesmo navegador faz o papel da "outra
// sessão" (BroadcastChannel). Sem armazenamento (aba anônima que bloqueia), tudo segue em memória, como antes, e o
// selo avisa ("Edição sem proteção — não feche esta página", texto do zip).
//
// Como usar:
// - `useGuardado(chave, inicial)` no lugar de `useState` para o que deve sobreviver ao recarregar;
// - `ler`/`guardar` para os módulos de dados (fora do React);
// - `gravarAgora(chave, valor, { base })` quando a versão-base importa (o editor: conflito entre sessões);
// - `useStatus(chaves)` e `textoDoStatus` para o selo.
// O servidor renderiza o estado de exemplo; o salvo só entra no cliente depois de montar (sem erro de hidratação).

/* Os hooks pelo namespace (React.useEffect…), não por import nomeado: este módulo também entra no grafo do servidor
   (estudo/[id]/page.tsx → biblioteca → importados → aqui), e o Next recusa o import nomeado de hook num módulo de
   servidor, mesmo que o servidor nunca chame os hooks (era o que derrubava o build da CI). */
import * as React from "react";
import type { Dispatch, SetStateAction } from "react";

/** Mudou o formato do que se guarda? Suba a versão: o salvo antigo é descartado na próxima carga, sem quebrar. */
export const VERSAO = "v1";
const PREFIXO = `charlie:${VERSAO}:`;
const BANCO = "charlie";
const LOJA = "dados";
const BLOB = "blob:";
/** Espera da escrita depois da última mudança (o "pending" do zip vira "saving" depois disto). */
const ATRASO = 700;
/** Se o IndexedDB não responde (alguns modos anônimos travam o `open`), desiste e segue em memória. */
const PRAZO_ABRIR = 2500;

export type Registro<T = unknown> = { v: T; rev: number; aba: string; at: number };
export type StatusSalvar = "pending" | "saving" | "saved" | "queued" | "unprotected" | "conflict" | "permanent";
type Estado = { status: StatusSalvar; at: number | null };

const noCliente = typeof window !== "undefined";
/** Esta aba: assina o que grava, para a outra aba saber de onde veio. */
export const ABA = noCliente ? Math.random().toString(36).slice(2, 10) : "servidor";

let fase: "carregando" | "pronto" | "sem-armazenamento" = "carregando";
let db: IDBDatabase | null = null;
let iniciado: Promise<void> | null = null;
const cache = new Map<string, Registro>();
const estados = new Map<string, Estado>();
const pendentes = new Set<string>();
let timer: ReturnType<typeof setTimeout> | null = null;
let gravando: Promise<void> = Promise.resolve();

/* ---------- Blobs (PDF, arquivos): guardados à parte, uma vez, e referenciados por id ---------- */
const blobs = new Map<string, Blob>();
const idDoBlob = new WeakMap<Blob, string>();
const blobsNoBanco = new Set<string>();
const urlDoId = new Map<string, string>();
const idDaUrl = new Map<string, string>();
const novoIdBlob = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

function registrarBlob(b: Blob) {
  let id = idDoBlob.get(b);
  if (!id) {
    id = novoIdBlob();
    idDoBlob.set(b, id);
  }
  blobs.set(id, b);
  return id;
}
/** `URL.createObjectURL` que sobrevive ao recarregar: a URL é refeita do arquivo guardado na próxima carga. */
export function urlDoArquivo(b: Blob) {
  const id = registrarBlob(b);
  const ja = urlDoId.get(id);
  if (ja) return ja;
  const url = URL.createObjectURL(b);
  urlDoId.set(id, url);
  idDaUrl.set(url, id);
  return url;
}

function serializar(v: unknown, novos: Map<string, Blob>): unknown {
  if (typeof v === "string") {
    if (v.startsWith("blob:")) {
      const id = idDaUrl.get(v);
      if (id) {
        if (!blobsNoBanco.has(id)) novos.set(id, blobs.get(id)!);
        return { __url: id };
      }
    }
    return v;
  }
  if (!v || typeof v !== "object") return v;
  if (typeof Blob !== "undefined" && v instanceof Blob) {
    const id = registrarBlob(v);
    if (!blobsNoBanco.has(id)) novos.set(id, v);
    return { __blob: id };
  }
  if (Array.isArray(v)) return v.map((x) => serializar(x, novos));
  const proto = Object.getPrototypeOf(v);
  if (proto !== Object.prototype && proto !== null) return v;
  const o: Record<string, unknown> = {};
  for (const [k, x] of Object.entries(v)) if (typeof x !== "function") o[k] = serializar(x, novos);
  return o;
}

function desserializar(v: unknown, usados?: Set<string>): unknown {
  if (!v || typeof v !== "object") return v;
  if (Array.isArray(v)) return v.map((x) => desserializar(x, usados));
  if (typeof Blob !== "undefined" && v instanceof Blob) return v;
  const proto = Object.getPrototypeOf(v);
  if (proto !== Object.prototype && proto !== null) return v;
  const r = v as Record<string, unknown>;
  if (typeof r.__blob === "string" && Object.keys(r).length === 1) {
    usados?.add(r.__blob);
    return blobs.get(r.__blob) ?? null;
  }
  if (typeof r.__url === "string" && Object.keys(r).length === 1) {
    usados?.add(r.__url);
    const b = blobs.get(r.__url);
    return b ? urlDoArquivo(b) : null;
  }
  const o: Record<string, unknown> = {};
  for (const [k, x] of Object.entries(r)) o[k] = desserializar(x, usados);
  return o;
}

/* ---------- Ouvintes ---------- */
type Ouvinte = (remoto: boolean) => void;
const porChave = new Map<string, Set<Ouvinte>>();
const geral = new Set<() => void>();
function avisar(chave: string, remoto: boolean) {
  porChave.get(chave)?.forEach((f) => f(remoto));
  geral.forEach((f) => f());
}
function avisarTodos() {
  porChave.forEach((s) => s.forEach((f) => f(true)));
  geral.forEach((f) => f());
}
/** Ouve uma chave: a carga inicial, o que outra parte desta aba gravou e o que veio da outra aba (`remoto`). */
export function assinar(chave: string, f: Ouvinte) {
  let s = porChave.get(chave);
  if (!s) porChave.set(chave, (s = new Set()));
  s.add(f);
  return () => void s.delete(f);
}
function assinarGeral(f: () => void) {
  geral.add(f);
  return () => void geral.delete(f);
}

/* ---------- Status (o selo) ---------- */
function marcar(chave: string, status: StatusSalvar, at?: number | null) {
  const antes = estados.get(chave);
  estados.set(chave, { status, at: at === undefined ? (antes?.at ?? cache.get(chave)?.at ?? null) : at });
  geral.forEach((f) => f());
}
export const estadoDe = (chave: string): Estado | null => estados.get(chave) ?? null;
export const semArmazenamento = () => fase === "sem-armazenamento";
/** A carga do armazenamento já terminou (com ou sem armazenamento). */
export const carregou = () => fase !== "carregando";
const offline = () => noCliente && navigator.onLine === false;

/* ---------- Banco ---------- */
function req<T>(r: IDBRequest<T>) {
  return new Promise<T>((ok, erro) => {
    r.onsuccess = () => ok(r.result);
    r.onerror = () => erro(r.error);
  });
}
function fim(tx: IDBTransaction) {
  return new Promise<void>((ok, erro) => {
    tx.oncomplete = () => ok();
    tx.onerror = () => erro(tx.error);
    tx.onabort = () => erro(tx.error ?? new DOMException("abortada", "AbortError"));
  });
}
function abrir() {
  return new Promise<IDBDatabase>((ok, erro) => {
    const prazo = setTimeout(() => erro(new Error("o IndexedDB não respondeu")), PRAZO_ABRIR);
    try {
      const r = indexedDB.open(BANCO, 1);
      r.onupgradeneeded = () => {
        if (!r.result.objectStoreNames.contains(LOJA)) r.result.createObjectStore(LOJA);
      };
      r.onsuccess = () => {
        clearTimeout(prazo);
        ok(r.result);
      };
      r.onerror = () => {
        clearTimeout(prazo);
        erro(r.error);
      };
      r.onblocked = () => {
        clearTimeout(prazo);
        erro(new Error("bloqueado"));
      };
    } catch (e) {
      clearTimeout(prazo);
      erro(e);
    }
  });
}

/** Lê tudo do banco para a memória (uma vez por carga de página). Descarta o que não é da versão atual. */
export function iniciar() {
  if (!noCliente) return Promise.resolve();
  if (iniciado) return iniciado;
  iniciado = (async () => {
    try {
      if (typeof indexedDB === "undefined") throw new Error("sem IndexedDB");
      db = await abrir();
      db.onversionchange = () => db?.close();
      const tx = db.transaction(LOJA, "readwrite");
      const loja = tx.objectStore(LOJA);
      const [chaves, valores] = await Promise.all([req(loja.getAllKeys()), req(loja.getAll())]);
      const regs: [string, Registro][] = [];
      chaves.forEach((k, i) => {
        const c = String(k);
        if (!c.startsWith(PREFIXO)) return void loja.delete(k); // esquema antigo: fora
        const resto = c.slice(PREFIXO.length);
        if (resto.startsWith(BLOB)) {
          const id = resto.slice(BLOB.length);
          const b = valores[i] as Blob;
          blobs.set(id, b);
          idDoBlob.set(b, id);
          blobsNoBanco.add(id);
        } else regs.push([resto, valores[i] as Registro]);
      });
      const usados = new Set<string>();
      for (const [c, r] of regs) {
        if (cache.has(c)) continue; // gravado nesta aba antes de a carga terminar
        try {
          cache.set(c, { ...r, v: desserializar(r.v, usados) });
        } catch {}
      }
      /* Arquivo que ninguém mais usa (estudo apagado, PDF fechado) sai do banco. */
      for (const id of [...blobsNoBanco]) {
        if (usados.has(id)) continue;
        loja.delete(PREFIXO + BLOB + id);
        blobsNoBanco.delete(id);
      }
      await fim(tx);
      fase = "pronto";
    } catch {
      db = null;
      fase = "sem-armazenamento";
    }
    ouvirOutrasAbas();
    ouvirConexao();
    avisarTodos();
    if (pendentes.size) agendar();
  })();
  return iniciado;
}

/* ---------- Escrita ---------- */
export function ler<T>(chave: string): T | undefined {
  return cache.get(chave)?.v as T | undefined;
}
export const registroDe = <T>(chave: string) => cache.get(chave) as Registro<T> | undefined;
/** As chaves que começam com o prefixo (ex.: "pos:estudo:"). */
export function chavesCom(prefixo: string) {
  return [...cache.keys()].filter((k) => k.startsWith(prefixo));
}

/** Guarda com espera (o auto-save): a memória muda na hora; o banco, depois de `ATRASO` sem mudanças. */
export function guardar<T>(chave: string, valor: T, { avisarAqui = true }: { avisarAqui?: boolean } = {}) {
  if (!noCliente) return;
  const antes = cache.get(chave);
  cache.set(chave, { v: valor, rev: (antes?.rev ?? 0) + 1, aba: ABA, at: Date.now() });
  pendentes.add(chave);
  marcar(chave, "pending");
  if (avisarAqui) avisar(chave, false);
  agendar();
}
export function esquecer(chave: string) {
  if (!noCliente || !cache.has(chave)) return;
  cache.delete(chave);
  pendentes.delete(chave);
  estados.delete(chave);
  if (db) {
    try {
      db.transaction(LOJA, "readwrite").objectStore(LOJA).delete(PREFIXO + chave);
    } catch {}
  }
  canal?.postMessage({ tipo: "gravou", aba: ABA, chaves: [chave] });
}

function agendar(ms = ATRASO) {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    void descarregar();
  }, ms);
}

/** Grava já o que está pendente (sair da página, trocar de aba, Ctrl+S). */
export function descarregar(): Promise<void> {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
  gravando = gravando.then(gravarPendentes, gravarPendentes);
  return gravando;
}

async function gravarPendentes() {
  if (!pendentes.size || fase === "carregando") return;
  const lote = [...pendentes];
  pendentes.clear();
  if (!db) {
    lote.forEach((c) => marcar(c, "unprotected"));
    return;
  }
  lote.forEach((c) => marcar(c, "saving"));
  const novos = new Map<string, Blob>();
  try {
    const tx = db.transaction(LOJA, "readwrite");
    const loja = tx.objectStore(LOJA);
    const regs = lote.flatMap((c) => {
      const r = cache.get(c);
      return r ? [[c, { ...r, v: serializar(r.v, novos) }] as const] : [];
    });
    novos.forEach((b, id) => loja.put(b, PREFIXO + BLOB + id));
    regs.forEach(([c, r]) => loja.put(r, PREFIXO + c));
    await fim(tx);
    novos.forEach((_, id) => blobsNoBanco.add(id));
    const agora = Date.now();
    lote.forEach((c) => !pendentes.has(c) && marcar(c, offline() ? "queued" : "saved", agora));
    canal?.postMessage({ tipo: "gravou", aba: ABA, chaves: lote });
  } catch (e) {
    const cheio = (e as DOMException)?.name === "QuotaExceededError";
    lote.forEach((c) => marcar(c, cheio ? "permanent" : "unprotected"));
    if (cheio) avisarEspaco();
  }
}

let avisouEspaco = false;
function avisarEspaco() {
  if (avisouEspaco) return;
  avisouEspaco = true;
  void import("sonner").then(({ toast }) =>
    // proposta de texto: o zip só tinha o selo ("Não está salvando")
    toast("O espaço deste navegador acabou", { description: "Apague estudos ou PDFs que não usa mais. O que você mudou agora não foi guardado." }),
  );
}

export type Resultado<T> = { ok: true; rev: number; at: number } | { ok: false; conflito: Registro<T> } | { ok: false; erro: true };

/** Grava agora, conferindo a versão-base dentro da mesma transação (a `baseVersion` do zip): se a outra aba gravou
    por cima, não sobrescreve e devolve a versão dela. */
export async function gravarAgora<T>(chave: string, valor: T, { base }: { base: number }): Promise<Resultado<T>> {
  await iniciar();
  pendentes.delete(chave);
  const agora = Date.now();
  if (!db) {
    cache.set(chave, { v: valor, rev: base + 1, aba: ABA, at: agora });
    marcar(chave, "unprotected");
    return { ok: false, erro: true };
  }
  marcar(chave, "saving");
  const novos = new Map<string, Blob>();
  try {
    const tx = db.transaction(LOJA, "readwrite");
    const loja = tx.objectStore(LOJA);
    const atual = (await req(loja.get(PREFIXO + chave))) as Registro | undefined;
    if (atual && atual.rev !== base) {
      tx.abort();
      const remoto = await completarBlobs(atual);
      cache.set(chave, remoto);
      marcar(chave, "conflict");
      return { ok: false, conflito: remoto as Registro<T> };
    }
    const reg: Registro = { v: valor, rev: base + 1, aba: ABA, at: agora };
    const ser = serializar(valor, novos);
    novos.forEach((b, id) => loja.put(b, PREFIXO + BLOB + id));
    loja.put({ ...reg, v: ser }, PREFIXO + chave);
    await fim(tx);
    novos.forEach((_, id) => blobsNoBanco.add(id));
    cache.set(chave, reg);
    marcar(chave, offline() ? "queued" : "saved", agora);
    canal?.postMessage({ tipo: "gravou", aba: ABA, chaves: [chave] });
    return { ok: true, rev: reg.rev, at: agora };
  } catch (e) {
    const cheio = (e as DOMException)?.name === "QuotaExceededError";
    marcar(chave, cheio ? "permanent" : "unprotected");
    if (cheio) avisarEspaco();
    return { ok: false, erro: true };
  }
}
/** Marca a chave como em conflito, ou tira o conflito (volta a "salvo"). */
export function marcarConflito(chave: string, sim: boolean) {
  marcar(chave, sim ? "conflict" : "saved");
}
export function marcarPendente(chave: string) {
  marcar(chave, "pending");
}

async function completarBlobs(r: Registro): Promise<Registro> {
  const usados = new Set<string>();
  const v = desserializar(r.v, usados);
  const faltam = [...usados].filter((id) => !blobs.has(id));
  if (!faltam.length || !db) return { ...r, v };
  const loja = db.transaction(LOJA, "readonly").objectStore(LOJA);
  const lidos = await Promise.all(faltam.map((id) => req(loja.get(PREFIXO + BLOB + id))));
  lidos.forEach((b, i) => {
    if (b instanceof Blob) {
      blobs.set(faltam[i], b);
      idDoBlob.set(b, faltam[i]);
      blobsNoBanco.add(faltam[i]);
    }
  });
  return { ...r, v: desserializar(r.v) };
}

/* ---------- A outra aba ("outra sessão") ---------- */
let canal: BroadcastChannel | null = null;
function ouvirOutrasAbas() {
  if (canal || typeof BroadcastChannel === "undefined") return;
  canal = new BroadcastChannel(`charlie:${VERSAO}`);
  canal.onmessage = async (e: MessageEvent<{ tipo: string; aba: string; chaves?: string[] }>) => {
    const m = e.data;
    if (!m || m.aba === ABA) return;
    if (m.tipo === "limpou") return void window.location.reload();
    if (m.tipo !== "gravou" || !m.chaves || !db) return;
    try {
      const loja = db.transaction(LOJA, "readonly").objectStore(LOJA);
      const lidos = await Promise.all(m.chaves.map((c) => req(loja.get(PREFIXO + c)) as Promise<Registro | undefined>));
      for (let i = 0; i < m.chaves.length; i++) {
        const c = m.chaves[i];
        const r = lidos[i];
        if (!r) {
          if (cache.delete(c)) avisar(c, true);
          continue;
        }
        const atual = cache.get(c);
        if (atual && atual.rev >= r.rev && atual.aba === ABA && pendentes.has(c)) continue;
        cache.set(c, await completarBlobs(r));
        avisar(c, true);
      }
    } catch {}
  };
}

/* ---------- Conexão: sem rede, "Edição guardada neste dispositivo; aguardando conexão" ---------- */
let ouvindoConexao = false;
function ouvirConexao() {
  if (ouvindoConexao) return;
  ouvindoConexao = true;
  window.addEventListener("online", () => {
    const agora = Date.now();
    estados.forEach((e, c) => e.status === "queued" && marcar(c, "saved", agora));
  });
  window.addEventListener("offline", () => geral.forEach((f) => f()));
  /* Sair da página: grava o que falta; com algo por salvar, o navegador pergunta antes (o zip). */
  window.addEventListener("pagehide", () => void descarregar());
  document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && void descarregar());
  window.addEventListener("beforeunload", (e) => {
    if (!pendentes.size && ![...estados.values()].some((x) => x.status === "saving" || x.status === "conflict" || x.status === "unprotected")) return;
    void descarregar();
    e.preventDefault();
    e.returnValue = "";
  });
}

/* ---------- Restaurar exemplos ---------- */
/** Apaga tudo o que este navegador guardou do Charlie e recarrega (as outras abas também). */
export async function apagarTudo() {
  if (timer) clearTimeout(timer);
  pendentes.clear();
  try {
    if (db) {
      const tx = db.transaction(LOJA, "readwrite");
      tx.objectStore(LOJA).clear();
      await fim(tx);
    }
  } catch {}
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith(PREFIXO)) localStorage.removeItem(k);
  } catch {}
  canal?.postMessage({ tipo: "limpou", aba: ABA });
  window.location.reload();
}

/** Quanto este site ocupa e quanto o navegador deixa usar (estimativa do navegador). */
export async function espaco(): Promise<{ usado: number; total: number } | null> {
  try {
    const e = await navigator.storage?.estimate?.();
    return e && e.quota ? { usado: e.usage ?? 0, total: e.quota } : null;
  } catch {
    return null;
  }
}

/* ---------- React ---------- */
const nada = () => () => {};
/** true depois que a carga do banco terminou (ou desistiu), e nunca durante a hidratação. */
export function useCarregado() {
  return React.useSyncExternalStore(
    noCliente ? assinarGeral : nada,
    () => fase !== "carregando",
    () => false,
  );
}

/** `useState` que sobrevive ao recarregar. `chave` null desliga (os estados de demonstração `?vazio=1`).
    `ajustar` roda na carga (com o salvo ou `undefined`), para mesclar o que veio de fora (ex.: estudos importados). */
export function useGuardado<T>(chave: string | null, inicial: T | (() => T), ajustar?: (salvo: T | undefined) => T | undefined): [T, Dispatch<SetStateAction<T>>] {
  const carregado = useCarregado();
  const [valor, setValor] = React.useState<T>(() => {
    if (chave && carregado) {
      const s = ler<T>(chave);
      const a = ajustar ? ajustar(s) : s;
      if (a !== undefined) return a;
    }
    return typeof inicial === "function" ? (inicial as () => T)() : inicial;
  });
  /** o valor que já está no armazenamento (não precisa gravar) */
  const sincronizado = React.useRef<T>(valor);
  const cru = React.useRef<unknown>(chave ? ler(chave) : undefined);
  const ajustarRef = React.useRef(ajustar);
  ajustarRef.current = ajustar;

  React.useEffect(() => {
    if (!chave) return;
    void iniciar();
    let carregou = false;
    /* `forcar`: a carga (roda o `ajustar` mesmo sem nada salvo); senão, só se o salvo mudou (a outra aba). */
    const aplicar = (forcar: boolean) => {
      if (fase === "carregando") return;
      const s = ler<T>(chave);
      if (!forcar && s === cru.current) return;
      carregou = true;
      cru.current = s;
      const a = ajustarRef.current ? ajustarRef.current(s) : s;
      if (a === undefined) return;
      sincronizado.current = a;
      setValor(a);
    };
    aplicar(true);
    return assinar(chave, (remoto) => (remoto ? aplicar(!carregou) : void (cru.current = ler(chave))));
  }, [chave]);

  React.useEffect(() => {
    if (!chave || valor === sincronizado.current) return;
    sincronizado.current = valor;
    cru.current = valor;
    guardar(chave, valor, { avisarAqui: false });
  }, [chave, valor]);

  return [valor, setValor];
}

/** O status combinado de várias chaves (o pior ganha), com o relógio do "há 30 s". */
const PESO: Record<StatusSalvar, number> = { conflict: 7, permanent: 6, unprotected: 5, queued: 4, saving: 3, pending: 2, saved: 1 };
export function useStatus(chaves: string[]): Estado | null {
  const [, tic] = React.useState(0);
  React.useEffect(() => assinarGeral(() => tic((x) => x + 1)), []);
  React.useEffect(() => {
    const id = setInterval(() => tic((x) => x + 1), 15e3);
    return () => clearInterval(id);
  }, []);
  let melhor: Estado | null = null;
  for (const c of chaves) {
    const e = estados.get(c);
    if (e && (!melhor || PESO[e.status] > PESO[melhor.status])) melhor = e;
  }
  if (!melhor) {
    const at = Math.max(0, ...chaves.map((c) => cache.get(c)?.at ?? 0));
    if (at) return { status: "saved", at };
  }
  return melhor;
}

/* Os textos do zip (o `yp` e o `cc` do Charlie-*.js), literais. */
function ha(at: number | null, agora: number) {
  if (!at) return null;
  const s = Math.max(0, Math.floor((agora - at) / 1e3));
  if (s < 5) return "agora";
  if (s < 60) return `há ${s} s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `há ${m} min`;
  const h = Math.floor(m / 60);
  return h < 24 ? `há ${h} h` : `há ${Math.floor(h / 24)} d`;
}
const comUltimo = (t: string, at: number | null, agora: number) => {
  const x = ha(at, agora);
  return x ? `${t} · Último autosave ${x}` : t;
};
export type Tom = "success" | "warning" | "danger" | "pending" | "neutral";
export function textoDoStatus(e: Estado | null, agora = Date.now()): { tom: Tom; texto: string } {
  if (!e) return semArmazenamento() ? { tom: "danger", texto: "Edição sem proteção — não feche esta página" } : { tom: "neutral", texto: "Autosave pronto" };
  switch (e.status) {
    case "permanent":
      return { tom: "danger", texto: comUltimo("Não está salvando", e.at, agora) };
    case "pending":
      return { tom: "pending", texto: comUltimo("Alterações ainda não salvas", e.at, agora) };
    case "saving":
      return { tom: "pending", texto: comUltimo("Salvando automaticamente…", e.at, agora) };
    case "queued":
      return { tom: "warning", texto: comUltimo("Edição guardada neste dispositivo; aguardando conexão", e.at, agora) };
    case "unprotected":
      return { tom: "danger", texto: comUltimo("Edição sem proteção — não feche esta página", e.at, agora) };
    case "conflict":
      return { tom: "warning", texto: comUltimo("Conflito entre sessões — escolha uma versão", e.at, agora) };
    case "saved": {
      const x = ha(e.at, agora);
      return { tom: "success", texto: x ? `Salvo automaticamente ${x}` : "Salvo automaticamente" };
    }
  }
}

if (noCliente) void iniciar();
