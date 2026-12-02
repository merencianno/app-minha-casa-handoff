"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ChevronDown, CornerDownRight, ThumbsUp, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { CampoDeResposta } from "@/components/casa/CampoDeResposta";
import { CONVERSAS, EU_ID, GIFS, LIMITES, ORDENS_DE_RESPOSTA, type PostDoForum, type RespostaDoForum } from "../_dados/forum";
import { GifView } from "./Midia";
import { area, autor, discussao, flexao, primeiroNome, tempo } from "./formato";
import { useForum } from "./estado";
import { Avatar, NomePessoa } from "./Pessoa";
import { CARTAO_LATERAL, PontoArea, rotaDiscussao, rotaPost } from "./Colunas";
import { AbasDeTexto } from "./Abas";
import { CartaoPost, btnSecundario } from "./Post";
import { SO_SEM_DIREITA, TresColunas } from "./TresColunas";
import { temRotaAnterior } from "./voltar";
import { travessao } from "./marcacao";

/* O post aberto do original (Conversa.jsx, ArvoreRespostas.jsx, CaixaDeResposta.jsx; spec §4; T-025, pedido 155, tarefa
   12). A call manda: Responder (no feed ou aqui) abre o post e põe o cursor no campo de resposta, que mora dentro do
   cartão. As respostas em dois níveis, como o Ícaro decidiu ("respostas e réplicas, apenas"): comentário (avatar 32) e
   réplica (avatar 28, recuo de 36; 20 no celular); do 3º nível em diante tudo achata no recuo da réplica, com "Em
   resposta a Fulano". As réplicas nascem fechadas atrás de "Ver respostas (N)"; com mais de 4 comentários, aparecem 3 e
   "Ver mais N respostas". Sem bolha: nome 15/500 e texto 14,5/1,6; o fio vertical de 1 px liga só as réplicas. O
   campo é a pílula do Facebook (o Ícaro: "exatamente o mesmo layout que o Facebook usa"): Enter envia, Shift+Enter
   quebra a linha, Esc cancela, sem botão. */

type Ramo = RespostaDoForum & { replicas: Replica[]; total: number; peso: number };
type Replica = RespostaDoForum & { emRespostaA?: string };

function montarRamos(rs: RespostaDoForum[], ordem: "melhores" | "recentes"): Ramo[] {
  const filhos = new Map<string | null, RespostaDoForum[]>();
  rs.forEach((r) => filhos.set(r.paiId, [...(filhos.get(r.paiId) ?? []), r]));
  const cronologico = (a: RespostaDoForum, b: RespostaDoForum) => b.minutos - a.minutos;
  /* os descendentes de uma réplica, em ordem de leitura, achatados com "Em resposta a" */
  const achatar = (pai: RespostaDoForum): Replica[] =>
    (filhos.get(pai.id) ?? []).sort(cronologico).flatMap((r) => [{ ...r, emRespostaA: pai.oculta ? "uma resposta ocultada" : autor(pai.autorId).nome }, ...achatar(r)]);
  const ramos = (filhos.get(null) ?? []).map((c) => {
    const replicas = (filhos.get(c.id) ?? []).sort(cronologico).flatMap((r) => [r as Replica, ...achatar(r)]);
    const peso = c.apoios + replicas.reduce((s, r) => s + r.apoios, 0) + 3 * replicas.length;
    return { ...c, replicas, total: replicas.length, peso };
  });
  return ramos.sort((a, b) => (ordem === "melhores" ? b.peso - a.peso || b.minutos - a.minutos : a.minutos - b.minutos));
}

/** O campo de resposta (CaixaDeResposta.jsx), no desenho do Figma (§379, CampoDeResposta): o avatar, a pílula
    que cresce até 168 px, o clipe e o selo .GIF; o enviar só aparece com texto. Tocar num GIF já envia. */
function CaixaDeResposta({
  post,
  paiId,
  placeholder,
  pequeno = false,
  respondendoA,
  aoCancelar,
  aoEnviado,
  campoRef,
  focar = 0,
}: {
  post: PostDoForum;
  paiId: string | null;
  placeholder: string;
  pequeno?: boolean;
  respondendoA?: string;
  aoCancelar?: () => void;
  aoEnviado?: () => void;
  campoRef?: React.RefObject<HTMLTextAreaElement | null>;
  /** muda de valor a cada pedido de foco */
  focar?: number | boolean | string;
}) {
  const f = useForum();
  const [texto, setTexto] = useState("");
  const [gifs, setGifs] = useState(false);
  const proprio = useRef<HTMLTextAreaElement>(null);
  const ref = campoRef ?? proprio;
  useEffect(() => {
    if (focar) ref.current?.focus({ preventScroll: true });
  }, [focar, ref]);
  if (post.respostasFechadas) return <p className="m-0 py-2 text-[13px] text-muted-foreground italic">A conversa deste post está fechada.</p>;
  const enviar = (gifId?: string, anexo?: string) => {
    const t = [texto.trim(), anexo ? `📎 ${anexo}` : ""].filter(Boolean).join("\n");
    if (!t && !gifId) return;
    f.responder(post.id, paiId, t, gifId);
    setTexto("");
    setGifs(false);
    aoEnviado?.();
  };
  return (
    <div className="flex flex-col pt-2 pb-1" data-caixa-resposta={paiId ?? "post"}>
      {respondendoA && (
        <p className="m-0 mb-2 inline-flex items-center gap-1 text-[13px] text-destaque">
          Respondendo a {respondendoA}
          <button type="button" onClick={aoCancelar} aria-label="Cancelar a resposta" className="-my-1 inline-flex size-7 items-center justify-center rounded-full hover:bg-item-hover">
            <X size={12} strokeWidth={2} aria-hidden />
          </button>
        </p>
      )}
      <CampoDeResposta
        texto={texto}
        campoRef={ref}
        pequeno={pequeno}
        avatar={<Avatar id={EU_ID} tamanho={pequeno ? 28 : 32} />}
        placeholder={placeholder}
        aoMudar={(v, el) => {
          const ed = travessao(v, el.selectionStart);
          setTexto((ed ? ed.texto : v).slice(0, LIMITES.corpoDoPost));
          if (ed) requestAnimationFrame(() => el.setSelectionRange(ed.inicio, ed.fim));
        }}
        aoEnviar={(anexo) => enviar(undefined, anexo)}
        aoEscape={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (!texto && aoCancelar) aoCancelar();
          else (e.target as HTMLTextAreaElement).blur();
        }}
        gif={{ aberto: gifs, alternar: () => setGifs((g) => !g) }}
      >
        {/* T-040 (§333): o GIF no comentário, escolhido ali mesmo; tocar num GIF já envia, com o texto que houver */}
        {gifs && (
          <div role="listbox" aria-label="GIFs" className="mt-2 grid grid-cols-4 gap-1.5 rounded-[14px] bg-controle-sec p-1.5 animate-in fade-in-0 slide-in-from-top-1 duration-200 motion-reduce:animate-none">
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
        {texto.length >= LIMITES.corpoContadorDesde && (
          <span className={cn("mt-1 self-end text-[12px] tabular-nums", texto.length >= LIMITES.corpoDoPost ? "text-destructive" : "text-muted-foreground")}>
            {texto.length} / {LIMITES.corpoDoPost}
          </span>
        )}
      </CampoDeResposta>
    </div>
  );
}

/** Uma resposta, sem bolha: o texto solto no cartão, as ações embaixo (Apoio · Responder · tempo). */
function LinhaDeResposta({
  r,
  post,
  avatar,
  destacada,
  respondendo,
  aoResponder,
  aoCancelar,
  emLinha = false,
}: {
  r: Replica;
  post: PostDoForum;
  avatar: 32 | 28;
  destacada: boolean;
  respondendo: boolean;
  aoResponder: () => void;
  aoCancelar: () => void;
  /** no fio em linha do feed: nada leva a outra tela (§330) */
  emLinha?: boolean;
}) {
  const f = useForum();
  const apoiado = f.apoioResposta(r);
  const apoios = r.apoios + (apoiado ? 1 : 0);
  const nome = autor(r.autorId).nome;
  return (
    <div
      id={emLinha ? undefined : r.id}
      className={cn(
        "flex items-start gap-2.5 rounded-[14px]",
        destacada && "-mx-3.5 -my-2.5 bg-destaque-suave/70 px-3.5 py-2.5",
        r.id.startsWith("r-nova") && "animate-in fade-in-0 slide-in-from-bottom-1 duration-300 motion-reduce:animate-none",
      )}
    >
      <Avatar id={r.autorId} tamanho={avatar} className="relative z-[1]" />
      <div className="flex min-w-0 flex-1 flex-col">
        {r.emRespostaA && (
          <p className="m-0 mb-0.5 inline-flex items-center gap-1 text-[12.5px] text-muted-foreground">
            <CornerDownRight size={12} strokeWidth={2} aria-hidden /> Em resposta a {r.emRespostaA}
          </p>
        )}
        {r.oculta ? (
          <p className="m-0 py-1 text-[14.5px] leading-[1.6] text-muted-foreground italic">Esta resposta foi ocultada pela moderação.</p>
        ) : (
          <>
            <NomePessoa id={r.autorId} className="w-fit text-[15px] leading-[1.3] font-medium" />
            {r.corpo && <p className="m-0 text-[14.5px] leading-[1.6] whitespace-pre-line text-ink-body">{r.corpo}</p>}
            {r.gifId && <GifView gifId={r.gifId} pequeno className="mt-2" />}
            <div className="flex items-center gap-4 pt-[7px] text-[13px] leading-[1.4] text-muted-foreground tabular-nums">
              <button
                type="button"
                onClick={() => f.alternarApoioResposta(r)}
                aria-pressed={apoiado}
                aria-label={`${apoiado ? "Apoiado" : "Apoiar"} — ${apoios} ${apoios === 1 ? "apoio" : "apoios"}`}
                className={cn("-m-2 inline-flex min-h-8 items-center gap-[5px] rounded-full p-2 transition-colors", apoiado ? "text-[var(--apoio)]" : "hover:text-foreground")}
              >
                <ThumbsUp size={12} strokeWidth={2} className={cn(apoiado && "fill-current text-[var(--apoio-icone)]")} aria-hidden />
                {apoios > 0 && <span>{apoios}</span>}
              </button>
              {!post.respostasFechadas && (
                <button
                  type="button"
                  onClick={respondendo ? aoCancelar : aoResponder}
                  aria-expanded={respondendo}
                  className={cn("-m-2 inline-flex min-h-8 items-center rounded-full p-2 font-medium transition-colors", respondendo ? "text-destaque" : "hover:text-foreground")}
                >
                  Responder
                </button>
              )}
              {emLinha ? (
                <span>{tempo(r.minutos)}</span>
              ) : (
                <Link href={`${rotaPost(post.id)}/${r.id}`} className="hover:underline">
                  {tempo(r.minutos)}
                </Link>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* O fio das réplicas (agora.css:3113-3121): 1 px no centro do avatar de 28, de 6 px abaixo dele a 6 px da próxima foto;
   a última não desenha, então uma réplica só não tem fio. */
const FIO = "relative pb-4 before:absolute before:top-[34px] before:bottom-[6px] before:left-[13.5px] before:w-px before:rounded-full before:bg-filete last:before:hidden";

function Comentario({
  ramo,
  post,
  foco,
  respondendo,
  setRespondendo,
  emLinha = false,
}: {
  ramo: Ramo;
  post: PostDoForum;
  foco?: string;
  respondendo: string | null;
  setRespondendo: (id: string | null) => void;
  emLinha?: boolean;
}) {
  const contemFoco = ramo.replicas.some((r) => r.id === foco);
  const temNova = ramo.replicas.some((r) => r.id.startsWith("r-nova"));
  const [aberto, setAberto] = useState(contemFoco || temNova);
  useEffect(() => {
    if (temNova || ramo.replicas.some((r) => r.id === respondendo)) setAberto(true);
  }, [temNova, respondendo, ramo.replicas]);
  const alvo = respondendo === ramo.id ? ramo : ramo.replicas.find((r) => r.id === respondendo);
  const linha = (r: Replica, avatar: 32 | 28) => (
    <LinhaDeResposta
      r={r}
      post={post}
      avatar={avatar}
      destacada={foco === r.id}
      respondendo={respondendo === r.id}
      aoResponder={() => setRespondendo(r.id)}
      aoCancelar={() => setRespondendo(null)}
      emLinha={emLinha}
    />
  );
  return (
    <li className="pb-4">
      {linha(ramo, 32)}
      {ramo.total > 0 && (
        <button
          type="button"
          onClick={() => setAberto(!aberto)}
          aria-expanded={aberto}
          className={cn(
            "mt-1 mb-1 ml-[30px] inline-flex min-h-[34px] items-center gap-1 rounded-full px-1.5 text-[14px] font-medium transition-colors hover:bg-item-hover",
            aberto ? "text-muted-foreground" : "text-ink-body",
          )}
        >
          <ChevronDown size={14} strokeWidth={2} aria-hidden className={cn("transition-transform duration-200", aberto && "rotate-180")} />
          {aberto ? "Ocultar respostas" : `Ver respostas (${ramo.total})`}
        </button>
      )}
      {aberto && ramo.total > 0 && (
        <ul className="m-0 mt-1 list-none pl-5 min-[821px]:pl-9">
          {ramo.replicas.map((r) => (
            <li key={r.id} className={FIO}>
              {linha(r, 28)}
            </li>
          ))}
        </ul>
      )}
      {/* §379: o "Responda a Caio" fica no pé do fio deste comentário: a resposta publicada entra logo acima dele, e o
          campo continua aberto para a próxima */}
      {alvo && (
        <div className="pl-5 min-[821px]:pl-9">
          <CaixaDeResposta
            post={post}
            paiId={alvo.id}
            pequeno
            focar={respondendo ?? 0}
            respondendoA={autor(alvo.autorId).nome}
            placeholder={`Responda a ${primeiroNome(autor(alvo.autorId).nome)}…`}
            aoCancelar={() => setRespondendo(null)}
            aoEnviado={() => setAberto(true)}
          />
        </div>
      )}
    </li>
  );
}

/* O fio em linha do feed (§330, T-040): Responder e "N respostas" abrem a conversa dentro do próprio cartão, como no
   Instagram e no Facebook, sem aba nem outra tela. O campo vem com o cursor; Enter envia e a resposta aparece na hora,
   logo acima do campo, como num chat. As melhores aparecem primeiro (duas; "Ver mais N respostas" abre o resto ali mesmo)
   e as réplicas seguem o desenho do post aberto. */
export function FioEmLinha({ post, focar }: { post: PostDoForum; focar: number }) {
  const f = useForum();
  const [respondendo, setRespondendo] = useState<string | null>(null);
  const [todas, setTodas] = useState(false);
  const campo = useRef<HTMLTextAreaElement>(null);
  const respostas = useMemo(() => f.respostas.filter((r) => r.postId === post.id), [f.respostas, post.id]);
  const ramos = useMemo(() => montarRamos(respostas, "melhores"), [respostas]);
  const antigas = ramos.filter((r) => !r.id.startsWith("r-nova"));
  const novas = ramos.filter((r) => r.id.startsWith("r-nova")).sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
  const mostrar = [...(todas ? antigas : antigas.slice(0, 2)), ...novas];
  const faltam = antigas.length - (todas ? antigas.length : Math.min(2, antigas.length));
  useEffect(() => {
    if (!focar) return;
    const t = setTimeout(() => {
      campo.current?.focus({ preventScroll: true });
      campo.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }, 40);
    return () => clearTimeout(t);
  }, [focar]);
  return (
    <div data-fio-em-linha className="fio-j mt-1 cursor-auto border-t border-filete pt-3">
      {mostrar.length > 0 && (
        <ul className="m-0 list-none p-0" aria-label="Respostas">
          {mostrar.map((r) => (
            <Comentario key={r.id} ramo={r} post={post} respondendo={respondendo} setRespondendo={setRespondendo} emLinha />
          ))}
        </ul>
      )}
      {faltam > 0 && (
        <button
          type="button"
          onClick={() => setTodas(true)}
          className="-mt-1 mb-2 inline-flex min-h-[34px] items-center gap-1 rounded-full px-1 text-[14px] font-medium text-muted-foreground hover:text-foreground"
        >
          <ChevronDown size={14} strokeWidth={2} aria-hidden />
          Ver {faltam === 1 ? "mais 1 resposta" : `mais ${faltam} respostas`}
        </button>
      )}
      <CaixaDeResposta
        post={post}
        paiId={null}
        campoRef={campo}
        placeholder={`Responda a ${primeiroNome(autor(post.autorId).nome)}…`}
        aoEnviado={() => requestAnimationFrame(() => campo.current?.scrollIntoView({ block: "center", behavior: "smooth" }))}
      />
    </div>
  );
}

function SobreQuemEscreveu({ post }: { post: PostDoForum }) {
  const f = useForum();
  const a = autor(post.autorId);
  const d = discussao(post.discussaoId);
  const outros = f.posts.filter((p) => p.autorId === a.id && p.id !== post.id).slice(0, 3);
  const conversa = CONVERSAS.find((c) => c.outroId === a.id && !c.pendente);
  return (
    <div className="flex flex-col gap-8">
      <section className={cn(CARTAO_LATERAL, "flex flex-col gap-3")}>
        <h2 className="t-rotulo">Sobre quem escreveu</h2>
        <div className="flex items-center gap-3">
          <Avatar id={a.id} tamanho={48} presenca />
          <div className="flex min-w-0 flex-col">
            <NomePessoa id={a.id} className="text-[15px]" />
            <span className="t-legenda">no Fórum {tempo(a.naPracaDesdeMin)}</span>
          </div>
        </div>
        {a.bio && <p className="text-[14px] leading-[1.55] text-ink-body">{a.bio}</p>}
        {a.id !== EU_ID && (
          <Link href={`/proposta/forum/mensagens${conversa ? `/${conversa.id}` : ""}`} className={cn(btnSecundario, "w-full")}>
            Mensagem
          </Link>
        )}
      </section>
      {outros.length > 0 && (
        <section className={cn(CARTAO_LATERAL, "flex flex-col gap-2")}>
          <h2 className="t-rotulo">Últimos posts {flexao(a.genero)} no Fórum</h2>
          <ul className="flex flex-col">
            {outros.map((p) => (
              <li key={p.id}>
                <Link href={rotaPost(p.id)} className="-mx-2 flex flex-col gap-0.5 rounded-controle-lg px-2 py-2 hover:bg-item-hover">
                  <span className="line-clamp-2 t-card">{p.titulo ?? p.corpo}</span>
                  <span className="t-legenda">{tempo(p.criadoMin)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {d && (
        <section className={cn(CARTAO_LATERAL, "flex flex-col gap-2")}>
          <h2 className="t-rotulo">A discussão</h2>
          <Link href={rotaDiscussao(d.id)} className="-mx-2 flex flex-col gap-0.5 rounded-controle-lg px-2 py-2 hover:bg-item-hover">
            <span className="t-card">{d.titulo}</span>
            <span className="flex items-center gap-1.5 t-legenda">
              <PontoArea slug={d.areaSlug} /> {area(d.areaSlug)?.nome}
            </span>
          </Link>
        </section>
      )}
    </div>
  );
}

export function NaoExiste({ titulo, texto, acao = "Ir para o Fórum", href = "/proposta/forum" }: { titulo: string; texto: string; acao?: string; href?: string }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-2 py-24 text-center">
      <h1 className="t-subtitulo">{titulo}</h1>
      <p className="t-legenda">{texto}</p>
      <Link href={href} className={cn(btnSecundario, "mt-4")}>
        {acao}
      </Link>
    </div>
  );
}

/* Voltar do post aberto (pedido 143): a seta; Esc volta quando o foco não está num campo; do tablet para cima, clicar
   no fundo vazio fora das colunas também volta. Volta com router.back() quando se veio de dentro do app (o feed reaparece
   na mesma posição) e para o feed quando o post foi aberto por link direto. */
function useVoltar() {
  const router = useRouter();
  return useCallback(() => {
    if (temRotaAnterior()) router.back();
    else router.push("/proposta/forum");
  }, [router]);
}

const CAMPO = "input, textarea, select, [contenteditable='true']";
const CAMADA_ABERTA = "[role='dialog'][data-state='open'], [role='alertdialog'][data-state='open'], [data-radix-popper-content-wrapper]";

function useVoltarPorFora(voltar: () => void) {
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented || e.isComposing) return;
      if (document.querySelector(CAMADA_ABERTA)) return;
      if ((document.activeElement as Element | null)?.closest(CAMPO)) return;
      voltar();
    };
    const clique = (e: MouseEvent) => {
      if (e.button !== 0 || e.defaultPrevented || !matchMedia("(min-width: 768px)").matches) return;
      if (getSelection()?.toString()) return;
      const grade = document.querySelector(".forum-grade");
      const alvo = e.target as Element | null;
      if (!grade || !alvo || !(alvo === grade || alvo.contains(grade))) return;
      if (alvo === document.documentElement || alvo === document.body) return;
      voltar();
    };
    document.addEventListener("keydown", tecla);
    document.addEventListener("click", clique);
    return () => {
      document.removeEventListener("keydown", tecla);
      document.removeEventListener("click", clique);
    };
  }, [voltar]);
}

export function Conversa({ postId, respostaId }: { postId: string; respostaId?: string }) {
  const f = useForum();
  const post = f.posts.find((p) => p.id === postId);
  const [ordem, setOrdem] = useState<"melhores" | "recentes">("melhores");
  const [respondendo, setRespondendo] = useState<string | null>(null);
  const [verTodas, setVerTodas] = useState(false);
  const [focarRaiz, setFocarRaiz] = useState(false);
  const campo = useRef<HTMLTextAreaElement>(null);
  const cabecaRespostas = useRef<HTMLHeadingElement>(null);
  const respostas = useMemo(() => f.respostas.filter((r) => r.postId === postId), [f.respostas, postId]);
  const ramos = useMemo(() => montarRamos(respostas, ordem), [respostas, ordem]);
  const voltar = useVoltar();
  useVoltarPorFora(voltar);

  /* chegou pelo Responder (?responder): o cursor vai para o campo de resposta (a call) */
  useEffect(() => {
    const u = new URL(window.location.href);
    if (!u.searchParams.has("responder")) return;
    setFocarRaiz(true);
    u.searchParams.delete("responder");
    window.history.replaceState(window.history.state, "", `${u.pathname}${u.search}${u.hash}`);
  }, []);
  useEffect(() => {
    if (!focarRaiz) return;
    const t = setTimeout(() => {
      campo.current?.focus({ preventScroll: true });
      campo.current?.scrollIntoView({ block: "center" });
    }, 60);
    return () => clearTimeout(t);
  }, [focarRaiz]);

  /* âncora numa resposta: abre o ramo e o teto de irmãs, centra e foca */
  useEffect(() => {
    if (!respostaId) return;
    setVerTodas(true);
    const t = setTimeout(() => document.getElementById(respostaId)?.scrollIntoView({ block: "center" }), 120);
    return () => clearTimeout(t);
  }, [respostaId]);

  if (!post)
    return (
      <NaoExiste
        titulo="Esta conversa não existe mais"
        texto="Ela pode ter sido removida por quem escreveu ou pela moderação. O resto do Fórum continua no lugar."
      />
    );

  /* as respostas que a pessoa acabou de publicar ficam no fim, logo acima do campo (§379) */
  const antigas = ramos.filter((r) => !r.id.startsWith("r-nova"));
  const novas = ramos.filter((r) => r.id.startsWith("r-nova")).sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
  const mostrar = [...(verTodas || antigas.length <= 4 ? antigas : antigas.slice(0, 3)), ...novas];
  const n = respostas.length;

  return (
    <TresColunas direita={<SobreQuemEscreveu post={post} />}>
      <div className="mb-2 flex h-12 items-center gap-2">
        <button
          type="button"
          onClick={voltar}
          aria-label="Voltar"
          title="Voltar (Esc)"
          className="-ml-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-foreground transition-colors hover:bg-item-hover"
        >
          <ArrowLeft size={20} strokeWidth={2} aria-hidden />
        </button>
        <p className="m-0 text-[17px] leading-none font-semibold">Post</p>
      </div>

      <CartaoPost
        post={post}
        inteiro
        aoResponder={() => {
          campo.current?.focus({ preventScroll: true });
          campo.current?.scrollIntoView({ block: "center", behavior: "smooth" });
        }}
        aoVerRespostas={() => {
          cabecaRespostas.current?.scrollIntoView({ block: "start", behavior: "smooth" });
          cabecaRespostas.current?.focus({ preventScroll: true });
        }}
        rodape={
          /* §379: as respostas e o campo dentro do mesmo card do post, como no feed: o fio, e no pé dele o campo */
          <section aria-labelledby="respostas" data-fio-em-linha className="fio-j mt-1 cursor-auto border-t border-filete pt-3">
            {n === 0 ? (
              <div className="flex flex-col items-center gap-1 py-6 text-center">
                <h2 id="respostas" ref={cabecaRespostas} tabIndex={-1} className="m-0 text-[15px] font-medium outline-none">
                  Ninguém respondeu ainda.
                </h2>
                <p className="m-0 text-[13px] text-muted-foreground">Uma pergunta sem resposta é falha da casa, não de quem perguntou.</p>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-1 pb-4 text-[14px] leading-[1.4] text-muted-foreground">
                  <h2 id="respostas" ref={cabecaRespostas} tabIndex={-1} className="m-0 text-[14px] font-medium text-foreground tabular-nums outline-none">
                    {n} {n === 1 ? "resposta" : "respostas"}
                  </h2>
                  {n > 1 && (
                    <>
                      <span aria-hidden>·</span>
                      <AbasDeTexto opcoes={ORDENS_DE_RESPOSTA} atual={ordem} aoTrocar={setOrdem} rotulo="Ordenar as respostas" className="gap-4" />
                    </>
                  )}
                </div>
                <ul className="m-0 list-none p-0">
                  {mostrar.map((r) => (
                    <Comentario key={r.id} ramo={r} post={post} foco={respostaId} respondendo={respondendo} setRespondendo={setRespondendo} />
                  ))}
                </ul>
                {mostrar.length < ramos.length && (
                  <button
                    type="button"
                    onClick={() => setVerTodas(true)}
                    className="mb-2 inline-flex min-h-[34px] items-center gap-1 rounded-full px-1 text-[14px] font-medium text-muted-foreground hover:underline"
                  >
                    <ChevronDown size={14} strokeWidth={2} aria-hidden />
                    Ver mais {ramos.length - mostrar.length} {ramos.length - mostrar.length === 1 ? "resposta" : "respostas"}
                  </button>
                )}
              </>
            )}
            <CaixaDeResposta post={post} paiId={null} campoRef={campo} placeholder={`Responda a ${primeiroNome(autor(post.autorId).nome)}…`} />
          </section>
        }
      />

      <div className={cn("pt-8", SO_SEM_DIREITA)}>
        <SobreQuemEscreveu post={post} />
      </div>
    </TresColunas>
  );
}
