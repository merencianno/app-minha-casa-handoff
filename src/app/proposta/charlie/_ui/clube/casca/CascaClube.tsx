"use client";

import { useEffect, useRef, useState } from "react";
import { Maximize2, Menu, Minimize2, Plus, Users, Video } from "lucide-react";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { pode, type Clube, type Gravacao, type Material, type Sala } from "../../../_dados/clube";
import { btn } from "../../ui";
import { useClube } from "../Clube";
import { DialogoCampos } from "../pecas";
import { PainelClubes, DialogoCriarClube } from "../PainelClubes";
import { MaterialAberto } from "../MaterialAberto";
import { GravacaoAberta } from "../chamada/GravacaoAberta";
import { useAcoesDoClube, useMembro } from "../acoes";
import { ColunaMembros } from "./Membros";
import { AvisosDoClube, Canal } from "./Canal";
import { SalaDeLeitura } from "./SalaDeLeitura";
import { Bloco } from "./Bloco";
import { BlocoCronograma, BlocoSalas, BlocoVoce } from "./Blocos";
import { AlternadorVista, DialogosDoClube, MenuDoClube, SelosDoClube, SeletorDeClube, type Dialogo } from "./CabecaDoClube";

/* A casca do Clube (pedidos 121, 122 e 126), em bento: blocos encaixados sobre o fundo vivo da casca (o mesmo gradiente
   com as manchas do resto do app), com 12 px de respiro entre eles (16 no computador, §136 item 2: mais respiro, a mesma estrutura). No alto, a cabeça do clube (vidro, como a barra do
   Charlie): o nome do clube é o seletor de clube (saiu a faixa de ícones dos clubes, a lista de servidores do Discord).
   No computador: à esquerda, o cronograma (quando não cabe à direita), as salas e você; no centro, a sala e os
   comentários (ou o material, a gravação, a Sala de leitura); à direita, o cronograma e os membros. Tudo cabe na
   altura da tela e cada bloco rola sozinho. No celular: a cabeça, o centro rolando, as salas numa gaveta e os membros
   numa folha que sobe. */

type Vista = "canais" | "mesas";

/** Largura do elemento (para decidir se a coluna dos membros cabe ao lado). */
function useLargura<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [largura, setLargura] = useState(0);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setLargura(e.contentRect.width));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, largura] as const;
}

function useComputador() {
  const [sim, setSim] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 64rem)");
    const ver = () => setSim(mq.matches);
    ver();
    mq.addEventListener("change", ver);
    return () => mq.removeEventListener("change", ver);
  }, []);
  return sim;
}

/** O bloco de papel do centro, para o que não é a sala (o início, o material, a gravação, o clube sem salas). */
function BlocoCentro({ children, rola = false, data }: { children: React.ReactNode; rola?: boolean; data?: string }) {
  return (
    <div className={cn("bloco-clube superficie-casa flex min-h-0 flex-1 flex-col overflow-hidden rounded-painel-lg", rola && "overflow-y-auto")} data-bloco={data}>
      {children}
    </div>
  );
}

export function CascaClube({
  clube: c,
  salaId,
  achado,
  gravacao,
  aoVivo,
  vista,
}: {
  clube: Clube | null;
  salaId: string | null;
  achado: { sala: Sala; material: Material } | null;
  gravacao: { sala: Sala; g: Gravacao } | null;
  aoVivo: boolean;
  vista: Vista;
}) {
  const [ref, largura] = useLargura<HTMLDivElement>();
  const computador = useComputador();
  const [gaveta, setGaveta] = useState(false);
  const [folha, setFolha] = useState(false);
  const [criando, setCriando] = useState(false);
  const [dialogo, setDialogo] = useState<Dialogo>(null);
  const [membrosAbertos, setMembrosAbertos] = useState(true);
  const [telaCheia, setTelaCheia] = useState(false);
  const { painel } = useClube();
  const membro = !!c && painel.clubes.some((x) => x.id === c.id);
  /* a coluna dos membros cabe ao lado a partir de ~1080 px de casca (no computador) */
  const cabeMembros = computador && largura >= 1080;

  /* A sala aberta: a da URL ou, sem ela, a do cronograma de agora, ou a primeira. */
  const sala: Sala | null = c ? (c.salas.find((s) => s.id === salaId) ?? c.salas.find((s) => c.cronograma?.some((e) => e.salaId === s.id)) ?? c.salas[0] ?? null) : null;
  const tela: "inicio" | "gravacao" | "material" | "mesas" | "canal" = !c ? "inicio" : gravacao ? "gravacao" : achado ? "material" : vista === "mesas" ? "mesas" : "canal";
  const salaAtiva = achado?.sala.id ?? gravacao?.sala.id ?? sala?.id ?? null;
  const vistaAtiva = tela === "mesas" ? "mesas" : "canais";
  /* os membros ficam ao lado na sala e na Sala de leitura; na leitura e na gravação, o centro precisa da largura */
  const comMembros = !!c && (tela === "canal" || tela === "mesas");
  const mostrarMembros = comMembros && cabeMembros && membrosAbertos && !telaCheia;
  const alternarMembros = () => (cabeMembros && !telaCheia ? setMembrosAbertos((x) => !x) : setFolha(true));
  const abrirDaGaveta = (d: Dialogo) => {
    setGaveta(false);
    setDialogo(d);
  };
  const ondeEsta = tela === "inicio" ? "Seus clubes" : tela === "mesas" ? "Sala de leitura" : (achado?.sala.nome ?? gravacao?.sala.nome ?? sala?.nome ?? "Salas");

  /* fechar a gaveta e a folha ao trocar de lugar */
  useEffect(() => {
    setGaveta(false);
    setFolha(false);
  }, [c?.id, salaId, achado?.material.id, gravacao?.g.id, vista]);

  useEffect(() => {
    if (!telaCheia) return;
    const anterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const sairComEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !document.querySelector('[data-slot="sheet-content"], [data-slot="dialog-content"]')) {
        setTelaCheia(false);
      }
    };
    window.addEventListener("keydown", sairComEsc);
    return () => {
      document.body.style.overflow = anterior;
      window.removeEventListener("keydown", sairComEsc);
    };
  }, [telaCheia]);

  const centro =
    tela === "inicio" ? (
      <BlocoCentro rola data="inicio">
        <PainelClubes />
      </BlocoCentro>
    ) : tela === "gravacao" && gravacao && c ? (
      <BlocoCentro data="gravacao">
        <GravacaoAberta key={gravacao.g.id} clube={c} sala={gravacao.sala} gravacao={gravacao.g} />
      </BlocoCentro>
    ) : tela === "material" && achado && c ? (
      <BlocoCentro data="material">
        <MaterialAberto key={achado.material.id} clube={c} sala={achado.sala} material={achado.material} aoVivo={aoVivo} />
      </BlocoCentro>
    ) : tela === "mesas" && c ? (
      <SalaDeLeitura clube={c} />
    ) : c && sala ? (
      <Canal key={sala.id} clube={c} sala={sala} aoMembros={alternarMembros} membrosAbertos={mostrarMembros} emTelaCheia={telaCheia} />
    ) : c ? (
      <BlocoCentro data="sem-salas">
        <SemSalas clube={c} />
      </BlocoCentro>
    ) : null;

  return (
    <div
      ref={ref}
      className={cn(
        "clube-casca relative flex flex-col gap-3 lg:gap-4",
        /* celular: a casca ocupa a altura entre as pílulas do Charlie e a barra de baixo; computador: do alto da barra
           do Charlie (72 px) até 8 px do pé, como ela */
        "h-[calc(100dvh-var(--topo-h)-var(--e-6)-3.75rem-6rem)] -mb-8 px-3 lg:mx-0 lg:mt-[calc(var(--e-2)-var(--e-6))] lg:-mb-14 lg:h-[calc(100dvh-var(--topo-h)-2*var(--e-2))] lg:pr-3 lg:pl-2",
      )}
      data-clube-casca={tela}
      data-clube-tela-cheia={telaCheia ? "true" : undefined}
    >
      {/* a cabeça do clube */}
      <header className="bloco-clube vidro-casa vidro-leve flex min-h-14 shrink-0 items-center gap-1 rounded-painel-lg px-2 py-1.5 lg:min-h-16 lg:gap-3 lg:px-3" data-bloco="cabeca" data-barra-celular>
        {c && (
          <button type="button" onClick={() => setGaveta(true)} aria-label="Salas e cronograma" className={cn(btn.icone, "size-11 lg:hidden")} data-abrir-gaveta>
            <Menu size={20} aria-hidden />
          </button>
        )}
        <SeletorDeClube ativo={c} aoCriar={() => setCriando(true)} sub={ondeEsta} className="min-w-0 flex-1 lg:hidden" />
        <SeletorDeClube ativo={c} aoCriar={() => setCriando(true)} className="hidden max-w-[28rem] min-w-0 lg:flex" />
        {c && <SelosDoClube clube={c} className="hidden flex-nowrap xl:flex" />}
        <span className="hidden flex-1 lg:block" />
        {c && tela === "canal" && sala && <ChamadaDoCelular clube={c} salaId={sala.id} />}
        {comMembros && (
          <button type="button" onClick={() => setFolha(true)} aria-label="Membros" className={cn(btn.icone, "size-11 lg:hidden")} data-abrir-membros>
            <Users size={19} aria-hidden />
          </button>
        )}
        {c && <AlternadorVista clube={c} vista={vistaAtiva} salaAtiva={salaAtiva} className="hidden lg:grid" />}
        {c && (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={() => setTelaCheia((aberta) => !aberta)}
                aria-label={telaCheia ? "Sair da tela cheia" : "Expandir clube em tela cheia"}
                aria-pressed={telaCheia}
                className={cn(btn.icone, "size-11 shrink-0")}
                data-expandir-clube
              >
                {telaCheia ? <Minimize2 size={18} aria-hidden /> : <Maximize2 size={18} aria-hidden />}
              </button>
            </TooltipTrigger>
            <TooltipContent>{telaCheia ? "Sair da tela cheia · Esc" : "Tela cheia"}</TooltipContent>
          </Tooltip>
        )}
        {c && <MenuDoClube clube={c} abrir={setDialogo} className="hidden lg:inline-flex" />}
      </header>

      <div className="flex min-h-0 flex-1 gap-3 lg:gap-4">
        {/* à esquerda: o cronograma (quando a direita não aparece), as salas e você */}
        {c && (
          <div className="hidden w-[16.5rem] shrink-0 flex-col gap-3 lg:flex lg:gap-4" aria-label={`Salas de ${c.nome}`} role="navigation">
            {!mostrarMembros && <BlocoCronograma clube={c} abrir={setDialogo} className="shrink-0" />}
            <BlocoSalas clube={c} salaAtiva={salaAtiva} vista={vistaAtiva} abrir={setDialogo} className="min-h-0 flex-1" />
            {membro && <BlocoVoce clube={c} />}
          </div>
        )}

        <main className="flex min-h-0 min-w-0 flex-1 flex-col" aria-label={c ? c.nome : "Início do clube"}>
          {centro}
        </main>

        {/* à direita: o cronograma e os membros */}
        {c && mostrarMembros && (
          <div className="hidden w-[17rem] shrink-0 flex-col gap-3 lg:flex lg:gap-4">
            <BlocoCronograma clube={c} abrir={setDialogo} className="shrink-0" />
            <Bloco titulo="Membros" icone={Users} tom="verde" extra={c.membros.length} className="min-h-0 flex-1" data="membros">
              <div className="@container/membros min-h-0 flex-1 overflow-y-auto" aria-label="Membros">
                <ColunaMembros clube={c} semTitulo />
              </div>
            </Bloco>
          </div>
        )}
      </div>

      {telaCheia && c && (
        <footer className="flex min-h-14 shrink-0 items-center justify-between gap-3 rounded-painel-lg border border-linha-sutil bg-card px-4" data-controles-clube>
          <span className="min-w-0 truncate text-[13px] font-medium text-foreground">{ondeEsta}</span>
          <div className="flex shrink-0 items-center gap-2">
            <button type="button" onClick={() => setFolha(true)} className={cn(btn.fantasma, "min-h-11 px-3")}>
              <Users size={17} aria-hidden /> Membros · {c.membros.length}
            </button>
            <button type="button" onClick={() => setTelaCheia(false)} className={cn(btn.fantasma, "min-h-11 px-3")}>
              <Minimize2 size={17} aria-hidden /> <span className="hidden sm:inline">Sair da tela cheia</span>
            </button>
          </div>
        </footer>
      )}

      {/* celular: a gaveta das salas, do cronograma e das ações do clube */}
      {c && (
        <Sheet open={gaveta} onOpenChange={setGaveta}>
          <SheetContent
            side="left"
            onOpenAutoFocus={(e) => {
              /* o foco entra na sala aberta */
              e.preventDefault();
              const raiz = e.currentTarget as HTMLElement | null;
              (raiz?.querySelector<HTMLElement>("[data-coluna-salas] [aria-current=page]") ?? raiz?.querySelector<HTMLElement>("[data-coluna-salas] [data-canal-sala]"))?.focus();
            }}
            className="clube-gaveta vidro-casa vidro-leve w-[min(22rem,88vw)] max-w-none gap-0 border-0 p-0 sm:max-w-none"
            data-gaveta
          >
            <SheetHeader className="sr-only">
              <SheetTitle>Salas de {c.nome}</SheetTitle>
              <SheetDescription>Troque de sala, veja o cronograma e as ações do clube.</SheetDescription>
            </SheetHeader>
            <div className="flex h-full min-h-0 flex-col gap-3 overflow-y-auto p-3 pt-3.5">
              <div className="flex min-h-12 items-center gap-1 pr-11 pl-2">
                <SelosDoClube clube={c} className="min-w-0 flex-1" />
                <MenuDoClube clube={c} abrir={abrirDaGaveta} />
              </div>
              <AlternadorVista clube={c} vista={vistaAtiva} salaAtiva={salaAtiva} aoNavegar={() => setGaveta(false)} className="shrink-0" />
              <BlocoCronograma clube={c} abrir={abrirDaGaveta} aoNavegar={() => setGaveta(false)} className="shrink-0" />
              <BlocoSalas clube={c} salaAtiva={salaAtiva} vista={vistaAtiva} abrir={abrirDaGaveta} aoNavegar={() => setGaveta(false)} className="shrink-0" />
              {membro && <BlocoVoce clube={c} />}
            </div>
          </SheetContent>
        </Sheet>
      )}

      {/* membros: a folha que sobe (celular) ou que entra pela direita (casca estreita) */}
      {c && (
        <Sheet open={folha} onOpenChange={setFolha}>
          <SheetContent side={computador ? "right" : "bottom"} className={cn("vidro-casa-espesso gap-0 border-0 p-0", computador ? "w-80 max-w-none" : "max-h-[82dvh] rounded-t-painel-lg")} data-folha-membros>
            <SheetHeader className="sr-only">
              <SheetTitle>Membros de {c.nome}</SheetTitle>
              <SheetDescription>Quem está no clube e o que está fazendo agora.</SheetDescription>
            </SheetHeader>
            {!computador && <span className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-muted-foreground/30" aria-hidden />}
            <div className="@container/membros min-h-0 flex-1 overflow-y-auto">
              <ColunaMembros clube={c} />
            </div>
          </SheetContent>
        </Sheet>
      )}

      {c && <DialogosDoClube clube={c} dialogo={dialogo} fechar={() => setDialogo(null)} />}
      <DialogoCriarClube aberto={criando} aoFechar={() => setCriando(false)} />
    </div>
  );
}

/** No celular, a chamada da sala fica num botão da barra. */
function ChamadaDoCelular({ clube: c, salaId }: { clube: Clube; salaId: string }) {
  const { ir } = useClube();
  const membro = useMembro(c);
  if (c.estado === "arquivado" || (!membro && c.visibilidade !== "publico")) return null;
  const aqui = c.chamada?.salaId === salaId ? c.chamada.pessoas.length : 0;
  if (!aqui && c.chamada) return null;
  return (
    <button
      type="button"
      onClick={() => ir({ clube: c.id, sala: salaId, chamada: true })}
      aria-label={aqui ? `Entrar na chamada (${aqui})` : "Chamada"}
      className={cn(btn.icone, "size-11 lg:hidden", aqui && "text-[#c2402f] dark:text-[#ff8a7a]")}
      data-chamada-celular
    >
      <span className="relative">
        <Video size={19} aria-hidden />
        {aqui > 0 && <span className="pulso-gravando absolute -top-1 -right-1.5 size-2 rounded-full bg-[#d4402f]" aria-hidden />}
      </span>
    </button>
  );
}

/** Clube sem nenhuma sala (o recém-criado). */
function SemSalas({ clube: c }: { clube: Clube }) {
  const membro = useMembro(c);
  const acoes = useAcoesDoClube(c);
  const [nova, setNova] = useState(false);
  const pode_ = membro && c.estado !== "arquivado" && pode(c, "criarSala");
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <AvisosDoClube clube={c} className="mx-3 mt-3" />
      <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-12 text-center">
        <h1 className="t-titulo text-balance">{c.nome}</h1>
        {c.descricao && <p className="t-corpo max-w-prose text-pretty">{c.descricao}</p>}
        <p className="t-legenda text-[14px]">Ainda não há salas neste clube.</p>
        {pode_ && (
          <button type="button" onClick={() => setNova(true)} className={btn.primario}>
            <Plus size={15} aria-hidden /> Nova sala
          </button>
        )}
      </div>
      <DialogoCampos
        aberto={nova}
        titulo="Nova sala"
        campos={[{ id: "nome", rotulo: "Nome", placeholder: "Ex.: Capítulo 3" /* proposta de texto */ }]}
        aoFechar={() => setNova(false)}
        aoEnviar={(v) => {
          setNova(false);
          acoes.criarSala(v.nome);
        }}
      />
    </div>
  );
}
