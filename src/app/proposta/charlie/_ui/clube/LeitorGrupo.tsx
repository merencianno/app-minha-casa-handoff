"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Check, ChevronLeft, ChevronRight, Highlighter, Palette, Radio, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { EU, novoId, PDF_ENSAIOS, type Clube, type Destaque, type Material, type Painel } from "../../_dados/clube";
import { btn, RotuloExemplo } from "../ui";
import { useClube } from "./Clube";
import { Avatar, campo, corDe, CORES_PESSOA } from "./pecas";

/* O PDF de teste do zip lido no Charlie, uma página por vez (abre onde você parou e guarda a página), com os
   destaques do grupo. Da página (nem o zip tinha): "Cores diferentes, pessoas diferentes. Escolha as cores das suas
   anotações, faça destaques que ficam com o seu nome, comente em trechos e deixe a sua marca." Cada pessoa tem a sua
   cor no clube; o destaque fica no texto, na cor de quem marcou, e o nome (com a nota) fica na margem. Selecionar um
   trecho abre "Destacar" e "Destacar com nota". */

/** Acha o material no painel (nos seus clubes ou nos públicos). */
export function materialNoPainel(p: Painel, clubeId: string, materialId: string) {
  const c = p.clubes.find((x) => x.id === clubeId) ?? p.comunidade.find((x) => x.id === clubeId);
  return c?.salas.flatMap((s) => s.materiais).find((m) => m.id === materialId);
}

/** Guarda onde você parou no material ("atualize o status para que todo mundo saiba onde você está", da página). */
export function useGuardarProgresso(clubeId: string, materialId: string) {
  const { mudar } = useClube();
  return (valor: number, modo: "avancar" | "definir" = "avancar") =>
    mudar((p) => {
      const m = materialNoPainel(p, clubeId, materialId);
      if (!m?.progresso) return;
      m.progresso[EU] = modo === "avancar" ? Math.max(m.progresso[EU] ?? 0, valor) : valor;
    });
}

type Selecao = { paragrafo: number; ini: number; fim: number };

/* ---------- Ao vivo (da página: "Crie salas de estudo ao-vivo, escolham obras e leiam em grupo"). SIMULADO. ----------
   Entrar "ao vivo" mostra quem está lendo agora e onde (página e parágrafo); quem já estava lendo aparece na hora e os
   outros chegam aos poucos. Cada um segue no seu ritmo; clicar numa pessoa leva à página dela. Nada sai da aba. */
export type Presenca = { pessoa: string; pagina: number; paragrafo: number };

/** Na chamada do clube (Chamada.tsx): quem está na chamada e onde, a página conduzida por quem apresenta (null =
    cada um no seu ritmo) e os avisos de página virada e de destaque (para a gravação). */
export type LeituraNaChamada = {
  presentes: Presenca[];
  conduzir: number | null;
  aoVirar?: (pagina: number) => void;
  aoDestacar?: (d: Destaque) => void;
};
function usePresenca(c: Clube, m: Material, ativo: boolean) {
  const { painel } = useClube();
  const [lista, setLista] = useState<Presenca[]>([]);
  const nomes = useRef(painel.pessoas);
  nomes.current = painel.pessoas;
  useEffect(() => {
    if (!ativo) {
      setLista([]);
      return;
    }
    const ultima = PDF_ENSAIOS.paginas.length - 1;
    const pag = (id: string) => Math.min(ultima, Math.max(0, (m.progresso?.[id] ?? 1) - 1));
    const ja = c.aoVivo?.materialId === m.id ? c.aoVivo.pessoas : [];
    const chegam = c.membros.map((x) => x.id).filter((id) => id !== EU && !ja.includes(id)).slice(0, Math.max(0, 3 - ja.length));
    setLista(ja.map((id) => ({ pessoa: id, pagina: pag(id), paragrafo: 0 })));
    const timers = chegam.map((id, i) =>
      setTimeout(
        () => {
          setLista((l) => (l.some((x) => x.pessoa === id) ? l : [...l, { pessoa: id, pagina: pag(id), paragrafo: 0 }]));
          toast(`${nomes.current[id]?.nome.split(" ")[0]} entrou ao vivo`, { description: "Presença simulada." }); // proposta de texto
        },
        1800 + i * 2600,
      ),
    );
    const calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const passo = setInterval(
      () =>
        setLista((l) =>
          l.map((x) => {
            if (Math.random() < 0.45) return x;
            const n = PDF_ENSAIOS.paginas[x.pagina].paragrafos.length;
            if (x.paragrafo + 1 < n) return { ...x, paragrafo: x.paragrafo + 1 };
            return x.pagina < ultima && Math.random() < 0.5 ? { ...x, pagina: x.pagina + 1, paragrafo: 0 } : x;
          }),
        ),
      calmo ? 9000 : 4200,
    );
    return () => {
      timers.forEach(clearTimeout);
      clearInterval(passo);
    };
  }, [ativo, c.aoVivo, c.membros, m.id, m.progresso]);
  return lista;
}

export function LeitorGrupo({
  clube: c,
  material: m,
  membro,
  podeMarcar,
  aoVivoInicial = false,
  naChamada,
}: {
  clube: Clube;
  material: Material;
  membro: boolean;
  podeMarcar: boolean;
  aoVivoInicial?: boolean;
  naChamada?: LeituraNaChamada;
}) {
  const { painel, mudar } = useClube();
  const total = PDF_ENSAIOS.paginas.length;
  const [pagina, setPagina] = useState(() => Math.min(total - 1, Math.max(0, (m.progresso?.[EU] ?? 1) - 1)));
  const guardarProgresso = useGuardarProgresso(c.id, m.id);
  /** Anterior e Próxima guardam a página; ir à página de outra pessoa (ao vivo) não conta como leitura sua. */
  const irPara = (n: number, contar = true) => {
    setPagina(n);
    setSel(null);
    if (contar && podeMarcar && m.progresso) guardarProgresso(n + 1);
    naChamada?.aoVirar?.(n);
  };

  const [aoVivo, setAoVivo] = useState(aoVivoInicial && membro && c.estado !== "arquivado");
  const presentesAoVivo = usePresenca(c, m, aoVivo && !naChamada);
  const presentes = naChamada ? naChamada.presentes : presentesAoVivo;
  /* Na chamada, quem apresenta conduz a sua página. */
  const conduzir = naChamada?.conduzir ?? null;
  useEffect(() => {
    if (conduzir === null) return;
    setPagina(conduzir);
    setSel(null);
  }, [conduzir]);
  const jaAoVivo = c.aoVivo?.materialId === m.id ? c.aoVivo.pessoas : [];
  const [ocultos, setOcultos] = useState<string[]>([]);
  const [foco, setFoco] = useState<string | null>(null);
  const [trocandoCor, setTrocandoCor] = useState(false);
  const [sel, setSel] = useState<Selecao | null>(null);
  const [nota, setNota] = useState<string | null>(null);
  const notaRef = useRef<string | null>(null);
  notaRef.current = nota;
  const artigo = useRef<HTMLElement>(null);

  const destaques = (m.destaques ?? []).filter((d) => d.pagina === pagina);
  const visiveis = destaques.filter((d) => !ocultos.includes(d.pessoa));
  const pg = PDF_ENSAIOS.paginas[pagina];
  const minhaCor = corDe(c, EU);

  /* Seleção dentro de um parágrafo vira o trecho a destacar. */
  useEffect(() => {
    if (!podeMarcar) return;
    const aoSelecionar = () => {
      if (notaRef.current !== null) return; // escrevendo a nota: o trecho fica
      const s = window.getSelection();
      if (!s || s.isCollapsed || !s.rangeCount) return setSel(null);
      const r = s.getRangeAt(0);
      const par = (n: Node) => (n.nodeType === 1 ? (n as Element) : n.parentElement)?.closest<HTMLElement>("[data-par]");
      const a = par(r.startContainer);
      if (!a || a !== par(r.endContainer) || !artigo.current?.contains(a)) return setSel(null);
      const antes = document.createRange();
      antes.selectNodeContents(a);
      antes.setEnd(r.startContainer, r.startOffset);
      const bruto = r.toString();
      const ini = antes.toString().length + (bruto.length - bruto.trimStart().length);
      const fim = ini + bruto.trim().length;
      setSel(fim > ini ? { paragrafo: Number(a.dataset.par), ini, fim } : null);
    };
    document.addEventListener("selectionchange", aoSelecionar);
    return () => document.removeEventListener("selectionchange", aoSelecionar);
  }, [podeMarcar]);

  /* Esc solta o trecho. */
  useEffect(() => {
    if (!sel) return;
    const k = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      window.getSelection()?.removeAllRanges();
      setSel(null);
      setNota(null);
    };
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [sel]);

  const sobrepoe = !!sel && destaques.some((d) => d.paragrafo === sel.paragrafo && d.ini < sel.fim && sel.ini < d.fim);
  const limpar = () => {
    window.getSelection()?.removeAllRanges();
    setSel(null);
    setNota(null);
  };
  const destacar = (texto?: string) => {
    if (!sel || sobrepoe) return;
    const novo: Destaque = { id: novoId("h"), pessoa: EU, pagina, ...sel, nota: texto?.trim() || undefined };
    mudar((p) => {
      const mm = materialNoPainel(p, c.id, m.id);
      if (mm) mm.destaques = [...(mm.destaques ?? []), novo];
    });
    toast("Trecho destacado com o seu nome"); // proposta de texto
    naChamada?.aoDestacar?.(novo);
    limpar();
  };
  const remover = (id: string) =>
    mudar((p) => {
      const mm = materialNoPainel(p, c.id, m.id);
      if (mm) mm.destaques = (mm.destaques ?? []).filter((d) => d.id !== id);
    });
  const escolherCor = (k: string) => {
    mudar((p) => {
      const cl = p.clubes.find((x) => x.id === c.id);
      if (cl) cl.cores = { ...cl.cores, [EU]: k };
    });
    setTrocandoCor(false);
  };
  const corDeOutro = (k: string) => Object.entries(c.cores ?? {}).some(([id, v]) => id !== EU && v === k && c.membros.some((x) => x.id === id));

  return (
    <section aria-label="Leitura do material" className="flex flex-col gap-4">
      {/* Cores do clube: quem é quem, mostrar ou esconder os destaques de cada um, e a sua cor */}
      <div className="flex flex-col gap-2" data-cores>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="t-rotulo mr-1">Destaques de {/* proposta de texto */}</span>
          {c.membros.map((x) => {
            const cor = corDe(c, x.id);
            const ligado = !ocultos.includes(x.id);
            return (
              <button
                key={x.id}
                type="button"
                aria-pressed={ligado}
                onClick={() => setOcultos((o) => (ligado ? [...o, x.id] : o.filter((y) => y !== x.id)))}
                className={cn("alvo inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[12.5px] transition-[opacity,background-color]", ligado ? "text-foreground" : "text-muted-foreground opacity-55")}
                style={{ background: ligado ? cor.fundo : "transparent", boxShadow: `inset 0 0 0 1px ${ligado ? "transparent" : "var(--linha-sutil)"}` }}
              >
                <span className="size-2.5 rounded-full" style={{ background: cor.ponto }} aria-hidden />
                {painel.pessoas[x.id]?.nome.split(" ")[0]}
                {x.id === EU && " (você)"}
              </button>
            );
          })}
          {membro && podeMarcar && (
            <button type="button" aria-expanded={trocandoCor} onClick={() => setTrocandoCor((t) => !t)} className={cn(btn.fantasma, "h-8 px-2 text-[12.5px]")}>
              <Palette size={14} aria-hidden /> Sua cor {/* proposta de texto */}
            </button>
          )}
        </div>
        {trocandoCor && (
          <div role="radiogroup" aria-label="Sua cor" className="entra flex flex-wrap items-center gap-2 rounded-controle bg-card p-2.5 shadow-suave">
            {Object.entries(CORES_PESSOA).map(([k, cor]) => {
              const ocupada = corDeOutro(k);
              const minha = minhaCor === cor;
              return (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={minha}
                  aria-label={ocupada ? `${cor.nome} (já é de outra pessoa)` : cor.nome}
                  disabled={ocupada}
                  onClick={() => escolherCor(k)}
                  className="alvo inline-flex size-9 items-center justify-center rounded-full transition-transform hover:scale-110 disabled:opacity-25 disabled:hover:scale-100"
                  style={{ background: cor.ponto }}
                >
                  {minha && <Check size={16} className="text-white" aria-hidden />}
                </button>
              );
            })}
            <span className="t-legenda ml-1">Cores diferentes, pessoas diferentes.</span>
          </div>
        )}
      </div>

      {membro && c.estado !== "arquivado" && !naChamada && (
        <div
          className={cn(
            "flex flex-wrap items-center gap-x-3 gap-y-2 rounded-painel px-3.5 py-2.5",
            aoVivo ? "bg-[color-mix(in_srgb,#d4402f_8%,var(--card))] shadow-suave" : "bg-controle-sec",
          )}
          data-ao-vivo={aoVivo ? "sim" : "nao"}
        >
          {aoVivo ? (
            <>
              <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#c2402f]">
                <span className="pulso-gravando size-2 rounded-full bg-[#d4402f]" aria-hidden /> Ao vivo {/* proposta de texto */}
              </span>
              <span className="t-legenda num">{presentes.length + 1} lendo agora {/* proposta de texto */}</span>
              <ul className="flex flex-wrap items-center gap-1" aria-label="Quem está lendo ao vivo">
                {presentes.map((x) => (
                  <li key={x.pessoa}>
                    <button
                      type="button"
                      onClick={() => irPara(x.pagina, false)}
                      title={`Ir para a página de ${painel.pessoas[x.pessoa]?.nome}`}
                      className="entra alvo inline-flex h-8 items-center gap-1.5 rounded-full bg-card py-0.5 pr-2.5 pl-0.5 text-[12px] text-foreground shadow-suave hover:bg-item-hover"
                    >
                      <Avatar pessoa={painel.pessoas[x.pessoa]} tamanho={26} cor={corDe(c, x.pessoa)} />
                      {painel.pessoas[x.pessoa]?.nome.split(" ")[0]} <span className="num text-muted-foreground">p. {x.pagina + 1}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <span className="t-legenda ml-auto">Presença simulada {/* proposta de texto */}</span>
              <button type="button" onClick={() => setAoVivo(false)} className={cn(btn.fantasma, "h-9 px-2.5 text-[12.5px]")}>
                Sair do ao vivo {/* proposta de texto */}
              </button>
            </>
          ) : (
            <>
              {jaAoVivo.length > 0 ? (
                <span className="inline-flex min-w-0 flex-1 items-center gap-2 text-[13px] text-ink-body">
                  <span className="pulso-gravando size-2 shrink-0 rounded-full bg-[#d4402f]" aria-hidden />
                  {jaAoVivo.map((id) => painel.pessoas[id]?.nome.split(" ")[0]).join(" e ")} {jaAoVivo.length > 1 ? "estão" : "está"} lendo ao vivo {/* proposta de texto */}
                </span>
              ) : (
                <span className="t-legenda min-w-0 flex-1">Leia junto com o clube, cada um no seu ritmo. {/* proposta de texto */}</span>
              )}
              <button type="button" onClick={() => setAoVivo(true)} className={cn(btn.secundario, "h-9 px-3 text-[13px]")}>
                <Radio size={15} aria-hidden /> Ler ao vivo {/* proposta de texto */}
              </button>
            </>
          )}
        </div>
      )}

      <article ref={artigo} className="leitura-charlie flex min-h-[26rem] flex-col gap-4 rounded-painel bg-card px-5 py-6 shadow-suave sm:px-10 sm:py-10">
        {pagina === 0 && (
          <header className="mb-2 flex flex-col gap-1 border-b border-linha-sutil pb-5">
            <p className="font-display text-[1.75rem] leading-tight text-foreground">{PDF_ENSAIOS.titulo}</p>
            <p className="text-[14px] text-muted-foreground italic">{PDF_ENSAIOS.subtitulo}</p>
          </header>
        )}
        <h2 className="font-display text-[1.25rem] text-foreground">{pg.titulo}</h2>
        {pg.paragrafos.map((t, i) => {
          const doPar = visiveis.filter((d) => d.paragrafo === i).sort((a, b) => a.ini - b.ini);
          const aqui = presentes.filter((x) => x.pagina === pagina && x.paragrafo === i);
          return (
            <div key={`${pagina}-${i}`} className="grid gap-x-8 gap-y-2 xl:grid-cols-[minmax(0,38rem)_minmax(0,1fr)]">
              <p data-par={i} className="max-w-[38rem] text-[17px] leading-[1.7] text-foreground">
                {pedacos(t, doPar).map((x, j) =>
                  typeof x === "string" ? (
                    <Fragment key={j}>{x}</Fragment>
                  ) : (
                    <mark
                      key={x.d.id}
                      data-destaque={x.d.id}
                      onMouseEnter={() => setFoco(x.d.id)}
                      onMouseLeave={() => setFoco(null)}
                      className="rounded-[3px] text-inherit transition-[background-color]"
                      style={{
                        background: `color-mix(in srgb, ${corDe(c, x.d.pessoa).ponto} ${foco === x.d.id ? 34 : 20}%, transparent)`,
                        boxShadow: `inset 0 -2px 0 ${corDe(c, x.d.pessoa).ponto}`,
                      }}
                    >
                      {x.texto}
                    </mark>
                  ),
                )}
              </p>
              {(doPar.length > 0 || aqui.length > 0) && (
                <ul className="flex flex-col gap-1.5 xl:pt-1" aria-label="Na margem deste parágrafo">
                  {aqui.length > 0 && (
                    <li className="entra flex items-center gap-1.5 font-sans text-[12px] text-ink-body" data-lendo-aqui>
                      <span className="flex">
                        {aqui.map((x) => (
                          <Avatar key={x.pessoa} pessoa={painel.pessoas[x.pessoa]} tamanho={22} cor={corDe(c, x.pessoa)} className="-ml-1 ring-2 ring-card first:ml-0" />
                        ))}
                      </span>
                      lendo aqui {/* proposta de texto */}
                    </li>
                  )}
                  {doPar.map((d) => {
                    const cor = corDe(c, d.pessoa);
                    const meu = d.pessoa === EU;
                    return (
                      <li
                        key={d.id}
                        onMouseEnter={() => setFoco(d.id)}
                        onMouseLeave={() => setFoco(null)}
                        className={cn("flex items-start gap-2 rounded-[8px] border-l-2 py-1 pr-1 pl-2 font-sans text-[12.5px] leading-snug transition-colors", foco === d.id && "bg-item-hover")}
                        style={{ borderColor: cor.ponto }}
                        data-nota-destaque={d.id}
                      >
                        <span className="min-w-0 flex-1">
                          <b className="font-semibold" style={{ color: cor.tinta }}>
                            {meu ? "Você" : painel.pessoas[d.pessoa]?.nome.split(" ")[0]}
                          </b>
                          {d.nota && <span className="text-ink-body"> · {d.nota}</span>}
                        </span>
                        {meu && podeMarcar && (
                          <button type="button" onClick={() => remover(d.id)} aria-label="Remover o seu destaque" className="alvo -my-0.5 rounded-full p-0.5 text-muted-foreground hover:text-foreground">
                            <X size={13} />
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </article>

      <nav aria-label="Páginas" className="flex items-center justify-between gap-3">
        <button type="button" onClick={() => irPara(Math.max(0, pagina - 1))} disabled={pagina === 0} className={cn(btn.secundario, "h-11")}>
          <ChevronLeft size={16} aria-hidden /> Anterior {/* proposta de texto */}
        </button>
        <span className="t-legenda num" aria-live="polite">
          Página {pagina + 1} de {total} {/* proposta de texto */}
        </span>
        <button type="button" onClick={() => irPara(Math.min(total - 1, pagina + 1))} disabled={pagina === total - 1} className={cn(btn.secundario, "h-11")}>
          Próxima <ChevronRight size={16} aria-hidden /> {/* proposta de texto */}
        </button>
      </nav>
      <RotuloExemplo>
        Texto do PDF de teste do zip, lido no Charlie. O arquivo original abre em “Abrir material”. Destaques de exemplo; selecione um trecho para destacar. {/* proposta de texto */}
      </RotuloExemplo>

      {/* Barra do trecho selecionado */}
      {sel && podeMarcar && (
        <div
          className={cn(
            "fixed inset-x-0 z-40 flex justify-center px-4",
            naChamada ? "bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-[70] sm:bottom-24" : "bottom-[calc(6.5rem+env(safe-area-inset-bottom))] lg:bottom-8",
          )}
          data-barra-destaque
        >
          <div className="vidro-casa-espesso entra flex w-full max-w-md flex-col gap-2 rounded-painel-lg p-2.5">
            {nota === null ? (
              <div className="flex items-center gap-1.5">
                <span className="ml-1 size-3 shrink-0 rounded-full" style={{ background: minhaCor.ponto }} aria-hidden />
                {sobrepoe ? (
                  <span className="t-legenda flex-1 px-1">Esse trecho já tem um destaque. {/* proposta de texto */}</span>
                ) : (
                  <>
                    <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => destacar()} className={cn(btn.primario, "h-10 flex-1 px-3 text-[13px]")}>
                      <Highlighter size={15} aria-hidden /> Destacar {/* proposta de texto */}
                    </button>
                    <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => setNota("")} className={cn(btn.secundario, "h-10 flex-1 px-3 text-[13px]")}>
                      Destacar com nota {/* proposta de texto */}
                    </button>
                  </>
                )}
                <button type="button" onClick={limpar} aria-label="Cancelar" className={btn.iconeSm}>
                  <X size={15} />
                </button>
              </div>
            ) : (
              <form
                className="flex items-center gap-1.5"
                onSubmit={(e) => {
                  e.preventDefault();
                  destacar(nota);
                }}
              >
                <input
                  autoFocus
                  value={nota}
                  maxLength={140}
                  onChange={(e) => setNota(e.target.value)}
                  onKeyDown={(e) => e.key === "Escape" && limpar()}
                  placeholder="Curto e direto…"
                  aria-label="Nota do destaque"
                  className={cn(campo, "h-10 flex-1")}
                />
                <button type="submit" className={cn(btn.primario, "h-10 px-3 text-[13px]")}>
                  OK
                </button>
                <button type="button" onClick={limpar} aria-label="Cancelar" className={btn.iconeSm}>
                  <X size={15} />
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

/** O parágrafo em pedaços: texto solto e trechos destacados (sem sobreposição). */
function pedacos(texto: string, ds: Destaque[]): (string | { d: Destaque; texto: string })[] {
  const out: (string | { d: Destaque; texto: string })[] = [];
  let pos = 0;
  for (const d of ds) {
    if (d.ini < pos) continue;
    if (d.ini > pos) out.push(texto.slice(pos, d.ini));
    out.push({ d, texto: texto.slice(d.ini, d.fim) });
    pos = d.fim;
  }
  if (pos < texto.length) out.push(texto.slice(pos));
  return out;
}
