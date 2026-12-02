"use client";

import { ListaRolavel } from "@/components/casa/Subnav";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Bell,
  Bookmark,
  CircleUserRound,
  LayoutList,
  MessageCircle,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  ScrollText,
  Search,
  Settings,
  Shapes,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { BARRA_LATERAL, GavetaDaFrente, IconeVivo, useGuardado, type AnimIcone, type ItemGaveta } from "@/components/casa";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { AREAS } from "../_dados/forum";
import { discussao } from "./formato";
import { useForum } from "./estado";
import { BlocoDiscussoesSalvas, BlocoOnline, BlocoVisitadas, PontoArea, rotaArea } from "./Colunas";

/* Subnavegação do Fórum (vai na prop `subnav` da casca, com `comRail`). No lugar da tab bar própria
   do código (Praça · Buscar · + · Mensagens · Avisos), que viraria uma segunda barra no celular:
   - ≥ 1024: menu lateral fixo à esquerda, em vidro leve, abaixo do topo global: "Publicar", as seções
     com contador, as macro-áreas com a cor de cada uma, as discussões salvas e, recolhidos, quem está
     online e as visitadas há pouco. Recolhe para um rail só de ícones (botão ou Ctrl/⌘ B), guardado
     no navegador.
   - 768–1023: sempre o rail só de ícones, com dica.
   - < 768: pílulas no alto do conteúdo e "Publicar" flutuando acima da barra da casca; o menu mora no hambúrguer do
     canto de cima, só no Feed (GavetaForum, decisão da direção, 2026-10-26).
   O estado do menu vai em data-menu-forum; o ui-casa.css abre a coluna do conteúdo por ele. */

type IdSecao = "praca" | "buscar" | "mensagens" | "avisos" | "salvos" | "regras" | "perfil" | "configuracoes";
/* Nomes do menu por decisão da direção (T-024, pedido 72), por cima dos rótulos do Ícaro: "Feed" (era "Feed Público" no
   menu do Ícaro e "Praça" na barra de baixo), "Explorar" (era "Buscar"; o destino é a Busca do Fórum) e
   "Notificações" (era "Avisos"). "Perfil" e "Configurações" levam às páginas da casa. Toasts e frases do Ícaro ficam. */
const ITENS: { id: IdSecao; nome: string; href: string; icone: LucideIcon; anim: AnimIcone }[] = [
  { id: "praca", nome: "Feed", href: "/proposta/forum", icone: LayoutList, anim: "tracar" },
  { id: "buscar", nome: "Explorar", href: "/proposta/forum/buscar", icone: Search, anim: "tracar" },
  { id: "mensagens", nome: "Mensagens", href: "/proposta/forum/mensagens", icone: MessageCircle, anim: "tracar" },
  { id: "avisos", nome: "Notificações", href: "/proposta/forum/avisos", icone: Bell, anim: "balancar" },
  { id: "salvos", nome: "Salvos", href: "/proposta/forum/salvos", icone: Bookmark, anim: "tracar" },
  { id: "regras", nome: "Regras", href: "/proposta/forum/regras", icone: ScrollText, anim: "tracar" },
  { id: "perfil", nome: "Perfil", href: "/proposta/perfil", icone: CircleUserRound, anim: "tracar" },
  { id: "configuracoes", nome: "Configurações", href: "/proposta/perfil/configuracoes", icone: Settings, anim: "girar" },
];

/** Seção ativa: a do primeiro segmento; a Praça só na raiz (área, discussão e conversa acendem a área). */
export function itemAtivoDoForum(resto: string[]): IdSecao | null {
  const s = resto[0];
  if (!s) return "praca";
  return ITENS.find((i) => i.id === s)?.id ?? null;
}

/* Rótulos e blocos que só aparecem com o menu aberto (≥ 1024) ou na gaveta do celular. */
const ROTULO =
  "min-w-0 flex-1 truncate whitespace-nowrap text-left opacity-0 transition-opacity duration-200 group-data-[menu-forum=gaveta]/menu:opacity-100 lg:group-data-[menu-forum=aberto]/menu:opacity-100";
/* As macro-áreas nunca cortam o nome (T-024, pedido da direção): aberta, a linha quebra em até duas, com entrelinha curta e
   equilíbrio; no rail, uma linha só (o rótulo some). A largura mínima evita que o texto se rearrume enquanto a barra
   abre. */
const ROTULO_AREA =
  "min-w-0 shrink-0 grow basis-[11rem] whitespace-nowrap text-left leading-[1.2] [text-wrap:balance] opacity-0 transition-opacity duration-200 group-data-[menu-forum=gaveta]/menu:whitespace-normal group-data-[menu-forum=gaveta]/menu:opacity-100 lg:group-data-[menu-forum=aberto]/menu:whitespace-normal lg:group-data-[menu-forum=aberto]/menu:opacity-100";
const SO_ABERTO = "hidden group-data-[menu-forum=gaveta]/menu:flex lg:group-data-[menu-forum=aberto]/menu:flex";
const SO_ABERTO_INLINE = "hidden group-data-[menu-forum=gaveta]/menu:inline-flex lg:group-data-[menu-forum=aberto]/menu:inline-flex";
const SO_RAIL = "group-data-[menu-forum=gaveta]/menu:hidden lg:group-data-[menu-forum=aberto]/menu:hidden";

const ESTADOS = ["aberto", "recolhido"] as const;

function useLargo() {
  const [largo, setLargo] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(min-width: 64rem)");
    const ver = () => setLargo(m.matches);
    ver();
    m.addEventListener("change", ver);
    return () => m.removeEventListener("change", ver);
  }, []);
  return largo;
}

function ComDica({ nome, children }: { nome: string | null; children: React.ReactElement }) {
  if (!nome) return children;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="right" sideOffset={12}>
        {nome}
      </TooltipContent>
    </Tooltip>
  );
}

/* Linha do X (T-024, pedido 66): itens grandes, ícone + nome, cápsula no hover; as macro-áreas seguem menores. Para a
   barra caber inteira a partir de 800 px de altura, a linha do menu passou de 48 para 44 px (a letra de 17 px e o
   ícone de 24 ficam) e a das macro-áreas, de 36 para 32 px no mínimo (cresce quando o nome quebra). */
const linhaMenu = "flex shrink-0 items-center gap-4 overflow-hidden rounded-full pr-4 pl-4 text-[17px] transition-colors";
const linhaArea = "flex shrink-0 items-center gap-2.5 overflow-hidden rounded-[16px] py-1 pr-3 pl-[19px] text-[13.5px] transition-colors";
const corDaLinha = (on: boolean) => (on ? "font-semibold text-foreground" : "text-ink-body hover:bg-item-hover hover:text-foreground");
const corDaArea = (on: boolean) => (on ? "bg-item-ativo font-medium text-foreground" : "text-ink-body hover:bg-item-hover hover:text-foreground");

/** O conteúdo do menu: o mesmo na lateral (aberta ou rail) e na gaveta do celular. */
function ConteudoMenu({ resto, dicas, aoNavegar, comBlocos = false }: { resto: string[]; dicas: boolean; aoNavegar?: () => void; comBlocos?: boolean }) {
  const f = useForum();
  const ativo = itemAtivoDoForum(resto);
  const contador: Partial<Record<IdSecao, number>> = { mensagens: f.naoLidasMensagens, avisos: f.naoLidosAvisos };
  // Área acesa: a da página (a/<slug>) ou a de onde vem a discussão (d/<id>) ou o post (c/<id>).
  const discussaoAtiva = resto[0] === "d" ? resto[1] : undefined;
  const postAtivo = resto[0] === "c" ? f.posts.find((p) => p.id === resto[1]) : undefined;
  const areaAtiva =
    resto[0] === "a"
      ? resto[1]
      : discussaoAtiva
        ? discussao(discussaoAtiva)?.areaSlug
        : postAtivo
          ? discussao(postAtivo.discussaoId)?.areaSlug
          : undefined;

  return (
    <>
      {/* O "Publicar" da barra saiu (T-024, pedido 72): publica-se pelo compositor do topo do feed (e pelo + no celular). */}
      <nav aria-label="Seções do Fórum" className="mt-1">
        <ul className="flex list-none flex-col gap-0.5 p-0">
          {ITENS.map((it) => {
            const on = ativo === it.id;
            const n = contador[it.id] ?? 0;
            return (
              <li key={it.id}>
                <ComDica nome={dicas ? (n > 0 ? `${it.nome} · ${n}` : it.nome) : null}>
                  <Link href={it.href} onClick={aoNavegar} aria-current={on ? "page" : undefined} className={cn(linhaMenu, "h-11", corDaLinha(on))}>
                    <span className="relative flex shrink-0">
                      {/* o Explorar (a busca do Fórum) leva o azul do Fórum sempre (pedido 86) */}
                      <IconeVivo icone={it.icone} tamanho={24} anim={it.anim} traco={on ? 2.25 : 1.75} className={on || it.id === "buscar" ? "text-destaque" : undefined} />
                      {n > 0 && (
                        <span
                          aria-hidden
                          className={cn(
                            "num absolute -top-1.5 -right-2 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] leading-none font-semibold text-primary-foreground ring-2 ring-background",
                            SO_RAIL,
                          )}
                        >
                          {n}
                        </span>
                      )}
                    </span>
                    <span className={ROTULO}>{it.nome}</span>
                    {n > 0 && (
                      <span
                        aria-hidden
                        className={cn(
                          "num h-[18px] min-w-[18px] shrink-0 items-center justify-center rounded-full bg-primary px-1 text-[11px] leading-none font-semibold text-primary-foreground",
                          SO_ABERTO_INLINE,
                        )}
                      >
                        {n}
                      </span>
                    )}
                    {n > 0 && <span className="sr-only">, {n} novas</span>}
                  </Link>
                </ComDica>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mx-3 my-3 h-px shrink-0 bg-border" aria-hidden />

      <nav aria-label="Macro-áreas">
        <p className={cn("m-0 h-7 items-center px-[19px] t-rotulo", SO_ABERTO)} aria-hidden>
          Macro-áreas
        </p>
        <ul className="flex list-none flex-col gap-0.5 p-0">
          {AREAS.map((a) => {
            const on = areaAtiva === a.slug;
            return (
              <li key={a.slug}>
                <ComDica nome={dicas ? a.nome : null}>
                  <Link
                    href={rotaArea(a.slug)}
                    onClick={aoNavegar}
                    aria-current={on ? (resto[0] === "a" ? "page" : "true") : undefined}
                    className={cn(linhaArea, "min-h-8", corDaArea(on))}
                  >
                    <span className="flex size-[18px] shrink-0 items-center justify-center">
                      <PontoArea slug={a.slug} className={cn("size-2.5 transition-transform", on && "scale-125")} />
                    </span>
                    <span className={ROTULO_AREA}>{a.nome}</span>
                  </Link>
                </ComDica>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className={cn("mt-4 flex-col gap-6 px-[19px]", SO_ABERTO)}>
        {/* Na barra, as salvas começam recolhidas (a lista cresce; o resto do menu cabe inteiro); na gaveta, abertas. */}
        <BlocoDiscussoesSalvas ativo={discussaoAtiva} inicial={comBlocos} />
        {/* Quem está online e as visitadas há pouco moram na coluna da direita (T-024); no celular, aqui. */}
        {comBlocos && <BlocoOnline inicial={false} />}
        {comBlocos && <BlocoVisitadas inicial={false} />}
      </div>
    </>
  );
}

/** Menu lateral (≥ 768): rail de ícones até 1023; de 1024 em diante, aberto ou recolhido. */
function MenuLateral({ resto }: { resto: string[] }) {
  const [estado, setEstado] = useGuardado<(typeof ESTADOS)[number]>("casa:menu-forum", "aberto", ESTADOS);
  const largo = useLargo();
  const aberto = estado === "aberto";
  const comRotulos = largo && aberto;

  /* Sem barra de rolagem visível: abaixo de 800 px de altura o menu rola por dentro, e um degradê embaixo diz que há
     mais (some quando se chega ao fim). */
  const rola = useRef<HTMLDivElement>(null);
  const miolo = useRef<HTMLDivElement>(null);
  const [maisAbaixo, setMaisAbaixo] = useState(false);
  useEffect(() => {
    const el = rola.current;
    if (!el) return;
    const ver = () => setMaisAbaixo(el.scrollTop + el.clientHeight < el.scrollHeight - 2);
    ver();
    el.addEventListener("scroll", ver, { passive: true });
    const ro = new ResizeObserver(ver);
    ro.observe(el);
    if (miolo.current) ro.observe(miolo.current);
    return () => {
      el.removeEventListener("scroll", ver);
      ro.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!largo) return;
    const tecla = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        setEstado(aberto ? "recolhido" : "aberto");
      }
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [aberto, largo, setEstado]);

  return (
    <aside
      aria-label="Menu do Fórum"
      data-menu-forum={estado}
      className={cn(
        "forum-barra",
        /* A barra de vidro do Charlie (T-024, pedido 81), mas abaixo do topo (pedido da direção, 2026-10-13: "sem
           sobrepor"): começa 8 px abaixo do topo de 64 px e vai até 8 px do pé. Dentro do zoom do Fórum
           (--escala-forum), as medidas são divididas pela escala. Sem cabeça (pedido 82): a barra é só o menu. */
        BARRA_LATERAL,
        "group/menu w-20 px-3 pb-3",
        "top-[calc((64px+var(--e-2))/var(--escala-forum))] bottom-[calc(var(--e-2)/var(--escala-forum))] pt-3",
        "lg:data-[menu-forum=aberto]:w-[324px]",
      )}
    >
      {/* Sem cabeça no Fórum (pedido 82): só a barra com o menu. A casa também sai do topo, como no Charlie. */}
      {/* Rola por dentro, sem barra visível; a folga de 4 px deixa o anel de foco inteiro. */}
      <div
        ref={rola}
        data-mais-abaixo={maisAbaixo ? "sim" : undefined}
        className={cn(
          "-m-1 flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          maisAbaixo && "[mask-image:linear-gradient(to_bottom,#000_calc(100%-3rem),transparent)]",
        )}
      >
        <div ref={miolo} className="flex flex-col">
          <ConteudoMenu resto={resto} dicas={!comRotulos} />
        </div>
      </div>

      <div className="mt-2 hidden shrink-0 border-t border-linha-sutil pt-2 lg:block">
        <ComDica nome={aberto ? null : "Abrir menu (Ctrl B)"}>
          <button
            type="button"
            onClick={() => setEstado(aberto ? "recolhido" : "aberto")}
            aria-expanded={aberto}
            aria-label={aberto ? "Recolher menu" : "Abrir menu"}
            className="flex h-10 w-full items-center gap-3 overflow-hidden rounded-full px-[19px] text-muted-foreground transition-colors hover:bg-item-hover hover:text-foreground"
          >
            <IconeVivo icone={aberto ? PanelLeftClose : PanelLeftOpen} tamanho={18} anim={aberto ? "voltar" : "deslocar"} />
            <span className={cn("text-[13.5px] whitespace-nowrap transition-opacity", aberto ? "opacity-100" : "opacity-0")}>Recolher</span>
          </button>
        </ComDica>
      </div>
    </aside>
  );
}

export function SubnavForum({ resto }: { resto: string[] }) {
  const f = useForum();
  const ativo = itemAtivoDoForum(resto);
  const contador: Partial<Record<IdSecao, number>> = { mensagens: f.naoLidasMensagens, avisos: f.naoLidosAvisos };

  return (
    <>
      <MenuLateral resto={resto} />

      {/* Celular: pílulas no alto do conteúdo. A gaveta com o menu saiu daqui para o hambúrguer do canto de cima, só no
          Feed (GavetaForum, decisão da direção, 2026-10-26). */}
      <div className="conteudo-casa mb-8 md:hidden">
        <nav aria-label="Seções do Fórum">
          <ListaRolavel className="-mx-(--gutter) flex gap-2 overflow-x-auto px-(--gutter) [scrollbar-width:none]">
            {ITENS.map((it) => {
              const on = ativo === it.id;
              const n = contador[it.id] ?? 0;
              return (
                <li key={it.id} className="shrink-0">
                  <Link
                    href={it.href}
                    aria-current={on ? "page" : undefined}
                    className={cn(
                      "alvo pressionar relative inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13.5px] transition-colors",
                      on ? "bg-foreground font-medium text-background" : "bg-controle-sec text-ink-body hover:bg-controle-sec-hover hover:text-foreground",
                    )}
                  >
                    <IconeVivo icone={it.icone} tamanho={16} anim={it.anim} />
                    {it.nome}
                    {n > 0 && (
                      <span
                        className={cn(
                          "num inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[11px] leading-none font-semibold",
                          on ? "bg-background text-foreground" : "bg-primary text-primary-foreground",
                        )}
                      >
                        {n}
                        <span className="sr-only"> novas</span>
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ListaRolavel>
        </nav>
      </div>

      {/* Celular: publicar flutua acima da barra de baixo da casca (não cobre a barra). Em Mensagens
          sai, para não cobrir o Enviar. */}
      {ativo !== "mensagens" && (
        <button
          type="button"
          onClick={() => f.abrirCompositor()}
          aria-label="Escrever no Fórum"
          className="pressionar fixed right-4 bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+64px+12px)] z-30 inline-flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_10px_30px_-10px_rgb(42_20_70/0.6),inset_0_1px_0_rgb(255_255_255/0.16)] md:hidden"
        >
          <Plus size={24} strokeWidth={2} aria-hidden />
        </button>
      )}
    </>
  );
}

/** T-040 (decisão da direção, 2026-10-26): a gaveta do hambúrguer do Fórum no celular, só no Feed. As seções na ordem
    dele: Feed, Assuntos (as macro-áreas, com a cor de cada uma), Mensagens, Salvos, Avisos e Regras. */
export function GavetaForum() {
  const f = useForum();
  const itens: ItemGaveta[] = [
    { id: "praca", nome: "Feed", href: "/proposta/forum", icone: LayoutList },
    {
      id: "assuntos",
      nome: "Assuntos",
      href: rotaArea(AREAS[0]!.slug),
      icone: Shapes,
      filhos: AREAS.map((a) => ({ id: a.slug, nome: a.nome, href: rotaArea(a.slug), ponto: <PontoArea slug={a.slug} className="size-2.5" /> })),
    },
    { id: "mensagens", nome: "Mensagens", href: "/proposta/forum/mensagens", icone: MessageCircle, contagem: f.naoLidasMensagens },
    { id: "salvos", nome: "Salvos", href: "/proposta/forum/salvos", icone: Bookmark },
    { id: "avisos", nome: "Notificações", href: "/proposta/forum/avisos", icone: Bell, anim: "balancar", contagem: f.naoLidosAvisos },
    { id: "regras", nome: "Regras", href: "/proposta/forum/regras", icone: ScrollText },
  ];
  return <GavetaDaFrente titulo="Fórum" nome="Fórum" itens={itens} ativo="praca" />;
}
