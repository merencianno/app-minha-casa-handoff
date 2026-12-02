"use client";

import {
  AudioLines,
  Bookmark,
  Clapperboard,
  Library,
  Mic,
  Settings,
  UsersRound,
} from "lucide-react";
import { CascaApp, type Frente } from "./CascaApp";
import { SubnavAbas, SubnavRail, type ItemSubnav } from "./Subnav";

/* Um wrapper por frente: a <CascaApp> com a subnavegação daquela frente já montada.
   Os itens seguem os prints atuais; rotas ainda "#" até as telas nascerem. */

type Comum = {
  children: React.ReactNode;
  ativo?: string;
  rotas?: Partial<Record<Frente, string>>;
  notificacoes?: number;
  largura?: "conteudo" | "livre";
};

export const ITENS_CHARLIE: ItemSubnav[] = [
  /* nomes do app original do Charlie (pedido 83): "Biblioteca de pensamentos" e "Biblioteca de vídeos" */
  { id: "biblioteca", nome: "Biblioteca de pensamentos", icone: Library, anim: "tracar" },
  { id: "videos", nome: "Biblioteca de vídeos", icone: Clapperboard, anim: "tracar" },
  { id: "gravador", nome: "Gravador", icone: Mic, anim: "pulsar" },
  { id: "transcritor", nome: "Transcritor", icone: AudioLines, anim: "tracar" },
  /* "Mapa mental" saiu daqui (T-025, tarefa 7 da call de 14/10: "O mapa mental sai daqui"): é função do editor de
     texto, como no original. A tela de mapas (/proposta/charlie/mapa) continua no ar, fora do menu, e abre dentro do
     editor pelo "Meus mapas" do painel do mapa. */
  { id: "clube", nome: "Clube de estudos", icone: UsersRound, anim: "tracar" },
];
const RODAPE_CHARLIE: ItemSubnav[] = [{ id: "configuracoes", nome: "Configurações", icone: Settings, anim: "girar" }];

export function CascaCharlie({ ativo = "biblioteca", ...p }: Comum) {
  return (
    <CascaApp
      frente="charlie"
      comRail
      subnav={<SubnavRail assinatura="Charlie" inicial="C" itens={ITENS_CHARLIE} rodape={RODAPE_CHARLIE} ativo={ativo} rotulo="Seções do Charlie" />}
      {...p}
    />
  );
}

/* Início: categorias do print (Todos, Família, Investimentos, Essenciais) + atalho dos Salvos (pedido 132). */
export const CATEGORIAS_INICIO = [
  { id: "todos", nome: "Todos" },
  { id: "familia", nome: "Família" },
  { id: "investimentos", nome: "Investimentos" },
  { id: "essenciais", nome: "Essenciais" },
];
const SALVOS = { nome: "Salvos", icone: Bookmark };

export function CascaInicio({ ativo = "todos", sobreHero, ...p }: Comum & { sobreHero?: boolean }) {
  return (
    <CascaApp
      frente="inicio"
      sobreHero={sobreHero}
      subnav={<SubnavAbas itens={CATEGORIAS_INICIO} ativo={ativo} rotulo="Categorias" atalho={SALVOS} />}
      {...p}
    />
  );
}

/* Fórum: a subnavegação ainda não existe (em breve): slot. */
export function CascaForum({ subnav, ...p }: Comum & { subnav?: React.ReactNode }) {
  return <CascaApp frente="forum" subnav={subnav} {...p} />;
}

/* Perfil: um só (conta e perfil social do Fórum). MinhaBase entra aqui como seção. */
export const SECOES_PERFIL = [
  { id: "perfil", nome: "Perfil" },
  { id: "salvos", nome: "Salvos" },
  { id: "configuracoes", nome: "Configurações" },
];

export function CascaPerfil({ ativo = "perfil", ...p }: Comum) {
  return <CascaApp frente="perfil" subnav={<SubnavAbas itens={SECOES_PERFIL} ativo={ativo} rotulo="Seções do perfil" />} {...p} />;
}
