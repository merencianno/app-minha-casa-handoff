"use client";

import { Archive, ArchiveRestore, AtSign, CalendarDays, ChevronsUpDown, Compass, Ellipsis, Globe, LayoutGrid, Lock, LogOut, Plus, Rows3 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { SimboloCharlie } from "@/components/casa";
import { LUGARES, lotado, pode, type Clube } from "../../../_dados/clube";
import { btn, itemMenu, vidroDialogo, vidroMenu } from "../../ui";
import { useClube } from "../Clube";
import { DialogoCampos, SeloVisibilidade } from "../pecas";
import { Cronograma } from "../Cronograma";
import { useAcoesDoClube, useMembro } from "../acoes";
import { siglaDoClube } from "./presenca";

/* A cabeça do clube (pedido 126), o bloco do alto: no lugar da faixa de ícones dos clubes (a lista de servidores do
   Discord, que saiu), o nome do clube é o seletor: abre os seus clubes, o que você visita, "Criar clube" e "Explorar
   clubes públicos". Ao lado, o selo, os lugares, o alternador "Salas | Sala de leitura" e as ações do clube (⋯). */

export type Dialogo = "cronograma" | "convidar" | "novaSala" | null;

/** O tom da sigla de cada clube no seletor, na paleta do Charlie (verde, roxo e as cores de apoio das anotações). */
const TONS = [
  { fundo: "color-mix(in srgb, var(--primary) 16%, var(--card))", tinta: "var(--primary)" },
  { fundo: "var(--destaque-suave)", tinta: "var(--destaque)" },
  { fundo: "rgb(61 119 199 / 0.14)", tinta: "#2b5893" },
  { fundo: "rgb(209 128 31 / 0.15)", tinta: "#8a5210" },
  { fundo: "rgb(192 80 127 / 0.13)", tinta: "#8e3159" },
];
const tomDe = (id: string) => TONS[[...id].reduce((n, ch) => n + ch.charCodeAt(0), 0) % TONS.length];

function Sigla({ clube: c, tamanho = 28 }: { clube: Clube; tamanho?: number }) {
  const tom = tomDe(c.id);
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-[9px] font-display text-[0.8rem] leading-none font-medium text-(--tinta) dark:text-foreground"
      style={{ width: tamanho, height: tamanho, background: tom.fundo, ["--tinta" as string]: tom.tinta }}
    >
      {siglaDoClube(c.nome)}
    </span>
  );
}

/** O seletor de clube: o nome do clube (ou "Clube de estudos" no início) com as setas; abre a troca de clube. */
export function SeletorDeClube({ ativo, aoCriar, sub, aoNavegar, className }: { ativo: Clube | null; aoCriar: () => void; sub?: string; aoNavegar?: () => void; className?: string }) {
  const { painel, ir } = useClube();
  const visitando = ativo && !painel.clubes.some((c) => c.id === ativo.id) ? ativo : null;
  const navegar = (d: Parameters<typeof ir>[0]) => {
    ir(d);
    aoNavegar?.();
  };
  const convites = painel.convites.length;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={cn("group flex min-h-11 min-w-0 items-center gap-2.5 rounded-controle py-1 pr-2 pl-1.5 text-left transition-colors hover:bg-item-hover data-[state=open]:bg-item-ativo", className)}
          aria-label={`Trocar de clube. Aberto: ${ativo ? ativo.nome : "Seus clubes"}`}
          data-seletor-clube
        >
          <span className="hidden shrink-0 min-[380px]:inline-flex">
            {ativo ? <Sigla clube={ativo} /> : <span className="inline-flex size-7 items-center justify-center rounded-[9px] bg-controle-sec"><SimboloCharlie tamanho={18} /></span>}
          </span>
          <span className="flex min-w-0 flex-col leading-tight">
            {sub && <span className="truncate text-[11.5px] text-muted-foreground">{ativo ? ativo.nome : "Clube de estudos"}</span>}
            <span className="truncate font-display text-[1.0625rem] text-foreground lg:text-[1.1875rem]">{sub ?? (ativo ? ativo.nome : "Clube de estudos")}</span>
          </span>
          <ChevronsUpDown size={15} className="shrink-0 text-muted-foreground" aria-hidden />
          {!ativo || convites === 0 ? null : (
            <span className="num hidden h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[#d4402f] px-1 text-[11px] font-semibold text-white lg:inline-flex" aria-label={`${convites} convites`}>
              {convites}
            </span>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" sideOffset={6} className={cn(vidroMenu, "w-72")}>
        <DropdownMenuItem className={cn(itemMenu, "h-11")} onSelect={() => navegar({ clube: null })} data-ir-inicio>
          <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-[9px] bg-controle-sec" aria-hidden>
            <SimboloCharlie tamanho={18} />
          </span>
          <span className="flex-1">Seus clubes</span>
          {convites > 0 && <span className="num rounded-full bg-[#d4402f] px-1.5 text-[11px] font-semibold text-white">{convites}</span>}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {painel.clubes.map((c) => (
          <ItemClube key={c.id} clube={c} ativo={ativo?.id === c.id} aoClicar={() => navegar({ clube: c.id })} />
        ))}
        {visitando && <ItemClube clube={visitando} ativo visitando aoClicar={() => navegar({ clube: visitando.id })} />}
        <DropdownMenuSeparator />
        <DropdownMenuItem className={itemMenu} onSelect={aoCriar} data-criar-clube>
          <Plus size={15} aria-hidden /> Criar clube
        </DropdownMenuItem>
        {painel.comunidade.length > 0 && (
          <DropdownMenuItem
            className={itemMenu}
            onSelect={() => {
              navegar({ clube: null });
              requestAnimationFrame(() => document.getElementById("h-comunidade")?.scrollIntoView({ behavior: "smooth", block: "start" }));
            }}
          >
            <Compass size={15} aria-hidden /> Explorar clubes públicos {/* proposta de texto */}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ItemClube({ clube: c, ativo, visitando = false, aoClicar }: { clube: Clube; ativo: boolean; visitando?: boolean; aoClicar: () => void }) {
  const chamada = (c.chamada?.pessoas.length ?? 0) > 0;
  return (
    <DropdownMenuItem className={cn(itemMenu, "h-11", ativo && "bg-item-ativo", c.estado === "arquivado" && "opacity-60")} onSelect={aoClicar} data-item-clube={c.id} aria-current={ativo ? "page" : undefined}>
      <Sigla clube={c} />
      <span className="min-w-0 flex-1 truncate">
        {c.nome}
        {visitando && <span className="text-muted-foreground"> · visitando</span>}
      </span>
      {chamada && <span className="pulso-gravando size-2 shrink-0 rounded-full bg-[#d4402f]" aria-label="chamada agora" />}
    </DropdownMenuItem>
  );
}

/** As ações do clube, do zip (convidar por @, nova sala, cronograma, abrir à comunidade, arquivar e reativar, sair). */
export function MenuDoClube({ clube: c, abrir, className }: { clube: Clube; abrir: (d: Dialogo) => void; className?: string }) {
  const membro = useMembro(c);
  const acoes = useAcoesDoClube(c);
  const arquivado = c.estado === "arquivado";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" aria-label={`Ações de ${c.nome}`} className={cn(btn.icone, "size-11", className)} data-menu-clube>
          <Ellipsis size={19} aria-hidden />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={6} className={cn(vidroMenu, "w-64")}>
        <DropdownMenuLabel className="flex flex-col gap-1.5 px-2.5 py-1.5 text-[12px] font-medium text-muted-foreground">
          <span className="truncate">{c.nome}</span>
          <SelosDoClube clube={c} />
        </DropdownMenuLabel>
        {membro && !arquivado && pode(c, "convidar") && (
          <DropdownMenuItem className={itemMenu} disabled={lotado(c)} onSelect={() => abrir("convidar")}>
            <AtSign size={15} aria-hidden /> Convidar por @
          </DropdownMenuItem>
        )}
        {membro && !arquivado && pode(c, "criarSala") && (
          <DropdownMenuItem className={itemMenu} onSelect={() => abrir("novaSala")}>
            <Plus size={15} aria-hidden /> Nova sala
          </DropdownMenuItem>
        )}
        <DropdownMenuItem className={itemMenu} onSelect={() => abrir("cronograma")}>
          <CalendarDays size={15} aria-hidden /> Cronograma
        </DropdownMenuItem>
        {membro && !arquivado && c.meuPapel === "criador" && (
          <DropdownMenuItem className={itemMenu} onSelect={acoes.alternarVisibilidade}>
            {c.visibilidade === "publico" ? <Lock size={15} aria-hidden /> : <Globe size={15} aria-hidden />}
            {c.visibilidade === "publico" ? "Tornar privado" : "Abrir à comunidade"} {/* proposta de texto */}
          </DropdownMenuItem>
        )}
        {membro && c.meuPapel === "criador" && pode(c, "arquivar") && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem className={itemMenu} onSelect={() => acoes.estado(arquivado ? "ativo" : "arquivado")}>
              {arquivado ? <ArchiveRestore size={15} aria-hidden /> : <Archive size={15} aria-hidden />} {arquivado ? "Reativar" : "Arquivar"}
            </DropdownMenuItem>
          </>
        )}
        {membro && !arquivado && c.meuPapel !== "criador" && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem className={cn(itemMenu, "text-[#c2402f] focus:text-[#c2402f] dark:text-[#ff8a7a]")} onSelect={acoes.sair}>
              <LogOut size={15} aria-hidden /> Sair
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** "Salas | Sala de leitura": a sala aberta ou as salas como mesas. */
export function AlternadorVista({ clube: c, vista, salaAtiva, aoNavegar, className }: { clube: Clube; vista: "canais" | "mesas"; salaAtiva: string | null; aoNavegar?: () => void; className?: string }) {
  const { ir } = useClube();
  return (
    <div role="radiogroup" aria-label="Como ver o clube" className={cn("grid h-11 grid-cols-2 items-center rounded-full bg-controle-sec p-1", className)} data-alternador>
      {(
        [
          ["canais", "Salas", Rows3],
          ["mesas", "Sala de leitura", LayoutGrid],
        ] as const
      ).map(([v, nome, Icone]) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={vista === v}
          onClick={() => {
            ir(v === "mesas" ? { clube: c.id, vista: "mesas" } : { clube: c.id, sala: salaAtiva ?? c.salas[0]?.id });
            aoNavegar?.();
          }}
          className={cn(
            "inline-flex h-9 min-w-0 items-center justify-center gap-1.5 rounded-full px-3 text-[13px] whitespace-nowrap transition-[background-color,color,box-shadow]",
            vista === v ? "bg-card font-medium text-foreground shadow-suave" : "text-muted-foreground hover:text-foreground",
          )}
        >
          <Icone size={14} className="shrink-0" aria-hidden /> {nome}
        </button>
      ))}
    </div>
  );
}

/** O selo (privado ou público), arquivado e os lugares, ao lado do nome. */
export function SelosDoClube({ clube: c, className }: { clube: Clube; className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      <SeloVisibilidade clube={c} />
      {c.estado === "arquivado" && <span className="t-legenda text-[12px]">Arquivado</span>}
      <span className="t-legenda num text-[12px] whitespace-nowrap">
        {c.membros.length} de {LUGARES} {/* proposta de texto */}
      </span>
    </div>
  );
}

/** Os diálogos das ações (abertos da cabeça, do bloco das salas e do cronograma). */
export function DialogosDoClube({ clube: c, dialogo, fechar }: { clube: Clube; dialogo: Dialogo; fechar: () => void }) {
  const { ir } = useClube();
  const membro = useMembro(c);
  const acoes = useAcoesDoClube(c);
  return (
    <>
      <Dialog open={dialogo === "cronograma"} onOpenChange={(a) => !a && fechar()}>
        <DialogContent className={cn(vidroDialogo, "max-h-[88dvh] overflow-y-auto sm:max-w-2xl")}>
          <DialogHeader className="sr-only">
            <DialogTitle>Cronograma de {c.nome}</DialogTitle>
            <DialogDescription>As etapas e as chamadas do clube.</DialogDescription>
          </DialogHeader>
          <Cronograma
            clube={c}
            visitante={!membro}
            aoIrParaSala={(id) => {
              fechar();
              ir({ clube: c.id, sala: id });
            }}
          />
        </DialogContent>
      </Dialog>
      <DialogoCampos
        aberto={dialogo === "convidar"}
        titulo="Convidar participante"
        campos={[{ id: "arroba", rotulo: "@ de quem você quer convidar", placeholder: "@nome" }]}
        aoFechar={fechar}
        aoEnviar={(v) => {
          if (acoes.convidar(v.arroba)) fechar();
        }}
      />
      <DialogoCampos
        aberto={dialogo === "novaSala"}
        titulo="Nova sala"
        campos={[{ id: "nome", rotulo: "Nome", placeholder: "Ex.: Capítulo 3" /* proposta de texto */ }]}
        aoFechar={fechar}
        aoEnviar={(v) => {
          fechar();
          acoes.criarSala(v.nome);
        }}
      />
    </>
  );
}
