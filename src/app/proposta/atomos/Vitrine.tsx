"use client";

import {
  ArrowRight,
  AudioLines,
  Bell,
  Bookmark,
  Clapperboard,
  Download,
  Library,
  Mic,
  Network,
  Play,
  Plus,
  Search,
  Send,
  Settings,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  FRENTES,
  TEMA_DA_FRENTE,
  TrocaAcento,
  IconeVivo,
  type AnimIcone,
  type Frente,
} from "@/components/casa";

/* A casca vem do layout de /proposta (src/app/proposta/_casca): aqui só o conteúdo da vitrine.
   Na vitrine, as frentes do topo levam a /proposta/atomos/<frente>, para ver o crossfade com o
   conteúdo parado. */
export function Vitrine({ frente }: { frente: Frente }) {
  const noite = TEMA_DA_FRENTE[frente] === "noite";
  const nome = FRENTES.find((f) => f.id === frente)?.nome;

  return (
    <div className="pilha-pagina">
        <header className="flex flex-col gap-3">
          <span className="inline-flex h-6 w-fit items-center rounded-full bg-destaque-suave px-2.5 text-[12px] font-medium text-destaque">
            Proposta
          </span>
          <h1 className="t-titulo">Átomos da interface</h1>
          <p className="t-corpo max-w-[60ch]">
            A base que as telas vão usar: uma navegação para as quatro frentes, tokens, escala, controles e ícones vivos.
            Você está em <strong className="font-medium text-foreground">{nome}</strong>, tema {noite ? "noite" : "dia"}; troque de
            frente no topo ou na barra de baixo.
          </p>
          {frente === "charlie" && <TrocaAcento className="mt-2" />}
        </header>

        <Slot nome={`Conteúdo da tela ${nome} (slot)`} />

        <Secao titulo="Cor" legenda="Semânticos do tema atual. A cor de ação só no que se clica e no foco.">
          <Cores noite={noite} />
        </Secao>

        <Secao titulo="Tipografia" legenda="Sentient nos títulos (§140, a casa inteira); Instrument Sans na interface; Newsreader na leitura do Charlie.">
          <Escala />
        </Secao>

        <Secao titulo="Espaço, raio e sombra" legenda="Degraus de 4 a 64. Controle 10–12, painel 16–20. Sombras curtas e suaves.">
          <Espacos />
        </Secao>

        <Secao titulo="Vidro" legenda="Só no que flutua. O conteúdo fica sempre em superfície opaca.">
          <Vidro />
        </Secao>

        <Secao titulo="Botões" legenda="Uma ação primária por tela; o resto secundário ou fantasma. Alturas 32, 36 e 40.">
          <Botoes noite={noite} />
        </Secao>

        <Secao titulo="Controles" legenda="Campo sem borda até o foco, seleção, volume, progresso, carregando, atalho.">
          <Controles />
        </Secao>

        <Secao titulo="Ícones vivos" legenda="Lucide 18–20 px, traço 1,75. Passe o ponteiro: cada ícone tem o seu gesto.">
          <Icones />
        </Secao>

        <Secao titulo="Camadas" legenda="Modal, sheet, menu, popover e aviso, todos em vidro espesso ou leve.">
          <Camadas />
        </Secao>
    </div>
  );
}

function Secao({ titulo, legenda, children }: { titulo: string; legenda: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="t-subtitulo">{titulo}</h2>
        <p className="t-legenda">{legenda}</p>
      </div>
      {children}
    </section>
  );
}

function Slot({ nome }: { nome: string }) {
  return (
    <div className="flex h-40 items-center justify-center rounded-painel border border-dashed border-foreground/15">
      <span className="t-legenda">{nome}</span>
    </div>
  );
}

/* ---------- Cor ---------- */

function Cores({ noite }: { noite: boolean }) {
  const lista: [string, string][] = [
    ["Fundo", "--background"],
    ["Superfície", "--card"],
    ["Tinta", "--foreground"],
    ["Corpo", "--ink-body"],
    ["Meta", "--muted-foreground"],
    ["Ação", "--primary"],
    ["Destaque", "--destaque"],
    ["Ouro", "--ouro-texto"],
  ];
  return (
    <div className="flex flex-col gap-4">
      <ul className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-4 lg:grid-cols-8">
        {lista.map(([nome, v]) => (
          <li key={v} className="flex flex-col gap-2">
            <span className="h-12 rounded-controle-lg shadow-[inset_0_0_0_1px_var(--linha-sutil)]" style={{ background: `var(${v})` }} />
            <span className="flex flex-col">
              <span className="text-[13px] font-medium">{nome}</span>
              <span className="t-rotulo font-normal">{v}</span>
            </span>
          </li>
        ))}
      </ul>
      {!noite && (
        <p className="t-legenda">
          Acentos do Charlie em teste: casa <Amostra cor="#2a1446" /> ameixa e <Amostra cor="#6a4bc4" /> ametista; capa{" "}
          <Amostra cor="#b24a35" /> vermelho da poltrona (branco sobre ele 5,35:1).
        </p>
      )}
    </div>
  );
}
const Amostra = ({ cor }: { cor: string }) => (
  <span className="mx-0.5 inline-block size-2.5 rounded-full align-baseline" style={{ background: cor }} aria-hidden />
);

/* ---------- Tipografia ---------- */

function Escala() {
  const degraus: { cls: string; nome: string; spec: string; texto: string }[] = [
    { cls: "t-display", nome: "Display", spec: "Sentient 400 · 28 → 40", texto: "Título de capa (exemplo)" },
    { cls: "t-titulo", nome: "Título", spec: "Sentient 500 · 22 → 28 · um por tela", texto: "Biblioteca de pensamentos" },
    { cls: "t-subtitulo", nome: "Subtítulo", spec: "Sentient 600 · 17 → 18", texto: "Subtítulo de bloco (exemplo)" },
    { cls: "t-card", nome: "Item", spec: "Instrument Sans 500 · 15", texto: "Título de um item da lista (exemplo)" },
    { cls: "t-corpo", nome: "Corpo", spec: "Instrument Sans 400 · 15/1,6 · tinta 76 %", texto: "Texto de interface, curto e direto (exemplo)." },
    { cls: "t-legenda", nome: "Legenda", spec: "Instrument Sans 400 · 13", texto: "Autor · 42 min · 3 anotações" },
    { cls: "t-rotulo", nome: "Rótulo", spec: "Instrument Sans 500 · 12 · caixa normal", texto: "Rótulo de campo" },
  ];
  return (
    <div className="flex flex-col gap-6">
      <ul className="flex flex-col gap-5">
        {degraus.map((d) => (
          <li key={d.cls} className="grid gap-1 sm:grid-cols-[16rem_1fr] sm:items-baseline sm:gap-6">
            <span className="t-rotulo">
              {d.nome} · <span className="font-normal">{d.spec}</span>
            </span>
            <span className={d.cls}>
              {d.cls === "t-display" ? (
                <>
                  Título de <em className="t-destaque">capa</em> (exemplo)
                </>
              ) : (
                d.texto
              )}
            </span>
          </li>
        ))}
      </ul>
      <div className="grid gap-1 sm:grid-cols-[16rem_1fr] sm:gap-6">
        <span className="t-rotulo">
          Leitura · <span className="font-normal">Sentient 400 · 18/1,65 · até 68 caracteres (no Charlie, Newsreader)</span>
        </span>
        <p className="t-leitura">
          Parágrafo de leitura de exemplo (slot): é aqui que um texto longo do estudo vai morar.
        </p>
      </div>
    </div>
  );
}

/* ---------- Espaço, raio, sombra ---------- */

function Espacos() {
  return (
    <div className="grid gap-10 lg:grid-cols-2">
      <ul className="flex flex-col gap-2">
        {[4, 8, 12, 16, 24, 32, 48, 64].map((n) => (
          <li key={n} className="flex items-center gap-3">
            <span className="num w-8 text-right t-rotulo">{n}</span>
            <span className="h-3 rounded-[3px] bg-destaque/70" style={{ width: n * 2 }} />
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-end gap-4">
        {[
          ["controle", "rounded-controle", "10"],
          ["controle lg", "rounded-controle-lg", "12"],
          ["painel", "rounded-painel", "16"],
          ["painel lg", "rounded-painel-lg", "20"],
        ].map(([nome, cls, px]) => (
          <div key={nome} className="flex flex-col items-center gap-2">
            <span className={cn("size-16 bg-card shadow-flutua", cls)} />
            <span className="t-rotulo font-normal">
              {nome} · {px}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Vidro ---------- */

function Vidro() {
  return (
    <div className="relative h-64 overflow-hidden rounded-painel bg-card">
      {/* fundo de exemplo para o vidro ter o que refratar */}
      <div className="absolute -top-10 left-[10%] size-48 rounded-full bg-destaque/60 blur-2xl" aria-hidden />
      <div className="absolute top-16 right-[12%] size-56 rounded-full bg-[#c89b58]/60 blur-2xl" aria-hidden />
      <div className="absolute -bottom-16 left-[40%] size-52 rounded-full bg-primary/50 blur-2xl" aria-hidden />
      <div className="relative flex h-full flex-col items-center justify-center gap-4 p-6">
        <div className="vidro-casa flex h-12 items-center gap-1 rounded-full px-2">
          {[Library, Clapperboard, Mic, AudioLines].map((I, i) => (
            <button key={i} type="button" aria-label="Exemplo" className="inline-flex size-9 items-center justify-center rounded-full hover:bg-item-hover">
              <IconeVivo icone={I} tamanho={18} />
            </button>
          ))}
        </div>
        <div className="vidro-casa-espesso w-[min(20rem,100%)] rounded-painel-lg p-4">
          <p className="t-card">Painel em vidro espesso</p>
          <p className="t-legenda">Modal, paleta ⌘K e sheet usam este material.</p>
        </div>
      </div>
    </div>
  );
}

/* ---------- Botões ---------- */

function Botoes({ noite }: { noite: boolean }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Button size="lg" className="h-10 rounded-controle px-5 shadow-botao hover:bg-primary-hover">
          Ação primária
        </Button>
        <Button size="lg" variant="secondary" className="h-10 rounded-controle bg-controle-sec px-5 hover:bg-controle-sec-hover">
          Secundária
        </Button>
        <Button size="lg" variant="ghost" className="h-10 rounded-controle px-4 text-ink-body hover:bg-item-hover">
          Fantasma
        </Button>
        {noite && (
          <Button variant="ouro" className="h-10 rounded-controle px-5">
            Ouro (destaque da casa)
          </Button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button size="sm" variant="secondary" className="h-8 rounded-controle bg-controle-sec px-3 text-[13px]">
          <Plus strokeWidth={1.75} /> 32
        </Button>
        <Button variant="secondary" className="h-9 rounded-controle bg-controle-sec px-4">
          36 <IconeVivo icone={ArrowRight} tamanho={16} anim="deslocar" />
        </Button>
        <Button size="lg" variant="secondary" className="h-10 rounded-controle bg-controle-sec px-5">
          40
        </Button>
        <Button size="icon-lg" variant="ghost" aria-label="Baixar" className="size-10 rounded-controle">
          <IconeVivo icone={Download} tamanho={18} anim="subir" />
        </Button>
        <Button size="icon-lg" variant="secondary" aria-label="Salvar" className="size-10 rounded-full bg-controle-sec">
          <IconeVivo icone={Bookmark} tamanho={18} />
        </Button>
      </div>
    </div>
  );
}

/* ---------- Controles ---------- */

function Controles() {
  return (
    <div className="grid gap-x-10 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
      <label className="flex flex-col gap-1.5">
        <span className="t-rotulo">Campo</span>
        <Input
          placeholder="Escreva aqui"
          className="h-9 rounded-controle border-transparent bg-controle-sec px-3 text-sm hover:bg-controle-sec-hover focus-visible:border-ring/50 focus-visible:bg-transparent focus-visible:ring-3 focus-visible:ring-ring/20"
        />
      </label>
      <div className="flex flex-col gap-1.5">
        <span className="t-rotulo">Seleção</span>
        <Select defaultValue="recentes">
          <SelectTrigger className="h-9 w-full rounded-controle border-transparent bg-controle-sec px-3 hover:bg-controle-sec-hover" aria-label="Ordenar">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="vidro-casa rounded-painel-lg">
            <SelectItem value="recentes">Mais recentes</SelectItem>
            <SelectItem value="antigos">Mais antigos</SelectItem>
            <SelectItem value="az">A a Z</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-3">
        <span className="t-rotulo">Volume</span>
        <Slider defaultValue={[60]} max={100} aria-label="Volume" className="py-1.5" />
      </div>
      <div className="flex flex-col gap-3">
        <span className="t-rotulo">Progresso da aula</span>
        <Progress value={42} className="h-1 bg-controle-sec" aria-label="Progresso" />
      </div>
      <div className="flex flex-col gap-2">
        <span className="t-rotulo">Carregando</span>
        <div className="flex items-center gap-3">
          <Skeleton className="aspect-video w-24 rounded-controle-lg bg-controle-sec" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-3 w-4/5 bg-controle-sec" />
            <Skeleton className="h-3 w-1/2 bg-controle-sec" />
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <span className="t-rotulo">Atalhos</span>
        <div className="flex items-center gap-2 t-legenda">
          <Kbd className="bg-controle-sec">⌘K</Kbd> busca
          <Kbd className="ml-2 bg-controle-sec">Ctrl B</Kbd> menu
        </div>
      </div>
    </div>
  );
}

/* ---------- Ícones vivos ---------- */

function Icones() {
  const lista: [LucideIcon, string, AnimIcone][] = [
    [Library, "Biblioteca", "tracar"],
    [Clapperboard, "Vídeos", "tracar"],
    [Mic, "Gravador", "pulsar"],
    [AudioLines, "Transcritor", "tracar"],
    [Network, "Mapa mental", "tracar"],
    [UsersRound, "Clube", "tracar"],
    [Settings, "Configurações", "girar"],
    [Bell, "Sino", "balancar"],
    [Search, "Busca", "tracar"],
    [ArrowRight, "Seguir", "deslocar"],
    [Download, "Baixar", "subir"],
    [Send, "Enviar", "subir"],
    [Bookmark, "Salvos", "tracar"],
    [Play, "Assistir", "pulsar"],
  ];
  return (
    <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7">
      {lista.map(([I, nome, anim]) => (
        <li key={nome}>
          <button
            type="button"
            className="flex h-20 w-full flex-col items-center justify-center gap-2 rounded-controle-lg text-ink-body transition-colors hover:bg-item-hover hover:text-foreground"
          >
            <IconeVivo icone={I} tamanho={20} anim={anim} />
            <span className="text-[12px] leading-none">{nome}</span>
            <span className="t-rotulo text-[11px] leading-none font-normal opacity-70">{anim}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/* ---------- Camadas ---------- */

function Camadas() {
  const bt = "h-9 rounded-controle bg-controle-sec px-4 hover:bg-controle-sec-hover";
  return (
    <div className="flex flex-wrap gap-3">
      <Dialog>
        <DialogTrigger asChild>
          <Button variant="secondary" className={bt}>
            Modal
          </Button>
        </DialogTrigger>
        <DialogContent className="vidro-casa-espesso gap-4 rounded-painel-lg p-6 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="t-subtitulo">Título do modal (slot)</DialogTitle>
            <DialogDescription className="t-legenda">Texto curto do modal (slot).</DialogDescription>
          </DialogHeader>
          <DialogFooter className="mx-0 mb-0 rounded-none border-t border-linha-sutil bg-transparent px-0 pt-4 pb-0">
            <Button className="h-9 rounded-controle px-4">Confirmar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Sheet>
        <SheetTrigger asChild>
          <Button variant="secondary" className={bt}>
            Sheet
          </Button>
        </SheetTrigger>
        <SheetContent className="vidro-casa-espesso border-0">
          <SheetHeader className="p-6">
            <SheetTitle className="t-subtitulo">Painel lateral (slot)</SheetTitle>
            <SheetDescription className="t-legenda">Painel lateral em vidro espesso.</SheetDescription>
          </SheetHeader>
        </SheetContent>
      </Sheet>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="secondary" className={bt}>
            Menu
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="vidro-casa w-48 rounded-painel-lg p-1.5">
          <DropdownMenuItem className="h-9 rounded-controle">Renomear</DropdownMenuItem>
          <DropdownMenuItem className="h-9 rounded-controle">Mover para lista</DropdownMenuItem>
          <DropdownMenuItem className="h-9 rounded-controle">Excluir</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Popover>
        <PopoverTrigger asChild>
          <Button variant="secondary" className={bt}>
            Popover
          </Button>
        </PopoverTrigger>
        <PopoverContent className="vidro-casa rounded-painel-lg p-3">
          <p className="t-card">Popover (slot)</p>
          <p className="t-legenda">Detalhe curto, sem moldura dentro.</p>
        </PopoverContent>
      </Popover>

      <Button variant="secondary" className={bt} onClick={() => toast("Aviso de exemplo (slot)")}>
        Aviso
      </Button>
    </div>
  );
}
