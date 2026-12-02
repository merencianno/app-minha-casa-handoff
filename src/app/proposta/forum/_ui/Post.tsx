"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bookmark, Flag, Link2, MessageCircle, MoreHorizontal, Pencil, Pin, Star, ThumbsUp, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { IconeVivo } from "@/components/casa";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { EU_ID, LIMITES, type PostDoForum } from "../_dados/forum";
import { area, autor, contagem, discussao, estiloArea, tempo } from "./formato";
import { useForum } from "./estado";
import { Avatar, NomePessoa, rotaPerfil } from "./Pessoa";
import { rotaArea, rotaDiscussao, rotaPost } from "./Colunas";
import { CartaoEstudo, MidiaDoPostView } from "./Midia";
import { TextoRico } from "./TextoRico";
import { FioEmLinha } from "./Conversa";
import { useFocoAoVoltar } from "./voltar";

/* O post do Fórum no cartão do original (T-025, pedido 155, tarefas 8 e 9; CardPost.jsx, agora.css §2): sem borda, raio
   12, sombra leve, 16/20 de recuo, 16 px de papel entre cartões. De cima para baixo: a procedência (ÁREA › Discussão),
   o autor (avatar 40, nome 15/500, "há 3 h" que abre o post), o título 19/500 em até 3 linhas, o corpo 15,5/1,6 cortado
   em 4 linhas com "Ver mais" que abre no lugar, a mídia de borda a borda, os contadores e as ações. Clicar na área
   livre do cartão abre o post (só mouse; o teclado usa o tempo, o título e "Responder"). As cores, a fonte e os ícones
   são os da casa. */

export const btnFantasma =
  "inline-flex h-9 items-center justify-center gap-2 rounded-controle px-3 text-[13.5px] text-ink-body transition-colors hover:bg-item-hover hover:text-foreground";
export const btnPrimario =
  "pressionar inline-flex h-9 items-center justify-center gap-2 rounded-controle bg-primary px-4 text-[13.5px] font-medium text-primary-foreground shadow-botao transition-colors hover:bg-primary-hover disabled:opacity-40";
export const btnSecundario =
  "inline-flex h-9 items-center justify-center gap-2 rounded-controle bg-controle-sec px-4 text-[13.5px] text-foreground transition-colors hover:bg-controle-sec-hover";

/** A procedência do original (ChipDeProcedencia.jsx; agora.css:2112-2126), acima do autor: a área em 10,5/500, caixa
    alta e .12em, na cor dela; "›" apagado; a discussão em 12/400 cinza, cortada com reticências; a estrela de 12 quando
    a discussão é salva. A área leva à área e a discussão à discussão. */
export function Trilha({ post, className, fim }: { post: PostDoForum; className?: string; fim?: React.ReactNode }) {
  const f = useForum();
  const d = discussao(post.discussaoId);
  const a = d ? area(d.areaSlug) : undefined;
  if (!d) return fim ? <div className={cn("mb-2 flex justify-end", className)}>{fim}</div> : null;
  return (
    <div className={cn("mb-2 flex min-w-0 items-baseline gap-[7px]", className)}>
      <Link
        href={rotaArea(d.areaSlug)}
        className="cor-area shrink-0 text-[10.5px] leading-none font-medium tracking-[0.12em] uppercase hover:underline"
        style={estiloArea(d.areaSlug)}
      >
        {a?.nome}
      </Link>
      <span aria-hidden className="shrink-0 text-[12px] leading-none text-muted-foreground/60">
        ›
      </span>
      <Link href={rotaDiscussao(d.id)} className="min-w-0 truncate text-[12px] leading-[1.3] text-muted-foreground hover:underline max-[820px]:max-w-[40%]">
        {d.titulo}
      </Link>
      {f.favorita(d.id) && <Star size={12} aria-label="Discussão salva" className="shrink-0 self-center fill-current text-[#b08a2e]" />}
      {fim && <span className="ml-auto shrink-0 self-center">{fim}</span>}
    </div>
  );
}

/** "Fixado", pequeno, no fim da linha da procedência. */
function SeloFixado() {
  return (
    <span className="inline-flex items-center gap-1 text-[12px] leading-none text-muted-foreground">
      <Pin size={12} strokeWidth={2} aria-hidden /> Fixado
    </span>
  );
}

const ITEM_MENU = "min-h-9 gap-2.5 rounded-[6px] px-2.5 text-[14px] leading-[1.4] font-medium";

export function MenuPost({ post, aoEditar }: { post: PostDoForum; aoEditar?: () => void }) {
  const f = useForum();
  const meu = post.autorId === EU_ID;
  const [apagar, setApagar] = useState(false);
  const [denunciar, setDenunciar] = useState(false);
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={`Mais ações deste post de ${autor(post.autorId).nome}`}
            className="alvo inline-flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-item-hover hover:text-foreground data-[state=open]:bg-item-ativo"
          >
            <MoreHorizontal size={18} aria-hidden />
          </button>
        </DropdownMenuTrigger>
        {/* O menu do original (CardPost.jsx:1318-1388; agora.css:3648-3661): pelo menos 220 de largura, itens de 36 com
            ícone de 16; Editar · Copiar link · Apagar (no meu) e, separado, Denunciar (no de outra pessoa). Sem "Ocultar":
            "ou se edita ou se deleta" (o Ícaro). */}
        <DropdownMenuContent align="end" className="vidro-casa min-w-[220px] rounded-[8px] p-1.5">
          {meu && (
            <DropdownMenuItem className={ITEM_MENU} onSelect={() => aoEditar?.()}>
              <Pencil size={16} strokeWidth={1.75} aria-hidden /> Editar
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            className={ITEM_MENU}
            onSelect={() => {
              try {
                void navigator.clipboard?.writeText(`${location.origin}${rotaPost(post.id)}`);
              } catch {}
              toast("Link copiado. Ele só abre para quem é da casa.");
            }}
          >
            <Link2 size={16} strokeWidth={1.75} aria-hidden /> Copiar link
          </DropdownMenuItem>
          {meu ? (
            <DropdownMenuItem className={cn(ITEM_MENU, "text-destructive focus:text-destructive")} onSelect={() => setApagar(true)}>
              <Trash2 size={16} strokeWidth={1.75} aria-hidden /> Apagar
            </DropdownMenuItem>
          ) : (
            <>
              <DropdownMenuSeparator className="my-[5px]" />
              <DropdownMenuItem className={cn(ITEM_MENU, "font-semibold text-foreground focus:text-destructive")} onSelect={() => setDenunciar(true)}>
                <Flag size={16} strokeWidth={1.75} aria-hidden /> Denunciar
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={apagar} onOpenChange={setApagar}>
        <DialogContent className="vidro-casa-espesso gap-4 rounded-painel-lg p-6 sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="t-subtitulo">Apagar este post?</DialogTitle>
            <DialogDescription className="sr-only">Confirmação</DialogDescription>
          </DialogHeader>
          <DialogFooter className="mx-0 mb-0 gap-2 rounded-none border-t border-linha-sutil bg-transparent px-0 pt-4 pb-0">
            <button type="button" className={btnFantasma} onClick={() => setApagar(false)}>
              Cancelar
            </button>
            <button
              type="button"
              className="inline-flex h-9 items-center rounded-controle bg-destructive px-4 text-[13.5px] font-medium text-white"
              onClick={() => {
                setApagar(false);
                f.apagarPost(post.id);
              }}
            >
              Apagar
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Denuncia aberta={denunciar} onOpenChange={setDenunciar} />
    </>
  );
}

function Denuncia({ aberta, onOpenChange }: { aberta: boolean; onOpenChange: (v: boolean) => void }) {
  const [motivo, setMotivo] = useState("");
  const [assumo, setAssumo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const enviar = () => {
    if (!motivo.trim()) return setErro("Escreva o motivo da denúncia.");
    if (!assumo) return setErro("É preciso assumir a responsabilidade pela denúncia.");
    onOpenChange(false);
    setMotivo("");
    setAssumo(false);
    setErro(null);
    toast("Denúncia enviada. A moderação vai olhar.");
  };
  return (
    <Dialog open={aberta} onOpenChange={onOpenChange}>
      <DialogContent className="vidro-casa-espesso gap-4 rounded-painel-lg p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="t-subtitulo">Denunciar</DialogTitle>
          <DialogDescription className="sr-only">Por que você está denunciando</DialogDescription>
        </DialogHeader>
        <label className="flex flex-col gap-1.5">
          <span className="t-rotulo">Por que você está denunciando</span>
          <textarea
            value={motivo}
            onChange={(e) => setMotivo(e.target.value.slice(0, LIMITES.motivoDaDenuncia))}
            placeholder="O que há de errado aqui?"
            rows={3}
            className="resize-none rounded-painel bg-controle-sec font-sans px-3.5 py-2.5 text-[14.5px] outline-none placeholder:text-muted-foreground focus:bg-transparent focus:shadow-[0_0_0_1px_var(--ring)]"
          />
          <span className="num self-end t-rotulo font-normal">
            {motivo.length} / {LIMITES.motivoDaDenuncia}
          </span>
        </label>
        <label className="flex items-start gap-2.5 text-[14px]">
          <input type="checkbox" checked={assumo} onChange={(e) => setAssumo(e.target.checked)} className="mt-1 size-4 accent-[var(--primary)]" />
          Assumo a responsabilidade por esta denúncia.
        </label>
        {erro && <p className="text-[13px] text-destructive" role="alert">{erro}</p>}
        <DialogFooter className="mx-0 mb-0 gap-2 rounded-none border-t border-linha-sutil bg-transparent px-0 pt-4 pb-0">
          <button type="button" className={btnFantasma} onClick={() => onOpenChange(false)}>
            Cancelar
          </button>
          <button type="button" className={btnPrimario} onClick={enviar}>
            Enviar
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const plural = (n: number, um: string, varios: string) => `${contagem(n)} ${n === 1 ? um : varios}`;

/** Os contadores do original (CardPost.jsx:713-743; agora.css:2254-2280): 44 de altura (40 no celular), 13/400 cinza;
    à esquerda o apoio (o polegar verde desde o §395) e "12 apoios"; à direita "8 respostas", que abre o post (no post aberto, desce até
    as respostas). Some inteira quando os dois são zero: "zero exposto é humilhação pública". */
export function ContadoresPost({ post, aoVerRespostas }: { post: PostDoForum; aoVerRespostas?: () => void }) {
  const f = useForum();
  const apoios = f.apoiosDe(post);
  if (apoios === 0 && post.respostas === 0) return null;
  /* §379: no rodapé do card do Figma (q49): os dois juntos à esquerda, 24 × k entre eles; o polegar verde e o balão
     de 26 × k, 8 × k até o número, 700 de 20 × k; o apoio a 64% da tinta, as respostas a 42%. §395: o polegar verde */
  return (
    <div className="card-j-rodape cartao-forum-contadores">
      {apoios > 0 && (
        <span className="card-j-apoio">
          <ThumbsUp strokeWidth={2} aria-hidden />
          {plural(apoios, "apoio", "apoios")}
        </span>
      )}
      {post.respostas > 0 && (
        <span>
          <MessageCircle strokeWidth={2} aria-hidden />
          {aoVerRespostas ? (
            <button type="button" onClick={aoVerRespostas} className="hover:underline hover:underline-offset-2">
              {plural(post.respostas, "resposta", "respostas")}
            </button>
          ) : (
            <Link href={rotaPost(post.id)} className="hover:underline hover:underline-offset-2">
              {plural(post.respostas, "resposta", "respostas")}
            </Link>
          )}
        </span>
      )}
    </div>
  );
}

const BTN_ACAO =
  "inline-flex h-11 min-w-0 flex-1 basis-0 items-center justify-center gap-1.5 rounded-[8px] text-[13px] leading-[1.3] font-medium transition-colors min-[821px]:gap-2 min-[821px]:text-[14px] min-[821px]:leading-[1.4]";

/** As três ações do original, nesta ordem e nada mais (BotaoApoiar.jsx, CardPost.jsx:758-795; agora.css:2303-2319):
    Apoiar ↔ Apoiado (sem descurtir), Responder, Salvar ↔ Salvo, em terços iguais numa faixa de 44, com ícone de 20 e
    rótulo (que nunca some no celular). Em repouso, cinza; no hover, a lavagem; aceso, a cor da ação sem fundo e o ícone
    cheio. O Apoiar pulsa (1 → 0,86 → 1 em 260 ms) e o nome acessível leva a contagem ("Apoiar, 12 apoios"). */
export function AcoesPost({ post, aoResponder }: { post: PostDoForum; aoResponder?: () => void }) {
  const f = useForum();
  const apoiado = f.apoiado(post);
  const salvo = f.salvo(post);
  const apoios = f.apoiosDe(post);
  const [pulso, setPulso] = useState(0);
  const nomeApoio = apoiado ? "Apoiado" : "Apoiar";
  return (
    <div className="flex h-11 items-stretch">
      <button
        type="button"
        onClick={() => {
          f.alternarApoio(post);
          setPulso((n) => n + 1);
        }}
        aria-pressed={apoiado}
        aria-label={`${nomeApoio}, ${plural(apoios, "apoio", "apoios")}`}
        className={cn(BTN_ACAO, apoiado ? "text-[var(--apoio)]" : "text-muted-foreground hover:bg-item-hover hover:text-foreground")}
      >
        <ThumbsUp
          key={pulso}
          size={20}
          strokeWidth={1.6}
          className={cn(pulso > 0 && "apoio-pulso", apoiado && "fill-current text-[var(--apoio-icone)]")}
          aria-hidden
        />
        <span aria-hidden>{nomeApoio}</span>
      </button>
      {post.respostasFechadas ? (
        <span title="A conversa deste post está fechada." className={cn(BTN_ACAO, "cursor-default text-muted-foreground/50")}>
          <MessageCircle size={20} strokeWidth={1.6} aria-hidden />
          Responder
        </span>
      ) : (
        <button type="button" onClick={aoResponder} className={cn(BTN_ACAO, "text-muted-foreground hover:bg-item-hover hover:text-foreground")}>
          <IconeVivo icone={MessageCircle} tamanho={20} />
          Responder
        </button>
      )}
      <button
        type="button"
        onClick={() => f.alternarSalvo(post)}
        aria-pressed={salvo}
        className={cn(BTN_ACAO, salvo ? "text-destaque" : "text-muted-foreground hover:bg-item-hover hover:text-foreground")}
      >
        <Bookmark size={20} strokeWidth={1.6} className={cn(salvo && "fill-current")} aria-hidden />
        {salvo ? "Salvo" : "Salvar"}
      </button>
    </div>
  );
}

/** O autor do original (CabecaDeAutor.jsx; agora.css:2143-2186): avatar 40 com vão de 12; o nome 15/500 numa linha,
    que leva ao perfil; a meta 13/400 cinza ("há 3 h", que abre o post, e "Editado"); o ⋯ de 32 só aparece com o mouse
    no cartão (sempre no toque e com o menu aberto). A foto também leva ao perfil, como no Facebook. */
function Cabeca({ post, aoEditar }: { post: PostDoForum; aoEditar: () => void }) {
  return (
    <header className="flex min-w-0 items-center gap-3">
      <Link href={rotaPerfil(post.autorId)} aria-label={autor(post.autorId).nome} tabIndex={-1} className="shrink-0 rounded-full">
        <Avatar id={post.autorId} tamanho={40} />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-px">
        <NomePessoa id={post.autorId} className="truncate text-[15px] leading-[1.3] font-medium" />
        <p className="m-0 flex items-center gap-1.5 text-[13px] leading-[1.4] text-muted-foreground tabular-nums">
          <Link href={rotaPost(post.id)} className="hover:underline">
            {tempo(post.criadoMin)}
          </Link>
          {post.editado && (
            <>
              <span aria-hidden className="text-muted-foreground/60">·</span>
              <span>Editado</span>
            </>
          )}
        </p>
      </div>
      <div className="-mt-0.5 -mr-1.5 shrink-0 self-start transition-opacity [@media(hover:hover)_and_(pointer:fine)]:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover/cartao:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:focus-within:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:has-[[data-state=open]]:opacity-100">
        <MenuPost post={post} aoEditar={aoEditar} />
      </div>
    </header>
  );
}

/** Título e corpo do original (agora.css:2210-2245): título h3 19/500 em até 3 linhas, 12 abaixo do autor; corpo
    15,5/1,6, 8 abaixo do título (12 sem título), cortado em 4 linhas, com "Ver mais" / "Ver menos" no destaque,
    sublinhado, que abre no próprio cartão. No post aberto: título 26/500 e corpo 17/1,75 inteiro. */
function Corpo({ post, aberto }: { post: PostDoForum; aberto: boolean }) {
  const [inteiro, setInteiro] = useState(false);
  const [corta, setCorta] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || aberto) return;
    const medir = () => setCorta(el.scrollHeight > el.clientHeight + 1);
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, [aberto, inteiro, post.corpo]);
  return (
    <>
      {post.titulo &&
        (aberto ? (
          <h1 className="m-0 mt-3.5 font-display text-[26px] leading-[1.25] font-medium tracking-[-0.03em] text-pretty text-foreground">{post.titulo}</h1>
        ) : (
          <h3 className="card-j-titulo m-0 mt-3 line-clamp-3">
            <Link href={rotaPost(post.id)} className="hover:underline hover:underline-offset-2">
              {post.titulo}
            </Link>
          </h3>
        ))}
      <div
        ref={ref}
        className={cn(
          "text-ink-body",
          aberto ? (post.titulo ? "mt-3" : "mt-3") : post.titulo ? "mt-2" : "mt-3",
          aberto ? "text-[17px] leading-[1.75]" : "text-[15.5px] leading-[1.6]",
          !aberto && !inteiro && "line-clamp-4",
        )}
      >
        <TextoRico texto={post.corpo} />
      </div>
      {!aberto && (corta || inteiro) && (
        <button
          type="button"
          aria-expanded={inteiro}
          onClick={() => setInteiro(!inteiro)}
          className="w-fit text-[15.5px] leading-[1.6] font-medium text-destaque underline decoration-1 underline-offset-2"
        >
          {inteiro ? "Ver menos" : "Ver mais"}
        </button>
      )}
    </>
  );
}

function Editor({ post, aoFechar }: { post: PostDoForum; aoFechar: () => void }) {
  const f = useForum();
  const [texto, setTexto] = useState(post.corpo);
  return (
    <div className="mt-3 flex flex-col gap-2">
      <textarea
        value={texto}
        autoFocus
        onChange={(e) => setTexto(e.target.value.slice(0, LIMITES.corpoDoPost))}
        rows={5}
        className="resize-y rounded-painel font-sans bg-controle-sec px-3.5 py-2.5 text-[15px] leading-[1.6] outline-none focus:bg-transparent focus:shadow-[0_0_0_1px_var(--ring)]"
      />
      {!texto.trim() && <p className="text-[13px] text-destructive">Um post não pode ficar sem texto.</p>}
      <div className="flex justify-end gap-2">
        <button type="button" className={btnFantasma} onClick={aoFechar}>
          Cancelar
        </button>
        <button
          type="button"
          disabled={!texto.trim()}
          className={btnPrimario}
          onClick={() => {
            f.editarPost(post.id, texto.trim());
            aoFechar();
          }}
        >
          Salvar
        </button>
      </div>
    </div>
  );
}

const INTERATIVO = "a, button, input, textarea, select, label, [role='button'], [role='menu'], [role='dialog'], iframe, video, [data-fio-em-linha]";

export function CartaoPost({
  post,
  inteiro = false,
  semTrilha = false,
  aoResponder,
  aoVerRespostas,
  rodape,
}: {
  post: PostDoForum;
  /** o post aberto: sem corte e sem o clique que abre */
  inteiro?: boolean;
  semTrilha?: boolean;
  aoResponder?: () => void;
  /** "8 respostas": no feed abre o post; no post aberto, desce até as respostas */
  aoVerRespostas?: () => void;
  /** o que vem depois das ações, dentro do cartão (no post aberto, a caixa de resposta) */
  rodape?: React.ReactNode;
}) {
  const [editando, setEditando] = useState(false);
  /* o fio em linha (§330): 0 = fechado; cada toque em Responder soma 1 e devolve o cursor ao campo */
  const [fio, setFio] = useState(0);
  const d = discussao(post.discussaoId);
  const ref = useRef<HTMLElement>(null);
  useFocoAoVoltar(post.id, ref);
  /* §379: não há página de post na navegação. O clique no post (na área livre, no título, na hora ou em "N respostas")
     abre o fio ali mesmo, no próprio card, como no Instagram e no Facebook; um segundo clique na área livre fecha. A rota
     do post fica para link direto (uma notificação, um link colado) e mostra o mesmo card único. */
  const abrirFio = () => setFio((n) => (n ? 0 : 1));
  const lembrar = (e: React.MouseEvent) => {
    const href = (e.target as Element).closest("a")?.getAttribute("href");
    if (!href?.startsWith(rotaPost(post.id))) return;
    e.preventDefault();
    setFio((n) => n || 1);
  };
  /* a área livre do cartão abre o fio, só com o mouse e sem texto selecionado (CardPost.jsx:76-91) */
  const cliqueLivre = (e: React.MouseEvent) => {
    if (inteiro || e.button !== 0 || e.defaultPrevented) return;
    if ((e.target as Element).closest(INTERATIVO)) return;
    if (getSelection()?.toString()) return;
    abrirFio();
  };

  return (
    <article
      ref={inteiro ? undefined : ref}
      tabIndex={inteiro ? undefined : -1}
      data-clicavel={inteiro ? undefined : ""}
      onClickCapture={inteiro ? undefined : lembrar}
      onClick={cliqueLivre}
      className={cn(
        "cartao-forum card-j group/cartao relative flex min-w-0 flex-col outline-none focus-visible:shadow-[0_0_0_2px_var(--ring)]",
        !inteiro && "cursor-pointer",
      )}
    >
      {!semTrilha ? <Trilha post={post} fim={post.fixado ? <SeloFixado /> : undefined} /> : post.fixado && <div className="mb-2"><SeloFixado /></div>}
      <Cabeca post={post} aoEditar={() => setEditando(true)} />

      {editando ? <Editor post={post} aoFechar={() => setEditando(false)} /> : <Corpo post={post} aberto={inteiro} />}
      <MidiaDoPostView post={post} />
      {post.publicacao && <CartaoEstudo pub={post.publicacao} areaSlug={d?.areaSlug} inteiro={inteiro} />}

      <ContadoresPost post={post} aoVerRespostas={aoVerRespostas ?? (inteiro ? undefined : () => setFio((n) => (n ? 0 : 1)))} />
      <AcoesPost post={post} aoResponder={aoResponder ?? (() => setFio((n) => n + 1))} />
      {rodape}
      {!inteiro && !rodape && fio > 0 && <FioEmLinha post={post} focar={fio} />}
    </article>
  );
}
