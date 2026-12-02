"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Bold, GripVertical, Italic, Link2, List, ListOrdered, Lock, LockOpen, Pencil, Plus, Trash2, Underline } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Cor } from "../../_dados/biblioteca";
import type { ComentarioVideo } from "../../_dados/videos";
import { htmlVideoCheio, imagemDoColar, lerImagem, lerVideo, tocarVideo } from "../editor/blocos";
import { CORES_NOTA, IconeTraco, limparHtml, urlValida } from "../editor/notas";
import { btn, COR_NOTA, relogio } from "../ui";

/* Comentários sob o vídeo (lote G, item 6), fiéis ao zip do Ícaro (o "ed" do Charlie-*.js, textos literais):
   - o comentário tem título curto (opcional, até 60), cor (a lombada) e um corpo rico: H1–H3, C1–C3, negrito,
     itálico, sublinhado, listas e link, como no zip; imagem e vídeo vêm da página ("referências, fotografias,
     links") e do editor (o mesmo bloco de vídeo e a mesma leitura de imagem);
   - colar uma anotação (botão "Copiar anotação" em "Suas anotações", ou um texto "[4:30] …") traz o carimbo
     com o minuto, que continua clicável e leva o vídeo ao ponto;
   - o cadeado: fechado, os comentários seguem o minuto do primeiro carimbo de cada um (sem carimbo vão para o fim);
     solto, arrasta-se pelo punho (ou setas ↑ ↓) para montar a sua ordem; voltar ao cadeado pede confirmação.
   Tudo em memória (mock); só a posição do cadeado fica no navegador, como no zip ("charlie.videoComOrdem"). */

const LIMITE = 20_000;
const escapar = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** O carimbo colado no comentário (o "vidmark" do zip): leva o tom da anotação de origem. */
export function htmlCarimbo(t: number, cor?: Cor) {
  const seg = Math.max(0, Math.floor(t));
  return `<span class="vidmark" data-t="${seg}"${cor ? ` data-cor="${cor}"` : ""} role="button" tabindex="0" contenteditable="false">${relogio(seg)}</span>&nbsp;`;
}

/** Minuto do comentário: o menor carimbo do corpo; sem carimbo, fim da fila (o "D" do zip). */
const minutoDe = (c: ComentarioVideo) => {
  const ts = [...c.html.matchAll(/data-t="(\d+)"/g)].map((m) => Number(m[1]));
  return ts.length ? Math.min(...ts) : Infinity;
};
export const naOrdemDoVideo = (l: ComentarioVideo[]) =>
  [...l].sort((a, b) => {
    const x = minutoDe(a);
    const y = minutoDe(b);
    return x === y ? 0 : x - y;
  });

/** "4:30", "1:02:03" → segundos (o "sr" do zip). */
function segundos(s: string) {
  const m = s.trim().match(/^(?:(\d+):)?(\d{1,2}):(\d{1,2})$/);
  return m ? Number(m[1] || 0) * 3600 + Number(m[2]) * 60 + Number(m[3]) : null;
}
const COR_DO_TOM: Record<string, Cor> = { t2: "verde", t3: "azul", t4: "amarelo", t5: "rosa", t6: "roxo", t7: "laranja" };

type Edicao = { id: string | null; titulo: string; cor: Cor };

/** Tira as linhas vazias do começo e do fim do corpo. */
function aparar(html: string) {
  const d = document.createElement("div");
  d.innerHTML = html;
  const vazio = (n: ChildNode | null) =>
    !!n && ((n.nodeType === 3 && !n.textContent?.trim()) || (n instanceof HTMLElement && /^(P|DIV|BR)$/.test(n.tagName) && !n.textContent?.trim() && !n.querySelector("img, .ed-media")));
  while (vazio(d.firstChild)) d.firstChild!.remove();
  while (vazio(d.lastChild)) d.lastChild!.remove();
  return d.innerHTML.trim();
}

export function ComentariosVideo({
  comentarios,
  setComentarios,
  irPara,
}: {
  comentarios: ComentarioVideo[];
  setComentarios: (f: (l: ComentarioVideo[]) => ComentarioVideo[]) => void;
  irPara: (seg: number) => void;
}) {
  const [ordemDoVideo, setOrdemDoVideo] = useState(true);
  const [confirmar, setConfirmar] = useState(false);
  const [ed, setEd] = useState<Edicao | null>(null);
  const [aviso, setAviso] = useState("");
  const [arrastando, setArrastando] = useState<string | null>(null);
  const cartoes = useRef(new Map<string, HTMLLIElement>());

  /* O cadeado fica no navegador, como no zip. */
  useEffect(() => {
    try {
      if (localStorage.getItem("charlie.videoComOrdem") === "solto") setOrdemDoVideo(false);
    } catch {}
  }, []);
  const guardarCadeado = (fechado: boolean) => {
    setOrdemDoVideo(fechado);
    try {
      localStorage.setItem("charlie.videoComOrdem", fechado ? "tempo" : "solto");
    } catch {}
  };

  const visiveis = ordemDoVideo ? naOrdemDoVideo(comentarios) : comentarios;
  const foraDeOrdem = () => naOrdemDoVideo(comentarios).some((c, i) => comentarios[i].id !== c.id);
  const alternarCadeado = () => {
    if (!ordemDoVideo) {
      if (comentarios.length > 1 && foraDeOrdem()) return setConfirmar(true);
      return guardarCadeado(true);
    }
    /* soltar: a sua ordem começa da ordem do vídeo */
    setComentarios((l) => naOrdemDoVideo(l));
    guardarCadeado(false);
  };
  const reordenarPeloMinuto = () => {
    setComentarios((l) => naOrdemDoVideo(l));
    guardarCadeado(true);
    setConfirmar(false);
  };

  const abrir = (c: ComentarioVideo | null) => {
    setAviso("");
    setEd(c ? { id: c.id, titulo: c.titulo, cor: c.cor } : { id: null, titulo: "", cor: comentarios.at(-1)?.cor ?? "azul" });
  };
  const apagar = (id: string) => setComentarios((l) => l.filter((c) => c.id !== id));

  /* Mover um passo (setas no punho) */
  const passo = (id: string, d: number) => {
    if (ordemDoVideo) return;
    setComentarios((l) => {
      const i = l.findIndex((c) => c.id === id);
      const j = i + d;
      if (i < 0 || j < 0 || j >= l.length) return l;
      const n = [...l];
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });
  };
  /* Arrastar pelo punho: a posição sai do ponteiro contra o meio de cada outro cartão. */
  const arrastar = (e: React.PointerEvent<HTMLButtonElement>, id: string) => {
    if (ordemDoVideo || comentarios.length < 2 || e.button !== 0) return;
    e.preventDefault();
    const punho = e.currentTarget;
    punho.setPointerCapture(e.pointerId);
    setArrastando(id);
    document.body.style.userSelect = "none";
    const mover = (m: PointerEvent) => {
      if (m.clientY > innerHeight - 56) scrollBy(0, 14);
      else if (m.clientY < 72) scrollBy(0, -14);
      setComentarios((l) => {
        const i = l.findIndex((c) => c.id === id);
        if (i < 0) return l;
        const outros = l.filter((c) => c.id !== id);
        let j = 0;
        for (const c of outros) {
          const r = cartoes.current.get(c.id)?.getBoundingClientRect();
          if (r && m.clientY > r.top + r.height / 2) j++;
        }
        if (j === i) return l;
        outros.splice(j, 0, l[i]);
        return outros;
      });
    };
    const soltar = () => {
      punho.removeEventListener("pointermove", mover);
      punho.removeEventListener("pointerup", soltar);
      punho.removeEventListener("pointercancel", soltar);
      document.body.style.userSelect = "";
      setArrastando(null);
    };
    punho.addEventListener("pointermove", mover);
    punho.addEventListener("pointerup", soltar);
    punho.addEventListener("pointercancel", soltar);
  };

  /* Carimbo clicado (no corpo salvo): o vídeo vai ao ponto, com o pulso do zip. Vídeo do comentário toca ali mesmo. */
  const cliqueNoCorpo = (e: React.MouseEvent | React.KeyboardEvent) => {
    const alvo = e.target as HTMLElement;
    const m = alvo.closest<HTMLElement>("[data-t]");
    if (m) {
      e.preventDefault();
      const t = Number(m.dataset.t);
      if (!Number.isFinite(t)) return;
      irPara(t);
      m.classList.remove("vidfoi");
      void m.offsetWidth;
      m.classList.add("vidfoi");
      return;
    }
    const midia = alvo.closest<HTMLElement>('.ed-media[data-kind="video"]');
    if (midia) return tocarVideo(midia);
    const a = alvo.closest<HTMLAnchorElement>("a[href]");
    if (a && "button" in e) {
      e.preventDefault();
      window.open(a.href, "_blank", "noopener");
    }
  };

  return (
    <section aria-labelledby="h-comentarios" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="h-comentarios" className="t-subtitulo mr-auto">
          Comentários <span className="num font-sans text-[14px] font-normal text-muted-foreground">{comentarios.length || ""}</span>
        </h2>
        <button
          type="button"
          onClick={alternarCadeado}
          aria-pressed={ordemDoVideo}
          title={
            ordemDoVideo
              ? "Cadeado fechado: os comentários seguem a ordem do vídeo. Clique para soltar."
              : "Cadeado solto: você arrasta para reordenar. Clique para voltar à ordem do vídeo."
          }
          aria-label={ordemDoVideo ? "Cadeado fechado — ordem do vídeo" : "Cadeado solto — ordem livre"}
          className={cn(btn.secundario, "h-9 px-3 text-[13px]")}
        >
          {ordemDoVideo ? <Lock size={14} aria-hidden /> : <LockOpen size={14} aria-hidden />}
          {ordemDoVideo ? "Ordem do vídeo" : "Ordem livre"}
        </button>
        {!ed && (
          <button type="button" onClick={() => abrir(null)} className={cn(btn.secundario, "h-9 px-3 text-[13px] text-destaque")}>
            <Plus size={14} aria-hidden /> Novo comentário
          </button>
        )}
      </div>

      {confirmar && (
        <div role="alertdialog" aria-label="Confirmar reordenação" className="entra flex flex-col gap-2 rounded-painel bg-[rgb(250_204_21/0.1)] px-4 py-3.5 shadow-[inset_0_0_0_1px_rgb(250_204_21/0.45)]">
          <strong className="text-[14px] font-semibold text-foreground">Voltar à ordem do vídeo?</strong>
          <p className="text-[13px] leading-relaxed text-ink-body">
            Os {comentarios.length} comentários serão reorganizados pelo minuto a que se referem. A ordem que você montou à mão se perde, e não dá para desfazer. Comentários sem minuto vão para o fim.
          </p>
          <div className="mt-1 flex flex-wrap justify-end gap-2">
            <button type="button" className={cn(btn.secundario, btn.sm, "text-destaque")} onClick={() => setConfirmar(false)}>
              Manter minha ordem
            </button>
            <button type="button" className={cn(btn.fantasma, btn.sm, "text-[#92610a] dark:text-[#e8c36a]")} onClick={reordenarPeloMinuto}>
              Reordenar pelo minuto
            </button>
          </div>
        </div>
      )}

      {ed && (
        <EditorComentario
          key={ed.id ?? "novo"}
          ed={ed}
          setEd={setEd}
          html={ed.id ? comentarios.find((c) => c.id === ed.id)?.html ?? "" : ""}
          aviso={aviso}
          setAviso={setAviso}
          aoClicarCarimbo={irPara}
          aoSalvar={(c) => {
            setComentarios((l) => (ed.id ? l.map((x) => (x.id === ed.id ? { ...x, ...c } : x)) : [...l, { id: `vc-${Date.now().toString(36)}`, ...c }]));
            setEd(null);
          }}
        />
      )}

      {comentarios.length === 0 && !ed ? (
        <p className="t-legenda rounded-painel border border-dashed border-linha-sutil px-5 py-6 text-center text-[13.5px] leading-relaxed text-balance">
          Nenhum comentário ainda. Aqui o estudo vira texto: escreva livremente e cole as anotações que você fez ao longo do vídeo — o minuto vem junto e continua clicável.
        </p>
      ) : (
        <ol className="flex flex-col gap-3" data-lista="comentarios">
          {visiveis.map((c) => {
            const p = COR_NOTA[c.cor].ponto;
            const nome = c.titulo || "sem título";
            return (
              <li
                key={c.id}
                ref={(el) => void (el ? cartoes.current.set(c.id, el) : cartoes.current.delete(c.id))}
                data-eid={c.id}
                className={cn(
                  /* cartão limpo, como os das listas da Apple: sem barra colorida; a cor é um ponto junto do título */
                  "group/com relative flex flex-col gap-2 rounded-painel-lg bg-card py-4 pr-3 pl-4 shadow-[0_0_0_1px_var(--linha-sutil)] transition-[box-shadow,transform] duration-200",
                  arrastando === c.id && "z-10 scale-[1.01] shadow-flutua",
                  ed?.id === c.id && "hidden",
                )}
              >
                <div className="flex items-center gap-1.5">
                  {comentarios.length > 1 && (
                    <button
                      type="button"
                      data-arm={ordemDoVideo ? "0" : "1"}
                      tabIndex={ordemDoVideo ? -1 : 0}
                      aria-disabled={ordemDoVideo || undefined}
                      title="Arraste para reordenar — ou usa as setas ↑ ↓"
                      aria-label={`Reordenar o comentário ${nome}`}
                      onPointerDown={(e) => arrastar(e, c.id)}
                      onKeyDown={(e) => {
                        if (e.key === "ArrowUp") (e.preventDefault(), passo(c.id, -1));
                        if (e.key === "ArrowDown") (e.preventDefault(), passo(c.id, 1));
                      }}
                      className={cn(
                        "-ml-1.5 inline-flex size-7 shrink-0 touch-none items-center justify-center rounded-controle text-muted-foreground",
                        ordemDoVideo ? "cursor-default opacity-30" : "cursor-grab hover:bg-item-hover hover:text-foreground active:cursor-grabbing",
                      )}
                    >
                      <GripVertical size={14} aria-hidden />
                    </button>
                  )}
                  {c.titulo && <span className="size-2 shrink-0 rounded-full" style={{ background: p }} title={COR_NOTA[c.cor].nome} aria-hidden />}
                  {c.titulo && <h3 className="font-[family-name:var(--sf)] text-[15.5px] leading-snug font-semibold tracking-[-0.01em] text-foreground">{c.titulo}</h3>}
                  <span className="ml-auto flex gap-0.5 opacity-0 transition-opacity group-focus-within/com:opacity-100 group-hover/com:opacity-100 [@media(hover:none)]:opacity-100">
                    <button type="button" className={btn.iconeSm} title="Editar comentário" aria-label={`Editar o comentário ${nome}`} onClick={() => abrir(c)}>
                      <Pencil size={14} aria-hidden />
                    </button>
                    <button
                      type="button"
                      className={cn(btn.iconeSm, "hover:bg-[rgb(220_38_38/0.12)] hover:text-[#d95757]")}
                      title="Apagar comentário"
                      aria-label={`Apagar o comentário ${nome}`}
                      onClick={() => apagar(c.id)}
                    >
                      <Trash2 size={14} aria-hidden />
                    </button>
                  </span>
                </div>
                <div className="vid-com text-[14.5px] leading-[1.65] text-ink-body" onClick={cliqueNoCorpo} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && cliqueNoCorpo(e)} dangerouslySetInnerHTML={{ __html: c.html }} />
              </li>
            );
          })}
        </ol>
      )}

      {comentarios.length > 1 && (
        <p className="t-legenda text-[12.5px]">
          {ordemDoVideo ? "Os comentários seguem o minuto do vídeo. Solte o cadeado para montar a sua ordem." : "Arraste um comentário pelo punho, à esquerda do título, para mudar a ordem."}
        </p>
      )}
    </section>
  );
}

/* ---------- Escrever e editar ---------- */

const BTN = "sm:size-7";
const ICONE_IMAGEM = ["M4 5h16v14H4Z", "M4 15l4.5-4.5 4 4 2.5-2.5L20 17", "M15 9h.01"];
const ICONE_VIDEO = ["M4 6h11v12H4Z", "M15 10l5-3v10l-5-3"];

function EditorComentario({
  ed,
  setEd,
  html,
  aviso,
  setAviso,
  aoClicarCarimbo,
  aoSalvar,
}: {
  ed: Edicao;
  setEd: (f: (e: Edicao | null) => Edicao | null) => void;
  html: string;
  aviso: string;
  setAviso: (s: string) => void;
  aoClicarCarimbo: (seg: number) => void;
  aoSalvar: (c: { titulo: string; cor: Cor; html: string }) => void;
}) {
  const corpo = useRef<HTMLDivElement>(null);
  const caixa = useRef<HTMLDivElement>(null);
  const faixa = useRef<Range | null>(null);
  const arquivo = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState<{ tipo: "link" | "imagem" | "video"; valor: string } | null>(null);
  const [vazio, setVazio] = useState(!html);

  useEffect(() => {
    if (corpo.current) corpo.current.innerHTML = html || "<p><br></p>";
    try {
      document.execCommand("defaultParagraphSeparator", false, "p");
    } catch {}
    caixa.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fechar = () => setEd(() => null);
  const foco = () => corpo.current?.focus();
  const cmd = (c: string, v?: string) => {
    foco();
    document.execCommand(c, false, v);
    setVazio(!corpo.current?.textContent?.trim() && !corpo.current?.querySelector("img, .ed-media"));
  };
  const bloco = (tag: string, classe: string) => {
    cmd("formatBlock", tag);
    let el: Node | null | undefined = document.getSelection()?.anchorNode;
    while (el && el !== corpo.current && !(el instanceof HTMLElement && /^(P|H1|H2|H3|DIV|LI)$/.test(el.tagName))) el = el.parentNode;
    if (el instanceof HTMLElement && el !== corpo.current) el.className = classe;
  };
  const guardarFaixa = () => {
    const s = document.getSelection();
    faixa.current = s?.rangeCount && corpo.current?.contains(s.anchorNode) ? s.getRangeAt(0).cloneRange() : null;
  };
  const voltarFaixa = () => {
    foco();
    const s = document.getSelection();
    if (s && faixa.current) {
      s.removeAllRanges();
      s.addRange(faixa.current);
    }
  };
  const inserirHtml = (h: string) => {
    voltarFaixa();
    document.execCommand("insertHTML", false, h);
    faixa.current = null;
    setVazio(false);
  };
  const aplicarUrl = () => {
    if (!url) return;
    if (url.tipo === "video") {
      const v = lerVideo(url.valor);
      if (!v) return void toast("URL não reconhecida — cole um link do YouTube ou Vimeo");
      inserirHtml(htmlVideoCheio(v));
    } else {
      const u = urlValida(url.valor);
      if (!u) return void toast("URL inválida");
      if (url.tipo === "imagem") inserirHtml(`<p><img src="${escapar(u)}" alt=""></p><p><br></p>`);
      else {
        voltarFaixa();
        const s = document.getSelection();
        if (s && !s.isCollapsed) document.execCommand("createLink", false, u);
        else document.execCommand("insertHTML", false, `<a href="${escapar(u)}" target="_blank" rel="noreferrer">${escapar(u)}</a>&nbsp;`);
        setVazio(false);
      }
    }
    setUrl(null);
  };
  const imagemDoArquivo = async (f: File | null | undefined) => {
    if (!f || !f.type.startsWith("image/")) return;
    const dado = await lerImagem(f);
    if (dado) inserirHtml(`<p><img src="${dado}" alt=""></p><p><br></p>`);
    setUrl(null);
  };

  /* Colar (o "oo" do zip): carimbo de anotação vira o minuto clicável; "[4:30] texto" também; imagem entra como
     fotografia (da página); o resto entra como texto puro. */
  const colar = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const dados = e.clipboardData;
    if (!dados) return;
    const img = imagemDoColar(e);
    const h = dados.getData("text/html") || "";
    const txt = dados.getData("text/plain") || "";
    e.preventDefault();
    if (/class="[^"]*vidmark/.test(h) && /data-t="\d+"/.test(h)) {
      const d = document.createElement("div");
      d.innerHTML = limparHtml(h);
      const m = d.querySelector<HTMLElement>("[data-t]");
      if (m) {
        const t = Number(m.dataset.t) || 0;
        const cor = (m.dataset.cor as Cor | undefined) ?? COR_DO_TOM[(m.className.match(/\bvid(t[2-7])\b/) || [])[1] ?? ""];
        const resto = (d.textContent || "").replace(m.textContent || "", "").replace(/\s+/g, " ").trim();
        document.execCommand("insertHTML", false, htmlCarimbo(t, CORES_NOTA.includes(cor) ? cor : undefined).replace('class="vidmark"', 'class="vidmark vidnova"') + escapar(resto));
        return setVazio(false);
      }
    }
    if (img && !txt.trim()) return void imagemDoArquivo(img);
    const m = txt.match(/^\s*\[(\d{1,3}:\d{2}(?::\d{2})?)\]\s*([\s\S]*)$/);
    if (m) {
      document.execCommand("insertHTML", false, htmlCarimbo(segundos(m[1]) ?? 0).replace('class="vidmark"', 'class="vidmark vidnova"') + escapar(m[2].replace(/\s+/g, " ").trim()));
      return setVazio(false);
    }
    document.execCommand("insertText", false, txt);
  };

  const salvar = () => {
    const el = corpo.current;
    if (!el) return;
    el.querySelectorAll(".vidnova").forEach((m) => m.classList.remove("vidnova"));
    const h = aparar(limparHtml(el.innerHTML));
    const tem = !!el.textContent?.trim() || !!el.querySelector("img, .ed-media");
    /* o limite do zip conta o texto; a imagem guardada no estudo não entra na conta (decisão nossa) */
    const tamanho = h.replace(/src="data:[^"]*"/g, 'src=""').length;
    if (tamanho > LIMITE) return setAviso(`Este comentário é grande demais (${Math.round(tamanho / 1e3)} mil caracteres — o limite é ${LIMITE / 1e3} mil). Divida em dois.`);
    setAviso("");
    const titulo = ed.titulo.trim().slice(0, 60);
    if (!tem && !titulo) return fechar();
    aoSalvar({ titulo, cor: ed.cor, html: tem ? h : "" });
  };

  return (
    <div
      ref={caixa}
      className="entra flex scroll-my-24 flex-col gap-2.5 rounded-painel-lg bg-card p-3.5 shadow-flutua sm:p-4"
      role="group"
      aria-label={ed.id ? "Editar comentário" : "Novo comentário"}
    >
      <div className="flex flex-col">
        <input
          autoFocus
          value={ed.titulo}
          maxLength={60}
          onChange={(e) => setEd((p) => p && { ...p, titulo: e.target.value })}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter") return (e.preventDefault(), salvar());
            if (e.key === "Escape") return (e.preventDefault(), fechar());
            if (e.key === "Enter") (e.preventDefault(), foco());
          }}
          placeholder="Título curto (opcional)"
          aria-label="Título do comentário"
          data-sem-anel
          className="h-10 w-full rounded-controle border border-linha-sutil bg-background/60 px-3 text-[15.5px] font-semibold text-foreground outline-none placeholder:font-normal placeholder:text-muted-foreground focus:border-destaque"
        />
        <span className={cn("num h-4 pt-0.5 text-right text-[11px]", ed.titulo.length >= 60 ? "text-destructive" : "text-muted-foreground")}>
          {ed.titulo.length >= 45 ? `${ed.titulo.length}/60` : ""}
        </span>
      </div>

      {/* Barra de formatação do zip; imagem e vídeo vêm da página */}
      <div className="flex flex-wrap items-center gap-0.5 rounded-controle border border-linha-sutil bg-background/60 px-1.5 py-0.5" onMouseDown={(e) => e.preventDefault()}>
        {[1, 2, 3].map((n) => (
          <button key={`h${n}`} type="button" className={cn(btn.iconeSm, BTN, "leitura-charlie font-semibold")} style={{ fontSize: 12.5 - (n - 1) * 0.5 }} title={`Título nível ${n}`} onClick={() => bloco(`h${n}`, "")}>
            H<sup className="text-[8px]">{n}</sup>
          </button>
        ))}
        <span className="mx-1 h-3.5 w-px bg-linha-sutil" aria-hidden />
        {[1, 2, 3].map((n) => (
          <button key={`c${n}`} type="button" className={cn(btn.iconeSm, BTN, "leitura-charlie")} style={{ fontSize: 12.5 - (n - 1) * 0.5 }} title={`Corpo nível ${n}`} onClick={() => bloco("p", n === 3 ? "" : `c${n}`)}>
            C<sup className="text-[8px]">{n}</sup>
          </button>
        ))}
        <span className="mx-1 h-3.5 w-px bg-linha-sutil" aria-hidden />
        <button type="button" className={cn(btn.iconeSm, BTN)} title="Negrito" aria-label="Negrito" onClick={() => cmd("bold")}>
          <Bold size={14} aria-hidden />
        </button>
        <button type="button" className={cn(btn.iconeSm, BTN)} title="Itálico" aria-label="Itálico" onClick={() => cmd("italic")}>
          <Italic size={14} aria-hidden />
        </button>
        <button type="button" className={cn(btn.iconeSm, BTN)} title="Sublinhado" aria-label="Sublinhado" onClick={() => cmd("underline")}>
          <Underline size={14} aria-hidden />
        </button>
        <span className="mx-1 h-3.5 w-px bg-linha-sutil" aria-hidden />
        <button type="button" className={cn(btn.iconeSm, BTN)} title="Lista com marcadores" aria-label="Lista com marcadores" onClick={() => cmd("insertUnorderedList")}>
          <List size={14} aria-hidden />
        </button>
        <button type="button" className={cn(btn.iconeSm, BTN)} title="Lista numerada" aria-label="Lista numerada" onClick={() => cmd("insertOrderedList")}>
          <ListOrdered size={14} aria-hidden />
        </button>
        <button type="button" className={cn(btn.iconeSm, BTN)} title="Adicionar link" aria-label="Adicionar link" onMouseDown={guardarFaixa} onClick={() => setUrl({ tipo: "link", valor: "" })}>
          <Link2 size={14} aria-hidden />
        </button>
        <button type="button" className={cn(btn.iconeSm, BTN)} title="Adicionar imagem" aria-label="Adicionar imagem" onMouseDown={guardarFaixa} onClick={() => setUrl({ tipo: "imagem", valor: "" })}>
          <IconeTraco d={ICONE_IMAGEM} tamanho={14} />
        </button>
        <button type="button" className={cn(btn.iconeSm, BTN)} title="Adicionar vídeo — YouTube ou Vimeo" aria-label="Adicionar vídeo — YouTube ou Vimeo" onMouseDown={guardarFaixa} onClick={() => setUrl({ tipo: "video", valor: "" })}>
          <IconeTraco d={ICONE_VIDEO} tamanho={14} />
        </button>
        <span className="mx-1 h-3.5 w-px bg-linha-sutil max-sm:hidden" aria-hidden />
        <span className="ml-auto flex items-center gap-1 py-1 max-sm:w-full max-sm:justify-end" role="radiogroup" aria-label="Cor do comentário">
          {CORES_NOTA.map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={ed.cor === c}
              title={`Cor do comentário: ${COR_NOTA[c].nome}`}
              aria-label={`Cor do comentário: ${COR_NOTA[c].nome}`}
              onClick={() => setEd((p) => p && { ...p, cor: c })}
              className={cn("size-[18px] rounded-[5px] border-[2.5px] shadow-[0_1px_3px_rgb(15_23_42/0.22)] transition-transform hover:scale-110", ed.cor === c ? "border-foreground" : "border-transparent")}
              style={{ background: COR_NOTA[c].ponto }}
            />
          ))}
        </span>
      </div>

      {url && (
        <div className="entra flex flex-wrap items-center gap-1.5 rounded-controle border border-linha-sutil bg-background/60 p-1.5" onMouseDown={(e) => e.target instanceof HTMLInputElement || e.preventDefault()}>
          <input
            autoFocus
            value={url.valor}
            onChange={(e) => setUrl({ ...url, valor: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === "Enter") (e.preventDefault(), aplicarUrl());
              if (e.key === "Escape") (e.stopPropagation(), setUrl(null));
            }}
            placeholder={url.tipo === "link" ? "https://…" : url.tipo === "imagem" ? "URL da imagem" : "https://youtube.com/watch?v=…"}
            aria-label={url.tipo === "link" ? "Endereço do link" : url.tipo === "imagem" ? "URL da imagem" : "Endereço do vídeo"}
            data-sem-anel
            className="h-8 min-w-0 flex-1 rounded-md bg-transparent px-2 text-[13px] text-foreground outline-none placeholder:text-muted-foreground"
          />
          <span className="flex gap-1.5 max-sm:w-full max-sm:justify-end">
            {url.tipo === "imagem" && (
              <>
                <button type="button" className={cn(btn.secundario, "h-8 px-2.5 text-[12.5px]")} onClick={() => arquivo.current?.click()}>
                  Arquivo… {/* proposta de texto */}
                </button>
                <input ref={arquivo} type="file" accept="image/*" hidden onChange={(e) => imagemDoArquivo(e.target.files?.[0])} />
              </>
            )}
            <button type="button" className={cn(btn.secundario, "h-8 px-2.5 text-[12.5px] text-destaque")} onClick={aplicarUrl}>
              Aplicar
            </button>
            <button type="button" className={cn(btn.fantasma, "h-8 px-2.5 text-[12.5px]")} onClick={() => setUrl(null)}>
              Cancelar
            </button>
          </span>
        </div>
      )}

      <div
        ref={corpo}
        className="vid-com vid-escrita relative max-h-[340px] min-h-[120px] overflow-y-auto rounded-controle border border-linha-sutil bg-background/60 px-3.5 py-3 text-[14.5px] leading-[1.65] text-foreground outline-none focus:border-destaque"
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline
        aria-label="Texto do comentário"
        data-vazio={vazio ? "Escreva o comentário. Cole uma anotação para trazer o minuto junto." : undefined}
        data-sem-anel
        onPaste={colar}
        onInput={() => setVazio(!corpo.current?.textContent?.trim() && !corpo.current?.querySelector("img, .ed-media"))}
        onDrop={(e) => {
          const f = e.dataTransfer.files?.[0];
          if (f?.type.startsWith("image/")) (e.preventDefault(), imagemDoArquivo(f));
        }}
        onClick={(e) => {
          const m = (e.target as HTMLElement).closest<HTMLElement>("[data-t]");
          if (m) aoClicarCarimbo(Number(m.dataset.t) || 0);
        }}
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && e.key === "Enter") return (e.preventDefault(), salvar());
          if (e.key === "Escape") return (e.preventDefault(), fechar());
        }}
      />
      {aviso && (
        <p role="alert" className="text-[12.5px] leading-snug text-destructive">
          {aviso}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-end gap-2">
        <span className="t-legenda mr-auto text-[12px]">Clique num carimbo para o vídeo voltar ao ponto.</span>
        <button type="button" className={cn(btn.fantasma, "h-9")} onClick={fechar}>
          Cancelar
        </button>
        <button type="button" className={cn(btn.primario, "h-9")} onClick={salvar}>
          {ed.id ? "Salvar" : "Adicionar"}
        </button>
      </div>
    </div>
  );
}
