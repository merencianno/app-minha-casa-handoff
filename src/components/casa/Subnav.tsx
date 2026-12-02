"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { PanelLeftClose, PanelLeftOpen, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { IconeVivo, type AnimIcone } from "./IconeVivo";
import { useGuardado } from "./partes";

/* Subnavegação local de cada frente. Vai na prop `subnav` da <CascaApp>.
   - SubnavRail: rail de ícones em vidro leve à esquerda (≥ 768), recolhível (Ctrl/⌘ B), abaixo do
     topo global; no celular vira uma fileira de pílulas no alto do conteúdo. Usar com comRail.
   - SubnavAbas: pílulas no alto do conteúdo (categorias do Início, seções do Perfil), com um atalho
     opcional à direita (ex.: os Salvos). */

/** A barra lateral de vidro (T-024, pedidos 80, 81 e 82): à esquerda, até 8 px do pé; vidro leve (translúcido, blur,
    borda especular). O mesmo padrão no Charlie (com a cabeça, CabecaDaBarra) e no Fórum (sem cabeça: só o menu). As
    duas começam abaixo do topo (pedidos de 2026-10-13 e 120): cada frente põe o seu `top`. */
export const BARRA_LATERAL =
  "vidro-casa vidro-leve fixed top-2 bottom-2 left-2 z-50 hidden flex-col rounded-painel-lg p-2 transition-[width] duration-300 ease-(--ease-out) md:flex";

/** A cabeça da barra: o símbolo da frente e o nome em Newsreader ao lado (só aberta) e, à direita, o botão de recolher
    (`acao`), como nas barras do ChatGPT e do Claude (pedido 120). Recolhida, a cabeça é só o botão de abrir, no alto do
    rail. */
export function CabecaDaBarra({
  marca,
  nome,
  aberto,
  className,
  acao,
  soAcao = false,
}: {
  marca: React.ReactNode;
  nome: string;
  aberto: boolean;
  className?: string;
  acao?: React.ReactNode;
  /** Só o botão de recolher, sem o símbolo e o nome: a marca da frente já está no canto do topo (T-025). Aberta, o botão
      fica onde estava, à direita; recolhida, no alto do rail. */
  soAcao?: boolean;
}) {
  if (!aberto && acao) return <div className={cn("flex h-10 shrink-0 items-center", className)}>{acao}</div>;
  if (soAcao && acao)
    return (
      <div className={cn("flex h-10 shrink-0 items-center justify-end", className)}>
        <span className="sr-only">{nome}</span>
        {acao}
      </div>
    );
  return (
    <div className={cn("flex h-10 shrink-0 items-center gap-1.5 overflow-hidden pl-[10px] text-foreground", className)} title={aberto ? undefined : nome}>
      <span className="flex w-7 shrink-0 justify-center">{marca}</span>
      <span aria-hidden className={cn("logo-nome logo-nome-charlie min-w-0 flex-1 truncate transition-opacity duration-200", aberto ? "opacity-100" : "opacity-0")}>
        {nome}
      </span>
      <span className="sr-only">{nome}</span>
      {acao}
    </div>
  );
}

export type ItemSubnav = { id: string; nome: string; icone: LucideIcon; anim?: AnimIcone; href?: string };

const RAIL = ["aberto", "recolhido"] as const;

export function SubnavRail({
  assinatura,
  inicial,
  marca,
  itens,
  rodape = [],
  ativo,
  rotulo,
  cabecaSoAcao = false,
}: {
  /** Com `marca`: a cabeça da barra fica só com o botão de recolher (T-025: no Charlie, a marca subiu para o topo). */
  cabecaSoAcao?: boolean;
  /** Nome da frente por extenso (aberto) e a inicial (recolhido), em Fraunces. Provisório no Charlie. */
  assinatura: string;
  inicial: string;
  /** Símbolo da frente no alto da barra, no lugar da inicial e do nome (Charlie: o leitor; T-024, pedido 71). */
  marca?: React.ReactNode;
  itens: ItemSubnav[];
  rodape?: ItemSubnav[];
  ativo: string;
  rotulo: string;
}) {
  /* Aberta por padrão para todo mundo (pedido da direção, T-024): a chave "-v2" descarta o "recolhido" que a versão
     anterior deixou guardado. O servidor já desenha aberta; só quem recolheu (botão ou Ctrl B) a vê recolhida. */
  const [estado, setEstado] = useGuardado<(typeof RAIL)[number]>("casa:rail-v2", "aberto", RAIL);
  const aberto = estado === "aberto";

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        setEstado(aberto ? "recolhido" : "aberto");
      }
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [aberto, setEstado]);

  /* Ocultar e mostrar a barra ao lado do nome (pedido 120, como o ChatGPT e o Claude); o "Recolher" do pé saiu.
     Aberta, o botão fica à direita de "Charlie"; recolhida, no alto do rail, na coluna dos ícones.
     Com a marca no canto do topo (cabecaSoAcao, T-025 pedido 156), a cabeça sai: aberta, o botão fica na linha do primeiro
     item ("Biblioteca de pensamentos"), um pouco à frente do rótulo, no fim da linha; recolhida, no pé, logo acima de
     Configurações, na coluna dos ícones (os itens não pulam de lugar ao recolher). */
  const soAcao = Boolean(marca) && cabecaSoAcao;
  const botaoRecolher = (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={() => setEstado(aberto ? "recolhido" : "aberto")}
          aria-expanded={aberto}
          aria-label={aberto ? "Recolher menu" : "Abrir menu"}
          aria-keyshortcuts="Control+B"
          className={cn(
            "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-controle text-muted-foreground transition-colors hover:bg-item-hover hover:text-foreground",
            !aberto && "w-full justify-start px-[11px]",
            soAcao && aberto && "absolute top-1 right-1 size-8",
          )}
        >
          <IconeVivo icone={aberto ? PanelLeftClose : PanelLeftOpen} tamanho={18} anim={aberto ? "voltar" : "deslocar"} />
        </button>
      </TooltipTrigger>
      <TooltipContent side={aberto ? "bottom" : "right"} sideOffset={aberto ? 6 : 12}>
        {aberto ? "Recolher menu (Ctrl B)" : "Abrir menu (Ctrl B)"}
      </TooltipContent>
    </Tooltip>
  );

  return (
    <>
      <aside
        aria-label={rotulo}
        data-rail-estado={estado}
        className={cn(
          /* Com marca: a barra de vidro (BARRA_LATERAL) com a cabeça da frente (T-024, pedido 80). Abaixo do topo, na
             grade do Fórum (pedido 120): começa 8 px abaixo do topo de 64 px e vai até 8 px do pé. */
          marca
            ? cn(BARRA_LATERAL, "top-[calc(var(--topo-h)+var(--e-2))]")
            : "vidro-casa fixed top-[calc(var(--topo-h)+var(--e-2))] bottom-2 left-2 z-30 hidden flex-col rounded-painel-lg p-2 transition-[width] duration-300 ease-(--ease-out) md:flex",
          /* com o botão na linha do primeiro item, a barra aberta ganha 40 px para ele caber depois de "Biblioteca de
             pensamentos" (o rótulo vai até 232 de 248) */
          aberto ? (soAcao ? "w-[288px]" : "w-[248px]") : "w-16",
        )}
      >
        {soAcao ? null : marca ? (
          <CabecaDaBarra marca={marca} nome={assinatura} aberto={aberto} acao={botaoRecolher} soAcao={cabecaSoAcao} />
        ) : aberto ? (
        <div className="flex h-11 items-center gap-2 overflow-hidden pl-3 text-foreground">
          <span className="t-display min-w-0 flex-1 truncate text-[22px] leading-none whitespace-nowrap" aria-hidden>
            {assinatura}
          </span>
          {botaoRecolher}
        </div>
        ) : (
          <div className="flex h-11 items-center">{botaoRecolher}</div>
        )}

        <nav className={cn("flex flex-col gap-1", soAcao ? "" : marca ? "mt-4" : "mt-3")} aria-label={rotulo}>
          {itens.map((it, i) =>
            soAcao && aberto && i === 0 ? (
              <div key={it.id} className="relative">
                <ItemRail item={it} ativo={ativo === it.id} aberto={aberto} comBotao />
                {botaoRecolher}
              </div>
            ) : (
              <ItemRail key={it.id} item={it} ativo={ativo === it.id} aberto={aberto} />
            ),
          )}
        </nav>

        <div className="mt-auto flex flex-col gap-1">
          {soAcao && !aberto && botaoRecolher}
          {rodape.map((it) => (
            <ItemRail key={it.id} item={it} ativo={ativo === it.id} aberto={aberto} />
          ))}
        </div>
      </aside>

      {/* Celular: a mesma subnavegação vira pílulas no alto do conteúdo */}
      <nav aria-label={rotulo} className="conteudo-casa mb-6 md:hidden">
        <ListaRolavel className="-mx-(--gutter) flex gap-2 overflow-x-auto px-(--gutter) [scrollbar-width:none]">
          {[...itens, ...rodape].map((it) => (
            <li key={it.id} className="shrink-0">
              <Link
                href={it.href ?? "#"}
                aria-current={ativo === it.id ? "page" : undefined}
                className={cn(
                  "alvo pressionar inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13.5px] transition-colors",
                  ativo === it.id ? "bg-foreground text-background" : "bg-controle-sec text-ink-body",
                )}
              >
                <IconeVivo icone={it.icone} tamanho={16} anim={it.anim} />
                {it.nome}
              </Link>
            </li>
          ))}
        </ListaRolavel>
      </nav>
    </>
  );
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

/** `comBotao`: o botão de recolher mora no fim desta linha (T-025): o rótulo para antes dele. */
function ItemRail({ item, ativo, aberto, comBotao = false }: { item: ItemSubnav; ativo: boolean; aberto: boolean; comBotao?: boolean }) {
  return (
    <ComDica nome={aberto ? null : item.nome}>
      <Link
        href={item.href ?? "#"}
        aria-current={ativo ? "page" : undefined}
        aria-label={aberto ? undefined : item.nome}
        data-item-rail=""
        className={cn(
          "flex h-10 items-center gap-3 overflow-hidden rounded-controle px-[11px] text-[13.5px] transition-colors",
          comBotao && "pr-11",
          ativo ? "bg-item-ativo font-medium text-foreground" : "text-ink-body hover:bg-item-hover hover:text-foreground",
        )}
      >
        <IconeVivo icone={item.icone} tamanho={18} anim={item.anim} className={ativo ? "text-destaque" : undefined} />
        <span className={cn("whitespace-nowrap transition-opacity duration-200", aberto ? "opacity-100" : "opacity-0")}>{item.nome}</span>
      </Link>
    </ComDica>
  );
}

export function SubnavAbas({
  itens,
  ativo,
  rotulo,
  atalho,
}: {
  itens: { id: string; nome: string; href?: string }[];
  ativo: string;
  rotulo: string;
  /** Atalho à direita, fora das abas (ex.: os Salvos). */
  atalho?: { nome: string; icone: LucideIcon; href?: string };
}) {
  return (
    <div className="conteudo-casa mb-8 flex items-center gap-3">
      <nav aria-label={rotulo} className="min-w-0 flex-1">
        <ListaRolavel className="-mx-(--gutter) flex gap-2 overflow-x-auto px-(--gutter) [scrollbar-width:none]">
          {itens.map((it) => (
            <li key={it.id} className="shrink-0">
              <Link
                href={it.href ?? "#"}
                aria-current={ativo === it.id ? "page" : undefined}
                className={cn(
                  "alvo pressionar inline-flex h-9 items-center rounded-full px-4 text-[13.5px] transition-colors",
                  ativo === it.id ? "bg-foreground font-medium text-background" : "bg-controle-sec text-ink-body hover:bg-controle-sec-hover hover:text-foreground",
                )}
              >
                {it.nome}
              </Link>
            </li>
          ))}
        </ListaRolavel>
      </nav>
      {atalho && (
        <Link
          href={atalho.href ?? "#"}
          className="alvo inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13.5px] text-ink-body transition-colors hover:bg-item-hover hover:text-foreground"
        >
          <IconeVivo icone={atalho.icone} tamanho={16} anim="subir" />
          <span className="hidden sm:inline">{atalho.nome}</span>
          <span className="sr-only sm:hidden">{atalho.nome}</span>
        </Link>
      )}
    </div>
  );
}

/* T-040 (auditoria § subnav de chips): a fileira de pílulas que rola de lado ganha um esmaecimento na ponta que ainda
   tem conteúdo (data-mais-direita / data-mais-esquerda, ui-casa.css), para se ver que continua; nada muda quando tudo
   cabe. Mesma <ul>, só com o ouvido na rolagem. */
export function ListaRolavel({ className, children, ...resto }: React.ComponentProps<"ul">) {
  const ref = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ver = () => {
      const folga = 4;
      el.toggleAttribute("data-mais-direita", el.scrollLeft + el.clientWidth < el.scrollWidth - folga);
      el.toggleAttribute("data-mais-esquerda", el.scrollLeft > folga);
    };
    ver();
    el.addEventListener("scroll", ver, { passive: true });
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(ver) : null;
    ro?.observe(el);
    return () => {
      el.removeEventListener("scroll", ver);
      ro?.disconnect();
    };
  }, []);
  /* T-040: a pílula da tela aberta fica à vista (Mapas, Clube e Configurações moravam fora da tela no celular) */
  const ultima = useRef<Element | null>(null);
  useEffect(() => {
    const el = ref.current;
    const atual = el?.querySelector('[aria-current="page"]');
    if (!el || !atual || atual === ultima.current) return;
    ultima.current = atual;
    const a = (atual as HTMLElement).getBoundingClientRect();
    const r = el.getBoundingClientRect();
    if (a.left >= r.left + 8 && a.right <= r.right - 24) return;
    /* a pílula anterior à ativa começa na margem (inteira à vista, nada cortado na esquerda); sem anterior, a ativa */
    const li = (atual as HTMLElement).closest("li");
    const ancora = ((li?.previousElementSibling as HTMLElement | null) ?? li ?? (atual as HTMLElement)).getBoundingClientRect();
    const gutter = parseFloat(getComputedStyle(el).paddingLeft) || 16;
    el.scrollLeft += ancora.left - r.left - gutter;
  });
  return (
    <ul ref={ref} className={cn("lista-rolavel", className)} {...resto}>
      {children}
    </ul>
  );
}
