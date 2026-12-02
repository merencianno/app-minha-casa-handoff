"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Bookmark, BookOpenText, Camera, Eye, ImageIcon, MessageCircle, MoreHorizontal, Pencil, ThumbsUp } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { IconeVivo } from "@/components/casa";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { CONVERSAS, EU_ID, PERFIS, type AreaSlug, type EstudoNoPerfil } from "../../forum/_dados/forum";
import { area, autor, autorPorArroba, corDa, discussao, estadoDePresenca, tempo } from "../../forum/_ui/formato";
import { FioEmLinha } from "../../forum/_ui/Conversa";
import { useForum } from "../../forum/_ui/estado";
import { rotaArea, rotaPost } from "../../forum/_ui/Colunas";
import { CartaoPost, btnFantasma, btnPrimario } from "../../forum/_ui/Post";
import { AbasDeTexto } from "../../forum/_ui/Abas";
import { rotaMensagens } from "../../forum/_ui/Mensagens";
import { NaoExiste } from "../../forum/_ui/Conversa";
import { PONTES } from "../../_casca/rotas";
import { CASA_PADRAO, type Casa } from "./casa";
import { AuraDaCasa, CapaDaCasa, FotoDaPessoa } from "./CapaDaCasa";
import { EditarCasa } from "./EditarCasa";
import { useIdentidade } from "./identidade";
import { PublicarEstudo } from "./PublicarEstudo";

/* O perfil único da casa (/proposta/perfil e /proposta/perfil/<@>) no jeito do original (Perfil.jsx, FaixaDoPerfil.jsx,
   CardDePublicacao.jsx, agora-r6.css e agora-r7.css; spec §5; T-025, pedido 155, tarefa 13), com as cores, a fonte e
   os ícones da casa. O cartão de identidade de 600 px: a capa no topo, sem nenhum texto por cima ("Você colocou uma
   foto de capa em cima de todas as informações textuais, o que é errado", o Ícaro), em 4:1 na caixa, 5:2 na média e
   14:5 na faixa inteira (estas duas alargam o cartão para 976 e tiram a coluna do lado); a foto de 96 (72 no celular)
   com o anel na cor do cartão, subindo 70% sobre a capa; o nome em 400 26; o @ no lugar de "Membro desde" (o Ícaro);
   a bio; Posts · Respostas · Apoios e, à direita, "Publicar um estudo" e "Editar minha casa" (no meu) ou "Mensagem".
   A call manda o perfil único com posts e estudos: as abas Estudos e Posts voltam. Sem capa, a banda lisa (nunca um
   degradê fingindo foto). */

/* ---------------------------------------------------------------- estudos */

const ACAO_ESTUDO =
  "inline-flex min-h-9 items-center gap-1.5 rounded-[8px] px-2 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-item-hover hover:text-foreground disabled:pointer-events-none disabled:opacity-40";

/** O estudo publicado na estante (CardDePublicacao.jsx; agora-r7.css:1410-1577): o espelho do texto do caderno. Na
    Timeline: a procedência (12/500 com o ponto da área), o título 22/28 em 2 linhas, a chamada 16/26 em 3, a capa 16:9
    (sem capa, a vaga cinza: "O usuário ficará incomodado e adicionará a imagem", o Ícaro) e o pé com a meta e Apoiar ·
    Responder · Salvar. Na Revista, a imagem de 160 à direita; em Três colunas, cartões menores lado a lado. */
function CartaoEstudo({
  e,
  dono,
  meu,
  fixado,
  aoFixar,
  aoPrivar,
  formato,
}: {
  e: EstudoNoPerfil;
  dono: boolean;
  meu: boolean;
  fixado: boolean;
  aoFixar: () => void;
  aoPrivar: () => void;
  formato: "timeline" | "revista" | "colunas";
}) {
  const f = useForum();
  const [apoiado, setApoiado] = useState(false);
  const [salvo, setSalvo] = useState(false);
  const [privar, setPrivar] = useState(false);
  /* Responder abre a conversa do estudo em linha, no próprio cartão (§330) */
  const [fio, setFio] = useState(0);
  const post = f.posts.find((p) => p.publicacao?.id === e.id);
  const cor = corDa(e.areaSlug);
  const revista = formato === "revista" && !fixado;
  const colunas = formato === "colunas" && !fixado;

  const copiar = () => {
    try {
      void navigator.clipboard?.writeText(`${location.origin}${PONTES.estudo(e.id)}`);
    } catch {}
    toast("Link copiado. Ele só abre para quem é da casa.");
  };

  const capa = (
    <div
      aria-hidden
      className={cn(
        "flex items-center justify-center overflow-hidden rounded-[8px] bg-[color-mix(in_srgb,var(--foreground)_9%,transparent)] text-muted-foreground/60",
        revista ? "aspect-[4/3] w-[104px] min-[821px]:w-40" : "aspect-video w-full",
        fixado && "aspect-auto h-[200px] min-[821px]:h-[320px]",
      )}
    >
      {e.capa?.src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={e.capa.src} alt="" loading="lazy" className="size-full object-cover" />
      ) : e.capa ? (
        <span className="px-3 text-center text-[12px]">{e.capa.alt}</span>
      ) : (
        <ImageIcon size={22} strokeWidth={1.5} />
      )}
    </div>
  );

  const menu = (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Mais ações de ${e.titulo}`}
          className="alvo-medio -my-1.5 -mr-1.5 inline-flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-item-hover hover:text-foreground"
        >
          <MoreHorizontal size={17} aria-hidden />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[220px] rounded-[8px] p-1.5">
        {dono ? (
          <>
            <DropdownMenuItem asChild className="min-h-9 rounded-[6px]">
              <Link href={PONTES.estudo(e.id)}>Abrir no meu caderno</Link>
            </DropdownMenuItem>
            <DropdownMenuItem className="min-h-9 rounded-[6px]" onSelect={aoFixar}>
              {fixado ? "Desafixar post" : "Fixar post"}
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="min-h-9 rounded-[6px]">
              <Link href={PONTES.publicarEstudo(e.id)}>Editar apresentação</Link>
            </DropdownMenuItem>
            <DropdownMenuItem className="min-h-9 rounded-[6px]" onSelect={copiar}>
              Copiar link
            </DropdownMenuItem>
            {e.escopo === "texto" && (
              <DropdownMenuItem asChild className="min-h-9 rounded-[6px]">
                <Link href={PONTES.publicarEstudo(e.id)}>Mostrar também as minhas notas</Link>
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem className="min-h-9 rounded-[6px] text-destructive focus:text-destructive" onSelect={() => setPrivar(true)}>
              Tornar privado
            </DropdownMenuItem>
          </>
        ) : (
          <DropdownMenuItem className="min-h-9 rounded-[6px]" onSelect={copiar}>
            Copiar link
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  const texto = (
    <div className="flex min-w-0 flex-col">
      {fixado && (
        <span className="mb-2 inline-flex items-center gap-1.5 text-[10.5px] leading-none font-bold tracking-[0.14em] text-destaque uppercase">
          <span aria-hidden className="size-1.5 rounded-full bg-destaque" /> Fixado
        </span>
      )}
      <div className="flex items-center gap-2">
        <Link href={rotaArea(e.areaSlug)} className="inline-flex min-w-0 items-center gap-1.5 text-[12px] leading-none font-medium hover:underline" style={{ color: cor.tinta }}>
          <span aria-hidden className="size-[5px] shrink-0 rounded-full" style={{ background: cor.viva }} />
          <span className="truncate">{area(e.areaSlug)?.nome}</span>
        </Link>
        <span className="ml-auto">{menu}</span>
      </div>
      <h3
        className={cn(
          /* §379: o título do estudo na serifa do card do Figma (Sentient 500, −0,03em, entrelinha 1,25), nos mesmos tamanhos */
          "m-0 mt-2 font-display font-medium tracking-[-0.03em] text-pretty text-foreground",
          fixado ? "text-[28px] leading-[1.15] min-[821px]:text-[32px]" : colunas ? "line-clamp-3 text-[17px] leading-[1.25]" : "line-clamp-3 text-[19px] leading-[1.25] text-balance min-[821px]:line-clamp-2 min-[821px]:text-[22px] min-[821px]:leading-[1.25]",
        )}
      >
        <Link href={PONTES.estudo(e.id)} className="hover:underline hover:underline-offset-4">
          {e.titulo}
        </Link>
      </h3>
      {e.chamada && !colunas && (
        <p className={cn("m-0 mt-1.5 max-w-[588px] text-[16px] leading-[26px] text-ink-body", revista ? "line-clamp-2 min-[821px]:line-clamp-1" : "line-clamp-3")}>{e.chamada}</p>
      )}
    </div>
  );

  const pe = (
    <div className={cn("mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1", colunas && "mt-3")}>
      <p className={cn("m-0 text-muted-foreground tabular-nums", colunas ? "text-[13px]" : "text-[14px] leading-5")}>
        {tempo(e.atualizadoMin)} · {e.tempoLeituraMin} min de leitura · {e.escopo === "texto" ? "Apenas o texto" : "Na íntegra"}
      </p>
      <div className="-mr-2 flex items-center">
        {/* no meu perfil, o espelho não conta apoio nem salvo (Perfil.jsx:156-161) */}
        <button
          type="button"
          disabled={meu}
          aria-pressed={apoiado}
          aria-label={apoiado ? "Apoiado" : "Apoiar"}
          onClick={() => setApoiado(!apoiado)}
          className={cn(ACAO_ESTUDO, apoiado && "text-[var(--apoio)] hover:text-[var(--apoio)]")}
        >
          <ThumbsUp size={16} strokeWidth={1.75} className={cn(apoiado && "fill-current text-[var(--apoio-icone)]")} aria-hidden />
          {!colunas && (apoiado ? "Apoiado" : "Apoiar")}
        </button>
        {post ? (
          <button type="button" onClick={() => setFio((n) => n + 1)} aria-expanded={fio > 0} aria-label="Responder" className={ACAO_ESTUDO}>
            <IconeVivo icone={MessageCircle} tamanho={16} />
            {!colunas && "Responder"}
          </button>
        ) : (
          <Link href={PONTES.estudo(e.id)} aria-label="Responder" className={ACAO_ESTUDO}>
            <IconeVivo icone={MessageCircle} tamanho={16} />
            {!colunas && "Responder"}
          </Link>
        )}
        <button
          type="button"
          disabled={meu}
          aria-pressed={salvo}
          aria-label={salvo ? "Salvo" : "Salvar"}
          onClick={() => {
            toast(salvo ? "Tirado dos salvos." : "Guardado nos seus salvos.");
            setSalvo(!salvo);
          }}
          className={cn(ACAO_ESTUDO, salvo && "text-destaque hover:text-destaque")}
        >
          <Bookmark size={16} strokeWidth={1.75} className={cn(salvo && "fill-current")} aria-hidden />
          {!colunas && (salvo ? "Salvo" : "Salvar")}
        </button>
      </div>
    </div>
  );

  return (
    <article className={cn("cartao-forum flex h-full flex-col", colunas ? "p-3" : "p-4 min-[821px]:p-5")}>
      {revista ? (
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4">
          {texto}
          {capa}
        </div>
      ) : colunas ? (
        <>
          {capa}
          <div className="mt-3">{texto}</div>
        </>
      ) : (
        <>
          {texto}
          <div className="mt-4">{capa}</div>
        </>
      )}
      <div className="mt-auto">{pe}</div>
      {post && fio > 0 && <FioEmLinha post={post} focar={fio} />}

      <Dialog open={privar} onOpenChange={setPrivar}>
        <DialogContent className="vidro-casa-espesso rounded-painel-lg p-6 sm:max-w-[420px] [&_p]:m-0 [&_h2]:m-0">
          <DialogHeader>
            <DialogTitle className="t-subtitulo">Tornar privado?</DialogTitle>
            <DialogDescription className="text-[14px] leading-[1.5]">
              Sai do ar para todo mundo, na hora. As respostas de quem citou o seu texto permanecem, e o link antigo não volta a funcionar.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <button type="button" className={btnFantasma} onClick={() => setPrivar(false)}>
              Cancelar
            </button>
            <button
              type="button"
              className={cn(btnPrimario, "bg-destructive hover:bg-destructive/90")}
              onClick={() => {
                setPrivar(false);
                aoPrivar();
              }}
            >
              Tornar privado
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </article>
  );
}

/** A estante: o fixado grande em cima e os estudos no layout que o dono escolheu (Timeline, Revista ou Três colunas, que
    só vale com a capa larga: "só permita as três fileiras em 976", o Ícaro). */
function Estante({
  estudos,
  layout,
  largo,
  dono,
  meu,
  fixado,
  aoFixar,
  aoPrivar,
}: {
  estudos: EstudoNoPerfil[];
  layout: Casa["layoutDosEstudos"];
  largo: boolean;
  dono: boolean;
  meu: boolean;
  fixado: string | null;
  aoFixar: (id: string) => void;
  aoPrivar: (id: string) => void;
}) {
  const ordem = useMemo(() => [...estudos].sort((a, b) => a.atualizadoMin - b.atualizadoMin), [estudos]);
  const vitrine = ordem.find((e) => e.id === fixado);
  const resto = ordem.filter((e) => e.id !== fixado);
  const formato = layout === "colunas" && !largo ? "timeline" : layout;
  const cartao = (e: EstudoNoPerfil) => (
    <CartaoEstudo e={e} dono={dono} meu={meu} fixado={fixado === e.id} aoFixar={() => aoFixar(e.id)} aoPrivar={() => aoPrivar(e.id)} formato={formato} />
  );
  return (
    <div className="flex flex-col gap-4">
      {vitrine && cartao(vitrine)}
      <ul className={cn("m-0 list-none p-0", formato === "colunas" ? "grid grid-cols-1 gap-3 min-[821px]:grid-cols-3" : "flex flex-col gap-4")}>
        {resto.map((e) => (
          <li key={e.id}>{cartao(e)}</li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ tela */

const botaoContorno =
  "pressionar inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-filete px-4 text-[14px] font-medium text-foreground transition-colors hover:bg-item-hover max-[820px]:min-h-11 max-[820px]:flex-1 max-[820px]:px-3 whitespace-nowrap";
const botaoCheio =
  "pressionar inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-primary px-4 text-[14px] font-medium text-primary-foreground shadow-botao transition-colors hover:bg-primary-hover max-[820px]:min-h-11 max-[820px]:flex-1 max-[820px]:px-3 whitespace-nowrap";

type AbaDoPerfil = "estudos" | "posts";
const ABAS_DO_PERFIL: readonly AbaDoPerfil[] = ["estudos", "posts"];

/** A aba do perfil no endereço (?aba=posts), para voltar de um post do Fórum reabrir a aba certa (§143). Lida só no
    cliente; a troca de aba reescreve o endereço sem entrada nova no histórico. Estudos, a padrão, não aparece. */
function useAbaNoEndereco() {
  const [aba, setAba] = useState<AbaDoPerfil>("estudos");
  useEffect(() => {
    const a = new URLSearchParams(window.location.search).get("aba");
    if (ABAS_DO_PERFIL.includes(a as AbaDoPerfil)) setAba(a as AbaDoPerfil);
  }, []);
  const trocar = (a: AbaDoPerfil) => {
    setAba(a);
    const u = new URLSearchParams(window.location.search);
    if (a === "estudos") u.delete("aba");
    else u.set("aba", a);
    const qs = u.toString();
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${qs ? `?${qs}` : ""}${window.location.hash}`);
  };
  return [aba, trocar] as const;
}

const PROPORCAO_DA_CAPA: Record<Casa["capaTamanho"], string> = {
  caixa: "aspect-[4/1]",
  media: "aspect-[5/2]",
  faixa: "aspect-[14/5] max-h-[480px]",
};

export function Perfil({ arroba, publicar }: { arroba?: string; publicar?: string }) {
  const f = useForum();
  const router = useRouter();
  const eu = useIdentidade();
  const pessoa = arroba ? autorPorArroba(arroba) : autor(EU_ID);
  const id = pessoa?.id ?? "";
  const meu = id === EU_ID;
  const base = PERFIS.find((p) => p.autorId === id);

  const [casa, setCasa] = useState<Casa>(base?.casa ?? CASA_PADRAO);
  const [editando, setEditando] = useState(false);
  const [publicando, setPublicando] = useState(!!publicar && meu);
  const [visitante, setVisitante] = useState(false);
  const [posicao, setPosicao] = useState(50);
  const [aba, setAba] = useAbaNoEndereco();
  const [fixado, setFixado] = useState<string | null>(null);
  const capaInput = useRef<HTMLInputElement>(null);
  const botaoEditar = useRef<HTMLButtonElement>(null);

  const posts = useMemo(() => f.posts.filter((p) => p.autorId === id), [f.posts, id]);
  /* estante = estudos do perfil + estudos publicados no feed (o mock do código guardava separados) */
  const [novos, setNovos] = useState<EstudoNoPerfil[]>([]);
  const [privados, setPrivados] = useState<string[]>([]);
  const estudos = useMemo(() => {
    const doPerfil = base?.estudos ?? [];
    const doFeed: EstudoNoPerfil[] = posts
      .filter((p) => p.publicacao && !doPerfil.some((e) => e.id === p.publicacao!.id))
      .map((p) => ({
        id: p.publicacao!.id,
        areaSlug: (discussao(p.discussaoId)?.areaSlug ?? "off-topic") as AreaSlug,
        titulo: p.publicacao!.titulo,
        chamada: p.publicacao!.trecho,
        escopo: p.publicacao!.escopo,
        tempoLeituraMin: p.publicacao!.tempoLeituraMin,
        atualizadoMin: p.criadoMin,
        capa: null,
      }));
    return [...novos, ...doPerfil.filter((e) => !novos.some((n) => n.id === e.id)), ...doFeed].filter((e) => !privados.includes(e.id));
  }, [base, posts, novos, privados]);

  if (!pessoa) return <NaoExiste titulo="Esta pessoa não está mais no Fórum." texto="" acao="Ir para o Fórum" href="/proposta/forum" />;

  const dono = meu && !visitante;
  const online = meu ? f.visivel : estadoDePresenca(id) === "ativo";
  const contrib = base?.contribuicao ?? {
    posts: posts.length,
    respostas: f.respostas.filter((r) => r.autorId === id).length,
    apoios: posts.reduce((s, p) => s + p.apoios, 0),
  };
  const areas = [...new Set([...posts.map((p) => discussao(p.discussaoId)?.areaSlug), ...estudos.map((e) => e.areaSlug)].filter(Boolean))] as string[];
  const conversa = CONVERSAS.find((c) => c.outroId === id && !c.pendente);
  const nome = meu ? eu.nome : pessoa.nome;
  const arrobaVisivel = meu ? eu.arroba : pessoa.arroba;
  const bio = meu ? eu.bio : pessoa.bio;
  const faixa = casa.capaTamanho === "faixa";
  /* com a capa média ou a faixa inteira, o cartão alarga para 976 e a coluna do lado sai (agora-r7.css:325-337) */
  const largo = casa.capaTamanho !== "caixa";

  const escolherCapa = (arquivo: File) => {
    const src = URL.createObjectURL(arquivo);
    setCasa((c) => ({ ...c, capa: { id: `cap-${Date.now()}`, largura: 2400, altura: 800, alt: "", src } }));
    setPosicao(50);
  };

  /* A capa: o primeiro filho do cartão, sangrando nas três bordas, sem texto por cima. Sem foto, a banda lisa; no meu
     perfil, "Adicionar uma capa" no meio dela; com foto, "Editar capa" no canto (Trocar / Remover, como no Facebook). */
  const capa = casa.capa ? (
    <CapaDaCasa img={casa.capa} fundo={casa.fundo} elementos={casa.elementos} posicao={posicao} rotulada={false} className={cn("w-full", PROPORCAO_DA_CAPA[casa.capaTamanho])}>
      {dono && (
        <span className="absolute right-2 bottom-2 min-[821px]:right-3 min-[821px]:bottom-3">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Editar capa"
                className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full bg-card px-3 text-[14px] font-medium text-foreground shadow-suave hover:bg-card/90 min-[821px]:px-4"
              >
                <Camera size={17} strokeWidth={1.75} aria-hidden /> <span className="max-[820px]:sr-only">Editar capa</span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-[216px] rounded-[8px] p-1.5">
              <DropdownMenuItem className="min-h-9 rounded-[6px]" onSelect={() => capaInput.current?.click()}>
                Trocar foto da capa
              </DropdownMenuItem>
              <DropdownMenuItem className="min-h-9 rounded-[6px] text-destructive focus:text-destructive" onSelect={() => setCasa((c) => ({ ...c, capa: null }))}>
                Remover foto da capa
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </span>
      )}
    </CapaDaCasa>
  ) : (
    <div className={cn("relative flex w-full items-center justify-center bg-[color-mix(in_srgb,var(--foreground)_5%,transparent)]", PROPORCAO_DA_CAPA[casa.capaTamanho])}>
      {dono && (
        <button
          type="button"
          onClick={() => capaInput.current?.click()}
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-card/70 px-4 text-[14px] font-medium text-ink-body shadow-[inset_0_0_0_1px_var(--filete)] transition-shadow hover:shadow-[inset_0_0_0_2px_var(--filete)]"
        >
          <ImageIcon size={20} strokeWidth={1.6} aria-hidden /> Adicionar uma capa
        </button>
      )}
    </div>
  );

  const acoes = dono ? (
    <div className="flex flex-wrap items-center justify-end gap-2 max-[820px]:w-full">
      {/* J12 (§308): os dois com ícone, o de publicar no verde do Charlie (o estudo nasce lá) */}
      <button type="button" onClick={() => setPublicando(true)} className={botaoCheio}>
        <BookOpenText size={16} strokeWidth={1.75} className="text-[#7fd49a]" aria-hidden />
        Publicar um estudo
      </button>
      <button ref={botaoEditar} type="button" onClick={() => setEditando(true)} aria-haspopup="dialog" className={botaoContorno}>
        <Pencil size={15} strokeWidth={1.75} aria-hidden />
        Editar minha casa
      </button>
    </div>
  ) : !meu ? (
    <div className="flex max-[820px]:w-full">
      <Link href={rotaMensagens(conversa?.id)} className={botaoCheio}>
        <IconeVivo icone={MessageCircle} tamanho={16} />
        Mensagem
      </Link>
    </div>
  ) : null;

  /* A régua de contribuição (o Ícaro: "Mantenha os posts, respostas e apoios"; sem seguidores). */
  const regua = (
    <dl aria-label="Contribuições no Fórum" className="m-0 grid grid-cols-3 gap-x-6 min-[821px]:grid-cols-[repeat(3,auto)]">
      {(
        [
          ["Posts", contrib.posts],
          ["Respostas", contrib.respostas],
          ["Apoios", contrib.apoios],
        ] as const
      ).map(([rotulo, n]) => (
        <div key={rotulo} className="flex flex-col-reverse">
          <dt className="text-[13px] leading-[1.4] text-muted-foreground">{rotulo}</dt>
          <dd className="m-0 text-[17px] leading-[1.2] font-medium text-foreground tabular-nums">{n}</dd>
        </div>
      ))}
    </dl>
  );

  const cartaoDeIdentidade = (
    <header className="cartao-forum relative isolate overflow-hidden">
      {capa}
      <div className="relative flex flex-col px-4 pb-5 min-[821px]:px-5">
        {/* a foto morde a capa: 70% sobre ela, com o anel na cor do cartão */}
        <span className="relative z-[3] -mt-[50px] w-fit rounded-full ring-[3px] ring-card min-[821px]:-mt-[67px] min-[821px]:ring-4">
          <FotoDaPessoa id={id} foto={meu ? eu.foto : null} tamanho={96} className="hidden min-[821px]:inline-flex" />
          <FotoDaPessoa id={id} foto={meu ? eu.foto : null} tamanho={72} className="min-[821px]:hidden" />
          {/* J12 (§308): o atalho de foto no próprio avatar, que abre "Editar minha casa" */}
          {dono && (
            <button
              type="button"
              onClick={() => setEditando(true)}
              aria-label="Trocar a foto"
              className="absolute -right-1 -bottom-1 grid size-8 place-items-center rounded-full bg-card text-foreground shadow-suave ring-1 ring-filete transition-colors hover:bg-item-hover"
            >
              <Camera size={15} strokeWidth={1.75} aria-hidden />
            </button>
          )}
        </span>
        <h1 className="m-0 mt-3 flex items-center gap-2 font-[family-name:var(--f-newsreader)] text-[30px] leading-[1.15] font-normal tracking-[-0.015em]">
          <span className="line-clamp-2 min-w-0">{nome}</span>
          <span
            role="img"
            aria-label={online ? "Usuário online" : "Usuário offline"}
            title={online ? "Usuário online" : "Usuário offline"}
            className={cn("size-[9px] shrink-0 rounded-full", online ? "bg-[#2f9e6a]" : "bg-foreground/25")}
          />
        </h1>
        {/* o @ no lugar de "Membro desde" (o Ícaro: "vamos substituir aquele 'Membro desde' pela tag") */}
        <p className="m-0 mt-1 text-[13px] leading-[1.4] text-muted-foreground">@{arrobaVisivel}</p>
        {bio && <p className="m-0 mt-3 line-clamp-3 max-w-[60ch] font-[family-name:var(--f-newsreader)] text-[17px] leading-[1.5] text-pretty text-ink-body italic">{bio}</p>}
        <div className="mt-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
          {regua}
          {acoes}
        </div>
      </div>
    </header>
  );

  const lateral = (
    <div className="flex flex-col gap-8">
      {meu && (
        <section className="flex flex-col gap-2.5">
          <h2 className="m-0 t-rotulo">Seu perfil</h2>
          <button type="button" onClick={() => setVisitante(!visitante)} className={cn(botaoContorno, "w-fit max-[820px]:flex-none")}>
            <Eye size={16} strokeWidth={1.75} aria-hidden />
            {visitante ? "Voltar ao meu perfil" : "Ver como os outros veem"}
          </button>
          <p className="m-0 text-[13px] leading-[1.45] text-muted-foreground">Esconde os seus controles e mostra a estante como ela chega para quem visita.</p>
          <Link
            href={PONTES.salvos}
            className="group -ml-2 inline-flex h-9 w-fit items-center gap-2 rounded-full px-2 text-[14px] text-ink-body transition-colors hover:bg-item-hover hover:text-foreground"
          >
            <Bookmark size={16} strokeWidth={1.75} aria-hidden />
            Salvos
            <ArrowUpRight size={15} className="text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden />
          </Link>
        </section>
      )}
      {areas.length > 0 && (
        <section className="flex flex-col gap-1.5">
          <h2 className="m-0 t-rotulo">Áreas em que escreve</h2>
          <ul className="m-0 flex list-none flex-col p-0">
            {areas.slice(0, 5).map((s) => {
              const n = posts.filter((p) => discussao(p.discussaoId)?.areaSlug === s).length + estudos.filter((e) => e.areaSlug === s).length;
              return (
                <li key={s}>
                  <Link href={rotaArea(s)} className="-mx-2 flex min-h-9 items-center gap-2 rounded-[8px] px-2 text-[14.5px] text-ink-body transition-colors hover:bg-item-hover hover:text-foreground">
                    <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: corDa(s).viva }} />
                    <span className="min-w-0 flex-1 truncate">{area(s)?.nome}</span>
                    <span className="shrink-0 text-[13px] text-muted-foreground tabular-nums">
                      {n} {n === 1 ? "publicação" : "publicações"}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );

  const abas = (
    <div className="px-1 pt-5 pb-5">
      <AbasDeTexto
        opcoes={[
          { id: "estudos", rotulo: `Estudos · ${estudos.length}` },
          { id: "posts", rotulo: `Posts · ${posts.length}` },
        ]}
        atual={aba}
        aoTrocar={setAba}
        rotulo="Estudos e posts"
      />
    </div>
  );

  const conteudo =
    aba === "estudos" ? (
      estudos.length === 0 ? (
        dono ? (
          <div className="cartao-forum flex flex-col items-center gap-2 px-6 py-12 text-center">
            <h2 className="m-0 text-[17px] font-medium">Sua estante está vazia.</h2>
            <p className="m-0 max-w-[46ch] text-[14px] text-muted-foreground">Ela mostra estudos escritos no caderno do Charlie. Escreva um e você decide se ele aparece aqui.</p>
            <Link href={PONTES.caderno} className={cn(btnPrimario, "mt-3")}>
              Abrir o caderno
            </Link>
          </div>
        ) : (
          <div className="cartao-forum flex flex-col items-center gap-1 px-6 py-12 text-center">
            <h2 className="m-0 text-[17px] font-medium">Nada publicado por aqui ainda.</h2>
            <p className="m-0 text-[14px] text-muted-foreground">Quando {nome.split(" ")[0]} publicar um estudo, ele aparece nesta estante.</p>
          </div>
        )
      ) : (
        <Estante
          estudos={estudos}
          layout={casa.layoutDosEstudos}
          largo={largo}
          dono={dono}
          meu={meu}
          fixado={fixado}
          aoFixar={(e) => setFixado(fixado === e ? null : e)}
          aoPrivar={(e) => setPrivados((p) => [...p, e])}
        />
      )
    ) : posts.length === 0 ? (
      <div className="cartao-forum px-6 py-12 text-center text-[14px] text-muted-foreground">Nada publicado por aqui ainda.</div>
    ) : (
      <div className="lista-forum flex flex-col gap-5 min-[821px]:gap-4">
        {posts.map((p) => (
          <CartaoPost key={p.id} post={p} />
        ))}
      </div>
    );

  return (
    <div className="relative isolate mx-auto flex w-full max-w-[976px] flex-col gap-4">
      <AuraDaCasa fundo={casa.fundo} className="inset-x-0 -top-16 h-[520px]" />
      {visitante && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] bg-destaque-suave px-4 py-3 text-[14px]">
          <span>Você está vendo a sua estante como um visitante.</span>
          <button type="button" onClick={() => setVisitante(false)} className="font-medium text-destaque underline-offset-4 hover:underline">
            Voltar ao meu perfil
          </button>
        </div>
      )}

      {largo ? (
        /* capa média ou faixa: o cartão em 976, a estante de 600 embaixo (à esquerda na média, centrada na faixa) */
        <>
          {cartaoDeIdentidade}
          <div className={cn("flex w-full max-w-[600px] flex-col", casa.layoutDosEstudos === "colunas" && "max-w-none")}>
            {abas}
            {conteudo}
          </div>
          <div className="pt-6">{lateral}</div>
        </>
      ) : (
        /* na caixa: o cartão e a estante na coluna de 600, a coluna do lado (312) a 64 px dela a partir de 1120 */
        <div className="grid grid-cols-[minmax(0,600px)] justify-center gap-x-16 min-[70rem]:grid-cols-[600px_312px]">
          <div className="flex min-w-0 flex-col">
            {cartaoDeIdentidade}
            {abas}
            {conteudo}
          </div>
          <aside className="min-w-0 pt-8 min-[70rem]:sticky min-[70rem]:top-[calc(var(--topo-h)+var(--e-6))] min-[70rem]:self-start min-[70rem]:pt-0">{lateral}</aside>
        </div>
      )}

      <input
        ref={capaInput}
        type="file"
        accept="image/*"
        tabIndex={-1}
        aria-hidden
        className="sr-only"
        onChange={(e) => {
          const arq = e.target.files?.[0];
          if (arq) escolherCapa(arq);
          e.target.value = "";
        }}
      />

      {meu && (
        <>
          <EditarCasa
            aberto={editando}
            aoFechar={() => setEditando(false)}
            casa={casa}
            aoMudar={setCasa}
            posicao={posicao}
            aoMoverCapa={setPosicao}
            aoEscolherCapa={escolherCapa}
            retorno={botaoEditar}
          />
          <PublicarEstudo
            aberto={publicando}
            inicial={publicar}
            aoFechar={() => {
              setPublicando(false);
              if (publicar) router.replace(PONTES.perfil());
            }}
            aoPublicar={(e) => {
              setNovos((n) => [e, ...n.filter((x) => x.id !== e.id)]);
              setPrivados((p) => p.filter((x) => x !== e.id));
              setPublicando(false);
              setAba("estudos");
              if (publicar) router.replace(PONTES.perfil());
              toast.success("Seu primeiro estudo está no ar.", { action: { label: "No Charlie", onClick: () => router.push(PONTES.estudo(e.id)) } });
            }}
          />
        </>
      )}
    </div>
  );
}
