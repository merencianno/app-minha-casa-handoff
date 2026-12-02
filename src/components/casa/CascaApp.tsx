"use client";

import { createContext, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, BookOpenText, ChevronLeft, Settings, CircleUserRound, House, Landmark, MonitorPlay, Moon, Palette, Sun, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { FundoVivo } from "./FundoVivo";
import { IconeVivo, type AnimIcone } from "./IconeVivo";
import { MenuConta, type Conta } from "./MenuConta";
import { Busca, PularParaConteudo, Sino, useGuardado, useRolou, type ItemBusca } from "./partes";
import { IconeMarca, type IdMarca } from "./marcas";
import { AdicionarRapido } from "./AdicionarRapido";
import { AvisoNotch } from "./AvisoNotch";
import { MenuVidro } from "./MenuVidro";
import {
  INTENSIDADES,
  NOME_INTENSIDADE,
  PALETA_PADRAO,
  PALETAS,
  type IdPaleta,
  type Intensidade,
} from "./paletas";

/* A casca do app (um só app): Minha Casa (o Início) · Explorar (as aulas) · Charlie · Fórum, e o Perfil no avatar.
   No computador (≥ 1024), o topo reúne marca, frentes e ações; no celular e no tablet, a busca fica no topo e as três
   frentes ficam no menu central do pé (MenuCentral, T-029). Cada frente tem o seu tema
   (Início escuro; Charlie, Fórum e Perfil claros) e a sua subnavegação local (`subnav`).
   Trocar de frente troca a classe `.dark` no mesmo nó: os tokens registrados com @property fazem o
   crossfade (ui-casa.css) e a navegação fica parada no lugar. Para isso a casca deve morar num
   layout comum às quatro frentes (ou, na vitrine, numa página que só troca a prop). */

/** "salvos" é a tela única dos Salvos (pedido 132): não está no menu, mas tem tema próprio (escuro, como o Início). */
export type Frente = "inicio" | "explorar" | "charlie" | "forum" | "perfil" | "salvos";
export type Acento = "casa" | "capa";

export const TEMA_DA_FRENTE: Record<Frente, "noite" | "dia"> = {
  inicio: "noite",
  explorar: "noite", // as aulas, como o Início (T-024, pedido 70)
  charlie: "dia",
  forum: "dia",
  perfil: "noite", // T-040 (ajustes da v4, §332): o Perfil é sempre escuro, venha de que frente vier
  salvos: "noite", // sempre no escuro, como o Início e as Aulas: abrir os Salvos não salta para o branco (pedido 132)
};

/** O ícone do Fórum (T-024, pedido 69): Landmark, a ágora. Trocar aqui troca o menu e a barra de baixo; os
    candidatos estão em /direcao/logo-topo. */
export const ICONE_FORUM: LucideIcon = Landmark;

type ItemFrente = { id: Frente; nome: string; icone: LucideIcon; anim: AnimIcone; emBreve?: boolean };
export const FRENTES: ItemFrente[] = [
  /* O Início se chama "Minha Casa" e Aulas volta a "Explorar" (Figma, §J68); as rotas não mudam. */
  { id: "inicio", nome: "Minha Casa", icone: House, anim: "subir" },
  /* Explorar com a tela de play (Figma, §J60) */
  { id: "explorar", nome: "Explorar", icone: MonitorPlay, anim: "subir" },
  { id: "charlie", nome: "Charlie", icone: BookOpenText, anim: "tracar" },
  { id: "forum", nome: "Fórum", icone: ICONE_FORUM, anim: "tracar" },
  { id: "perfil", nome: "Perfil", icone: CircleUserRound, anim: "tracar" },
];
/** O menu de três frentes, sem o Perfil (T-024, pedido 64). */
const FRENTES_DO_MENU = FRENTES.filter((f) => f.id !== "perfil" && f.id !== "explorar");
function itemDoMenu(it: ItemFrente, frente: Frente, href: (f: Frente) => string) {
  return { id: it.id, nome: it.id === "inicio" ? "A Minha Casa" : it.nome, href: href(it.id), atual: frente === it.id, icone: <IconeFrente item={it} tamanho={18} /> };
}

/* Cor do Charlie (teste, log §28): a paleta (casa, antes/capa ou uma das novas da capa do livro) e a
   intensidade do fundo vivo (noise + manchas). Só vale no Charlie, no claro. O `acento` antigo
   (casa × capa) continua derivado da paleta para quem ainda o lê. */
type CorCtx = {
  acento: Acento;
  setAcento: (a: Acento) => void;
  paleta: IdPaleta;
  setPaleta: (p: IdPaleta) => void;
  fundo: Intensidade;
  setFundo: (f: Intensidade) => void;
};
const AcentoCtx = createContext<CorCtx>({
  acento: "casa",
  setAcento: () => {},
  paleta: PALETA_PADRAO,
  setPaleta: () => {},
  fundo: "sutil",
  setFundo: () => {},
});
export const useAcento = () => useContext(AcentoCtx);

/* Estilos da logo do topo (T-024, pedido 69). A folha de opções mora em /direcao/logo-topo. */
export type EstiloLogo = "versal-serifa" | "versal-sans" | "empilhada" | "mista" | "desenhado";
export const ESTILOS_LOGO: { id: EstiloLogo; nome: string; nota: string }[] = [
  { id: "versal-serifa", nome: "(a) Newsreader em versais", nota: "A serifa da marca, em caixa-alta, menor e espaçada (0,14em)." },
  { id: "versal-sans", nome: "(b) Versais na sans", nota: "A letra da interface, peso 600, espaçamento largo (0,24em)." },
  { id: "empilhada", nome: "(c) Empilhada", nota: "“A MINHA” pequeno sobre “CASA”: o nome vira um bloco do tamanho do símbolo." },
  { id: "mista", nome: "(d) Mista", nota: "“A MINHA” na sans pequena, “CASA” na serifa: a casa é a palavra que fica." },
  { id: "desenhado", nome: "(e) A logo composta", nota: "O nosso arco + o A vetorizado da opção G1, “Minha” em Fraunces e “Casa” em Newsreader itálico (T-025); antes, o A era em Pinyon Script." },
];
/** A logo em uso no app (§140 e §148: o nosso símbolo + o "Minha Casa" exatamente como o do Figma; T-025: com o A
    G1 escolhido pela direção). Trocar aqui troca
    o topo inteiro (os tamanhos de cada estilo são tokens no ui-casa.css). */
export const ESTILO_LOGO: EstiloLogo = "desenhado";

function NomeDaCasa({ estilo }: { estilo: EstiloLogo }) {
  if (estilo === "empilhada")
    return (
      <span className="logo-nome">
        <span className="logo-sobre">A Minha</span>
        <span className="logo-palavra">Casa</span>
      </span>
    );
  if (estilo === "mista")
    return (
      <span className="logo-nome">
        <span className="logo-pre">A Minha</span>Casa
      </span>
    );
  if (estilo === "desenhado") return <span className="logo-nome-desenhado" />;
  return <span className="logo-nome">A Minha Casa</span>;
}

/** O símbolo da casa (a logo da Minha Casa): o arco refinado, 516 × 475. A logo nova do Figma (§J44) não entrou na
    junção (§136): a da casa fica como estava. */
export const LOGO_CASA = "/id/medalhao/casa-medalhao.svg";
const LOGO_CASA_PROPORCAO = "300 / 296";

/* Logo da casa: o símbolo por máscara (ouro no escuro, preta no claro, com crossfade; T-024, pedido 72) e, ao lado, o nome
   "A Minha Casa" (T-024, pedidos 65 e 69; sem o monograma, vetado), no estilo de ESTILO_LOGO. */
export function LogoCasa({ altura, soArco = false, estilo = ESTILO_LOGO }: { altura?: number; soArco?: boolean; estilo?: EstiloLogo }) {
  const h = altura ? `${altura}px` : "42px";
  const src = LOGO_CASA;
  if (estilo === "desenhado") return <span className="logo-casa inline-flex items-center" data-estilo={estilo} aria-hidden><img src={src} alt="" className="logo-casa-medalhao" style={{ height: h, aspectRatio: LOGO_CASA_PROPORCAO }} />{!soArco && <img src="/id/medalhao/casa-nome.svg" alt="" className="logo-nome-desenhado" />}</span>;
  return (
    <span className="logo-casa flex items-center gap-(--logo-vao)" data-estilo={estilo} aria-hidden>
      <span className="relative inline-block shrink-0" style={{ height: h, aspectRatio: LOGO_CASA_PROPORCAO }}>
        {(["ouro", "tinta"] as const).map((tom) => (
          <span
            key={tom}
            className={cn(
              "marca-mascara absolute inset-0 transition-opacity duration-500",
              tom === "ouro" ? "marca-ouro opacity-0 dark:opacity-100" : "text-(--logo-tinta) dark:opacity-0",
            )}
            style={{ WebkitMaskImage: `url(${src})`, maskImage: `url(${src})` }}
          />
        ))}
      </span>
      {!soArco && <NomeDaCasa estilo={estilo} />}
    </span>
  );
}

/* Marca do Charlie (T-025, §196): a gravura do leitor na poltrona escolhida pela direção e o nome em Newsreader.
   Pinta com a cor do tema; os tamanhos seguem os tokens da marca da casa. */
export function MarcaCharlie() {
  const src = "/id/medalhao/charlie-preto.png";
  return (
    <span className="flex items-center gap-(--logo-vao) text-foreground" aria-hidden>
      <img src={src} alt="" className="marca-gravura-charlie" style={{ height: "calc(var(--logo-simbolo) * 1.08)", width: "auto" }} />
      <img src="/id/medalhao/charlie-nome-preto.svg" alt="" className="logo-nome-charlie-vetor" />
    </span>
  );
}

/* O símbolo da casa como ícone (T-024, pedido 63). Pinta com a cor do texto. */
export function SimboloCasa({ tamanho = 20, className }: { tamanho?: number; className?: string }) {
  return <img src={LOGO_CASA} alt="" aria-hidden data-anim="subir" className={cn("logo-casa-medalhao icone-vivo", className)} style={{ width: tamanho, height: tamanho }} />;
}

/* O ícone do Charlie (§196): a mesma gravura do leitor usada na assinatura, em tamanho reduzido no menu.
   Vale no app inteiro (menu, seletor do celular, barra do Charlie, clube, Salvos). */
export function SimboloCharlie({ tamanho = 20, className }: { tamanho?: number; className?: string }) {
  return <IconeMarca marca="charlie" altura={tamanho} anim="subir" className={className} />;
}

/* O ícone do Fórum (Figma, §J49): public/id/marcas/forum-icon.svg, no lugar do Landmark do lucide. */
export function SimboloForum({ tamanho = 20, className }: { tamanho?: number; className?: string }) {
  return <IconeMarca marca="forum" altura={tamanho} anim="subir" className={className} />;
}

export function CascaApp({
  frente,
  children,
  subnav,
  comRail = false,
  largura = "conteudo",
  sobreHero = false,
  notificacoes = 0,
  inicial = "M",
  conta,
  rotas,
  semCasca = false,
  faixa,
  voltar,
  gaveta,
}: {
  frente: Frente;
  children: React.ReactNode;
  /** Subnavegação local da frente (ex.: <SubnavRail> no Charlie, <SubnavAbas> no Início e no Perfil). */
  subnav?: React.ReactNode;
  /** true quando o subnav é um rail fixo à esquerda (≥ 768): o conteúdo abre espaço para ele. */
  comRail?: boolean;
  /** "conteudo": container padrão (máx. 1520 + margens). "livre": a tela cuida da largura. */
  largura?: "conteudo" | "livre";
  /** true quando a tela abre com hero em tela cheia por baixo do topo. */
  sobreHero?: boolean;
  notificacoes?: number;
  inicial?: string;
  /** nome e @ de quem está na conta, no cabeçalho do menu da bolinha */
  conta?: Conta;
  /** Endereço de cada frente (padrão "#", enquanto as rotas não existem). */
  rotas?: Partial<Record<Frente, string>>;
  /** Tela sem a casca (T-025, tarefa 4 da call de 14/10: o editor do Charlie como "folha em branco"): sem o topo
      (logo, menu, sino, salvos, perfil), sem a barra lateral, sem a barra de baixo do celular e sem o "+" flutuante.
      A tela cuida da própria saída. Tema, tokens e avisos (toaster) continuam. */
  semCasca?: boolean;
  /** Uma faixa no topo, acima do cabeçalho e no fluxo (T-025: "A Minha Casa é melhor no app"). Enquanto ela está à
      vista, o cabeçalho fixo fica logo abaixo dela pela variável --faixa-desloc (quem desenha a faixa a mantém). */
  faixa?: React.ReactNode;
  /** T-040 (B1-a): no celular e no tablet (< 1024), a seta "‹" no canto do topo em toda tela que não é raiz de frente.
      Quem passa decide para onde ela volta (CascaProposta: história do app ou a raiz da frente). No computador nada muda. */
  voltar?: (() => void) | null;
  /** T-040 (decisão da direção, 2026-10-26): o hambúrguer do celular (<GavetaDaFrente>) no mesmo canto, só na raiz do
      Charlie e do Fórum. Com `voltar`, o canto é do voltar e o hambúrguer não aparece. */
  gaveta?: React.ReactNode;
}) {
  /* Paleta do Charlie: sem seletor na interface (T-024, pedido 71). Vale a PALETA_PADRAO; o estado fica para a
     vitrine dos átomos (TrocaAcento), sem ler a escolha antiga do navegador. */
  const [paleta, setPaleta] = useState<IdPaleta>(PALETA_PADRAO);
  const [fundo, setFundo] = useState<Intensidade>("sutil");
  const acento: Acento = paleta === "casa" ? "casa" : "capa";
  const charlie = frente === "charlie";
  const rolou = useRolou();
  /* ≥ 768: a busca é a lupa no topo à direita; no celular, ocupa a barra do topo. */
  const largo = useLargo();
  /* Teste de tema (T-024, pedido 66): ?tema=escuro ou ?tema=claro força o tema da frente, para comparar o
     Fórum (e as outras) nos dois. Sem o parâmetro, vale TEMA_DA_FRENTE. Não aparece em lugar nenhum da tela. */
  const [temaForcado, setTemaForcado] = useState<"noite" | "dia" | null>(null);
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("tema");
    setTemaForcado(t === "escuro" ? "noite" : t === "claro" ? "dia" : null);
  }, [frente]);
  /* Fórum: claro por padrão, com o botão de modo escuro no topo (T-024, pedido 68); a escolha fica no navegador. */
  const [temaForum, setTemaForum] = useGuardado<(typeof TEMAS_FORUM)[number]>("casa:tema-forum", "claro", TEMAS_FORUM);
  const forum = frente === "forum";
  /* O Perfil segue a mesma escolha de tema do Fórum (T-024, item 49, §84): escuro para quem está no escuro. */
  const doisTemas = forum;
  /** As barras laterais de vidro do Charlie e do Fórum ficam abaixo do topo, com a casa no topo (Fórum em 2026-10-13;
      Charlie no pedido 120). No Charlie com a barra, o topo é transparente: só os itens sobre a página, sem faixa nem
      fio; depois de rolar, um véu leve (topo-veu, ui-casa.css) segura a leitura. As outras frentes seguem em vidro. */
  const topoTransparente = comRail && charlie;
  /* "Reduzir movimento" das Configurações vale no app todo (T-024): a casca lê "casa:movimento" ao montar e a cada
     mudança, e põe <html data-movimento="reduzido">; as regras estão no ui-casa.css. */
  const [movimento] = useGuardado<(typeof MOVIMENTOS)[number]>("casa:movimento", "normal", MOVIMENTOS);
  /* Durante a rolagem, o fundo que respira pausa (<html data-rolando>), para o vidro não reprocessar o fundo a cada
     quadro; volta 200 ms depois de parar (T-024, pedido 81). */
  useEffect(() => {
    let t: number | undefined;
    const rolar = () => {
      document.documentElement.dataset.rolando = "";
      window.clearTimeout(t);
      t = window.setTimeout(() => delete document.documentElement.dataset.rolando, 200);
    };
    window.addEventListener("scroll", rolar, { passive: true });
    return () => {
      window.removeEventListener("scroll", rolar);
      window.clearTimeout(t);
    };
  }, []);
  useEffect(() => {
    document.documentElement.dataset.movimento = movimento;
  }, [movimento]);
  const noite = (temaForcado ?? (doisTemas && temaForum === "escuro" ? "noite" : TEMA_DA_FRENTE[frente])) === "noite";
  const href = (f: Frente) => rotas?.[f] ?? "#";
  /* o que a busca acha por ora (§J68): as frentes e a conta */
  const achaveis: ItemBusca[] = [
    ...FRENTES_DO_MENU.map((it) => ({ id: it.id, titulo: it.nome, tipo: "Frente", href: href(it.id), icone: <IconeFrente item={it} tamanho={16} /> })),
    { id: "salvos", titulo: "Salvos", tipo: "Conta", href: href("salvos"), icone: <Bookmark size={16} strokeWidth={1.75} aria-hidden /> },
    { id: "perfil", titulo: "Perfil", tipo: "Conta", href: href("perfil"), icone: <CircleUserRound size={16} strokeWidth={1.75} aria-hidden /> },
    { id: "config", titulo: "Configurações", tipo: "Conta", href: `${href("perfil")}/configuracoes`, icone: <Settings size={16} strokeWidth={1.75} aria-hidden /> },
  ];

  return (
    <AcentoCtx.Provider value={{ acento, setAcento: setPaleta, paleta, setPaleta, fundo, setFundo }}>
      <div
        className={cn("ui-casa min-h-dvh", noite && "dark")}
        data-frente={frente}
        data-acento={charlie ? acento : "casa"}
        data-paleta={charlie ? paleta : undefined}
        data-fundo={charlie ? fundo : "sutil"}
        data-rail={comRail ? "" : undefined}
      >
        {/* O fundo que respira (T-024, pedido 81): em todas as frentes, nas cores de apoio de cada uma. */}
        {!semCasca && <FundoVivo />}
        <PularParaConteudo />
        {!semCasca && faixa}

        {/* Topo global: igual em todas as frentes (menos na tela sem casca) */}
        {!semCasca && (
        <header
          style={{ top: "var(--faixa-desloc, 0px)" }}
          className={cn(
            "fixed inset-x-0 top-0 z-40 transition-[background-color,box-shadow,backdrop-filter] duration-300",
            /* o topo em vidro (pedido 88): sempre, menos sobre o destaque em tela cheia, onde entra ao rolar; no Charlie,
               transparente, com o véu só depois de rolar (pedido 120) */
            /* Figma (§J54): o véu esmaecido do Charlie em todas as frentes, também no escuro da home, no lugar da faixa de
               vidro; o topo some em degradê e a pill do menu continua à vista ao rolar. */
            (topoTransparente ? rolou : rolou || !sobreHero) && "topo-veu",
          )}
        >
          {/* Três colunas a partir de 1024: logo à esquerda, menu no centro, ações à direita.
              As laterais são 1fr com mínimo do conteúdo: quando a direita cresce (o "Cor" do Charlie), o menu cede
              para o lado em vez de sobrepor. Em tablet, o seletor de frentes fica no topo para reservar as ações. */}
          <div data-topo-linha className="flex h-16 items-center gap-6 px-(--gutter) lg:grid lg:grid-cols-[1fr_auto_1fr]">
            {/* T-040 (B1-a): a seta de voltar do celular e do tablet, um desenho só para toda tela filha; some no computador. */}
            {voltar ? <BotaoVoltar aoVoltar={voltar} /> : gaveta}
            {/* Símbolo + nome em Newsreader (T-024, pedido 65); o nome acessível fica no aria-label do link. No Charlie,
                a marca do Charlie (leitor + "Charlie") entra no lugar da casa, em crossfade: as duas moram na mesma
                célula e só a opacidade troca, então nada no topo se mexe. */}
            {/* Até a T-025, sempre a casa, também no Charlie (T-024, pedidos 70 e 71), com a identidade do Charlie no alto
                da barra dele; desde a call de 14/10, a marca do Charlie sobe para o canto (abaixo). As barras começam
                abaixo do topo (pedido 120 e 2026-10-13), e a marca do canto se alinha à coluna de ícones da barra
                (ui-casa.css, [data-topo-linha]). O nome acessível fica no aria-label. */}
            {/* A logo da Minha Casa fica a nossa (§136: a dela não entra), só o símbolo, como antes. No celular, no lugar
                dela, o seletor de frentes do Figma (§J59, a pill com a seta). */}
            {/* T-025 (#24, tarefa 2 da call de 14/10): dentro do Charlie, o canto mostra a marca do Charlie (a poltrona e o
                nome desenhado, as mesmas da pill do celular), no lugar da casa. As duas moram na mesma célula e trocam por
                opacidade, então nada no topo se mexe; a que não está à vista fica inerte. A barra do Charlie deixa de
                repetir o símbolo e o nome (cabecaSoAcao). */}
            {/* T-025 (#24, pedido 157): no Fórum, a marca do Fórum (o símbolo no azul e o nome preto), do mesmo jeito. */}
            <div className="topo-marca hidden shrink-0 justify-self-start lg:grid" data-marca-topo={charlie ? "charlie" : forum ? "forum" : "casa"}>
                <Link
                  href={href("inicio")}
                  aria-label="A Minha Casa, início"
                  inert={charlie || forum}
                  className={cn(
                    "topo-logo alvo inline-flex shrink-0 items-center rounded-controle transition-opacity duration-300 [grid-area:1/1]",
                    (charlie || forum) && "pointer-events-none opacity-0",
                  )}
                >
                  {/* o símbolo + o "A Minha Casa" (a logo composta, T-025, pedidos 156 e 157: o "A" de pena, "Minha" em Fraunces, "Casa" em Newsreader itálico); o nome só a partir de 1152 px (ui-casa.css, .topo-logo) */}
                  <LogoCasa />
                </Link>
                <Link
                  href={href("charlie")}
                  aria-label="Charlie, biblioteca"
                  inert={!charlie}
                  className={cn(
                    "topo-logo topo-logo-charlie alvo inline-flex shrink-0 items-center gap-2 rounded-controle transition-opacity duration-300 [grid-area:1/1]",
                    !charlie && "pointer-events-none opacity-0",
                  )}
                >
                  {/* a logo final dela (T-040, §338): o leitor em gravura colorida preso ao nome, vão 0,11; o nome na tinta do tema */}
                  <span className="topo-logo-final" data-marca="charlie" aria-hidden>
                    <span className="tlf-simbolo" />
                    <span className="tlf-nome" />
                  </span>
                </Link>
                <Link
                  href={href("forum")}
                  aria-label="Fórum, feed"
                  inert={!forum}
                  className={cn(
                    "topo-logo topo-logo-forum alvo inline-flex shrink-0 items-center gap-2 rounded-controle transition-opacity duration-300 [grid-area:1/1]",
                    !forum && "pointer-events-none opacity-0",
                  )}
                >
                  {/* a logo final dela (T-040, §338): o símbolo no azul do Fórum e o nome novo (F a 0,90) na tinta do tema */}
                  <span className="topo-logo-final" data-marca="forum" aria-hidden>
                    <span className="tlf-simbolo" />
                    <span className="tlf-nome" />
                  </span>
                </Link>
            </div>
            <div className="topo-busca-mobile min-w-0 flex-1 md:hidden">
              <Busca barra placeholder="Buscar no app" itens={achaveis} />
            </div>
            {/* T-040 (B2-a, pendência §223): no celular, o avatar à direita da busca abre o sheet da conta que já existe
                (Perfil, Salvos, Configurações, tema) mais os Avisos com a contagem; o pontinho no avatar é o sino. */}
            <div className="-ml-3 shrink-0 md:hidden">
              <MenuConta
                inicial={inicial}
                conta={conta}
                ativo={frente === "perfil"}
                hrefs={{ perfil: href("perfil"), salvos: href("salvos"), configuracoes: `${href("perfil")}/configuracoes` }}
                avisos={{ href: `${href("forum")}/avisos`, contagem: notificacoes }}
                tema={doisTemas ? { escuro: noite, aoTrocar: () => setTemaForum(noite ? "claro" : "escuro") } : undefined}
              />
            </div>
            {/* Três frentes, cada uma delimitada pelo pequeno gargalo do menu de vidro original. */}
            <div className="topo-centro hidden items-center lg:flex">
              <MenuVidro grupos={FRENTES_DO_MENU.map((it) => [itemDoMenu(it, frente, href)])} />
            </div>

            <div data-topo-direita className="ml-auto hidden items-center gap-1 justify-self-end md:col-start-3 md:flex">
              {/* abaixo de 420 px a lua sai do topo (fica no menu da bolinha): no Fórum e no Perfil ela empurrava o avatar
                  para fora da tela a 320 e cortava a seta da pill a 390 (T-025, pedidos 156 e 157) */}
              {doisTemas && <BotaoEscuro escuro={noite} aoTrocar={() => setTemaForum(noite ? "claro" : "escuro")} className="max-[26.24rem]:hidden" />}
              {/* a lupa, o sino, os salvos e o avatar (Figma, §J68) */}
              {largo && <Busca soIcone itens={achaveis} />}
              <Sino contagem={notificacoes} />
              <BotaoSalvos href={href("salvos")} />
              <MenuConta
                inicial={inicial}
                conta={conta}
                ativo={frente === "perfil"}
                hrefs={{ perfil: href("perfil"), salvos: href("salvos"), configuracoes: `${href("perfil")}/configuracoes` }}
                tema={doisTemas ? { escuro: noite, aoTrocar: () => setTemaForum(noite ? "claro" : "escuro") } : undefined}
              />
            </div>
          </div>
        </header>
        )}

        <div
          className={cn(
            /* até 1023 px o menu central flutua no pé: o fim da página ganha respiro para o último item não ficar por baixo */
            !semCasca && "pb-32 transition-[padding] duration-300 ease-(--ease-out) lg:pb-16",
            !semCasca && !sobreHero && "pt-[calc(var(--topo-h)+var(--e-6))]",
            !semCasca && comRail && "md:pl-[var(--rail-w)]",
          )}
        >
          {!semCasca && subnav}
          <main id="conteudo" className={cn(largura === "conteudo" && !semCasca && "conteudo-casa")}>
            {children}
          </main>
        </div>

        {/* O menu central (T-029, §231): no celular e no tablet (< 1024), uma pílula de vidro flutuando no pé, no meio,
            com as três frentes; no computador o menu do topo faz isso. O contêiner não captura toque fora da pílula. */}
        {!semCasca && (
          <div className="barra-baixo pointer-events-none fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 flex justify-center lg:hidden">
            <MenuCentral frente={frente} href={href} />
          </div>
        )}

        {/* Adicionar rápido no computador (Figma, §J58): um "+" flutuante no canto de baixo, no mesmo corpo da barra de
            baixo do celular; a gota sobe. Desde o §J68, só no Charlie (ela decide depois o comportamento). */}
        {largo && charlie && !semCasca && (
          /* T-040 (tablet 768–1023): acima da pílula do menu central, que não existe no computador */
          <div className="adicionar-flutuante fixed right-6 bottom-6 z-40 max-lg:bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+76px)]">
            <AdicionarRapido para="cima" alinhar="direita" botaoClassName="size-14" />
          </div>
        )}
        <AvisoNotch />
        <Toaster theme={noite ? "dark" : "light"} position="bottom-right" mobileOffset={{ bottom: 96 }} />
      </div>
    </AcentoCtx.Provider>
  );
}

/* A marca de cada item do menu: Início (e o Perfil) são a Minha Casa; Explorar não tem logo. */
/* A marca de cada item do seletor: Charlie e Fórum com as marcas do Figma; a Minha Casa (o Início e o Perfil) com o
   símbolo nosso e o nome em texto (a logo dela não entrou, §136); Explorar não tem logo. */
const MARCA_DA_FRENTE: Partial<Record<Frente, IdMarca>> = { charlie: "charlie", forum: "forum" };

/** O menu central do celular e do tablet (T-029, §231): uma pílula de vidro só, flutuando no pé e no meio da tela,
    com as três frentes (símbolo sobre o nome curto) e a atual marcada. Substitui o seletor em pill do tablet (§J59)
    e o menu de três cápsulas de 16/10, que sumia sobre o conteúdo. Some a partir de 1024 px, onde o menu do topo já
    faz isso. Trocar de frente passa pela TransicaoDeFrente, que escuta todo clique em link de outra frente. */
function MenuCentral({ frente, href }: { frente: Frente; href: (f: Frente) => string }) {
  return (
    <nav aria-label="Frentes" className="menu-central">
      {FRENTES_DO_MENU.map((it) => {
        const atual = frente === it.id;
        return (
          <Link
            key={it.id}
            href={href(it.id)}
            data-item={it.id}
            aria-current={atual ? "page" : undefined}
            /* o nome completo da casa para o leitor de tela; na tela, o curto (FRENTES) */
            aria-label={it.id === "inicio" ? "A Minha Casa" : undefined}
            className="menu-central-item"
          >
            <IconeFrente item={it} tamanho={22} />
            <span>{it.nome}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function useLargo() {
  const [largo, setLargo] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(min-width: 48rem)");
    const ver = () => setLargo(m.matches);
    ver();
    m.addEventListener("change", ver);
    return () => m.removeEventListener("change", ver);
  }, []);
  return largo;
}

/** O ícone de cada frente no menu do topo e na barra de baixo (a casa é o símbolo da logo). `iconeForum` troca o do
    Fórum (folha de opções em /direcao/logo-topo). */
export function IconeFrente({ item, tamanho, iconeForum }: { item: ItemFrente; tamanho: 16 | 18 | 20 | 22; ativo?: boolean; iconeForum?: LucideIcon }) {
  /* Ícone na cor do nome (branco na noite, tinta no dia), também no ativo; roxo só no hover (T-024, pedido 70). */
  /* sem o roxo no hover (Figma, §J54): o ícone fica na cor do nome */
  const cor = "block transition-colors";
  /* Minha Casa com o símbolo da casa (o arco), no lugar da casinha comum do lucide (Figma, §J60): T-025 (#24, pedido
     157), como o Charlie e o Fórum mostram os seus símbolos; no menu do topo ele fica no roxo da casa (ui-casa.css). O arco
     tem respiro transparente em volta: 2 px a mais dão o mesmo desenho visível dos outros ícones. */
  if (item.id === "inicio") return <SimboloCasa tamanho={tamanho + 2} className={cor} />;
  if (item.id === "charlie") return (
    <span
      className="icone-vivo inline-block shrink-0"
      data-anim="subir"
      aria-hidden
      style={{
        width: tamanho,
        height: tamanho,
        backgroundColor: "var(--cor-charlie)",
        WebkitMaskImage: 'url("/id/medalhao/charlie-preto.png")',
        maskImage: 'url("/id/medalhao/charlie-preto.png")',
        WebkitMaskSize: "contain",
        maskSize: "contain",
        WebkitMaskPosition: "center",
        maskPosition: "center",
        WebkitMaskRepeat: "no-repeat",
        maskRepeat: "no-repeat",
      }}
    />
  );
  if (item.id === "forum" && !iconeForum) return <SimboloForum tamanho={tamanho} className={cor} />;
  const icone = item.id === "forum" && iconeForum ? iconeForum : item.icone;
  return <IconeVivo icone={icone} tamanho={tamanho} anim={item.anim} className={cor} />;
}

/** O menu do topo (Início, Charlie, Fórum), com o ícone antes do nome (T-024, pedido 64). */
export function MenuFrentes({
  frente,
  href,
  className,
  iconeForum,
  children,
}: {
  frente: Frente;
  href: (f: Frente) => string;
  className?: string;
  iconeForum?: LucideIcon;
  /** o que entra no fim da pill, depois das frentes (a lupa da busca, §J51) */
  children?: React.ReactNode;
}) {
  return (
    <nav aria-label="Frentes" className={cn("items-center gap-1", className)}>
      {FRENTES_DO_MENU.map((it) => (
        <Link
          key={it.id}
          href={href(it.id)}
          data-item={it.id}
          aria-current={frente === it.id ? "page" : undefined}
          className={cn(
            "group/frente inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[14px] text-foreground transition-colors",
            frente === it.id ? "bg-item-ativo font-medium" : "hover:bg-item-hover",
          )}
        >
          {/* Ícone e nome em texto (Figma, §J52): os ícones dela (casa, Charlie, Fórum) na cor do texto, sem os
              logotipos coloridos do §J49, que ela achou feios; "Aulas" fica igual às outras. */}
          <IconeFrente item={it} tamanho={18} ativo={frente === it.id} iconeForum={iconeForum} />
          {it.nome}
          {it.emBreve && (
            <span className="inline-flex h-5 items-center rounded-full bg-controle-sec px-2 text-[11px] font-medium text-muted-foreground">
              Em breve
            </span>
          )}
        </Link>
      ))}
      {children}
    </nav>
  );
}

/* Troca da cor do Charlie (teste), persistida no navegador (useGuardado, com try/catch):
   a paleta e a intensidade do fundo vivo. Nenhuma paleta está aprovada. */
export function TrocaAcento({ className }: { className?: string }) {
  const { paleta, setPaleta, fundo, setFundo } = useAcento();
  return (
    <div className={cn("flex w-full max-w-72 flex-col gap-3", className)}>
      <div className="flex flex-col gap-1.5">
        <span className="t-rotulo">Paleta (teste)</span>
        <div role="radiogroup" aria-label="Paleta (teste)" className="flex flex-col gap-0.5">
          {PALETAS.map((p) => (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={paleta === p.id}
              onClick={() => setPaleta(p.id)}
              className={cn(
                "inline-flex h-9 items-center gap-2.5 rounded-controle px-2 text-left text-[13.5px] transition-colors",
                paleta === p.id ? "bg-item-ativo font-medium text-foreground" : "text-ink-body hover:bg-item-hover hover:text-foreground",
              )}
            >
              <span className="inline-flex h-5 shrink-0 items-center gap-0.5 rounded-full px-1 ring-1 ring-black/10" style={{ background: p.amostra[0] }} aria-hidden>
                <span className="size-3 rounded-full" style={{ background: p.amostra[1] }} />
                <span className="size-3 rounded-full" style={{ background: p.amostra[2] }} />
              </span>
              <span className="min-w-0 flex-1 truncate">{p.nome}</span>
              {p.referencia && <span className="t-rotulo">atual</span>}
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="t-rotulo">Noise e gradientes</span>
        <div role="radiogroup" aria-label="Noise e gradientes" className="grid h-8 grid-cols-3 items-center rounded-full bg-controle-sec p-0.5">
          {INTENSIDADES.map((id) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={fundo === id}
              onClick={() => setFundo(id)}
              className={cn(
                "inline-flex h-7 items-center justify-center rounded-full px-2.5 text-[12.5px] transition-[background-color,color,box-shadow]",
                fundo === id ? "bg-card text-foreground shadow-suave" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {NOME_INTENSIDADE[id]}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

const TEMAS_FORUM = ["claro", "escuro"] as const;
const MOVIMENTOS = ["normal", "reduzido"] as const;

/* Os salvos (Figma, §J68): um botão redondo como o sino, com a dica "Salvos"; leva à tela única dos Salvos (pedido 132). */
function BotaoSalvos({ href }: { href: string }) {
  return (
    <TooltipProvider delayDuration={300}>
      <Tooltip>
        <TooltipTrigger asChild>
          <Link
            href={href}
            aria-label="Salvos"
            className="alvo inline-flex size-10 items-center justify-center rounded-full text-ink-body transition-colors hover:bg-item-hover hover:text-foreground"
          >
            <IconeVivo icone={Bookmark} tamanho={20} anim="subir" />
          </Link>
        </TooltipTrigger>
        <TooltipContent side="bottom" sideOffset={6}>
          Salvos
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

/* A seta de voltar do celular e do tablet (T-040, B1-a): 44 px, no canto esquerdo do topo, antes da busca. */
function BotaoVoltar({ aoVoltar }: { aoVoltar: () => void }) {
  return (
    <button
      type="button"
      onClick={aoVoltar}
      aria-label="Voltar"
      className="alvo pressionar -mr-4 -ml-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-foreground transition-colors hover:bg-item-hover lg:hidden"
      data-voltar
    >
      <ChevronLeft size={26} strokeWidth={2} aria-hidden />
    </button>
  );
}

/* Botão do modo escuro do Fórum: só ícone (lua no claro, sol no escuro), com o nome no aria-label e no title. */
function BotaoEscuro({ escuro, aoTrocar, className }: { escuro: boolean; aoTrocar: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={aoTrocar}
      aria-pressed={escuro}
      aria-label="Modo escuro"
      title="Modo escuro"
      className={cn("alvo inline-flex size-10 items-center justify-center rounded-full text-ink-body transition-colors hover:bg-item-hover hover:text-foreground", className)}
    >
      <IconeVivo icone={escuro ? Sun : Moon} tamanho={18} anim="girar" />
    </button>
  );
}

/* O seletor no topo do Charlie: um botão discreto que abre a troca em vidro. Provisório (T-005). */
/** O seletor de cor do topo do Charlie, fora da interface desde o pedido 71 (T-024); fica para voltar, se preciso. */
export function SeletorCor() {
  const { paleta } = useAcento();
  const atual = PALETAS.find((p) => p.id === paleta) ?? PALETAS[0]!;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`Cor do Charlie (teste): ${atual.nome}`}
          className="alvo inline-flex h-9 items-center gap-2 rounded-full px-2.5 text-[13px] text-ink-body transition-colors hover:bg-item-hover hover:text-foreground data-[state=open]:bg-item-ativo data-[state=open]:text-foreground"
        >
          <IconeVivo icone={Palette} tamanho={18} anim="girar" />
          <span className="hidden whitespace-nowrap xl:inline">Cor · {atual.nome}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} className="vidro-casa w-64 rounded-painel-lg p-3 shadow-none ring-0">
        <TrocaAcento />
      </PopoverContent>
    </Popover>
  );
}
