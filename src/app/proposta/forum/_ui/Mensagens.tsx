"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, FileText, Heart, Search, SendHorizontal, Smile } from "lucide-react";
import { cn } from "@/lib/utils";
import { IconeVivo } from "@/components/casa";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { EU_ID, LIMITES, type ConversaDoForum, type MensagemDoForum } from "../_dados/forum";
import { area, autor, estadoDePresenca, grupoDoDia, presenca, tempo } from "./formato";
import { useForum } from "./estado";
import { Avatar, NomePessoa } from "./Pessoa";
import { btnPrimario, btnSecundario } from "./Post";

/* Mensagens (#agora/mensagens[/id]): Autorizados / Pendentes, lista com prévia e presença, conversa
   com bolhas, coração, anexo, falha de envio com "Tentar de novo", emoji e o pedido de conversa
   (Aceitar · Recusar · Bloquear, "a pessoa não sabe que você viu"). As peças servem também ao
   painel flutuante (PainelMensagens). Textos literais do código. */

export const rotaMensagens = (id?: string) => `/proposta/forum/mensagens${id ? `/${id}` : ""}`;

export type Aba = "autorizados" | "pendentes";

export const naoLida = (c: ConversaDoForum) => c.mensagens.some((m) => !m.minha && !m.lida);
const ultima = (c: ConversaDoForum) => c.mensagens[c.mensagens.length - 1];

/** "em Negócios e empreendedorismo agora" · "esteve há 33 min" · nada (presença desligada ou na praça). */
export function ondeEsta(id: string): string | null {
  const e = estadoDePresenca(id);
  const p = presenca(id);
  if (!e || !p) return null;
  if (e === "ausente") return `esteve há ${p.inativoMin} min`;
  return p.ondeSlug ? `em ${area(p.ondeSlug)?.nome} agora` : null;
}

/* ------------------------------------------------------------------ lista */

export function ListaConversas({
  conversas,
  ativa,
  hrefDe,
  aoAbrir,
  compacta = false,
}: {
  conversas: ConversaDoForum[];
  ativa?: string;
  hrefDe?: (id: string) => string;
  aoAbrir?: (id: string) => void;
  compacta?: boolean;
}) {
  return (
    <ul className="flex flex-col">
      {conversas.map((c) => {
        const u = ultima(c);
        const nova = naoLida(c);
        const a = autor(c.outroId);
        const miolo = (
          <>
            <Avatar id={c.outroId} tamanho={compacta ? 40 : 44} presenca />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="flex items-baseline gap-2">
                <span className={cn("truncate text-[14.5px] leading-tight", nova ? "font-semibold text-foreground" : "font-medium text-foreground")}>{a.nome}</span>
                <span className="ml-auto shrink-0 text-[12px] text-muted-foreground">{u ? tempo(u.minutos) : ""}</span>
              </span>
              <span className="flex items-center gap-2">
                <span className={cn("truncate text-[13.5px] leading-snug", nova ? "text-foreground" : "text-muted-foreground")}>
                  {u?.minha && "Você: "}
                  {u?.corpo}
                </span>
                {nova && <span aria-label="Não lida" role="img" className="ml-auto size-2.5 shrink-0 rounded-full bg-destaque" />}
              </span>
            </span>
          </>
        );
        const classe = cn(
          "flex w-full items-center gap-3 rounded-controle-lg px-3 py-2.5 text-left transition-colors",
          ativa === c.id ? "bg-item-ativo" : "hover:bg-item-hover",
        );
        return (
          <li key={c.id}>
            {hrefDe ? (
              <Link href={hrefDe(c.id)} aria-current={ativa === c.id ? "page" : undefined} className={classe}>
                {miolo}
              </Link>
            ) : (
              <button type="button" onClick={() => aoAbrir?.(c.id)} className={classe}>
                {miolo}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/* ----------------------------------------------------------------- bolhas */

const GRUPOS_DE_EMOJI: [string, string[]][] = [
  ["Rostos", ["😀", "😄", "😊", "🙂", "😉", "😅", "🤔", "😮", "😌", "🥲"]],
  ["Gestos", ["👍", "👏", "🙏", "🙌", "👋", "🤝", "✌️", "👌"]],
  ["Afeto", ["❤️", "🧡", "💛", "💚", "💜", "🤗", "🥰", "💐"]],
  ["Estudo", ["📚", "📖", "✏️", "📝", "📌", "🎓", "💡", "🔖"]],
  ["Natureza", ["🌱", "🌿", "🌻", "🌙", "☀️", "🌧️", "🍂", "🌊"]],
  ["Comida", ["☕", "🍞", "🧀", "🍎", "🍰", "🍵", "🥐", "🍲"]],
  ["Objetos", ["📎", "🗂️", "🖊️", "⏰", "📅", "🧮", "💻", "📱"]],
  ["Lugares", ["🏠", "🏫", "🏛️", "🌆", "🚌", "🗺️", "⛺", "🏖️"]],
  ["Símbolos", ["✅", "❗", "❓", "⭐", "✨", "➡️", "🔁", "💬"]],
];

function SeletorDeEmoji({ aoEscolher }: { aoEscolher: (e: string) => void }) {
  const [aberto, setAberto] = useState(false);
  return (
    <Popover open={aberto} onOpenChange={setAberto}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Escolher um emoji"
          className="alvo inline-flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-item-hover hover:text-foreground"
        >
          <IconeVivo icone={Smile} tamanho={18} anim="balancar" />
        </button>
      </PopoverTrigger>
      <PopoverContent side="top" align="end" className="max-h-80 w-[min(18rem,calc(100vw-2rem))] overflow-y-auto rounded-painel bg-card p-3">
        {GRUPOS_DE_EMOJI.map(([nome, emojis]) => (
          <section key={nome} className="flex flex-col gap-1">
            <h3 className="t-rotulo">{nome}</h3>
            <div className="grid grid-cols-8 gap-0.5">
              {emojis.map((e) => (
                <button
                  key={e}
                  type="button"
                  onClick={() => {
                    aoEscolher(e);
                    setAberto(false);
                  }}
                  className="inline-flex aspect-square items-center justify-center rounded-controle text-[18px] hover:bg-item-hover"
                >
                  {e}
                </button>
              ))}
            </div>
          </section>
        ))}
      </PopoverContent>
    </Popover>
  );
}

function Bolha({ m, conversaId, primeira, compacta }: { m: MensagemDoForum; conversaId: string; primeira: boolean; compacta: boolean }) {
  const f = useForum();
  const coracao = f.coracao(m.id);
  return (
    <li className={cn("group flex flex-col gap-1", m.minha ? "items-end" : "items-start", primeira ? "mt-2" : "")}>
      <div className={cn("flex max-w-[86%] items-center gap-1.5", !compacta && "sm:max-w-[72%]", m.minha && "flex-row-reverse")}>
        <div
          title={tempo(m.minutos)}
          className={cn(
            "relative flex flex-col gap-2 rounded-[20px] px-3.5 py-2 text-[14.5px] leading-[1.5]",
            m.minha ? "rounded-br-[6px] bg-destaque-suave text-foreground" : "rounded-bl-[6px] bg-muted/80 text-foreground",
            m.falhou && "border border-dashed border-destructive/70 bg-transparent",
          )}
        >
          {m.anexo && (
            <span className="flex items-center gap-2.5 rounded-controle-lg bg-card/80 px-3 py-2">
              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-controle bg-[#f3e1dc] text-[#a3453a]">
                <FileText size={18} strokeWidth={1.75} aria-hidden />
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-[13.5px] font-medium">{m.anexo.nome}</span>
                <span className="text-[12px] text-muted-foreground">{m.anexo.tamanho}</span>
              </span>
            </span>
          )}
          <span className="text-pretty">{m.corpo}</span>
          {coracao && (
            <span
              aria-hidden
              className={cn(
                "absolute -bottom-2.5 inline-flex size-5 items-center justify-center rounded-full bg-card shadow-suave",
                m.minha ? "left-2" : "right-2",
              )}
            >
              <Heart size={12} className="fill-[var(--apoio)] text-[var(--apoio)]" />
            </span>
          )}
        </div>
        {!m.falhou && (
          <button
            type="button"
            onClick={() => f.alternarCoracao(m.id)}
            aria-pressed={coracao}
            aria-label="Dar um coração nesta mensagem"
            title="Dar um coração nesta mensagem"
            className={cn(
              "alvo inline-flex size-8 shrink-0 items-center justify-center rounded-full transition-[opacity,color,background-color] hover:bg-item-hover focus-visible:opacity-100",
              coracao ? "text-[#c2410c] opacity-100" : "text-muted-foreground opacity-0 group-hover:opacity-100 [@media(hover:none)]:opacity-60",
            )}
          >
            <Heart size={16} strokeWidth={1.75} className={cn(coracao && "fill-current")} aria-hidden />
          </button>
        )}
      </div>
      {m.falhou && (
        <p className="flex items-center gap-3 pr-1 text-[12.5px]">
          <span className="text-destructive">A mensagem não foi enviada.</span>
          <button type="button" onClick={() => f.reenviar(conversaId, m.id)} className="font-medium text-foreground underline-offset-2 hover:underline">
            Tentar de novo
          </button>
        </p>
      )}
    </li>
  );
}

function rotuloDoDia(min: number) {
  const g = grupoDoDia(min);
  return g === "Antes" ? tempo(min) : g;
}

function Bolhas({ conversa, compacta = false }: { conversa: ConversaDoForum; compacta?: boolean }) {
  const fim = useRef<HTMLDivElement>(null);
  useEffect(() => {
    fim.current?.scrollIntoView({ block: "end" });
  }, [conversa.mensagens.length]);
  let dia = "";
  return (
    <div className="flex min-h-full flex-col justify-end">
      <ol className="flex flex-col gap-1.5" aria-label={`Conversa com ${autor(conversa.outroId).nome}`}>
        {conversa.mensagens.map((m, i) => {
          const d = rotuloDoDia(m.minutos);
          const novoDia = d !== dia;
          dia = d;
          const anterior = conversa.mensagens[i - 1];
          return (
            <Fragment key={m.id}>
              {novoDia && (
                <li className="py-3 text-center text-[12px] font-medium text-muted-foreground">
                  {d}
                </li>
              )}
              <Bolha m={m} conversaId={conversa.id} compacta={compacta} primeira={!novoDia && !!anterior && anterior.minha !== m.minha} />
            </Fragment>
          );
        })}
      </ol>
      <div ref={fim} />
    </div>
  );
}

/* ------------------------------------------------------------- escrever */

function CampoMensagem({ conversaId, compacto = false }: { conversaId: string; compacto?: boolean }) {
  const f = useForum();
  const [texto, setTexto] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const campo = useRef<HTMLTextAreaElement>(null);

  const enviar = () => {
    const t = texto.trim();
    if (!t) return setErro("Escreva alguma coisa antes de enviar.");
    if (t.length > LIMITES.mensagem) return setErro(`Esta mensagem passou de ${LIMITES.mensagem} caracteres.`);
    f.enviar(conversaId, t);
    setTexto("");
    setErro(null);
  };

  useEffect(() => {
    const c = campo.current;
    if (!c) return;
    c.style.height = "auto";
    c.style.height = `${Math.min(c.scrollHeight, 140)}px`;
  }, [texto]);

  return (
    <form
      className="flex flex-col gap-1.5"
      onSubmit={(e) => {
        e.preventDefault();
        enviar();
      }}
    >
      <div className="flex items-end gap-2">
        <div className="flex min-h-11 flex-1 items-end gap-1 rounded-[22px] bg-controle-sec pr-1 pl-4 focus-within:bg-transparent focus-within:shadow-[0_0_0_1px_var(--ring)]">
          <textarea
            ref={campo}
            rows={1}
            value={texto}
            data-sem-anel
            onChange={(e) => {
              setTexto(e.target.value);
              if (erro) setErro(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                enviar();
              }
            }}
            placeholder="Mensagem…"
            aria-label="Mensagem…"
            className="max-h-[140px] min-w-0 flex-1 resize-none bg-transparent py-[11px] text-[14.5px] leading-[1.45] outline-none placeholder:text-muted-foreground"
          />
          <span className="pb-1">
            <SeletorDeEmoji aoEscolher={(e) => setTexto((t) => t + e)} />
          </span>
        </div>
        <button
          type="submit"
          aria-label="Enviar"
          className={cn(btnPrimario, "size-11 shrink-0 rounded-full px-0", !compacto && "sm:w-auto sm:px-5")}
        >
          <SendHorizontal size={18} aria-hidden className={cn(!compacto && "sm:hidden")} />
          {!compacto && <span className="hidden sm:inline">Enviar</span>}
        </button>
      </div>
      {texto.length >= LIMITES.mensagem - 500 && (
        <p className={cn("num pl-4 text-[12px]", texto.length > LIMITES.mensagem ? "text-destructive" : "text-muted-foreground")}>
          {texto.length} / {LIMITES.mensagem}
        </p>
      )}
      {erro && (
        <p role="alert" className="pl-4 text-[12.5px] text-destructive">
          {erro}
        </p>
      )}
    </form>
  );
}

function PedidoDeConversa({ conversa, aoResolver }: { conversa: ConversaDoForum; aoResolver?: (aceita: boolean) => void }) {
  const f = useForum();
  const nome = autor(conversa.outroId).nome;
  return (
    <div className="flex flex-col gap-3">
      <p className="text-center text-[13px] text-muted-foreground">{nome} não sabe que você viu esta conversa.</p>
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => {
            f.bloquear(conversa.id);
            aoResolver?.(false);
          }}
          className={cn(btnSecundario, "text-destructive")}
        >
          Bloquear
        </button>
        <button
          type="button"
          onClick={() => {
            f.recusar(conversa.id);
            aoResolver?.(false);
          }}
          className={btnSecundario}
        >
          Recusar
        </button>
        <button
          type="button"
          onClick={() => {
            f.aceitar(conversa.id);
            aoResolver?.(true);
          }}
          className={btnPrimario}
        >
          Aceitar
        </button>
      </div>
    </div>
  );
}

/** Cabeçalho + bolhas + campo (ou o pedido de conversa). `compacta` = dentro do painel flutuante. */
export function JanelaConversa({
  conversa,
  compacta = false,
  cabecalho,
  aoResolverPedido,
}: {
  conversa: ConversaDoForum;
  compacta?: boolean;
  /** botões à direita do cabeçalho (painel: minimizar e fechar; celular: voltar à esquerda) */
  cabecalho?: { antes?: React.ReactNode; depois?: React.ReactNode };
  aoResolverPedido?: (aceita: boolean) => void;
}) {
  const f = useForum();
  const onde = ondeEsta(conversa.outroId);
  const { lerConversa } = f;
  useEffect(() => {
    if (!conversa.pendente) lerConversa(conversa.id);
  }, [conversa.id, conversa.pendente, conversa.mensagens.length, lerConversa]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className={cn("flex shrink-0 items-center gap-3 border-b border-filete", compacta ? "px-3 py-2.5" : "px-4 py-3 sm:px-6")}>
        {cabecalho?.antes}
        <Avatar id={conversa.outroId} tamanho={compacta ? 32 : 40} presenca />
        <div className="flex min-w-0 flex-1 flex-col">
          <NomePessoa id={conversa.outroId} className={cn("truncate leading-tight", compacta ? "text-[14px]" : "text-[15px]")} />
          {onde && <span className="truncate text-[12.5px] text-muted-foreground">{onde}</span>}
        </div>
        {cabecalho?.depois}
      </header>
      <div className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain", compacta ? "px-3 py-3" : "px-4 py-4 sm:px-6")}>
        <Bolhas conversa={conversa} compacta={compacta} />
      </div>
      <div className={cn("shrink-0 border-t border-filete", compacta ? "p-2.5" : "px-4 py-3 sm:px-6")}>
        {conversa.pendente ? <PedidoDeConversa conversa={conversa} aoResolver={aoResolverPedido} /> : <CampoMensagem conversaId={conversa.id} compacto={compacta} />}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ tela */

/** T-040: escreve em <html> a altura visível quando o teclado virtual está aberto (--altura-visivel e data-teclado),
    só no celular; a janela da conversa usa a variável. */
function useAlturaVisivel() {
  useEffect(() => {
    const v = window.visualViewport;
    if (!v || !window.matchMedia("(max-width: 47.99rem)").matches) return;
    const raiz = document.documentElement;
    const ler = () => {
      const teclado = v.height < window.innerHeight - 150;
      if (teclado) {
        raiz.style.setProperty("--altura-visivel", `${Math.round(v.height)}px`);
        raiz.dataset.teclado = "";
      } else {
        raiz.style.removeProperty("--altura-visivel");
        delete raiz.dataset.teclado;
      }
    };
    ler();
    v.addEventListener("resize", ler);
    return () => {
      v.removeEventListener("resize", ler);
      raiz.style.removeProperty("--altura-visivel");
      delete raiz.dataset.teclado;
    };
  }, []);
}

export function Mensagens({ conversaId }: { conversaId?: string }) {
  useAlturaVisivel();
  const f = useForum();
  const router = useRouter();
  const aberta = f.conversas.find((c) => c.id === conversaId);
  const [aba, setAba] = useState<Aba>(aberta?.pendente ? "pendentes" : "autorizados");
  const [busca, setBusca] = useState("");

  const autorizados = useMemo(() => f.conversas.filter((c) => !c.pendente), [f.conversas]);
  const pendentes = useMemo(() => f.conversas.filter((c) => c.pendente), [f.conversas]);
  const daAba = aba === "pendentes" ? pendentes : autorizados;
  const lista = busca.trim()
    ? daAba.filter((c) => autor(c.outroId).nome.toLowerCase().includes(busca.trim().toLowerCase()))
    : daAba;
  const inexistente = !!conversaId && !aberta;

  const resolver = (aceita: boolean) => {
    if (aceita) setAba("autorizados");
    else router.replace(rotaMensagens());
  };

  const abas = (
    <div role="tablist" aria-label="Mensagens" className="inline-flex h-9 w-fit items-center rounded-full bg-controle-sec p-1">
      {(
        [
          ["autorizados", "Autorizados"],
          ["pendentes", `Pendentes${pendentes.length ? ` (${pendentes.length})` : ""}`],
        ] as const
      ).map(([id, nome]) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={aba === id}
          onClick={() => setAba(id)}
          className={cn(
            "num h-7 rounded-full px-3.5 text-[13px] transition-[background-color,color,box-shadow]",
            aba === id ? "bg-card font-medium text-foreground shadow-suave" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {nome}
        </button>
      ))}
    </div>
  );

  const coluna = (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 flex-col gap-4 px-4 pt-5 pb-3 sm:px-5">
        <h1 className="t-titulo">{autor(EU_ID).nome}</h1>
        {abas}
        <label className="flex h-10 items-center gap-2 rounded-full bg-controle-sec px-3.5 focus-within:bg-transparent focus-within:shadow-[0_0_0_1px_var(--ring)]">
          <Search size={16} className="shrink-0 text-muted-foreground" aria-hidden />
          <input
            value={busca}
            data-sem-anel
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar nas conversas"
            aria-label="Buscar nas conversas"
            className="h-full min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-muted-foreground"
          />
        </label>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-4 sm:px-3">
        {aba === "pendentes" &&
          (pendentes.length ? (
            <div className="mx-2 mb-3 flex flex-col gap-2 rounded-controle-lg bg-muted/50 px-3.5 py-3">
              <p className="text-[13px] leading-[1.5] text-ink-body">
                Quem te escreve sem autorização espera aqui. Abrir uma solicitação mostra a conversa inteira — e a pessoa não sabe que
                você viu até você aceitar.
              </p>
              <button
                type="button"
                onClick={() => {
                  f.apagarPendentes();
                  if (aberta?.pendente) router.replace(rotaMensagens());
                }}
                className="num w-fit text-[13px] font-medium text-destructive underline-offset-2 hover:underline"
              >
                Apagar todas ({pendentes.length})
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-1.5 px-4 py-12 text-center">
              <h2 className="t-card">Solicitações de conversa</h2>
              <p className="max-w-[40ch] t-legenda">
                Quando alguém que você não autorizou te escrever, a conversa espera aqui — sem contar no seu contador e sem avisar que
                você viu.
              </p>
            </div>
          ))}
        {aba === "autorizados" && autorizados.length === 0 && (
          <p className="px-4 py-12 text-center t-legenda">Nenhuma conversa ainda. Toque no nome de alguém que está online para puxar assunto.</p>
        )}
        <ListaConversas conversas={lista} ativa={conversaId} hrefDe={rotaMensagens} />
      </div>
    </div>
  );

  const direita = aberta ? (
    <JanelaConversa
      key={aberta.id}
      conversa={aberta}
      aoResolverPedido={resolver}
      cabecalho={{
        antes: (
          <Link
            href={rotaMensagens()}
            aria-label="Mensagens"
            className="alvo -ml-2 inline-flex size-9 shrink-0 items-center justify-center rounded-full text-ink-body hover:bg-item-hover md:hidden"
          >
            <ArrowLeft size={18} aria-hidden />
          </Link>
        ),
      }}
    />
  ) : inexistente ? (
    <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
      <p className="t-card">Não deu para abrir essa conversa.</p>
      <Link href={rotaMensagens()} className={btnSecundario}>
        Mensagens
      </Link>
    </div>
  ) : (
    <div className="flex h-full flex-col items-center justify-center gap-1.5 px-6 text-center">
      <h2 className="t-subtitulo">As suas mensagens</h2>
      <p className="t-legenda">Toque numa conversa à esquerda para abri-la aqui.</p>
    </div>
  );

  return (
    <div
      className={cn(
        "forum-largo superficie-casa mx-auto grid w-full max-w-[1120px] grid-cols-[minmax(0,1fr)] overflow-hidden md:grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[360px_minmax(0,1fr)]",
        // celular: altura útil entre as pílulas da subnav e a barra de baixo; ≥ 768 (menu lateral): a janela inteira
        /* T-040: com o teclado aberto, --altura-visivel (visualViewport) entra no lugar da altura da tela, e o campo de
           escrever, que mora no pé da janela, fica acima do teclado; sem teclado a conta é a de sempre */
        "h-[calc(var(--altura-visivel,calc(var(--dvh-escala)*100))-var(--topo-h)-var(--e-6)-36px-32px-104px)] min-h-[440px] max-md:[html[data-teclado]_&]:min-h-0 md:h-[calc((var(--dvh-escala)*100)-var(--topo-h)-var(--e-6)-48px)] md:min-h-[520px]",
      )}
    >
      <div className={cn("min-h-0 md:border-r md:border-filete", conversaId && "hidden md:block")}>{coluna}</div>
      <div className={cn("min-h-0", !conversaId && "hidden md:block")}>{direita}</div>
    </div>
  );
}
