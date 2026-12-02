"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Heart } from "lucide-react";
import { cn } from "@/lib/utils";
import { EU_ID, GIFS } from "../../../forum/_dados/forum";
import { CampoDeResposta } from "@/components/casa/CampoDeResposta";
import { autor, contagem, tempo } from "../../../forum/_ui/formato";
import { COMENTARIOS_EXEMPLO, type RespostaExemplo } from "../../_dados/comentarios";
import { relogio } from "../../_dados/catalogo";
import { Avatar, type Comentario } from "../AulaV2";

/* Os comentários da aula como um CHAT (T-040, §330 e §337): nada de aba, folha ou formulário. Só se rola a página da
   aula. De cima para baixo: "Comentários · N" e a ordem; o fio; o campo NO PÉ do fio. Enter publica (Shift+Enter quebra
   a linha) e o comentário entra no fim do fio, com uma subida curta. Cada comentário abre a sua conversa ali mesmo
   ("Responder" ou "Ver respostas (N)"): as respostas embaixo dele, com o próprio campo no pé delas. Coração (Apoiar) em
   comentário e em resposta, com a contagem e o pulso de sempre. No celular, o mesmo fio num cartão: as duas primeiras,
   "Ver todos os N comentários" abre o resto no lugar, e o campo no pé. Do original (Comentarios.jsx, #242 e #250 do
   Hericlis): relevância = apoios + 3 × respostas − dias; "Ainda não há comentários. Comece a conversa."; `?comentarios=0`
   mostra o vazio. Os comentários são EXEMPLO (inicio/_dados/comentarios.ts). */

type Ordem = "relevantes" | "recentes";
type Resp = RespostaExemplo & { apoiado?: boolean; novo?: boolean };
type Com = Omit<Comentario, "respostas"> & { respostas?: Resp[] };

const relevancia = (c: Com) => c.apoios + 3 * (c.respostas?.length ?? 0) - c.min / (60 * 24);

function useDesktop() {
  const [d, setD] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(min-width: 901px)");
    const ver = () => setD(m.matches);
    ver();
    m.addEventListener("change", ver);
    return () => m.removeEventListener("change", ver);
  }, []);
  return d;
}

function MenuOrdem({ ordem, mudar }: { ordem: Ordem; mudar: (o: Ordem) => void }) {
  const [aberto, setAberto] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: PointerEvent) => !caixa.current?.contains(e.target as Node) && setAberto(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    document.addEventListener("pointerdown", fora);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", fora);
      document.removeEventListener("keydown", esc);
    };
  }, [aberto]);
  const nome = { relevantes: "Relevantes", recentes: "Recentes" } as const;
  return (
    <div ref={caixa} className="relative">
      <button
        type="button"
        onClick={() => setAberto((a) => !a)}
        aria-haspopup="menu"
        aria-expanded={aberto}
        aria-label={`Ordem dos comentários: ${nome[ordem]}`}
        className="alvo inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[13px] font-medium text-ink-body transition-colors hover:bg-item-hover hover:text-foreground"
      >
        {nome[ordem]}
        <ChevronDown size={15} strokeWidth={1.75} aria-hidden />
      </button>
      {aberto && (
        <div role="menu" className="absolute top-full right-0 z-20 mt-1 min-w-40 rounded-controle-lg bg-popover p-1 shadow-[0_12px_32px_-8px_rgb(0_0_0/0.6),inset_0_0_0_1px_var(--linha-sutil)]">
          {(["relevantes", "recentes"] as const).map((o) => (
            <button
              key={o}
              type="button"
              role="menuitemradio"
              aria-checked={ordem === o}
              onClick={() => {
                mudar(o);
                setAberto(false);
              }}
              className="flex h-9 w-full items-center justify-between gap-3 rounded-[8px] px-2.5 text-left text-[13.5px] text-foreground transition-colors hover:bg-item-hover"
            >
              {nome[o]}
              {ordem === o && <Check size={15} strokeWidth={2} aria-hidden />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** O campo do chat no desenho do Figma (§379, CampoDeResposta): avatar, a pílula que cresce até 160 px, o clipe e o
    selo .GIF; o enviar só aparece com texto; Enter envia. Tocar num GIF já envia, com o texto que houver. */
function CampoChat({
  publicar,
  placeholder,
  rotulo,
  pequeno = false,
  focar = 0,
}: {
  publicar: (t: string, gifId?: string) => void;
  placeholder: string;
  rotulo: string;
  pequeno?: boolean;
  focar?: number;
}) {
  const [texto, setTexto] = useState("");
  const [gifs, setGifs] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (focar) ref.current?.focus({ preventScroll: true });
  }, [focar]);
  const enviar = (gifId?: string, anexo?: string) => {
    const t = [texto.trim(), anexo ? `📎 ${anexo}` : ""].filter(Boolean).join("\n");
    if (!t && !gifId) return;
    publicar(t, gifId);
    setTexto("");
    setGifs(false);
  };
  return (
    <div className="cmt-chat-campo">
      <CampoDeResposta
        texto={texto}
        campoRef={ref}
        pequeno={pequeno}
        maxLinhasPx={160}
        rotulo={rotulo}
        placeholder={placeholder}
        avatar={<Avatar id={EU_ID} tamanho={pequeno ? 26 : 32} />}
        aoMudar={(v) => setTexto(v)}
        aoEnviar={(anexo) => enviar(undefined, anexo)}
        gif={{ aberto: gifs, alternar: () => setGifs((g) => !g) }}
      >
        {gifs && (
          <div role="listbox" aria-label="GIFs" className="mt-2 grid grid-cols-4 gap-1.5 rounded-[14px] bg-controle-sec p-1.5">
            {GIFS.map((g) => (
              <button
                key={g.id}
                type="button"
                role="option"
                aria-selected={false}
                aria-label={`Enviar o GIF: ${g.alt}`}
                onClick={() => enviar(g.id)}
                className="relative aspect-square overflow-hidden rounded-[10px] bg-black/10 transition-transform hover:scale-[1.03] focus-visible:shadow-[0_0_0_2px_var(--ring)]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={g.src} alt="" loading="lazy" className="size-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </CampoDeResposta>
    </div>
  );
}

/** O GIF de um comentário da aula (o mesmo acervo do Fórum). */
function GifDoComentario({ id }: { id?: string }) {
  const g = id ? GIFS.find((x) => x.id === id) : undefined;
  if (!g) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={g.src} alt={g.alt} className="mt-1.5 block max-h-48 w-auto max-w-[min(100%,260px)] rounded-[12px] object-cover" />;
}

/** O coração do Apoiar, à direita, com a contagem embaixo e o pulso ao apoiar. */
function Coracao({ on, n, onClick, pequeno = false }: { on: boolean; n: number; onClick: () => void; pequeno?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      aria-label={`${on ? "Apoiado" : "Apoiar"}, ${n} ${n === 1 ? "apoio" : "apoios"}`}
      className={cn(
        "alvo -mt-1 flex w-9 shrink-0 flex-col items-center gap-0.5 self-start rounded-full py-1 transition-colors",
        on ? "text-[var(--apoio)]" : "text-muted-foreground hover:text-foreground",
      )}
    >
      <Heart key={on ? "on" : "off"} size={pequeno ? 13 : 15} strokeWidth={1.75} className={cn(on && "av2-pulso fill-current")} aria-hidden />
      <span className="num text-[11px]">{contagem(n)}</span>
    </button>
  );
}

function Mensagem({
  c,
  duracao,
  aceso,
  irAoMinuto,
  apoiar,
  aberto,
  alternarFio,
  responder,
  apoiarResposta,
  focarFio,
}: {
  c: Com;
  duracao?: number;
  aceso: boolean;
  irAoMinuto: (c: Com) => void;
  apoiar: () => void;
  aberto: boolean;
  alternarFio: (focar: boolean) => void;
  responder: (t: string, gifId?: string) => void;
  apoiarResposta: (rid: string) => void;
  focarFio: number;
}) {
  const a = autor(c.autorId);
  const n = c.respostas?.length ?? 0;
  return (
    <li id={`cmt-${c.id}`} className={cn("cmt-msg py-4", c.novo && "cmt-entra")} data-aceso={aceso || undefined}>
      <div className="flex gap-3">
        <Avatar id={c.autorId} tamanho={34} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="flex items-baseline gap-2 text-[14px] leading-tight">
            <span className="font-semibold text-foreground">{a.nome}</span>
            <span className="t-legenda text-[12px]">{tempo(c.min)}</span>
          </p>
          <p className="text-[15px] leading-[1.55] whitespace-pre-line text-pretty text-ink-body">
            {c.texto}{" "}
            {c.ponto !== undefined && duracao ? (
              <button
                type="button"
                onClick={() => irAoMinuto(c)}
                aria-label={`Ir para ${relogio(Math.round(duracao * c.ponto))} no vídeo`}
                className="alvo num inline-flex h-6 translate-y-[-1px] items-center rounded-full bg-destaque-suave px-2 align-middle text-[12px] font-medium text-destaque transition-colors hover:bg-destaque hover:text-background"
              >
                {relogio(Math.round(duracao * c.ponto))}
              </button>
            ) : null}
          </p>
          <GifDoComentario id={c.gifId} />
          <div className="flex items-center gap-3 text-[12.5px] text-muted-foreground">
            <button type="button" onClick={() => alternarFio(true)} className="alvo -ml-1 h-7 rounded-full px-1 font-medium transition-colors hover:text-foreground">
              Responder
            </button>
            {n > 0 && (
              <button
                type="button"
                onClick={() => alternarFio(false)}
                aria-expanded={aberto}
                className="alvo flex h-7 items-center gap-2 rounded-full px-1 font-medium whitespace-nowrap transition-colors hover:text-foreground"
              >
                <span aria-hidden className="h-px w-5 bg-muted-foreground/50" />
                {aberto ? "Ocultar respostas" : `Ver respostas (${n})`}
              </button>
            )}
          </div>

          {/* a conversa do comentário: as respostas e, no pé delas, o campo de resposta */}
          {aberto && (
            /* no celular a conversa passa por baixo da coluna do coração (-48 px): sem isso, nome, hora e o campo de
               resposta quebravam em duas linhas numa coluna de 200 px */
            <div className="cmt-fio mt-2 flex flex-col gap-3 border-l border-linha-sutil pl-3.5 max-sm:-mr-12">
              {n > 0 && (
                <ol className="flex flex-col gap-3">
                  {c.respostas!.map((r) => (
                    <li key={r.id} className={cn("flex gap-2.5", r.novo && "cmt-entra")}>
                      <Avatar id={r.autorId} tamanho={26} />
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <p className="flex flex-wrap items-baseline gap-x-2 text-[13px] leading-tight">
                          <span className="font-semibold text-foreground">{autor(r.autorId).nome}</span>
                          <span className="t-legenda text-[11.5px]">{tempo(r.min)}</span>
                        </p>
                        {r.texto && <p className="text-[14px] leading-snug whitespace-pre-line text-ink-body">{r.texto}</p>}
                        <GifDoComentario id={r.gifId} />
                      </div>
                      <Coracao pequeno on={!!r.apoiado} n={r.apoios} onClick={() => apoiarResposta(r.id)} />
                    </li>
                  ))}
                </ol>
              )}
              <CampoChat pequeno focar={focarFio} publicar={responder} placeholder={`Responder a ${a.nome.split(" ")[0]}…`} rotulo={`Responder a ${a.nome}`} />
            </div>
          )}
        </div>
        <Coracao on={!!c.apoiado} n={c.apoios} onClick={apoiar} />
      </div>
    </li>
  );
}

export function SecaoComentarios({ duracao, aoMinuto }: { duracao?: number; aoMinuto?: (fracao: number) => void }) {
  const desktop = useDesktop();
  const [comentarios, setComentarios] = useState<Com[]>(COMENTARIOS_EXEMPLO as Com[]);
  const [ordem, setOrdem] = useState<Ordem>("relevantes");
  const [aceso, setAceso] = useState<string | null>(null);
  const [abertos, setAbertos] = useState<Record<string, number>>({});
  const [todos, setTodos] = useState(false);
  const fimRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("comentarios") === "0") setComentarios([]);
  }, []);

  const total = comentarios.reduce((n, c) => n + 1 + (c.respostas?.length ?? 0), 0);
  const vazio = comentarios.length === 0;
  /* o fio: os de sempre na ordem escolhida; os que a pessoa escreve agora entram no fim, como num chat */
  const antigos = comentarios.filter((c) => !c.novo).sort((a, b) => (ordem === "recentes" ? a.min - b.min : relevancia(b) - relevancia(a)));
  const meus = comentarios.filter((c) => c.novo);
  const fio = [...antigos, ...meus];
  const visiveis = desktop || todos ? fio : [...antigos.slice(0, 2), ...meus];
  const faltam = fio.length - visiveis.length;

  const publicar = (t: string, gifId?: string) => {
    setComentarios((l) => [...l, { id: `meu-${Date.now()}`, autorId: EU_ID, min: 0, texto: t, apoios: 0, novo: true, gifId }]);
    requestAnimationFrame(() => fimRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
  };
  const apoiar = (id: string) => setComentarios((l) => l.map((c) => (c.id === id ? { ...c, apoiado: !c.apoiado, apoios: c.apoios + (c.apoiado ? -1 : 1) } : c)));
  const apoiarResposta = (cid: string, rid: string) =>
    setComentarios((l) =>
      l.map((c) =>
        c.id === cid ? { ...c, respostas: c.respostas?.map((r) => (r.id === rid ? { ...r, apoiado: !r.apoiado, apoios: r.apoios + (r.apoiado ? -1 : 1) } : r)) } : c,
      ),
    );
  const responder = (cid: string, t: string, gifId?: string) =>
    setComentarios((l) =>
      l.map((c) => (c.id === cid ? { ...c, respostas: [...(c.respostas ?? []), { id: `resposta-${Date.now()}`, autorId: EU_ID, min: 0, texto: t, apoios: 0, novo: true, gifId }] } : c)),
    );
  /* Responder abre o fio e põe o cursor no campo; "Ver respostas" só abre e fecha */
  const alternarFio = (id: string, focar: boolean) =>
    setAbertos((a) => {
      if (focar) return { ...a, [id]: (a[id] ?? 0) + 1 };
      if (a[id] !== undefined) {
        const resto = { ...a };
        delete resto[id];
        return resto;
      }
      return { ...a, [id]: 0 };
    });
  const irAoMinuto = (c: Com) => {
    if (c.ponto === undefined) return;
    setAceso(c.id);
    window.setTimeout(() => setAceso((a) => (a === c.id ? null : a)), 1200);
    aoMinuto?.(c.ponto);
  };

  return (
    <section
      aria-labelledby="cmt-t"
      className={cn("cmt-chat", desktop ? "cmt-secao" : "flex flex-col gap-1 rounded-painel bg-card/80 p-5 shadow-[inset_0_0_0_1px_var(--linha-sutil)]")}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="cmt-t" className={cn("flex items-baseline gap-2 font-semibold text-foreground", desktop ? "text-[21px]" : "text-[17px]")}>
          Comentários
          <span className={cn("num font-normal text-muted-foreground", !desktop && "text-[13px]")}>· {total}</span>
          {!vazio && <span className="text-[11px] font-normal text-muted-foreground/80">exemplo</span>}
        </h2>
        {!vazio && <MenuOrdem ordem={ordem} mudar={setOrdem} />}
      </div>
      {vazio ? (
        <p className="py-6 text-[14px] text-muted-foreground">Ainda não há comentários. Comece a conversa.</p>
      ) : (
        <ol className="cmt-chat-lista mt-2 flex flex-col">
          {visiveis.map((c) => (
            <Mensagem
              key={c.id}
              c={c}
              duracao={duracao}
              aceso={aceso === c.id}
              irAoMinuto={irAoMinuto}
              apoiar={() => apoiar(c.id)}
              aberto={abertos[c.id] !== undefined}
              focarFio={abertos[c.id] ?? 0}
              alternarFio={(f) => alternarFio(c.id, f)}
              responder={(t, g) => responder(c.id, t, g)}
              apoiarResposta={(rid) => apoiarResposta(c.id, rid)}
            />
          ))}
        </ol>
      )}
      {faltam > 0 && (
        <button type="button" onClick={() => setTodos(true)} className="alvo -ml-1 inline-flex min-h-11 w-fit items-center gap-1 rounded-full px-1 text-[13.5px] font-semibold text-destaque">
          <ChevronDown size={15} strokeWidth={2} aria-hidden />
          Ver todos os {fio.length} comentários
        </button>
      )}
      {/* o campo no pé do fio, como num chat */}
      <div ref={fimRef} className="mt-3 border-t border-linha-sutil pt-4">
        <CampoChat publicar={publicar} placeholder="Escreva um comentário…" rotulo="Escreva um comentário" />
      </div>
    </section>
  );
}
