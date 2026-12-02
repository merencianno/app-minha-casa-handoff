"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Bookmark, FileText, Settings } from "lucide-react";
import {
  CascaApp,
  CATEGORIAS_INICIO,
  GavetaDaFrente,
  ITENS_CHARLIE,
  SimboloCharlie,
  SubnavAbas,
  SubnavRail,
  type Frente,
} from "@/components/casa";
import { ForumEstado } from "../forum/_ui/estado";
import { autor } from "../forum/_ui/formato";
import { EU_ID } from "../forum/_dados/forum";
import { GavetaForum, SubnavForum } from "../forum/_ui/SubnavForum";
import { Compositor } from "../forum/_ui/Compositor";
import { PainelMensagens } from "../forum/_ui/PainelMensagens";
import { voltarOuIr } from "../forum/_ui/voltar";
import { MiniPlayer } from "../_player/MiniPlayer";
import { FaixaApp } from "./FaixaApp";
import { TransicaoDeFrente } from "./TransicaoDeFrente";
import { lerCaminho, PONTES, ROTAS_ATOMOS, ROTAS_PROPOSTA } from "./rotas";

/* A casca única da proposta: mora no layout de /proposta, então trocar de frente (Início · Charlie ·
   Fórum · Perfil) só troca a prop `frente` no mesmo nó e o tema faz crossfade (ui-casa.css).
   A frente sai do caminho; a subnavegação de cada frente sai do mapa abaixo. */

/** Charlie: o editor (/proposta/charlie/editor) e o leitor "PDF fiel" (/proposta/charlie/pdf) ocupam a tela com a
    barra deles. O clube (/proposta/charlie/clube) usa a largura livre: a casca no formato Discord (pedido 122) cuida das
    margens e ocupa a altura da tela. */
const railDoCharlie = (resto: string[]) => resto[0] !== "editor" && resto[0] !== "pdf";

/** Subnavegação por frente. `resto` = segmentos depois de /proposta/<frente>/. */
function subnavDa(frente: Frente, resto: string[], atomos = false) {
  switch (frente) {
    case "charlie": {
      // /proposta/charlie = biblioteca; /proposta/charlie/<id> = item do rail.
      // O editor tem o rail de ferramentas próprio (sem o rail do Charlie); o estudo publicado
      // (ponte do Fórum) acende a Biblioteca; o caderno de vídeo acende Vídeos.
      if (!railDoCharlie(resto)) return null;
      const ativo = !resto[0] || resto[0] === "estudo" ? "biblioteca" : resto[0];
      const href = (id: string) => (id === "biblioteca" ? ROTAS_PROPOSTA.charlie : `${ROTAS_PROPOSTA.charlie}/${id}`);
      return (
        <SubnavRail
          assinatura="Charlie"
          inicial="C"
          marca={<SimboloCharlie tamanho={28} />}
          itens={ITENS_CHARLIE.map((it) => ({ ...it, href: href(it.id) }))}
          rodape={[{ id: "configuracoes", nome: "Configurações", icone: Settings, anim: "girar", href: href("configuracoes") }]}
          ativo={ativo}
          rotulo="Seções do Charlie"
          cabecaSoAcao
        />
      );
    }
    case "inicio": {
      // /proposta/inicio = Todos; /proposta/inicio/<categoria>. Fora da vitrine, as categorias moram
      // dentro do destaque da própria tela (a troca não recarrega); a aula não tem subnavegação.
      if (!atomos) return null;
      const ativo = CATEGORIAS_INICIO.some((c) => c.id === resto[0]) ? resto[0]! : "todos";
      return (
        <SubnavAbas
          itens={CATEGORIAS_INICIO.map((c) => ({ ...c, href: c.id === "todos" ? ROTAS_PROPOSTA.inicio : `${ROTAS_PROPOSTA.inicio}/${c.id}` }))}
          ativo={ativo}
          rotulo="Categorias"
          atalho={{ nome: "Salvos", icone: Bookmark, href: PONTES.salvos }}
        />
      );
    }
    case "perfil":
      // As pílulas Perfil · Salvos · Configurações saíram (T-024, pedido 73): a navegação é pelo menu da bolinha
      // do topo e pela barra do Fórum. As rotas continuam.
      return null;
    case "forum":
      return <SubnavForum resto={resto} />;
    case "explorar":
    case "salvos":
      return null;
  }
}

export function CascaProposta({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "/proposta";
  const { frente, atomos, resto } = lerCaminho(pathname);
  /** Início (Todos e cada categoria): o destaque em tela cheia passa por baixo do topo. */
  const inicioComDestaque = frente === "inicio" && !atomos && resto[0] !== "aula";
  /** Explorar: a prévia do topo também é um destaque de ponta a ponta, por baixo do topo (T-024, pedido 82). Só nas
      versões antigas (a estante com `?versao=2`, a de antes com `?versao=1`): o feed do Figma (§J81 a §J83, a tela
      do Explorar desde a junção do §136) não tem hero e começa abaixo do topo. O parâmetro só existe no cliente
      (export estático): lido a cada troca de caminho. */
  const [versaoAntiga, setVersaoAntiga] = useState(false);
  useEffect(() => {
    const v = new URLSearchParams(window.location.search).get("versao");
    setVersaoAntiga(v === "1" || v === "2");
  }, [pathname]);
  const explorarComDestaque = frente === "explorar" && !atomos && versaoAntiga;
  /** O editor do Charlie abre em tela cheia, sem a casca (T-025, tarefa 4 da call de 14/10: "o editor ocupou a tela
      inteira… não tem nada de menu, nada de logo… É só para o cara realmente ver uma folha em branco"). A saída é o
      "Biblioteca" do alto do editor, ou o Esc. */
  const folhaEmBranco = frente === "charlie" && !atomos && resto[0] === "editor";
  /** T-040 (B1-a): a seta "‹" do celular/tablet em toda tela que não é raiz de frente. Raízes: Início, Charlie, Fórum e
      Perfil (as do menu e a do avatar). Explorar e Salvos abrem a partir do Início, então voltam para lá. O destino
      quando não há história do app é a raiz da frente; com história, é a tela anterior (como o post do Fórum). */
  const router = useRouter();
  const raizDeVolta = atomos ? null : frente === "explorar" || frente === "salvos" ? ROTAS_PROPOSTA.inicio : resto.length ? ROTAS_PROPOSTA[frente] : null;
  const voltar = raizDeVolta ? () => voltarOuIr(router, raizDeVolta) : null;
  /** Decisão da direção (2026-10-26): o hambúrguer no canto de cima à esquerda, só na raiz do Charlie e do Fórum (no
      celular); dentro de um conteúdo o canto é do voltar. Na Casa não há. */
  const gaveta = atomos || voltar ? null : frente === "charlie" ? <GavetaCharlie /> : frente === "forum" ? <GavetaForum /> : null;

  return (
    <ForumEstado>
      <CascaApp
        frente={frente}
        subnav={subnavDa(frente, atomos ? [] : resto, atomos)}
        comRail={(frente === "charlie" && railDoCharlie(atomos ? [] : resto)) || frente === "forum"}
        largura={(frente === "charlie" && !atomos && (resto[0] === "editor" || resto[0] === "clube")) || inicioComDestaque || explorarComDestaque ? "livre" : "conteudo"}
        sobreHero={inicioComDestaque || explorarComDestaque}
        notificacoes={4}
        conta={{ nome: autor(EU_ID).nome, arroba: autor(EU_ID).arroba }}
        rotas={atomos ? ROTAS_ATOMOS : ROTAS_PROPOSTA}
        semCasca={folhaEmBranco}
        faixa={<FaixaApp />}
        voltar={voltar}
        gaveta={gaveta}
      >
        {children}
        {frente === "forum" && !atomos && <PainelMensagens escondido={resto[0] === "mensagens"} />}
        <Compositor />
        {/* T-025 (#24, tarefa 15): o mini player do player global, em toda a proposta, fora da tela do item */}
        <MiniPlayer />
        {/* T-025 (#24, tarefa 3): a transição de ida e volta entre os apps (a cor, a logo que se monta, a abertura) */}
        <TransicaoDeFrente frente={frente} atomos={atomos} />
      </CascaApp>
    </ForumEstado>
  );
}

/** A gaveta do hambúrguer do Charlie: as seções do rail, o leitor de PDF e as Configurações, com os nomes curtos da
    lista da direção (Biblioteca, Vídeos, …: na gaveta estreita o nome inteiro do rail cortava). */
/* §395: a gaveta com os nomes do rail ("Biblioteca de pensamentos", "Biblioteca de vídeos"); só o Clube fica curto */
const CURTO: Record<string, string> = { clube: "Clube" };
function GavetaCharlie() {
  const href = (id: string) => (id === "biblioteca" ? ROTAS_PROPOSTA.charlie : `${ROTAS_PROPOSTA.charlie}/${id}`);
  const itens = [
    ...ITENS_CHARLIE.filter((it) => it.id !== "clube").map((it) => ({ id: it.id, nome: CURTO[it.id] ?? it.nome, icone: it.icone, anim: it.anim, href: href(it.id) })),
    { id: "pdf", nome: "PDF", icone: FileText, href: `${ROTAS_PROPOSTA.charlie}/pdf?exemplo=texto` },
    ...ITENS_CHARLIE.filter((it) => it.id === "clube").map((it) => ({ id: it.id, nome: CURTO[it.id] ?? it.nome, icone: it.icone, anim: it.anim, href: href(it.id) })),
    { id: "configuracoes", nome: "Configurações", icone: Settings, anim: "girar" as const, href: href("configuracoes") },
  ];
  return <GavetaDaFrente titulo="Charlie" nome="Charlie" itens={itens} ativo="biblioteca" />;
}
