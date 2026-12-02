"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Copy, Folder, FolderInput, FolderPlus, Inbox, MoreHorizontal, Network, Pencil, Plus, RotateCcw, Star, Trash2, Users, Wand2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CADERNOS, GRUPOS, porId } from "../../_dados/biblioteca";
import { importados } from "../../_dados/importados";
import { guardar, ler, useCarregado } from "../../_dados/guardado";
import { chaveDoEstudo, type EstudoSalvo } from "../../_dados/estudos";
import {
  apagarMapaDeVez,
  apagarPasta,
  criarMapa,
  criarPasta,
  duplicarMapa,
  favoritarMapa,
  mapaDe,
  moverMapa,
  paraLixeira,
  renomearMapa,
  renomearPasta,
  restaurarMapa,
  semearIndice,
  sincronizarIndice,
  useIndiceMapas,
  type MetaMapa,
} from "../../_dados/mapas";
import { btn, itemMenu, vidroDialogo, vidroMenu } from "../ui";
import { mapaDoHtml } from "./gerar";
import { MiniaturaMapa } from "./Miniatura";
import { MODELOS, nosDoModelo, type Modelo } from "./modelos";
import { raizInicial } from "./modelo";
import "./mapa.css";

/* "Meus mapas" (§146): a entrada da aba de mapas mentais, no molde do dashboard do MindMeister (S19, S29): pastas à
   esquerda (Meus mapas, Compartilhados comigo, Favoritos, Lixeira e as pastas do usuário), modelos em cima e a grade de
   cartões com a miniatura do próprio mapa, o título e a data de edição. Clicar abre o editor; o ⋯ do cartão renomeia,
   move para pasta, favorita, duplica e manda para a lixeira (de onde se restaura ou apaga de vez). A estrela também
   põe o mapa nos Salvos do app (§132, origem Charlie). Na primeira visita, sem nada salvo, semeia mapas de exemplo
   gerados do texto de alguns estudos (a mesma geração de exemplo do editor). Textos de interface: propostas (§72). */

export type FiltroMapas = "todos" | "compartilhados" | "favoritos" | "lixeira" | `pasta:${string}`;
const ehFiltro = (s: string | null): s is FiltroMapas => !!s && (["todos", "compartilhados", "favoritos", "lixeira"].includes(s) || s.startsWith("pasta:"));
export const CHAVE_PASTA = "tela-mapa:pasta";

const URL_MAPA = (id: string) => `/proposta/charlie/mapa?id=${encodeURIComponent(id)}`;

function quando(at: number, agora = Date.now()) {
  const s = Math.max(0, Math.floor((agora - at) / 1e3));
  if (s < 60) return "agora";
  const m = Math.floor(s / 60);
  if (m < 60) return `há ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `há ${h} h`;
  const d = Math.floor(h / 24);
  if (d < 7) return `há ${d} ${d === 1 ? "dia" : "dias"}`;
  return new Date(at).toLocaleDateString("pt-BR", { day: "numeric", month: "short" });
}

/** Na primeira visita: alguns estudos de exemplo viram mapas (gerados do texto), em pastas com o nome das listas. */
function semearExemplos() {
  const escolha = [
    { id: "c01", pasta: "economia" },
    { id: "c02", pasta: "economia" },
    { id: "c04", pasta: "financas" },
    { id: "c08", pasta: null },
  ];
  const pastas = [...new Set(escolha.map((e) => e.pasta).filter((p): p is string => !!p))].map((g) => ({ id: `p-${g}`, nome: GRUPOS.find((x) => x.id === g)?.nome ?? g }));
  const mapas = escolha.flatMap(({ id, pasta }) => {
    const c = CADERNOS.find((x) => x.id === id);
    if (!c) return [];
    try {
      const nos = mapaDoHtml(c.conteudo, c.titulo);
      return [{ meta: { id, titulo: nos.find((n) => n.id === "root")?.text ?? c.titulo, estudoId: id, pasta: pasta ? `p-${pasta}` : null, favorito: false, lixeira: false }, nos }];
    } catch {
      return [];
    }
  });
  if (mapas.length) semearIndice(pastas, mapas);
}

/** "Meus mapas" dentro do editor (T-025, tarefa 7: o mapa mental sai do menu do Charlie e vive no editor): abrir um
    mapa, ou criar de um modelo, abre no painel do editor; o endereço da página não muda. */
export type MapasNoEditor = { aoAbrir: (id: string) => void; aoVoltar: () => void; rotuloVoltar: string };

export function MeusMapas({ pastaInicial, noEditor }: { pastaInicial: string | null; noEditor?: MapasNoEditor }) {
  const router = useRouter();
  const carregado = useCarregado();
  const indice = useIndiceMapas();
  const [filtro, setFiltro] = useState<FiltroMapas>(() => (ehFiltro(pastaInicial) ? pastaInicial : "todos"));
  const [ordem, setOrdem] = useState<"recentes" | "az">("recentes");
  const [renomear, setRenomear] = useState<{ tipo: "mapa" | "pasta"; id: string; nome: string } | null>(null);
  const [novaPasta, setNovaPasta] = useState<string | null>(null);
  const [apagar, setApagar] = useState<MetaMapa | null>(null);
  const [doEstudo, setDoEstudo] = useState(false);
  const semeado = useRef(false);

  /* a migração (mapas salvos antes do índice) e, na primeira visita, os exemplos */
  useEffect(() => {
    if (!carregado || semeado.current) return;
    semeado.current = true;
    if (sincronizarIndice()) semearExemplos();
  }, [carregado]);

  /* o endereço e a volta do editor guardam a pasta aberta */
  const escolher = (f: FiltroMapas) => {
    setFiltro(f);
    guardar(CHAVE_PASTA, f);
    if (noEditor) return;
    const u = new URL(window.location.href);
    if (f === "todos") u.searchParams.delete("pasta");
    else u.searchParams.set("pasta", f);
    window.history.replaceState(null, "", u.pathname + u.search);
  };
  useEffect(() => {
    if (!pastaInicial && carregado) {
      const f = ler<string>(CHAVE_PASTA);
      if (ehFiltro(f ?? null)) setFiltro(f as FiltroMapas);
    }
  }, [carregado, pastaInicial]);
  /* pasta apagada: volta a "Meus mapas" */
  useEffect(() => {
    if (filtro.startsWith("pasta:") && carregado && indice.pastas.length + indice.mapas.length > 0 && !indice.pastas.some((p) => `pasta:${p.id}` === filtro)) setFiltro("todos");
  }, [filtro, indice, carregado]);

  const vivos = indice.mapas.filter((m) => !m.lixeira);
  const contagem = {
    todos: vivos.length,
    compartilhados: 0,
    favoritos: vivos.filter((m) => m.favorito).length,
    lixeira: indice.mapas.filter((m) => m.lixeira).length,
  };
  const lista = useMemo(() => {
    const l =
      filtro === "todos"
        ? vivos
        : filtro === "favoritos"
          ? vivos.filter((m) => m.favorito)
          : filtro === "lixeira"
            ? indice.mapas.filter((m) => m.lixeira)
            : filtro === "compartilhados"
              ? []
              : vivos.filter((m) => `pasta:${m.pasta}` === filtro);
    return [...l].sort((a, b) => (ordem === "az" ? a.titulo.localeCompare(b.titulo, "pt-BR") : b.modificadoEm - a.modificadoEm));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [indice, filtro, ordem]);

  const pastaAtual = filtro.startsWith("pasta:") ? indice.pastas.find((p) => `pasta:${p.id}` === filtro) ?? null : null;
  const pastaDoNovo = pastaAtual?.id ?? null;
  const titulo =
    filtro === "todos" ? "Meus mapas" : filtro === "favoritos" ? "Favoritos" : filtro === "lixeira" ? "Lixeira" : filtro === "compartilhados" ? "Compartilhados comigo" : (pastaAtual?.nome ?? "Pasta");
  const legenda =
    filtro === "lixeira"
      ? "Mapas apagados. Restaure ou apague de vez."
      : filtro === "favoritos"
        ? "Os mapas com estrela. Eles também aparecem nos seus Salvos."
        : filtro === "compartilhados"
          ? "Mapas que outras pessoas abriram para você."
          : "Seus mapas mentais, guardados neste navegador.";

  const abrir = (id: string) => (noEditor ? noEditor.aoAbrir(id) : router.push(URL_MAPA(id)));
  const novoDeModelo = (m: Modelo) => abrir(criarMapa({ nos: nosDoModelo(m), pasta: pastaDoNovo }));
  const novoEmBranco = () => abrir(criarMapa({ nos: raizInicial("Tema central"), pasta: pastaDoNovo }));
  const estudos = useMemo(() => (carregado ? [...importados(), ...CADERNOS].filter((c) => c.tipo !== "video") : CADERNOS.filter((c) => c.tipo !== "video")), [carregado]);
  const novoDoEstudo = (id: string) => {
    const e = porId(id);
    if (!e) return;
    const html = ler<EstudoSalvo>(chaveDoEstudo(e.id))?.html ?? e.conteudo;
    let nos;
    try {
      nos = mapaDoHtml(html, e.titulo);
    } catch {
      nos = raizInicial(e.titulo);
    }
    setDoEstudo(false);
    abrir(criarMapa({ nos, estudoId: e.id, pasta: pastaDoNovo }));
  };

  const pastasNav: { f: FiltroMapas; nome: string; icone: React.ReactNode; n?: number }[] = [
    { f: "todos", nome: "Meus mapas", icone: <Network size={18} strokeWidth={1.75} aria-hidden />, n: contagem.todos },
    { f: "compartilhados", nome: "Compartilhados comigo", icone: <Users size={18} strokeWidth={1.75} aria-hidden /> },
    { f: "favoritos", nome: "Favoritos", icone: <Star size={18} strokeWidth={1.75} aria-hidden />, n: contagem.favoritos },
    { f: "lixeira", nome: "Lixeira", icone: <Trash2 size={18} strokeWidth={1.75} aria-hidden />, n: contagem.lixeira || undefined },
  ];

  return (
    <div className={cn("mmdash", noEditor && "mmdash-no-editor")}>
      {/* Pastas: coluna à esquerda; no celular, uma fileira que rola */}
      <nav className="mmdash-nav" aria-label="Pastas de mapas">
        <ul className="mmdash-navlista">
          {pastasNav.map((p) => (
            <li key={p.f}>
              <button type="button" className="mmdash-pasta" aria-current={filtro === p.f ? "page" : undefined} onClick={() => escolher(p.f)}>
                {p.icone}
                <span className="truncate">{p.nome}</span>
                {p.n != null && <span className="num mmdash-qtos">{p.n}</span>}
              </button>
            </li>
          ))}
        </ul>
        <div className="mmdash-navtitulo">
          <span>Pastas</span>
          <button type="button" className={btn.iconeSm} aria-label="Nova pasta" title="Nova pasta" onClick={() => setNovaPasta("")}>
            <FolderPlus size={16} strokeWidth={1.75} aria-hidden />
          </button>
        </div>
        <ul className="mmdash-navlista">
          {indice.pastas.map((p) => {
            const f = `pasta:${p.id}` as FiltroMapas;
            return (
              <li key={p.id} className="mmdash-pastaitem">
                <button type="button" className="mmdash-pasta" aria-current={filtro === f ? "page" : undefined} onClick={() => escolher(f)}>
                  <Folder size={18} strokeWidth={1.75} aria-hidden />
                  <span className="truncate">{p.nome}</span>
                  <span className="num mmdash-qtos">{vivos.filter((m) => m.pasta === p.id).length}</span>
                </button>
                <DropdownMenu>
                  <DropdownMenuTrigger className={cn(btn.iconeSm, "mmdash-pastamais")} aria-label={`Ações da pasta ${p.nome}`}>
                    <MoreHorizontal size={16} aria-hidden />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" sideOffset={6} className={vidroMenu}>
                    <DropdownMenuItem className={itemMenu} onSelect={() => setRenomear({ tipo: "pasta", id: p.id, nome: p.nome })}>
                      <Pencil size={16} aria-hidden /> Renomear
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className={itemMenu}
                      variant="destructive"
                      onSelect={() => {
                        apagarPasta(p.id);
                        toast(`Pasta “${p.nome}” apagada.`, { description: "Os mapas dela voltaram para Meus mapas." });
                      }}
                    >
                      <Trash2 size={16} aria-hidden /> Apagar a pasta
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </li>
            );
          })}
          {!indice.pastas.length && <li className="t-legenda px-3 py-1.5 text-[13px] max-lg:hidden">Nenhuma pasta ainda.</li>}
        </ul>
      </nav>

      <div className="mmdash-corpo">
        <header className="mmdash-topo">
          {noEditor && (
            <button type="button" className={cn(btn.secundario, "h-9 w-full justify-start gap-1.5 pr-3.5 pl-2.5 sm:w-auto")} onClick={noEditor.aoVoltar}>
              <ArrowLeft size={17} strokeWidth={1.75} aria-hidden /> {noEditor.rotuloVoltar}
            </button>
          )}
          <div className={cn("flex min-w-0 flex-col gap-1.5", noEditor && "basis-full")}>
            <h1 className="t-titulo truncate">{titulo}</h1>
            <p className="t-legenda text-[14px]">{legenda}</p>
          </div>
          {filtro !== "lixeira" && filtro !== "compartilhados" && (
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" className={btn.secundario} onClick={() => setDoEstudo(true)}>
                <Wand2 size={16} strokeWidth={1.75} aria-hidden /> Do texto de um estudo
              </button>
              <button type="button" className={btn.primario} onClick={novoEmBranco}>
                <Plus size={16} strokeWidth={2} aria-hidden /> Novo mapa
              </button>
            </div>
          )}
        </header>

        {filtro === "todos" && (
          <section aria-labelledby="mm-modelos" className="flex flex-col gap-3">
            <h2 id="mm-modelos" className="t-rotulo">
              Começar de um modelo
            </h2>
            <ul className="mmdash-modelos">
              {MODELOS.map((m) => (
                <li key={m.id}>
                  <button type="button" className="mmdash-modelo" onClick={() => novoDeModelo(m)}>
                    <span className="mmdash-modelo-mini doc-charlie" data-tema="papel">
                      {m.id === "branco" ? <Plus size={22} strokeWidth={1.6} className="text-muted-foreground" aria-hidden /> : <MiniaturaMapa nos={nosDoModelo(m)} />}
                    </span>
                    <span className="flex min-w-0 flex-col items-start gap-0.5 text-left">
                      <span className="truncate text-[14px] font-medium text-foreground">{m.nome}</span>
                      <span className="t-legenda line-clamp-2 text-[12.5px]">{m.descricao}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-label={titulo} className="flex flex-col gap-4">
          {filtro !== "compartilhados" && lista.length > 0 && (
            <div className="flex items-center justify-between gap-3">
              <h2 className="t-rotulo">{filtro === "todos" ? "Recentes" : `${lista.length} ${lista.length === 1 ? "mapa" : "mapas"}`}</h2>
              <div role="radiogroup" aria-label="Ordem" className="inline-flex h-10 items-center rounded-controle bg-controle-sec p-1">
                {(
                  [
                    ["recentes", "Editados"],
                    ["az", "A–Z"],
                  ] as const
                ).map(([v, nome]) => (
                  <button
                    key={v}
                    type="button"
                    role="radio"
                    aria-checked={ordem === v}
                    onClick={() => setOrdem(v)}
                    className={cn("h-8 rounded-[8px] px-3 text-[13px] transition-colors", ordem === v ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}
                  >
                    {nome}
                  </button>
                ))}
              </div>
            </div>
          )}
          {!carregado ? null : lista.length ? (
            <ul className="mmdash-grade">
              {lista.map((m) => (
                <Cartao
                  key={m.id}
                  m={m}
                  pastas={indice.pastas}
                  aoRenomear={() => setRenomear({ tipo: "mapa", id: m.id, nome: m.titulo })}
                  aoApagar={() => setApagar(m)}
                  aoAbrir={() => abrir(m.id)}
                  noEditor={!!noEditor}
                />
              ))}
            </ul>
          ) : (
            <Vazio filtro={filtro} aoNovo={novoEmBranco} />
          )}
        </section>
      </div>

      {/* Renomear (mapa ou pasta) */}
      <Dialog open={!!renomear} onOpenChange={(a) => !a && setRenomear(null)}>
        <DialogContent className={vidroDialogo}>
          <DialogHeader className="gap-1.5">
            <DialogTitle className="t-subtitulo">{renomear?.tipo === "pasta" ? "Renomear a pasta" : "Renomear o mapa"}</DialogTitle>
            {renomear?.tipo === "mapa" && <DialogDescription className="t-legenda">O título do mapa é o tópico central.</DialogDescription>}
          </DialogHeader>
          <form
            className="flex flex-col gap-5"
            onSubmit={(e) => {
              e.preventDefault();
              if (!renomear) return;
              if (renomear.tipo === "pasta") renomearPasta(renomear.id, renomear.nome);
              else renomearMapa(renomear.id, renomear.nome);
              setRenomear(null);
            }}
          >
            <input
              autoFocus
              className="mmdash-campo"
              value={renomear?.nome ?? ""}
              onChange={(e) => setRenomear((r) => r && { ...r, nome: e.target.value })}
              aria-label="Nome"
              maxLength={120}
            />
            <DialogFooter className="gap-2">
              <button type="button" className={btn.secundario} onClick={() => setRenomear(null)}>
                Cancelar
              </button>
              <button type="submit" className={btn.primario}>
                Salvar
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Nova pasta */}
      <Dialog open={novaPasta !== null} onOpenChange={(a) => !a && setNovaPasta(null)}>
        <DialogContent className={vidroDialogo}>
          <DialogHeader className="gap-1.5">
            <DialogTitle className="t-subtitulo">Nova pasta</DialogTitle>
            <DialogDescription className="t-legenda">Agrupe mapas por tema, matéria ou projeto.</DialogDescription>
          </DialogHeader>
          <form
            className="flex flex-col gap-5"
            onSubmit={(e) => {
              e.preventDefault();
              const id = criarPasta(novaPasta ?? "");
              setNovaPasta(null);
              escolher(`pasta:${id}`);
            }}
          >
            <input autoFocus className="mmdash-campo" placeholder="Nome da pasta" value={novaPasta ?? ""} onChange={(e) => setNovaPasta(e.target.value)} aria-label="Nome da pasta" maxLength={80} />
            <DialogFooter className="gap-2">
              <button type="button" className={btn.secundario} onClick={() => setNovaPasta(null)}>
                Cancelar
              </button>
              <button type="submit" className={btn.primario}>
                Criar pasta
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Apagar de vez */}
      <Dialog open={!!apagar} onOpenChange={(a) => !a && setApagar(null)}>
        <DialogContent className={vidroDialogo}>
          <DialogHeader className="gap-1.5">
            <DialogTitle className="t-subtitulo">Apagar “{apagar?.titulo}” de vez?</DialogTitle>
            <DialogDescription className="t-legenda">O mapa sai deste navegador e não dá para desfazer.</DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <button type="button" className={btn.secundario} onClick={() => setApagar(null)}>
              Cancelar
            </button>
            <button
              type="button"
              className={cn(btn.primario, "bg-destructive hover:bg-destructive/90")}
              onClick={() => {
                if (apagar) apagarMapaDeVez(apagar.id);
                setApagar(null);
              }}
            >
              Apagar de vez
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Do texto de um estudo */}
      <Dialog open={doEstudo} onOpenChange={setDoEstudo}>
        <DialogContent className={cn(vidroDialogo, "sm:max-w-lg")}>
          <DialogHeader className="gap-1.5">
            <DialogTitle className="t-subtitulo">Mapa do texto de um estudo</DialogTitle>
            <DialogDescription className="t-legenda">Os títulos, as listas e os trechos marcados do estudo viram tópicos. A leitura por I.A é simulada nesta proposta.</DialogDescription>
          </DialogHeader>
          <ul className="-mx-2 flex max-h-[min(24rem,55vh)] flex-col overflow-y-auto">
            {estudos.map((e) => (
              <li key={e.id}>
                <button type="button" className="mmdash-estudo" onClick={() => novoDoEstudo(e.id)}>
                  <span className="truncate">{e.titulo}</span>
                  {mapaDe(e.id) && <span className="t-legenda shrink-0 text-[12px]">já tem mapa</span>}
                </button>
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Cartao({
  m,
  pastas,
  aoRenomear,
  aoApagar,
  aoAbrir,
  noEditor = false,
}: {
  m: MetaMapa;
  pastas: { id: string; nome: string }[];
  aoRenomear: () => void;
  aoApagar: () => void;
  aoAbrir: () => void;
  noEditor?: boolean;
}) {
  const nos = mapaDe(m.id);
  const pasta = pastas.find((p) => p.id === m.pasta);
  const estudo = m.estudoId ? porId(m.estudoId) : null;
  const meta = [m.lixeira ? "Na lixeira" : `Editado ${quando(m.modificadoEm)}`, pasta?.nome, !pasta && estudo ? "Do estudo" : null].filter(Boolean).join(" · ");
  return (
    <li className="mmdash-cartao entra">
      {m.lixeira ? (
        <div className="mmdash-cartao-link" aria-disabled>
          <span className="mmdash-mini doc-charlie opacity-60" data-tema="papel">
            <MiniaturaMapa nos={nos} />
          </span>
          <span className="mmdash-cartao-texto">
            <span className="mmdash-cartao-titulo">{m.titulo}</span>
            <span className="t-legenda num truncate">{meta}</span>
          </span>
        </div>
      ) : (
        (() => {
          const miolo = (
            <>
              <span className="mmdash-mini doc-charlie" data-tema="papel">
                <MiniaturaMapa nos={nos} />
              </span>
              <span className="mmdash-cartao-texto">
                <span className="mmdash-cartao-titulo">{m.titulo}</span>
                <span className="t-legenda num truncate">{meta}</span>
              </span>
            </>
          );
          return noEditor ? (
            <button type="button" className="mmdash-cartao-link w-full text-left" onClick={aoAbrir}>
              {miolo}
            </button>
          ) : (
            <Link href={URL_MAPA(m.id)} className="mmdash-cartao-link">
              {miolo}
            </Link>
          );
        })()
      )}
      {!m.lixeira && (
        <button
          type="button"
          className="mmdash-estrela"
          aria-pressed={m.favorito}
          aria-label={m.favorito ? `Tirar ${m.titulo} dos favoritos` : `Favoritar ${m.titulo}`}
          title={m.favorito ? "Favorito (está nos seus Salvos)" : "Favoritar"}
          onClick={() => {
            favoritarMapa(m.id);
            toast(m.favorito ? "Tirado dos salvos." : "Guardado nos seus salvos.");
          }}
        >
          <Star size={18} strokeWidth={1.75} fill={m.favorito ? "currentColor" : "none"} aria-hidden />
        </button>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger className="mmdash-mais" aria-label={`Ações do mapa ${m.titulo}`}>
          <MoreHorizontal size={18} aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" sideOffset={6} className={vidroMenu}>
          {m.lixeira ? (
            <>
              <DropdownMenuItem className={itemMenu} onSelect={() => restaurarMapa(m.id)}>
                <RotateCcw size={16} aria-hidden /> Restaurar
              </DropdownMenuItem>
              <DropdownMenuItem className={itemMenu} variant="destructive" onSelect={aoApagar}>
                <Trash2 size={16} aria-hidden /> Apagar de vez
              </DropdownMenuItem>
            </>
          ) : (
            <>
              <DropdownMenuItem className={itemMenu} onSelect={aoAbrir}>
                <Network size={16} aria-hidden /> Abrir
              </DropdownMenuItem>
              <DropdownMenuItem className={itemMenu} onSelect={aoRenomear}>
                <Pencil size={16} aria-hidden /> Renomear
              </DropdownMenuItem>
              <DropdownMenuSub>
                <DropdownMenuSubTrigger className={itemMenu}>
                  <FolderInput size={16} aria-hidden /> Mover para pasta
                </DropdownMenuSubTrigger>
                {/* em portal: o vidro do menu pai (backdrop-filter) cortaria o submenu */}
                <DropdownMenuPortal>
                <DropdownMenuSubContent className={vidroMenu}>
                  <DropdownMenuItem className={itemMenu} disabled={!m.pasta} onSelect={() => moverMapa(m.id, null)}>
                    <Inbox size={16} aria-hidden /> Sem pasta
                  </DropdownMenuItem>
                  {pastas.map((p) => (
                    <DropdownMenuItem key={p.id} className={itemMenu} disabled={m.pasta === p.id} onSelect={() => moverMapa(m.id, p.id)}>
                      <Folder size={16} aria-hidden /> {p.nome}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuSubContent>
                </DropdownMenuPortal>
              </DropdownMenuSub>
              <DropdownMenuItem className={itemMenu} onSelect={() => favoritarMapa(m.id)}>
                <Star size={16} aria-hidden /> {m.favorito ? "Tirar dos favoritos" : "Favoritar"}
              </DropdownMenuItem>
              <DropdownMenuItem
                className={itemMenu}
                onSelect={() => {
                  if (duplicarMapa(m.id)) toast("Mapa duplicado.");
                }}
              >
                <Copy size={16} aria-hidden /> Duplicar
              </DropdownMenuItem>
              <DropdownMenuSeparator className="mx-1 bg-linha-sutil" />
              <DropdownMenuItem
                className={itemMenu}
                variant="destructive"
                onSelect={() => {
                  paraLixeira(m.id);
                  toast("Mapa na lixeira.", { action: { label: "Desfazer", onClick: () => restaurarMapa(m.id) } });
                }}
              >
                <Trash2 size={16} aria-hidden /> Mover para a lixeira
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}

function Vazio({ filtro, aoNovo }: { filtro: FiltroMapas; aoNovo: () => void }) {
  const texto =
    filtro === "compartilhados"
      ? { t: "Ninguém compartilhou um mapa com você ainda.", d: "Compartilhar com outras pessoas chega com as contas (slot)." }
      : filtro === "favoritos"
        ? { t: "Nenhum favorito.", d: "Toque na estrela de um mapa para guardar aqui e nos seus Salvos." }
        : filtro === "lixeira"
          ? { t: "A lixeira está vazia.", d: "Mapas apagados ficam aqui até você apagar de vez." }
          : { t: "Nenhum mapa aqui.", d: "Crie um mapa em branco, de um modelo ou do texto de um estudo." };
  return (
    <div className="flex flex-col items-center gap-2 rounded-painel-lg border border-dashed border-foreground/15 px-6 py-14 text-center">
      <h2 className="t-card text-foreground">{texto.t}</h2>
      <p className="t-legenda max-w-sm">{texto.d}</p>
      {(filtro === "todos" || filtro.startsWith("pasta:")) && (
        <button type="button" className={cn(btn.primario, "mt-3")} onClick={aoNovo}>
          <Plus size={16} aria-hidden /> Novo mapa
        </button>
      )}
    </div>
  );
}
