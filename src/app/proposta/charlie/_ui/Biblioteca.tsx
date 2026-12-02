"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Clock,
  Ellipsis,
  FileText,
  FolderInput,
  Library,
  Globe,
  GripVertical,
  ImageIcon,
  LayoutGrid,
  List,
  ListOrdered,
  Lock,
  MessageSquareText,
  PencilLine,
  Plus,
  RotateCcw,
  Search,
  ThumbsUp,
  Trash2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { IconeVivo } from "@/components/casa";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { CADERNOS, GRUPOS, minutosDeLeitura, type Caderno, type Grupo } from "../_dados/biblioteca";
import { abrirNoLeitor, apagarImportado, apagarListaCriada, atualizarImportado, estudoDeTexto, importados, listasCriadas, type Importado } from "../_dados/importados";
import { esquecer, ler, urlDoArquivo, useCarregado, useGuardado } from "../_dados/guardado";
import { chaveDaPosicao, chaveDoEstudo, type EstudoSalvo, type PosicaoLeitura } from "../_dados/estudos";
import { RestaurarExemplos } from "./RestaurarExemplos";
import { btn, IlustracaoCharlie, itemMenu, RotuloExemplo, vidroDialogo, vidroMenu } from "./ui";
import { AdicionarDocumento, type Pronto } from "./pdf/AdicionarDocumento";
import { BlocoBento } from "./BlocoBento";
import { IconeDoBloco } from "./clube/casca/Bloco";

/* Biblioteca de pensamentos (proposta T-011). Funções do Charlie atual, todas mantidas:
   listas (coleções) com estudos, Cartões/Fitas, Organizar, Nova lista, Adicionar PDF, Novo texto,
   busca, item que abre com "Entrar para ler", progresso, notas, apoios, tempo, Privado/Publicável,
   editar título e capa, apagar, mover entre coleções, arrastar para reordenar.
   Mudança de hierarquia: UMA ação primária (Novo texto); o resto num menu "Mais".
   Bento de vidro (§136 item 2, §145): blocos encaixados como no clube de estudos (§126), com mais respiro. A cabeça em
   vidro leve; "Continuar" (os estudos começados e não terminados) ocupa a largura toda com capas grandes;
   o índice "Suas listas" é uma faixa horizontal sem ícones sob o cabeçalho; cada lista segue num bloco de vidro,
   e as curtas (até dois estudos) aos pares, meia
   largura cada, para o bento não virar uma lista de faixas. Busca, Cartões/Fitas, Organizar e arrastar seguem iguais. */

type Item = Importado & { apoios: number; capaRemovida?: boolean };
const SEM = "__sem";
const VISTAS = ["cartoes", "fitas"] as const;
type Vista = (typeof VISTAS)[number];

/* Apoios de exemplo nos estudos publicáveis (o original mostra 0 em todos: dado fictício). */
const APOIOS: Record<string, number> = { c04: 12, c06: 7, c08: 3 };

/* Auto-save (lote G, item 9): as listas e os estudos (ordem, lista, título, publicável, capa) ficam guardados
   neste navegador. Os importados e os textos novos vêm de `importados` e entram no topo, como antes. */
type Lista = Grupo & { recolhido?: boolean };
const juntarListas = (base: Lista[]) => [...base, ...listasCriadas().filter((l) => !base.some((g) => g.id === l.id))];
const capasAtuais = new Map(CADERNOS.map((c) => [c.id, c.capa]));
const capasAnteriores = new Map([
  ["c03", "/charlie/proposta/capas/c03-pao-no-cofre.webp"],
  ["c05", "/charlie/proposta/capas/c05-casa-sobre-envelopes.webp"],
  ["c11", "/charlie/proposta/capas/c11-prensa-do-resumo.webp"],
]);
function juntarItens(base: Item[]) {
  const imp = importados();
  const deles = new Map(imp.map((c) => [c.id, c]));
  /* o que mudou no importado (título do texto novo, PDF salvo de novo) vale também aqui */
  const atualizados = base.map((i) => {
    const c = deles.get(i.id);
    /* O navegador pode guardar os exemplos de antes de terem capa. Atualize só a capa-padrão
       ausente ou antiga; uma imagem escolhida pelo aluno e a remoção explícita permanecem. */
    const padrao = capasAtuais.get(i.id);
    const capa = padrao && !i.capaRemovida && (!i.capa || i.capa === capasAnteriores.get(i.id)) ? padrao : i.capa;
    return c ? { ...i, capa, titulo: c.titulo, descricao: c.descricao, conteudo: c.conteudo, pdfUrl: c.pdfUrl, arquivo: c.arquivo, pdfFiel: c.pdfFiel } : { ...i, capa };
  });
  const novos = imp.filter((c) => !base.some((i) => i.id === c.id)).map((c) => ({ ...c, apoios: 0 }));
  return [...novos, ...atualizados];
}
/** O que o editor guardou por cima do estudo: o texto (a busca olha o texto atual), as notas e a posição de leitura,
    que vira o progresso do cartão (o `Ki` do zip: a posição guardada, senão o progresso). */
function comOQueFoiLido(i: Item): Item {
  const s = ler<EstudoSalvo>(chaveDoEstudo(i.id));
  const p = ler<PosicaoLeitura>(chaveDaPosicao(i.id));
  if (!s && !p) return i;
  return {
    ...i,
    ...(s ? { conteudo: s.html, notas: Object.keys(s.notas ?? {}).length || i.notas } : {}),
    ...(p ? { progresso: Math.round(p.pos * 100) } : {}),
  };
}

export function Biblioteca({ vazia = false }: { vazia?: boolean }) {
  const router = useRouter();
  /* Os importados (lote G, itens 4 e 5) entram no topo de "Sem coleção" ou na lista escolhida ao salvar. */
  /* o primeiro desenho é o dos exemplos (igual ao do servidor); o guardado entra logo depois de montar */
  const [grupos, setGrupos] = useGuardado<Lista[]>(vazia ? null : "biblioteca:listas", () => (vazia ? [] : GRUPOS), (s) => juntarListas(s ?? GRUPOS));
  const [itens, setItens] = useGuardado<Item[]>(
    vazia ? null : "biblioteca:estudos",
    () => (vazia ? [] : CADERNOS.map((c) => ({ ...c, apoios: APOIOS[c.id] ?? 0 }))),
    (s) => juntarItens(s ?? CADERNOS.map((c) => ({ ...c, apoios: APOIOS[c.id] ?? 0 }))),
  );
  const carregado = useCarregado();
  const lidos = useMemo(() => (carregado ? itens.map(comOQueFoiLido) : itens), [itens, carregado]);
  const [restaurar, setRestaurar] = useState(false);
  const [adicionar, setAdicionar] = useState(false);
  const [vista, setVista] = useState<Vista>("cartoes");
  const [organizar, setOrganizar] = useState(false);
  const [busca, setBusca] = useState("");
  const [novaLista, setNovaLista] = useState<{ aberto: boolean; nome: string }>({ aberto: false, nome: "" });
  const [editar, setEditar] = useState<Item | null>(null);
  const [capa, setCapa] = useState<Item | null>(null);
  const [apagar, setApagar] = useState<Item | null>(null);
  const [apagarLista, setApagarLista] = useState<Grupo | null>(null);
  const buscaRef = useRef<HTMLInputElement>(null);
  const continuarTrilho = useRef<HTMLUListElement>(null);
  const arrastando = useRef<string | null>(null);

  /* Vista guardada no navegador (conveniência), "/" foca a busca. */
  useEffect(() => {
    try {
      const v = localStorage.getItem("charlie:vista") as Vista | null;
      if (v && VISTAS.includes(v)) setVista(v);
    } catch {}
  }, []);
  const trocarVista = (v: Vista) => {
    setVista(v);
    try {
      localStorage.setItem("charlie:vista", v);
    } catch {}
  };
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement;
      if (e.key === "/" && !alvo.closest("input, textarea, [contenteditable]")) {
        e.preventDefault();
        buscaRef.current?.focus();
      }
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, []);

  const termo = busca.trim().toLowerCase();
  const visiveis = useMemo(
    () =>
      termo
        ? lidos.filter((i) => `${i.titulo} ${i.descricao ?? ""} ${i.conteudo.replace(/<[^>]+>/g, " ")}`.toLowerCase().includes(termo))
        : lidos,
    [lidos, termo],
  );
  const secoes = [...grupos.map((g) => ({ ...g, sem: false })), { id: SEM, nome: "Sem coleção", sem: true, recolhido: false }];
  const doGrupo = (id: string) => visiveis.filter((i) => (i.grupo ?? SEM) === id);
  const nomeDoGrupo = (id: string | null) => grupos.find((g) => g.id === id)?.nome ?? "Sem coleção";

  /* ---------- ações ---------- */
  const novoTexto = (grupo?: string) => router.push(`/proposta/charlie/editor?novo=1${grupo && grupo !== SEM ? `&lista=${grupo}` : ""}`);
  const criarLista = () => {
    const nome = novaLista.nome.trim();
    if (!nome) return;
    setGrupos((g) => [...g, { id: `g-${Date.now()}`, nome }]);
    setNovaLista({ aberto: false, nome: "" });
    toast(`Lista “${nome}” criada`);
  };
  /* "Adicionar documento" (o zip): o PDF abre no leitor "PDF fiel"; o resto vira estudo em "Sem coleção" e abre no
     editor. */
  const documentoPronto = (r: Pronto) => {
    if (r.tipo === "pdf") {
      setAdicionar(false);
      return router.push(`/proposta/charlie/pdf?id=${abrirNoLeitor(r.arquivo, urlDoArquivo(r.arquivo), r.titulo)}`);
    }
    const pdf = r.paginado;
    const e = estudoDeTexto(r.titulo, r.html, pdf ? { pdfUrl: urlDoArquivo(r.arquivo), arquivo: r.arquivo } : {});
    setItens((l) => juntarItens(l));
    setAdicionar(false);
    if (r.paginasPuladas > 0) {
      const v = r.paginasPuladas > 1;
      toast(`${r.paginasPuladas} página${v ? "s" : ""} pulada${v ? "s" : ""} por lentidão/erro; o restante foi importado normalmente.`);
    }
    router.push(`/proposta/charlie/editor?id=${e.id}`);
  };
  const mover = (id: string, grupo: string | null, antesDe?: string) =>
    setItens((l) => {
      const item = l.find((i) => i.id === id);
      if (!item) return l;
      const resto = l.filter((i) => i.id !== id);
      const novo = { ...item, grupo };
      const pos = antesDe ? resto.findIndex((i) => i.id === antesDe) : -1;
      if (pos < 0) return [...resto, novo];
      return [...resto.slice(0, pos), novo, ...resto.slice(pos)];
    });
  const moverLista = (id: string, d: -1 | 1) =>
    setGrupos((g) => {
      const i = g.findIndex((x) => x.id === id);
      const j = i + d;
      if (i < 0 || j < 0 || j >= g.length) return g;
      const n = [...g];
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });
  const alternarPublicavel = (it: Item) => {
    setItens((l) => l.map((i) => (i.id === it.id ? { ...i, publicavel: !i.publicavel } : i)));
    toast(it.publicavel ? "Agora é privado" : "Agora é publicável", {
      description: it.publicavel ? "Só você vê este estudo." : "Você pode publicar no Fórum quando quiser.",
    });
  };

  const arrastar = {
    inicio: (id: string) => (e: React.DragEvent) => {
      arrastando.current = id;
      e.dataTransfer.effectAllowed = "move";
    },
    sobre: (e: React.DragEvent) => {
      if (arrastando.current) e.preventDefault();
    },
    soltar: (grupo: string, antesDe?: string) => (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const id = arrastando.current;
      arrastando.current = null;
      if (!id || id === antesDe) return;
      const de = itens.find((i) => i.id === id)?.grupo ?? SEM;
      mover(id, grupo === SEM ? null : grupo, antesDe);
      if (de !== grupo) toast(`Movido para ${nomeDoGrupo(grupo === SEM ? null : grupo)}`);
    },
  };

  const vazio = itens.length === 0;
  /* Continuar: o que foi começado e não terminou, na ordem da biblioteca */
  const continuar = lidos.filter((i) => i.progresso > 0 && i.progresso < 100).slice(0, 4);
  const moverContinuar = (direcao: -1 | 1) => {
    const trilho = continuarTrilho.current;
    const cartao = trilho?.firstElementChild as HTMLElement | null;
    if (!trilho || !cartao) return;
    const passo = cartao.offsetWidth + parseFloat(getComputedStyle(trilho).columnGap || "0");
    const fim = Math.max(0, trilho.scrollWidth - trilho.clientWidth);
    const destino = direcao > 0
      ? trilho.scrollLeft >= fim - 2 ? 0 : Math.min(fim, trilho.scrollLeft + passo)
      : trilho.scrollLeft <= 2 ? fim : Math.max(0, trilho.scrollLeft - passo);
    trilho.scrollTo({ left: destino, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  /* as seções que aparecem e a largura de cada uma: as curtas (1 ou 2 estudos, em Cartões) aos pares; sozinha, larga */
  const visiveisSecoes = secoes.filter((s) => {
    const n = doGrupo(s.id).length;
    if (termo && n === 0) return false;
    if (s.sem && n === 0 && !organizar) return false;
    return true;
  });
  const meia = new Set<string>();
  if (!organizar && vista === "cartoes") {
    let par: string | null = null;
    for (const s of visiveisSecoes) {
      const n = doGrupo(s.id).length;
      const curta = n > 0 && n <= 2 && !(s.recolhido && !termo);
      if (curta && par) {
        meia.add(par).add(s.id);
        par = null;
      } else par = curta ? s.id : null;
    }
  }

  return (
    <div className="bib-bento flex flex-col gap-5 lg:gap-7">
      {/* Cabeçalho: título, busca, vista, Mais e a ação primária */}
      <header className="bloco-bib vidro-casa vidro-leve flex flex-col overflow-hidden rounded-painel-lg" data-bloco="cabeca">
        {/* A capa de topo da aba, à Notion (§148): faixa 3:1 no computador, 2:1 no celular, recorte central. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/charlie/proposta/abas/pensamentos-levantam-voo.webp" alt="" decoding="async" className="bib-capa-topo block w-full object-cover" />
        <div className="flex flex-col gap-5 px-5 py-5 lg:px-7 lg:py-6 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-col gap-1.5">
          <h1 className="t-titulo">Biblioteca de pensamentos</h1>
          <p className="t-legenda text-[14px] text-balance">Suas listas de estudos — o acervo de quem lê o tempo todo.</p>
        </div>

        {organizar ? (
          <div className="flex items-center gap-3">
            <p className="t-legenda">Reordene ou apague listas.</p>
            <button type="button" className={btn.primario} onClick={() => setOrganizar(false)}>
              Concluir
            </button>
          </div>
        ) : (
          !vazio && (
            <div className="flex flex-wrap items-center gap-2 xl:flex-nowrap">
              <label className="relative order-first flex h-10 w-full items-center gap-2 rounded-controle bg-controle-sec px-3 text-muted-foreground transition-colors focus-within:bg-card focus-within:shadow-[0_0_0_3px_color-mix(in_srgb,var(--ring)_18%,transparent)] hover:bg-controle-sec-hover sm:w-64 lg:order-none">
                <Search size={16} strokeWidth={1.75} aria-hidden />
                <input
                  ref={buscaRef}
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  placeholder="Buscar nos seus estudos"
                  aria-label="Buscar nos seus estudos"
                  data-sem-anel
                  className="h-full min-w-0 flex-1 bg-transparent text-[14px] text-foreground outline-none placeholder:text-muted-foreground"
                />
                {busca ? (
                  <button type="button" aria-label="Limpar a busca" onClick={() => setBusca("")} className="alvo -mr-1 rounded-full p-1 hover:text-foreground">
                    <X size={14} />
                  </button>
                ) : (
                  <kbd className="kbd-casa">/</kbd>
                )}
              </label>

            </div>
          )
        )}
        </div>
      </header>

      {!vazio && !termo && !organizar && continuar.length > 0 && (
        <BlocoBento
          titulo="Continuar"
          superficie="papel"
          extra={continuar.length}
          corpo="pb-5 lg:pb-7"
          data="continuar"
          acao={continuar.length > 1 && (
            <>
              <button type="button" className={btn.icone} aria-label="Estudo anterior" aria-controls="biblioteca-continuar-trilho" onClick={() => moverContinuar(-1)}>
                <ChevronLeft size={20} strokeWidth={1.75} aria-hidden />
              </button>
              <button type="button" className={btn.icone} aria-label="Próximo estudo" aria-controls="biblioteca-continuar-trilho" onClick={() => moverContinuar(1)}>
                <ChevronRight size={20} strokeWidth={1.75} aria-hidden />
              </button>
            </>
          )}
        >
          <ul id="biblioteca-continuar-trilho" ref={continuarTrilho} className="bib-continuar-trilho">
            {continuar.map((it) => (
              <li key={it.id} className="bib-continuar-item">
                <Link href={hrefDe(it)} className="bib-continuar-link group/continuar" aria-label={`Continuar ${it.titulo}, ${it.progresso}% lido`}>
                  <span className="bib-continuar-capa">
                    {it.capa ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={it.capa} alt="" loading="lazy" className="size-full object-cover transition-transform duration-500 ease-(--ease-out) group-hover/continuar:scale-[1.035]" />
                    ) : (
                      <CapaDePapel titulo={it.titulo} />
                    )}
                  </span>
                  <span className="bib-continuar-titulo card-j-titulo">{it.titulo}</span>
                  <span className="bib-continuar-progresso">
                    <span className="h-1 flex-1 rounded-full bg-controle-sec" aria-hidden>
                      <span className="block h-full rounded-full bg-[var(--progresso,var(--primary))]" style={{ width: `${it.progresso}%` }} />
                    </span>
                    <span className="card-j-rodape"><Progresso valor={it.progresso} solto /></span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </BlocoBento>
      )}

      {vazio ? (
        <section className="bloco-bib painel-vidro flex flex-col items-center gap-5 rounded-painel-lg px-5 py-10 text-center lg:py-12">
          <IlustracaoCharlie tamanho={176} />
          <div className="flex max-w-md flex-col gap-2">
            <h2 className="t-subtitulo">Sua biblioteca começa aqui</h2>
            <p className="t-corpo">Crie seu primeiro texto ou adicione um PDF — cada estudo vira um card com progresso, notas e mapas.</p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <button type="button" className={btn.primario} onClick={() => novoTexto()}>
              <Plus size={18} strokeWidth={1.75} /> Novo texto
            </button>
            <button type="button" className={btn.secundario} onClick={() => setAdicionar(true)}>
              <FileText size={16} strokeWidth={1.75} /> Adicionar PDF
            </button>
          </div>
        </section>
      ) : termo && visiveis.length === 0 ? (
        <section className="bloco-bib superficie-casa flex flex-col items-center gap-2 rounded-painel-lg px-5 py-16 text-center">
          <Search size={22} strokeWidth={1.25} className="text-muted-foreground" aria-hidden />
          <h2 className="t-card">Nada encontrado</h2>
          <p className="t-legenda max-w-sm">A busca olha o título, a descrição e o texto dos seus estudos.</p>
        </section>
      ) : (
        <>
        {/* J13–J15 (§308): a barra das vistas e do Novo texto colada ao grid, para ver a lista mudar ao trocar a vista;
            a fileira avulsa "Suas listas" saiu (J14): as listas são os blocos logo abaixo. */}
        {!organizar && (
          <div className="bib-barra -mb-1 flex items-center justify-end gap-2 sm:justify-between lg:-mb-3" data-bloco="barra">
            <p className="t-legenda num m-0 px-1 text-[13px] max-sm:hidden">
              {visiveisSecoes.length} {visiveisSecoes.length === 1 ? "lista" : "listas"} · {visiveis.length} {visiveis.length === 1 ? "estudo" : "estudos"}
            </p>
            <div className="flex items-center gap-2">
              <div role="radiogroup" aria-label="Vista" className="inline-flex h-10 items-center rounded-controle bg-controle-sec p-1">
                {(
                  [
                    ["cartoes", "Cartões", LayoutGrid],
                    ["fitas", "Fitas", List],
                  ] as const
                ).map(([id, nome, Icone]) => (
                  <Tooltip key={id}>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={vista === id}
                        aria-label={nome}
                        onClick={() => trocarVista(id)}
                        className={cn(
                          "alvo inline-flex h-8 w-9 items-center justify-center rounded-[8px] transition-[background-color,color,box-shadow]",
                          vista === id ? "bg-card text-foreground shadow-suave" : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        <Icone size={16} strokeWidth={1.75} />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>{nome}</TooltipContent>
                  </Tooltip>
                ))}
              </div>

              <DropdownMenu>
                <DropdownMenuTrigger className={btn.secundario}>
                  Mais
                  <ChevronDown size={16} strokeWidth={1.75} className="-mr-1 text-muted-foreground" aria-hidden />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" sideOffset={8} className={vidroMenu}>
                  <DropdownMenuItem className={itemMenu} onSelect={() => setAdicionar(true)}>
                    <FileText strokeWidth={1.75} /> Adicionar PDF
                  </DropdownMenuItem>
                  <DropdownMenuItem className={itemMenu} onSelect={() => setNovaLista({ aberto: true, nome: "" })}>
                    <Plus strokeWidth={1.75} /> Nova lista
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="mx-1 bg-linha-sutil" />
                  <DropdownMenuItem className={itemMenu} onSelect={() => setOrganizar(true)}>
                    <ListOrdered strokeWidth={1.75} /> Organizar
                  </DropdownMenuItem>
                  <DropdownMenuItem className={itemMenu} onSelect={() => setRestaurar(true)}>
                    <RotateCcw strokeWidth={1.75} /> Restaurar exemplos
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <button type="button" className={btn.primario} onClick={() => novoTexto()}>
                <IconeVivo icone={Plus} tamanho={18} anim="pulsar" />
                Novo texto
              </button>
            </div>
          </div>
        )}
        <div className={cn("grid grid-cols-1", organizar ? "gap-2" : "gap-5 lg:grid-cols-2 lg:gap-7")}>
          {secoes.map((s, idx) => {
            const lista = doGrupo(s.id);
            if (termo && lista.length === 0) return null;
            if (s.sem && lista.length === 0 && !organizar) return null;
            const recolhido = !termo && (organizar || s.recolhido);
            return (
              <section
                key={s.id}
                id={`bloco-${s.id}`}
                aria-labelledby={`lista-${s.id}`}
                onDragOver={arrastar.sobre}
                onDrop={arrastar.soltar(s.id)}
                className={cn(
                  "bloco-bib flex min-w-0 flex-col",
                  organizar ? "" : "painel-vidro gap-6 rounded-painel-lg px-5 pt-4 pb-6 lg:gap-7 lg:px-8 lg:pt-6 lg:pb-8",
                  !organizar && recolhido && "pb-4 lg:pb-6",
                  !meia.has(s.id) && "lg:col-span-2",
                )}
                data-bloco="lista"
              >
                <div className={cn("flex min-h-12 items-center gap-3", organizar && "rounded-controle bg-card px-3 py-2")}>
                  {!organizar && <IconeDoBloco icone={s.sem ? FileText : Library} tom={s.sem ? "neutro" : "verde"} tamanho={32} />}
                  <button
                    type="button"
                    disabled={organizar}
                    aria-expanded={!recolhido}
                    onClick={() => setGrupos((g) => g.map((x) => (x.id === s.id ? { ...x, recolhido: !x.recolhido } : x)))}
                    className="group/lista -ml-1 flex min-w-0 items-baseline gap-2.5 rounded-controle px-1 py-0.5 text-left disabled:cursor-default"
                  >
                    <h2 id={`lista-${s.id}`} className={cn("min-w-0 text-[15px] leading-tight font-semibold text-balance text-foreground lg:text-[16px]", s.sem && "text-muted-foreground")}>
                      {s.nome}
                    </h2>
                    <span className="t-legenda num shrink-0">
                      {lista.length} {lista.length === 1 ? "estudo" : "estudos"}
                    </span>
                    {!organizar && (
                      <ChevronDown
                        size={16}
                        strokeWidth={1.75}
                        aria-hidden
                        className={cn("shrink-0 self-center text-muted-foreground transition-transform", recolhido && "-rotate-90")}
                      />
                    )}
                  </button>
                  <div className="ml-auto flex items-center gap-0.5">
                    {organizar && !s.sem ? (
                      <>
                        <button type="button" className={btn.iconeSm} aria-label={`Mover ${s.nome} para cima`} disabled={idx === 0} onClick={() => moverLista(s.id, -1)}>
                          <ArrowUp size={16} strokeWidth={1.75} />
                        </button>
                        <button
                          type="button"
                          className={btn.iconeSm}
                          aria-label={`Mover ${s.nome} para baixo`}
                          disabled={idx === grupos.length - 1}
                          onClick={() => moverLista(s.id, 1)}
                        >
                          <ArrowDown size={16} strokeWidth={1.75} />
                        </button>
                        <button type="button" className={cn(btn.iconeSm, "hover:text-destructive")} aria-label={`Apagar ${s.nome}`} onClick={() => setApagarLista(s)}>
                          <Trash2 size={16} strokeWidth={1.75} />
                        </button>
                      </>
                    ) : (
                      !organizar && (
                        <>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <button type="button" className={btn.iconeSm} aria-label={`Novo estudo nesta lista: ${s.nome}`} onClick={() => novoTexto(s.id)}>
                                <Plus size={16} strokeWidth={1.75} />
                              </button>
                            </TooltipTrigger>
                            <TooltipContent>Novo estudo nesta lista</TooltipContent>
                          </Tooltip>
                          {!s.sem && (
                            <DropdownMenu>
                              <DropdownMenuTrigger className={btn.iconeSm} aria-label={`Ações da lista ${s.nome}`}>
                                <Ellipsis size={16} strokeWidth={1.75} />
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" sideOffset={6} className={vidroMenu}>
                                <DropdownMenuItem className={itemMenu} disabled={idx === 0} onSelect={() => moverLista(s.id, -1)}>
                                  <ArrowUp strokeWidth={1.75} /> Mover para cima
                                </DropdownMenuItem>
                                <DropdownMenuItem className={itemMenu} disabled={idx === grupos.length - 1} onSelect={() => moverLista(s.id, 1)}>
                                  <ArrowDown strokeWidth={1.75} /> Mover para baixo
                                </DropdownMenuItem>
                                <DropdownMenuSeparator className="mx-1 bg-linha-sutil" />
                                <DropdownMenuItem className={itemMenu} variant="destructive" onSelect={() => setApagarLista(s)}>
                                  <Trash2 strokeWidth={1.75} /> Apagar lista inteira
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </>
                      )
                    )}
                  </div>
                </div>

                {!recolhido &&
                  (lista.length === 0 ? (
                    <p className="t-legenda rounded-painel border border-dashed border-foreground/12 px-4 py-6 text-center">Arraste um estudo para cá</p>
                  ) : vista === "cartoes" ? (
                    <ul className="bib-cartoes grid grid-cols-1 gap-5 sm:gap-6 lg:gap-x-6 lg:gap-y-7">
                      {lista.map((it) => (
                        <li key={it.id} draggable onDragStart={arrastar.inicio(it.id)} onDragOver={arrastar.sobre} onDrop={arrastar.soltar(s.id, it.id)}>
                          <Cartao it={it} menu={<MenuEstudo it={it} grupos={grupos} onMover={mover} onEditar={setEditar} onCapa={setCapa} onApagar={setApagar} onPublicavel={alternarPublicavel} />} />
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <ul className="flex flex-col gap-1.5">
                      {lista.map((it) => (
                        <li key={it.id} draggable onDragStart={arrastar.inicio(it.id)} onDragOver={arrastar.sobre} onDrop={arrastar.soltar(s.id, it.id)}>
                          <Fita it={it} menu={<MenuEstudo it={it} grupos={grupos} onMover={mover} onEditar={setEditar} onCapa={setCapa} onApagar={setApagar} onPublicavel={alternarPublicavel} />} />
                        </li>
                      ))}
                    </ul>
                  ))}
              </section>
            );
          })}
          {!organizar && <RotuloExemplo>Estudos de exemplo, fictícios (biblioteca de demonstração do Charlie).</RotuloExemplo>}
        </div>
        </>
      )}

      {/* ---------- Diálogos ---------- */}
      <Dialog open={novaLista.aberto} onOpenChange={(a) => setNovaLista((n) => ({ ...n, aberto: a }))}>
        <DialogContent className={vidroDialogo}>
          <DialogHeader className="gap-1.5">
            <DialogTitle className="t-subtitulo">Criar nova lista</DialogTitle>
            <DialogDescription className="t-legenda">Crie uma categoria para agrupar seus estudos — por tema, projeto ou disciplina.</DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              criarLista();
            }}
            className="flex flex-col gap-5"
          >
            <Campo rotulo="Nome da lista">
              <input
                autoFocus
                value={novaLista.nome}
                onChange={(e) => setNovaLista((n) => ({ ...n, nome: e.target.value }))}
                placeholder="Ex.: História Econômica, Teologia, Copywriting…"
                className={campo}
              />
            </Campo>
            <DialogFooter className="-mx-6 -mb-6 rounded-b-painel-lg border-t border-linha-sutil bg-transparent px-6 py-4">
              <button type="button" className={btn.fantasma} onClick={() => setNovaLista({ aberto: false, nome: "" })}>
                Cancelar
              </button>
              <button type="submit" className={btn.primario} disabled={!novaLista.nome.trim()}>
                Criar lista
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <EditarEstudo
        it={editar}
        aoFechar={() => setEditar(null)}
        aoSalvar={(t, d) => {
          setItens((l) => l.map((i) => (i.id === editar?.id ? { ...i, titulo: t, descricao: d || null } : i)));
          if (editar) atualizarImportado(editar.id, { titulo: t, descricao: d || null });
          setEditar(null);
        }}
      />

      <Dialog open={!!capa} onOpenChange={(a) => !a && setCapa(null)}>
        <DialogContent className={vidroDialogo}>
          <DialogHeader className="gap-1.5">
            <DialogTitle className="t-subtitulo">Capa do estudo</DialogTitle>
            <DialogDescription className="t-legenda">Ctrl+V · arquivo do computador</DialogDescription>
          </DialogHeader>
          {capa && (
            <div className="flex flex-col gap-3">
              <div className="relative aspect-[16/10] overflow-hidden rounded-[12px] bg-muted">
                {capa.capa ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={capa.capa} alt="" className="size-full cursor-grab object-cover" />
                ) : (
                  <CapaDePapel titulo={capa.titulo} />
                )}
                <span className="absolute bottom-2 left-2 rounded-full bg-black/55 px-2 py-0.5 text-[11px] text-white">arraste para enquadrar</span>
              </div>
              <p className="t-legenda">A imagem é comprimida e guardada com o seu estudo.</p>
            </div>
          )}
          <DialogFooter className="-mx-6 -mb-6 flex-row justify-between rounded-b-painel-lg border-t border-linha-sutil bg-transparent px-6 py-4 sm:justify-between">
            <button
              type="button"
              className={cn(btn.fantasma, "hover:text-destructive")}
              disabled={!capa?.capa}
              onClick={() => {
                setItens((l) => l.map((i) => (i.id === capa?.id ? { ...i, capa: null, capaRemovida: true } : i)));
                setCapa(null);
              }}
            >
              Remover imagem
            </button>
            <button type="button" className={btn.primario} onClick={() => toast("Escolher arquivo (na proposta, sem upload)")}>
              Buscar arquivo…
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <RestaurarExemplos aberto={restaurar} aoFechar={() => setRestaurar(false)} />

      <AdicionarDocumento aberto={adicionar} aoFechar={() => setAdicionar(false)} aoPronto={documentoPronto} pdfNoLeitor />

      <Confirmar
        aberto={!!apagar}
        titulo="Apagar estudo"
        texto={apagar ? `“${apagar.titulo}” sai da biblioteca. Tem certeza?` : ""}
        acao="Apagar estudo"
        aoFechar={() => setApagar(null)}
        aoConfirmar={() => {
          setItens((l) => l.filter((i) => i.id !== apagar?.id));
          if (apagar) {
            apagarImportado(apagar.id);
            esquecer(chaveDoEstudo(apagar.id));
            esquecer(chaveDaPosicao(apagar.id));
          }
          setApagar(null);
        }}
      />
      <Confirmar
        aberto={!!apagarLista}
        titulo="Apagar a lista inteira?"
        texto={apagarLista ? `Os estudos de “${apagarLista.nome}” vão para Sem coleção.` : ""}
        acao="Apagar lista"
        aoFechar={() => setApagarLista(null)}
        aoConfirmar={() => {
          const id = apagarLista?.id;
          setGrupos((g) => g.filter((x) => x.id !== id));
          if (id) apagarListaCriada(id);
          setItens((l) => l.map((i) => (i.grupo === id ? { ...i, grupo: null } : i)));
          setApagarLista(null);
        }}
      />
    </div>
  );
}

/* ---------- Peças ---------- */

const campo =
  "h-10 w-full rounded-controle border border-transparent bg-controle-sec px-3 text-[14px] text-foreground outline-none transition-colors placeholder:text-muted-foreground hover:bg-controle-sec-hover focus:border-ring/50 focus:bg-card";

function Campo({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[13px] font-medium text-foreground">{rotulo}</span>
      {children}
    </label>
  );
}

/** Sem imagem: papel com a inicial em Fraunces (no lugar do degradê chapado, que parecia erro). */
function CapaDePapel({ titulo }: { titulo: string }) {
  return (
    <div
      className="flex size-full items-end bg-muted p-4"
      style={{ backgroundImage: "repeating-linear-gradient(180deg, transparent 0 21px, color-mix(in srgb, var(--foreground) 7%, transparent) 21px 22px)", backgroundPosition: "0 14px" }}
      aria-hidden
    >
      <span className="font-display text-[56px] leading-none text-destaque/35 italic">{titulo.trim().charAt(0) || "·"}</span>
    </div>
  );
}

const ROTULO_TIPO: Record<Item["tipo"], string | null> = { texto: null, pdf: "PDF", video: "Vídeo" };

function Meta({ it, className }: { it: Item; className?: string }) {
  const min = minutosDeLeitura(it.conteudo || "<p>.</p>");
  return (
    <p className={cn("t-legenda num flex flex-wrap items-center gap-x-3 gap-y-1", className)}>
      <span className="inline-flex items-center gap-1" title="Anotações">
        <MessageSquareText size={13} strokeWidth={1.75} aria-hidden />
        {it.notas} <span className="sr-only sm:not-sr-only">{it.notas === 1 ? "nota" : "notas"}</span>
      </span>
      <span className="inline-flex items-center gap-1" title="Apoios no Fórum">
        <ThumbsUp size={13} strokeWidth={1.75} aria-hidden />
        {it.apoios} <span className="sr-only sm:not-sr-only">{it.apoios === 1 ? "apoio" : "apoios"}</span>
      </span>
      <span className="inline-flex items-center gap-1" title="Tempo de leitura">
        <Clock size={13} strokeWidth={1.75} aria-hidden />
        {min} min
      </span>
      {it.publicavel ? (
        <span className="inline-flex items-center gap-1 text-destaque">
          <Globe size={13} strokeWidth={1.75} aria-hidden /> Publicável
        </span>
      ) : (
        <span className="inline-flex items-center gap-1" title="Privado">
          <Lock size={12} strokeWidth={1.75} aria-hidden />
          <span className="sr-only">Privado</span>
        </span>
      )}
    </p>
  );
}

function Progresso({ valor, className, solto = false }: { valor: number; className?: string; solto?: boolean }) {
  /* solto: dentro do rodapé do card do Figma (§379), herda a letra e a cor dele */
  return (
    <span className={cn(solto ? "shrink-0" : "t-legenda num shrink-0", valor === 100 && "text-foreground", className)}>
      {valor === 0 ? "novo" : valor === 100 ? "lido" : `${valor}%`}
    </span>
  );
}

/* O PDF salvo do leitor "PDF fiel" abre no leitor; o resto, no editor. */
const hrefDe = (it: Item) => ("pdfFiel" in it && it.pdfFiel ? `/proposta/charlie/pdf?id=${it.id}` : `/proposta/charlie/editor?id=${it.id}`);

function Cartao({ it, menu }: { it: Item; menu: React.ReactNode }) {
  const href = hrefDe(it);
  const tipo = ROTULO_TIPO[it.tipo];
  /* Um cartão por pensamento (§148), no card do Figma (§379, .card-j em ui-casa.css): a capa recuada e arredondada
     em cima, o título na serifa e a meta no rodapé dela; a mesma ordem de antes (título e progresso, descrição, meta). */
  return (
    <article className="bib-cartao card-j group/cartao relative flex h-full flex-col">
      <Link href={href} aria-label={`Entrar para ler: ${it.titulo}`} className="card-j-capa relative block bg-muted">
        <div className="size-full transition-transform duration-300 ease-(--ease-out) group-hover/cartao:scale-[1.03]">
          {it.capa ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={it.capa} alt="" loading="lazy" className="size-full object-cover" />
          ) : (
            <CapaDePapel titulo={it.titulo} />
          )}
        </div>
        {tipo && <span className="absolute top-3 left-3 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-medium text-white">{tipo}</span>}
        {/* Progresso de leitura: barra de 3 px colada ao pé da capa */}
        <span className="absolute inset-x-0 bottom-0 h-[3px] bg-black/10" aria-hidden>
          <span className="block h-full bg-[var(--progresso,var(--primary))]" style={{ width: `${it.progresso}%` }} />
        </span>
        <span className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-end bg-gradient-to-t from-black/65 via-black/15 to-transparent px-4 pt-12 pb-4 text-white opacity-0 transition-opacity duration-200 group-hover/cartao:opacity-100 group-focus-within/cartao:opacity-100">
          <span className="inline-flex items-center gap-1.5 border-b border-white/70 pb-0.5 text-[13px] font-medium">
            Entrar para ler <ArrowUpRight size={15} strokeWidth={1.75} aria-hidden />
          </span>
        </span>
      </Link>
      <div className="bib-cartao-menu absolute opacity-0 transition-opacity group-focus-within/cartao:opacity-100 group-hover/cartao:opacity-100 has-[[data-state=open]]:opacity-100 [@media(hover:none)]:opacity-100">
        {menu}
      </div>
      <div className="card-j-corpo flex flex-1 flex-col">
        <div className="flex items-start gap-4">
          <h3 className="card-j-titulo min-w-0 flex-1">
            <Link href={href} className="hover:underline hover:decoration-foreground/25 hover:underline-offset-4">
              {it.titulo}
            </Link>
          </h3>
          <span className="card-j-rodape shrink-0 pt-[0.2em]">
            <Progresso valor={it.progresso} solto />
          </span>
        </div>
        {it.descricao && <p className="bib-cartao-desc line-clamp-3">{it.descricao}</p>}
        <MetaCard it={it} />
      </div>
    </article>
  );
}

/* A meta no rodapé do card do Figma (§379): os mesmos itens e a mesma ordem da Meta, nos ícones de 26 × k, 8 × k
   entre o ícone e o número e 24 × k entre os grupos; o apoio na tinta a 64% com o polegar verde. */
function MetaCard({ it }: { it: Item }) {
  const min = minutosDeLeitura(it.conteudo || "<p>.</p>");
  return (
    <p className="card-j-rodape bib-cartao-meta mt-auto">
      <span title="Anotações">
        <MessageSquareText strokeWidth={2} aria-hidden />
        {it.notas} {it.notas === 1 ? "nota" : "notas"}
      </span>
      <span className="card-j-apoio" title="Apoios no Fórum">
        <ThumbsUp strokeWidth={2} aria-hidden />
        {it.apoios} {it.apoios === 1 ? "apoio" : "apoios"}
      </span>
      {/* o cadeado junto do tempo (8 × k), para os quatro caberem numa linha no card de 296 px */}
      <span>
        <span className="inline-flex items-center gap-[inherit]" title="Tempo de leitura">
          <Clock strokeWidth={2} aria-hidden />
          {min} min
        </span>
        {!it.publicavel && (
          <span className="inline-flex" title="Privado">
            <Lock strokeWidth={2} aria-hidden />
            <span className="sr-only">Privado</span>
          </span>
        )}
      </span>
      {it.publicavel && (
        <span className="text-destaque">
          <Globe strokeWidth={2} aria-hidden className="!text-destaque" /> Publicável
        </span>
      )}
    </p>
  );
}

function Fita({ it, menu }: { it: Item; menu: React.ReactNode }) {
  const [aberta, setAberta] = useState(false);
  const tipo = ROTULO_TIPO[it.tipo];
  return (
    <article className={cn("group/fita rounded-painel transition-colors", aberta ? "bg-card" : "hover:bg-card/70")}>
      <div className="flex items-center gap-3 px-2 py-2 sm:px-3">
        <GripVertical size={16} strokeWidth={1.5} className="hidden shrink-0 cursor-grab text-muted-foreground/60 sm:block" aria-label="Arraste para reordenar" />
        <div className="relative size-11 shrink-0 overflow-hidden rounded-[10px] bg-muted">
          {it.capa ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={it.capa} alt="" loading="lazy" className="size-full object-cover" />
          ) : (
            <span className="flex size-full items-center justify-center font-display text-[20px] text-foreground/25 italic" aria-hidden>
              {it.titulo.charAt(0)}
            </span>
          )}
        </div>
        <button type="button" onClick={() => setAberta((a) => !a)} aria-expanded={aberta} className="flex min-w-0 flex-1 items-center gap-4 text-left">
          <span className="min-w-0 flex-1">
            <span className="t-card block truncate font-display !font-medium tracking-[-0.03em]">{it.titulo}</span>
            <span className="t-legenda block truncate md:hidden">
              {tipo ? `${tipo} · ` : ""}
              {it.progresso === 0 ? "novo" : `${it.progresso}%`}
            </span>
          </span>
          <span className="hidden w-36 shrink-0 items-center gap-2.5 md:flex">
            <span className="h-1 flex-1 rounded-full bg-controle-sec">
              <span className="block h-full rounded-full bg-[var(--progresso,var(--primary))]" style={{ width: `${it.progresso}%` }} />
            </span>
            <Progresso valor={it.progresso} className="w-8 text-right" />
          </span>
          <Meta it={it} className="hidden shrink-0 lg:flex" />
          <ChevronDown size={16} strokeWidth={1.75} className={cn("shrink-0 text-muted-foreground transition-transform", aberta && "rotate-180")} aria-hidden />
        </button>
        <div className="shrink-0">{menu}</div>
      </div>
      {aberta && (
        <div className="entra flex flex-col gap-3 px-3 pb-3 sm:flex-row sm:items-end sm:justify-between sm:pl-[88px]">
          <div className="flex flex-col gap-1.5">
            {it.descricao && <p className="t-corpo max-w-prose">{it.descricao}</p>}
            <Meta it={it} className="lg:hidden" />
          </div>
          <Link href={hrefDe(it)} className={cn(btn.secundario, "self-start sm:self-auto")}>
            <IconeVivo icone={BookOpen} tamanho={16} /> Entrar para ler
          </Link>
        </div>
      )}
    </article>
  );
}

function MenuEstudo({
  it,
  grupos,
  onMover,
  onEditar,
  onCapa,
  onApagar,
  onPublicavel,
}: {
  it: Item;
  grupos: Grupo[];
  onMover: (id: string, grupo: string | null) => void;
  onEditar: (it: Item) => void;
  onCapa: (it: Item) => void;
  onApagar: (it: Item) => void;
  onPublicavel: (it: Item) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Ações do estudo ${it.titulo}`}
        className="alvo inline-flex size-8 items-center justify-center rounded-full bg-card/90 text-foreground shadow-suave transition-colors hover:bg-card data-[state=open]:bg-card"
      >
        <Ellipsis size={16} strokeWidth={1.75} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={6} className={vidroMenu}>
        <DropdownMenuItem className={itemMenu} onSelect={() => onEditar(it)}>
          <PencilLine strokeWidth={1.75} /> Editar título e descrição
        </DropdownMenuItem>
        <DropdownMenuItem className={itemMenu} onSelect={() => onCapa(it)}>
          <ImageIcon strokeWidth={1.75} /> Editar capa
        </DropdownMenuItem>
        <DropdownMenuItem className={itemMenu} onSelect={() => onPublicavel(it)}>
          {it.publicavel ? <Lock strokeWidth={1.75} /> : <Globe strokeWidth={1.75} />}
          {it.publicavel ? "Tornar privado" : "Tornar publicável"}
        </DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger className={itemMenu}>
            <FolderInput strokeWidth={1.75} /> Mover estudo
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className={vidroMenu}>
            {[...grupos, { id: null as string | null, nome: "Sem coleção" }].map((g) => (
              <DropdownMenuItem key={g.id ?? "sem"} className={itemMenu} disabled={(it.grupo ?? null) === g.id} onSelect={() => onMover(it.id, g.id)}>
                {g.nome}
              </DropdownMenuItem>
            ))}
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSeparator className="mx-1 bg-linha-sutil" />
        <DropdownMenuItem className={itemMenu} variant="destructive" onSelect={() => onApagar(it)}>
          <Trash2 strokeWidth={1.75} /> Apagar estudo
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function EditarEstudo({ it, aoFechar, aoSalvar }: { it: Item | null; aoFechar: () => void; aoSalvar: (titulo: string, desc: string) => void }) {
  const [titulo, setTitulo] = useState("");
  const [desc, setDesc] = useState("");
  useEffect(() => {
    setTitulo(it?.titulo ?? "");
    setDesc(it?.descricao ?? "");
  }, [it]);
  return (
    <Dialog open={!!it} onOpenChange={(a) => !a && aoFechar()}>
      <DialogContent className={vidroDialogo}>
        <DialogHeader>
          <DialogTitle className="t-subtitulo">Editar estudo</DialogTitle>
          <DialogDescription className="sr-only">Título e descrição do estudo</DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (titulo.trim()) aoSalvar(titulo.trim(), desc.trim());
          }}
        >
          <Campo rotulo="Título do estudo">
            <input autoFocus value={titulo} onChange={(e) => setTitulo(e.target.value)} className={campo} />
          </Campo>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-foreground">Descrição</span>
            <textarea
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              rows={3}
              placeholder="Uma linha ou duas que descrevem o estudo — vira o subtítulo do card."
              className={cn(campo, "h-auto resize-none rounded-painel py-2.5 leading-normal")}
            />
          </label>
          <DialogFooter className="-mx-6 -mb-6 rounded-b-painel-lg border-t border-linha-sutil bg-transparent px-6 py-4">
            <button type="button" className={btn.fantasma} onClick={aoFechar}>
              Cancelar
            </button>
            <button type="submit" className={btn.primario}>
              Salvar estudo
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Confirmar({
  aberto,
  titulo,
  texto,
  acao,
  aoFechar,
  aoConfirmar,
}: {
  aberto: boolean;
  titulo: string;
  texto: string;
  acao: string;
  aoFechar: () => void;
  aoConfirmar: () => void;
}) {
  return (
    <Dialog open={aberto} onOpenChange={(a) => !a && aoFechar()}>
      <DialogContent className={vidroDialogo} showCloseButton={false}>
        <DialogHeader className="gap-1.5">
          <DialogTitle className="t-subtitulo">{titulo}</DialogTitle>
          <DialogDescription className="t-corpo">{texto}</DialogDescription>
        </DialogHeader>
        <DialogFooter className="-mx-6 -mb-6 rounded-b-painel-lg border-t border-linha-sutil bg-transparent px-6 py-4">
          <button type="button" className={btn.fantasma} onClick={aoFechar}>
            Cancelar
          </button>
          <button type="button" className={cn(btn.primario, "bg-destructive text-white hover:bg-destructive/90")} onClick={aoConfirmar}>
            {acao}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
