"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BookmarkCheck, BookmarkPlus } from "lucide-react";
import { cn } from "@/lib/utils";
import { SimboloCasa, SimboloCharlie, SimboloForum } from "@/components/casa";
import { achar, arteDa, capa, curta, metaColecao, metaFolha, rotuloDe, titulo } from "../../inicio/_dados/catalogo";
import { CapaArte } from "../../inicio/_ui/CapaArte";
import { useSalvos } from "../../inicio/_dados/salvos";
import type { Conteudo } from "../../inicio/_dados/tipos";
import { DISCUSSOES } from "../../forum/_dados/forum";
import { rotaDiscussao, rotaPost } from "../../forum/_ui/Colunas";
import { useForum } from "../../forum/_ui/estado";
import { area, autor, tempo } from "../../forum/_ui/formato";
import { Avatar } from "../../forum/_ui/Pessoa";
import { PONTES, ROTAS_PROPOSTA } from "../../_casca/rotas";
import { useCarregado } from "../../charlie/_dados/guardado";
import { favoritarMapa, guardarMapa, indiceMapas, mapaDe, useIndiceMapas } from "../../charlie/_dados/mapas";
import { CADERNOS } from "../../charlie/_dados/biblioteca";
import { mapaDoHtml } from "../../charlie/_ui/mapa/gerar";
import { MiniaturaMapa } from "../../charlie/_ui/mapa/Miniatura";

/* Salvos (T-024, #23, pedido 132): uma tela só, fora do Perfil e sempre no escuro (a casca lê /proposta/salvos como a
   frente "salvos", noite como o Início e as Aulas). Filtros por origem, cada um com o ícone da frente no menu do topo:
   Minha Casa (as aulas e coleções salvas, de inicio/_dados/salvos.ts), Charlie e Fórum (os posts e as discussões salvas
   do estado do Fórum, a mesma fonte da tela Salvos do Fórum). Charlie: os mapas mentais com estrela em "Meus mapas"
   (§146; o índice `mapas:indice` do Charlie, sem duplicar dado). A aba Salvos das Aulas usa a <ListaDeSalvos origem="casa">.
   Textos: "O que você guardou para depois. Só você vê esta lista.", "Você ainda não salvou nada." e os toasts são os do
   Fórum; o resto é texto proposto (§72), marcado abaixo. */

export type Origem = "casa" | "charlie" | "forum";
type Filtro = "tudo" | Origem;

const ORIGENS: { id: Origem; nome: string }[] = [
  { id: "casa", nome: "Minha Casa" },
  { id: "charlie", nome: "Charlie" },
  { id: "forum", nome: "Fórum" },
];
const FILTROS: Filtro[] = ["tudo", "casa", "charlie", "forum"];
const ehFiltro = (s: string | null): s is Filtro => !!s && (FILTROS as string[]).includes(s);

/** O ícone de cada origem: os mesmos do menu do topo (a casa, a poltrona do Charlie e as colunas do Fórum, do Figma, §136). */
export function IconeOrigem({ origem, tamanho = 16, className }: { origem: Origem; tamanho?: 16 | 18; className?: string }) {
  if (origem === "casa") return <SimboloCasa tamanho={tamanho} className={className} />;
  if (origem === "charlie") return <SimboloCharlie tamanho={tamanho} className={className} />;
  return <SimboloForum tamanho={tamanho} className={className} />;
}

type ItemSalvo = {
  chave: string;
  origem: Origem;
  titulo: string;
  meta: string[];
  href: string;
  /** a miniatura: a capa da aula, o autor do post */
  midia: React.ReactNode;
  salvo: boolean;
  alternar: () => void;
};

/* ---------- As fontes ---------- */

function metaDaCasa(c: Conteudo) {
  const r = rotuloDe(c).texto;
  if (c.filhos?.length) return [r, metaColecao(c).split(" · ")[1]].filter((x): x is string => !!x);
  const estado = metaFolha(c);
  /* a duração entra também quando a aula já tem estado ("restam 12 min", "Concluída") */
  const dur = c.duracaoS && estado !== curta(c.duracaoS) ? curta(c.duracaoS) : null;
  return [r, dur, estado].filter((x): x is string => !!x);
}

/** Coleção de mais de uma aula: abre o painel dela nas Aulas; a de uma aula só e a aula abrem a aula. */
const hrefDaCasa = (c: Conteudo) => ((c.filhos?.length ?? 0) > 1 ? `${ROTAS_PROPOSTA.explorar}?serie=${c.id}` : PONTES.aula(c.filhos?.[0]?.id ?? c.id));

/* a miniatura do mapa lê as cores da folha do Charlie; aqui, fora dele, elas vêm dos tokens da casa */
const FOLHA = { "--doc-fundo": "var(--card)", "--doc-tinta": "var(--foreground)" } as React.CSSProperties;

function useItens(semCapa: Set<string>) {
  const { ids, alternar } = useSalvos();
  const f = useForum();
  const carregado = useCarregado();
  const mapas = useIndiceMapas();
  return useMemo(() => {
    const casa: ItemSalvo[] = ids.flatMap((id) => {
      const achado = achar(id);
      if (!achado) return [];
      const c = achado.item;
      return [
        {
          chave: `casa-${id}`,
          origem: "casa" as const,
          titulo: titulo(c),
          meta: metaDaCasa(c),
          href: hrefDaCasa(c),
          /* a arte sem texto (§140) quando há; nas miniaturas pequenas a CapaArte mostra só a arte (o título está ao lado) */
          midia: arteDa(c) ? (
            <CapaArte arte={arteDa(c)!.src} titulo={arteDa(c)!.titulo} sobre={arteDa(c)!.sobre} />
          ) : semCapa.has(c.id) ? null : (
            <img src={capa(c)} alt="" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" />
          ),
          salvo: true,
          alternar: () => alternar(id),
        },
      ];
    });
    const posts: ItemSalvo[] = f.posts
      .filter((p) => f.salvo(p))
      .map((p) => {
        const d = DISCUSSOES.find((x) => x.id === p.discussaoId);
        return {
          chave: `post-${p.id}`,
          origem: "forum" as const,
          titulo: p.titulo ?? p.corpo,
          meta: [autor(p.autorId).nome, d?.titulo, tempo(p.criadoMin)].filter((x): x is string => !!x),
          href: rotaPost(p.id),
          midia: (
            <span className="absolute inset-0 grid place-items-center">
              <Avatar id={p.autorId} tamanho={32} />
            </span>
          ),
          salvo: true,
          alternar: () => f.alternarSalvo(p),
        };
      });
    /* as "Discussões salvas" do Fórum (a estrela da discussão) */
    const discussoes: ItemSalvo[] = DISCUSSOES.filter((d) => f.favorita(d.id)).map((d) => ({
      chave: `discussao-${d.id}`,
      origem: "forum" as const,
      titulo: d.titulo,
      meta: ["Discussão" /* texto proposto (§72) */, area(d.areaSlug)?.nome].filter((x): x is string => !!x),
      href: rotaDiscussao(d.id),
      midia: (
        <span className="absolute inset-0 grid place-items-center text-ink-body">
          <SimboloForum tamanho={20} />
        </span>
      ),
      salvo: true,
      alternar: () => f.alternarFavorita(d.id),
    }));
    /* os mapas mentais com estrela, do mais recente ao mais antigo */
    const charlie: ItemSalvo[] = carregado
      ? mapas.mapas
          .filter((m) => m.favorito && !m.lixeira)
          .sort((a, b) => b.modificadoEm - a.modificadoEm)
          .map((m) => ({
            chave: `mapa-${m.id}`,
            origem: "charlie" as const,
            titulo: m.titulo,
            meta: ["Mapa mental" /* texto proposto (§72) */, mapas.pastas.find((p) => p.id === m.pasta)?.nome].filter((x): x is string => !!x),
            href: `${ROTAS_PROPOSTA.charlie}/mapa?id=${encodeURIComponent(m.id)}`,
            midia: (
              <span className="absolute inset-0 bg-card p-1.5" style={FOLHA}>
                <MiniaturaMapa nos={mapaDe(m.id)} />
              </span>
            ),
            salvo: true,
            alternar: () => favoritarMapa(m.id, false),
          }))
      : [];
    return { casa, charlie, forum: [...posts, ...discussoes] };
  }, [ids, alternar, f, semCapa, carregado, mapas]);
}

/* ---------- O exemplo ----------
   T-040 (a navegação da apresentação): quem abre os Salvos pela primeira vez neste navegador encontra um exemplo em
   cada origem, em vez de dois filtros zerados: três aulas salvas da Minha Casa e dois mapas mentais com estrela no
   Charlie (gerados dos dois primeiros textos da Biblioteca). Uma vez só (`salvos:exemplo`): o que a pessoa tirar
   não volta. */
const IDS_DE_EXEMPLO = ["157", "156", "101"];
function semearExemplo() {
  try {
    if (localStorage.getItem("salvos:exemplo")) return;
    localStorage.setItem("salvos:exemplo", "1");
    if (localStorage.getItem("casa:salvos") === null) {
      localStorage.setItem("casa:salvos", JSON.stringify({ v: 1, ids: IDS_DE_EXEMPLO }));
      window.dispatchEvent(new StorageEvent("storage", { key: "casa:salvos" }));
    }
    if (!indiceMapas().mapas.length) {
      CADERNOS.filter((c) => c.tipo === "texto" && c.conteudo)
        .slice(0, 2)
        .forEach((c) => {
          guardarMapa(c.id, mapaDoHtml(c.conteudo!, c.titulo));
          favoritarMapa(c.id, true);
        });
    }
  } catch {}
}

/* ---------- A tela ---------- */

export function TelaDeSalvos({ semCapa }: { semCapa: string[] }) {
  const sem = useMemo(() => new Set(semCapa), [semCapa]);
  const itens = useItens(sem);
  useEffect(semearExemplo, []); // depois de assinar os salvos: o aviso de "storage" já encontra quem ouve
  const [filtro, setFiltro] = useState<Filtro>("tudo");

  /* O endereço guarda o filtro (?de=casa|charlie|forum), para voltar e compartilhar. */
  useEffect(() => {
    const de = new URLSearchParams(window.location.search).get("de");
    if (ehFiltro(de)) setFiltro(de);
  }, []);
  const escolher = (x: Filtro) => {
    setFiltro(x);
    const u = new URLSearchParams(window.location.search);
    if (x === "tudo") u.delete("de");
    else u.set("de", x);
    const qs = u.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
  };

  const total = itens.casa.length + itens.charlie.length + itens.forum.length;
  const contagem = (x: Filtro) => (x === "tudo" ? total : itens[x].length);

  return (
    <div className="mx-auto flex w-full max-w-[56rem] flex-col gap-8 pt-2 lg:gap-10 lg:pt-6">
      <header className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <h1 className="t-display text-foreground lg:text-[3.5rem] lg:leading-none lg:font-light">Salvos</h1>
          <p className="t-legenda text-[14px]">O que você guardou para depois. Só você vê esta lista.</p>
        </div>
        <div role="group" aria-label="Origem" /* texto proposto (§72) */ className="-mx-(--gutter) flex gap-1.5 overflow-x-auto px-(--gutter) [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {FILTROS.map((x) => {
            const on = filtro === x;
            const nome = x === "tudo" ? "Tudo" /* texto proposto (§72) */ : ORIGENS.find((o) => o.id === x)!.nome;
            return (
              <button
                key={x}
                type="button"
                onClick={() => escolher(x)}
                aria-pressed={on}
                className={cn(
                  "group/frente alvo pressionar inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-[14px] transition-colors",
                  on ? "bg-foreground font-medium text-background" : "bg-controle-sec text-ink-body hover:bg-controle-sec-hover hover:text-foreground",
                )}
              >
                {x !== "tudo" && <IconeOrigem origem={x} tamanho={16} />}
                {nome}
                <span className={cn("num text-[12.5px]", on ? "text-background/70" : "text-muted-foreground")}>{contagem(x)}</span>
              </button>
            );
          })}
        </div>
      </header>

      {filtro === "tudo" ? (
        total === 0 ? (
          <Vazio origem={null} />
        ) : (
          <div className="flex flex-col gap-10">
            {ORIGENS.filter((o) => itens[o.id].length).map((o) => (
              <section key={o.id} aria-labelledby={`salvos-${o.id}`} className="flex flex-col gap-3">
                <h2 id={`salvos-${o.id}`} className="flex items-center gap-2 text-[15px] font-semibold text-foreground">
                  <IconeOrigem origem={o.id} tamanho={18} />
                  {o.nome}
                  <span className="num text-[13px] font-normal text-muted-foreground">{itens[o.id].length}</span>
                </h2>
                <Lista itens={itens[o.id]} />
              </section>
            ))}
          </div>
        )
      ) : itens[filtro].length ? (
        <Lista itens={itens[filtro]} />
      ) : (
        <Vazio origem={filtro} />
      )}
    </div>
  );
}

/** Os salvos de uma origem só (a aba Salvos das Aulas): a mesma lista e a mesma fonte da tela de Salvos. */
export function ListaDeSalvos({ origem, semCapa }: { origem: Origem; semCapa: Set<string> }) {
  const itens = useItens(semCapa)[origem];
  return (
    <div className="flex max-w-[56rem] flex-col gap-4">
      {itens.length ? <Lista itens={itens} /> : <Vazio origem={origem} semIr />}
      <Link
        href={PONTES.salvos}
        className="alvo inline-flex h-11 w-fit items-center gap-2 rounded-full px-3 text-[14px] text-ink-body transition-colors hover:bg-item-hover hover:text-foreground"
      >
        <BookmarkCheck size={16} strokeWidth={1.75} aria-hidden />
        {/* texto proposto (§72) */}
        Ver todos os salvos
      </Link>
    </div>
  );
}

/* ---------- Partes ---------- */

function Lista({ itens }: { itens: ItemSalvo[] }) {
  return (
    <ul className="-mx-2 flex flex-col">
      {itens.map((it) => (
        <Linha key={it.chave} item={it} />
      ))}
    </ul>
  );
}

function Linha({ item: it }: { item: ItemSalvo }) {
  return (
    <li className="entra grid min-w-0 grid-cols-[minmax(0,1fr)_2.75rem] items-center gap-1 rounded-[14px] transition-colors hover:bg-item-hover">
      <Link href={it.href} className="grid min-w-0 grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-3 rounded-[14px] p-2 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-4">
        <span className="relative block aspect-video overflow-hidden rounded-[8px] bg-muted">{it.midia}</span>
        <span className="flex min-w-0 flex-col gap-1">
          {/* a origem fica no título do grupo e no filtro (ícone da frente); não se repete em cada linha */}
          <span className="t-card line-clamp-2 text-[15px] leading-snug text-foreground">{it.titulo}</span>
          {it.meta.length > 0 && <span className="t-legenda num truncate">{it.meta.join(" · ")}</span>}
        </span>
      </Link>
      <button
        type="button"
        onClick={it.alternar}
        aria-pressed={it.salvo}
        aria-label={`Salvar ${it.titulo.length > 60 ? `${it.titulo.slice(0, 60)}…` : it.titulo}`}
        title={it.salvo ? "Salvo" : "Salvar"}
        className="alvo pressionar grid size-11 place-items-center rounded-full text-destaque transition-colors hover:bg-item-hover"
      >
        {it.salvo ? <BookmarkCheck size={18} strokeWidth={1.75} aria-hidden /> : <BookmarkPlus size={18} strokeWidth={1.75} aria-hidden />}
      </button>
    </li>
  );
}

/* O vazio de cada origem (texto proposto, §72). No Charlie, o que se salva são os mapas mentais com estrela (§146). */
function Vazio({ origem, semIr = false }: { origem: Origem | null; semIr?: boolean }) {
  const charlie = origem === "charlie";
  const texto =
    origem === "casa"
      ? "O marcador de qualquer aula guarda aqui." /* texto proposto (§72), no molde do Fórum */
      : origem === "forum"
        ? "O marcador de qualquer post guarda aqui."
        : charlie
          ? "A estrela de qualquer mapa mental guarda aqui." /* texto proposto (§72) */
          : "O marcador de qualquer aula ou post guarda aqui."; /* texto proposto (§72) */
  const ir =
    origem === "casa" ? { href: ROTAS_PROPOSTA.explorar, nome: "Ver as Aulas" } : origem === "forum" ? { href: ROTAS_PROPOSTA.forum, nome: "Ir ao Fórum" } : charlie ? { href: `${ROTAS_PROPOSTA.charlie}/mapa`, nome: "Abrir Meus mapas" } : null; /* texto proposto (§72) */
  return (
    <div className="flex flex-col items-center gap-2 rounded-painel-lg px-6 py-14 text-center">
      {origem && (
        <span className="mb-1 grid size-12 place-items-center rounded-full bg-controle-sec text-ink-body">
          <IconeOrigem origem={origem} tamanho={18} />
        </span>
      )}
      <h2 className="t-card text-foreground">{charlie ? "Nenhum mapa salvo." /* texto proposto (§72) */ : "Você ainda não salvou nada."}</h2>
      <p className="t-legenda max-w-[34rem] text-balance">{texto}</p>
      {ir && !semIr && (
        <Link
          href={ir.href}
          className="alvo pressionar mt-3 inline-flex h-11 items-center rounded-full bg-controle-sec px-5 text-[14px] text-foreground transition-colors hover:bg-controle-sec-hover"
        >
          {ir.nome}
        </Link>
      )}
    </div>
  );
}
