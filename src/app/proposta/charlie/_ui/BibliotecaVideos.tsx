"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Clapperboard, FolderInput, GripVertical, ImageIcon, ListVideo, NotebookPen, Pencil, Plus, RotateCcw, Search, Trash2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { IconeVivo } from "@/components/casa";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { duracaoLonga, fontesDaThumb, idDoYoutube, LISTAS_VIDEO, VIDEOS, type CapaLista, type ListaVideos, type NotaVideo, type VideoEstudo } from "../_dados/videos";
import { ler, useCarregado, useGuardado } from "../_dados/guardado";
import { imagemDoColar, lerImagem } from "./editor/blocos";
import { ImgVideo } from "./CadernoVideo";
import { btn, COR_NOTA, IlustracaoCharlie, itemMenu, relogio, vidroDialogo, vidroMenu } from "./ui";
import { BlocoBento } from "./BlocoBento";

/* Biblioteca de vídeos (proposta T-011). Funções da biblioteca atual, todas mantidas: "Estudar um vídeo"
   (colar o endereço do YouTube, salvar em uma lista), "Suas listas de vídeos" com mosaico de miniaturas,
   contagem de anotações e duração, Nova lista, busca, lista aberta com os vídeos em grade, arrastar para
   mudar a ordem, mover para outra lista, remover, "Abrir no estúdio".
   Novo: prévia em hover (≈ 350 ms, fade, barra de progresso) — SUBSTITUTO do vídeo, Ken Burns em CSS
   sobre a miniatura, rotulado; reduced-motion desliga.
   Lote G, item 12, fiel ao zip (o "ad" do Charlie-*.js, textos literais): na lista aberta, "Ordenar" (Ordem manual,
   Mais anotados, Mais longos, Título (A–Z)); no cartão da lista, editar (nome, descrição e cor), trocar a capa
   (imagem de um vídeo da lista, endereço ou arquivo, arrastando para enquadrar) e apagar; "Restaurar exemplos"; a
   busca geral olha o nome da lista, o título, o canal e o texto das anotações, e mostra "Listas" e "Vídeos".
   Bento de vidro (§136 item 2, §145): a biblioteca em blocos encaixados, como o clube de estudos (§126), com mais
   respiro: a cabeça em vidro leve (título, busca, Nova lista, restaurar); "Estudar um vídeo" no papel, ao lado de
   "Mais anotados" (os vídeos com mais anotações, a ordem "Mais anotados" do zip) em vidro; e "Suas listas de vídeos"
   num bloco de vidro. Na busca, "Listas" e "Vídeos" viram blocos. A lista aberta segue como era. */

const CORES_LISTA = ["#4ade80", "#60a5fa", "#fbbf24", "#fb7185", "#a78bfa", "#34d399", "#f472b6", "#94a3b8"];
const porVideo = new Map(VIDEOS.map((v) => [v.id, v]));
/** busca sem acento e sem caixa (o "dn" do zip) */
const normal = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const textoDoVideo = (v: VideoEstudo) => normal(`${v.titulo} ${v.canal} ${v.notas.map((n) => n.texto).join(" ")}`);
/* auto-save (lote G, item 9): as anotações guardadas no caderno contam na busca, em "Mais anotados" e nos cartões.
   Só depois da hidratação (o primeiro desenho é igual ao do servidor): `comSalvo` liga no render da biblioteca. */
let comSalvo = false;
const comNotas = (v: VideoEstudo): VideoEstudo => {
  const n = comSalvo ? ler<NotaVideo[]>(`video:${v.id}:notas`) : undefined;
  return n ? { ...v, notas: n } : v;
};
const videosDa = (l: ListaVideos) => (l.videos.map((id) => porVideo.get(id)).filter(Boolean) as VideoEstudo[]).map(comNotas);

type FormLista = { id: string | null; nome: string; desc: string; cor: string };
type Dialogo = { tipo: "capa"; id: string } | { tipo: "apagar"; id: string } | { tipo: "restaurar" };

export function BibliotecaVideos({ listaAberta, vazia = false }: { listaAberta: string | null; vazia?: boolean }) {
  const router = useRouter();
  /* as listas (criar, editar, capa, mover, apagar, restaurar) ficam guardadas neste navegador */
  const [listas, setListas] = useGuardado<ListaVideos[]>(vazia ? null : "videos:listas", vazia ? [] : LISTAS_VIDEO);
  comSalvo = useCarregado();
  const [busca, setBusca] = useState("");
  const [formLista, setFormLista] = useState<FormLista | null>(null);
  const [dialogo, setDialogo] = useState<Dialogo | null>(null);
  const [remover, setRemover] = useState<{ lista: string; video: VideoEstudo } | null>(null);
  const urlRef = useRef<HTMLInputElement>(null);

  useEffect(() => setBusca(""), [listaAberta]);
  const lista = listaAberta ? listas.find((l) => l.id === listaAberta) ?? null : null;
  const totalVideos = listas.reduce((s, l) => s + l.videos.length, 0);
  const termo = normal(busca.trim());
  const casa = (v: VideoEstudo) => textoDoVideo(v).includes(termo);
  /* busca geral: a partir de 2 letras, listas pelo nome e descrição e vídeos pelo texto (o "E" do zip) */
  const achados =
    termo.length >= 2
      ? {
          listas: listas.filter((l) => normal(`${l.titulo} ${l.desc}`).includes(termo)),
          videos: listas.flatMap((l) => videosDa(l).filter(casa)).filter((v, i, a) => a.findIndex((x) => x.id === v.id) === i),
        }
      : null;
  const dialogoLista = dialogo && dialogo.tipo !== "restaurar" ? listas.find((l) => l.id === dialogo.id) ?? null : null;

  const novaLista = () => setFormLista({ id: null, nome: "", desc: "", cor: CORES_LISTA[listas.length % CORES_LISTA.length] });
  const salvarLista = () => {
    const f = formLista;
    if (!f?.nome.trim()) return;
    const titulo = f.nome.trim().slice(0, 60);
    const desc = f.desc.trim().slice(0, 90);
    if (f.id) setListas((ls) => ls.map((l) => (l.id === f.id ? { ...l, titulo, desc, cor: f.cor } : l)));
    else {
      setListas((ls) => [...ls, { id: `vl-${Date.now()}`, titulo, desc, cor: f.cor, videos: [], capa: null }]);
      toast(`Lista “${titulo}” criada`);
    }
    setFormLista(null);
  };
  const mover = (videoId: string, de: string, para: string, antesDe?: string) =>
    setListas((ls) =>
      ls.map((l) => {
        let vs = l.videos.filter((id) => id !== videoId || l.id !== de);
        if (l.id === para) {
          vs = vs.filter((id) => id !== videoId);
          const i = antesDe ? vs.indexOf(antesDe) : -1;
          vs = i < 0 ? [...vs, videoId] : [...vs.slice(0, i), videoId, ...vs.slice(i)];
        }
        return { ...l, videos: vs };
      }),
    );
  const acoesDaLista = (l: ListaVideos) => ({
    aoEditar: () => setFormLista({ id: l.id, nome: l.titulo, desc: l.desc, cor: l.cor }),
    aoCapa: () => setDialogo({ tipo: "capa", id: l.id }),
    aoApagar: () => setDialogo({ tipo: "apagar", id: l.id }),
  });

  const maisAnotados = listas
    .flatMap(videosDa)
    .filter((v, i, a) => a.findIndex((x) => x.id === v.id) === i && v.notas.length > 0)
    .sort((a, b) => b.notas.length - a.notas.length)
    .slice(0, 4);
  const corDoVideo = (id: string) => listas.find((l) => l.videos.includes(id))?.cor;

  return (
    <div className={lista ? "pilha-pagina" : "bib-bento flex flex-col gap-4 lg:gap-5"}>
      {lista ? (
        <ListaAberta
          lista={lista}
          listas={listas}
          busca={busca}
          setBusca={setBusca}
          casa={casa}
          mover={mover}
          aoRemover={(video) => setRemover({ lista: lista.id, video })}
        />
      ) : (
        <>
          <header className="bloco-bib vidro-casa vidro-leve flex flex-col gap-4 rounded-painel-lg px-5 py-5 lg:flex-row lg:items-center lg:justify-between lg:px-7 lg:py-6" data-bloco="cabeca">
            <div className="flex flex-col gap-1.5">
              <h1 className="t-titulo">Biblioteca de vídeos</h1>
              {!vazia && (
                <p className="t-legenda num text-[14px]">
                  {listas.length} {listas.length === 1 ? "lista" : "listas"} · {totalVideos} {totalVideos === 1 ? "vídeo" : "vídeos"}
                </p>
              )}
            </div>
            {listas.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                <CampoBusca valor={busca} aoMudar={setBusca} placeholder="Buscar em toda a biblioteca" />
                <button type="button" className={btn.secundario} onClick={novaLista}>
                  <Plus size={16} aria-hidden /> <span className="max-sm:sr-only">Nova lista</span>
                </button>
                <Dica rotulo="Volta às cinco listas de exemplo">
                  <button type="button" className={cn(btn.icone, "bg-controle-sec hover:bg-controle-sec-hover")} aria-label="Restaurar as listas de exemplo" onClick={() => setDialogo({ tipo: "restaurar" })}>
                    <IconeVivo icone={RotateCcw} tamanho={16} anim="girar" />
                  </button>
                </Dica>
              </div>
            )}
          </header>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5">
            <EstudarUmVideo
              listas={listas}
              urlRef={urlRef}
              className={maisAnotados.length && !achados ? "lg:col-span-7" : "lg:col-span-12"}
              aoAbrir={(yt, listaId) => {
                const nome = listas.find((l) => l.id === listaId)?.titulo;
                if (nome) toast(`Salvo em ${nome}`); // proposta de texto
                router.push(`/proposta/charlie/videos/novo?yt=${yt}`);
              }}
            />
            {maisAnotados.length > 0 && !achados && (
              <BlocoBento titulo="Mais anotados" icone={NotebookPen} tom="roxo" className="lg:col-span-5" corpo="px-3 pb-3 lg:px-4 lg:pb-4" data="mais-anotados">
                <ul className="flex flex-col gap-1">
                  {maisAnotados.map((v) => (
                    <li key={v.id}>
                      <Link
                        href={`/proposta/charlie/videos/${v.id}`}
                        className="group/linha flex min-h-16 items-center gap-3.5 rounded-[14px] p-2 transition-colors hover:bg-item-hover focus-visible:bg-item-hover"
                      >
                        <span className="relative aspect-video w-28 shrink-0 overflow-hidden rounded-[9px] bg-muted">
                          <ImgVideo fontes={fontesDaThumb(v, "mosaico")} titulo={v.titulo} pequena className="transition-transform duration-500 ease-(--ease-out) group-hover/linha:scale-[1.04]" />
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col gap-1">
                          <span className="line-clamp-2 text-[13.5px] leading-snug font-medium text-foreground">{v.titulo}</span>
                          <span className="t-legenda num flex items-center gap-1.5 text-[12px]">
                            {corDoVideo(v.id) && <span className="size-1.5 shrink-0 rounded-full" style={{ background: corDoVideo(v.id) }} aria-hidden />}
                            <span className="truncate">
                              {v.notas.length} {v.notas.length === 1 ? "anotação" : "anotações"} · {duracaoLonga(v.duracao)}
                            </span>
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </BlocoBento>
            )}
          </div>

          {achados ? (
            <div aria-label="Resultados da busca" role="region" className="flex flex-col gap-4 lg:gap-5">
              {!achados.listas.length && !achados.videos.length ? (
                <BlocoBento superficie="papel">
                  <NadaEncontrado termo={busca.trim()} texto="A busca olha o nome da lista, o título do vídeo, o canal e o texto das anotações." aoLimpar={() => setBusca("")} />
                </BlocoBento>
              ) : (
                <>
                  {achados.listas.length > 0 && (
                    <BlocoBento titulo="Listas" icone={ListVideo} extra={achados.listas.length} data="achados-listas">
                      <ul className="grid gap-x-5 gap-y-9 sm:grid-cols-2 xl:grid-cols-3">
                        {achados.listas.map((l) => (
                          <li key={l.id}>
                            <CartaoLista lista={l} {...acoesDaLista(l)} />
                          </li>
                        ))}
                      </ul>
                    </BlocoBento>
                  )}
                  {achados.videos.length > 0 && (
                    <BlocoBento titulo="Vídeos" icone={Clapperboard} tom="roxo" extra={achados.videos.length} superficie="papel" data="achados-videos">
                      <GradeVideos videos={achados.videos} />
                    </BlocoBento>
                  )}
                </>
              )}
            </div>
          ) : listas.length === 0 ? (
            <div className="bloco-bib painel-vidro flex flex-col items-center gap-4 rounded-painel-lg px-5 py-10 text-center lg:py-12">
              <IlustracaoCharlie tamanho={168} />
              <h2 className="t-subtitulo">Nenhuma lista ainda</h2>
              <p className="t-corpo max-w-[26rem]">Cole o link de um vídeo acima, ou crie uma lista para separar os temas desde o começo.</p>
              <div className="flex flex-wrap justify-center gap-2">
                <button type="button" className={btn.primario} onClick={novaLista}>
                  Criar a primeira lista
                </button>
                <button type="button" className={btn.secundario} onClick={() => setDialogo({ tipo: "restaurar" })}>
                  <RotateCcw size={15} aria-hidden /> Restaurar exemplos
                </button>
              </div>
            </div>
          ) : (
            <BlocoBento
              titulo="Suas listas de vídeos"
              icone={ListVideo}
              extra={listas.length}
              acao={
                <button type="button" className={btn.icone} aria-label="Nova lista" title="Nova lista" onClick={novaLista}>
                  <Plus size={17} aria-hidden />
                </button>
              }
              data="listas"
            >
              <ul className="grid gap-x-5 gap-y-9 pt-1 sm:grid-cols-2 xl:grid-cols-3">
                {listas.map((l) => (
                  <li key={l.id}>
                    <CartaoLista lista={l} {...acoesDaLista(l)} />
                  </li>
                ))}
              </ul>
            </BlocoBento>
          )}
        </>
      )}

      {/* Nova lista / Editar lista (textos do zip) */}
      <Dialog open={!!formLista} onOpenChange={(a) => !a && setFormLista(null)}>
        <DialogContent className={vidroDialogo} showCloseButton={false}>
          <form
            className="flex flex-col gap-5"
            onSubmit={(e) => {
              e.preventDefault();
              salvarLista();
            }}
          >
            <DialogHeader className="gap-1.5">
              <DialogTitle className="t-subtitulo">{formLista?.id ? "Editar lista" : "Nova lista de vídeos"}</DialogTitle>
              <DialogDescription className="sr-only">Nome, descrição e cor da lista</DialogDescription>
            </DialogHeader>
            <label className="flex flex-col gap-1.5">
              <span className="t-rotulo">Nome</span>
              <input
                autoFocus
                value={formLista?.nome ?? ""}
                onChange={(e) => formLista && setFormLista({ ...formLista, nome: e.target.value })}
                maxLength={60}
                placeholder="História econômica"
                className={campo}
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="t-rotulo">Descrição</span>
              <input
                value={formLista?.desc ?? ""}
                onChange={(e) => formLista && setFormLista({ ...formLista, desc: e.target.value })}
                maxLength={90}
                placeholder="Uma linha sobre o que reúne esta lista"
                className={campo}
              />
            </label>
            <div className="flex flex-col gap-2">
              <span className="t-rotulo">Cor</span>
              <div className="flex flex-wrap gap-1" role="radiogroup" aria-label="Cor da lista">
                {CORES_LISTA.map((c) => (
                  <button
                    key={c}
                    type="button"
                    role="radio"
                    aria-checked={formLista?.cor === c}
                    aria-label={`Cor ${c}`}
                    onClick={() => formLista && setFormLista({ ...formLista, cor: c })}
                    className="alvo inline-flex size-8 items-center justify-center rounded-full"
                  >
                    <span className={cn("size-5 rounded-full transition-transform", formLista?.cor === c && "scale-110 ring-2 ring-foreground/70 ring-offset-2 ring-offset-card")} style={{ background: c }} />
                  </button>
                ))}
              </div>
              <p className="t-legenda text-[12.5px]">Aparece na capa e no cartão da lista.</p>
            </div>
            <DialogFooter className={rodape}>
              <button type="button" className={btn.fantasma} onClick={() => setFormLista(null)}>
                Cancelar
              </button>
              <button type="submit" className={btn.primario} disabled={!formLista?.nome.trim()}>
                {formLista?.id ? "Salvar" : "Criar lista"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Capa da lista */}
      <Dialog open={dialogo?.tipo === "capa" && !!dialogoLista} onOpenChange={(a) => !a && setDialogo(null)}>
        <DialogContent className={cn(vidroDialogo, "sm:max-w-[30rem]")} showCloseButton={false}>
          {dialogo?.tipo === "capa" && dialogoLista && (
            <EditorCapa
              lista={dialogoLista}
              aoCancelar={() => setDialogo(null)}
              aoSalvar={(capa) => {
                setListas((ls) => ls.map((l) => (l.id === dialogoLista.id ? { ...l, capa } : l)));
                setDialogo(null);
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Apagar lista */}
      <Dialog open={dialogo?.tipo === "apagar" && !!dialogoLista} onOpenChange={(a) => !a && setDialogo(null)}>
        <DialogContent className={vidroDialogo} showCloseButton={false}>
          <DialogHeader className="gap-1.5">
            <DialogTitle className="t-subtitulo">Apagar “{dialogoLista?.titulo}”?</DialogTitle>
            <DialogDescription className="t-corpo">
              {dialogoLista?.videos.length
                ? `Os ${dialogoLista.videos.length} vídeos saem da biblioteca junto com as anotações feitas neles. Não dá para desfazer.`
                : "A lista está vazia. Não dá para desfazer."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className={rodape}>
            <button type="button" className={btn.fantasma} onClick={() => setDialogo(null)}>
              Manter lista
            </button>
            <button
              type="button"
              className={cn(btn.primario, "bg-destructive text-white hover:bg-destructive/90")}
              onClick={() => {
                if (dialogoLista) setListas((ls) => ls.filter((l) => l.id !== dialogoLista.id));
                setDialogo(null);
              }}
            >
              Apagar lista
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Restaurar exemplos */}
      <Dialog open={dialogo?.tipo === "restaurar"} onOpenChange={(a) => !a && setDialogo(null)}>
        <DialogContent className={vidroDialogo} showCloseButton={false}>
          <DialogHeader className="gap-1.5">
            <DialogTitle className="t-subtitulo">Restaurar as listas de exemplo?</DialogTitle>
            <DialogDescription className="t-corpo">
              A biblioteca volta às cinco listas de amostra. As listas e os vídeos que você criou neste navegador são perdidos. Não dá para desfazer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className={rodape}>
            <button type="button" className={btn.fantasma} onClick={() => setDialogo(null)}>
              Cancelar
            </button>
            <button
              type="button"
              className={cn(btn.primario, "bg-destructive text-white hover:bg-destructive/90")}
              onClick={() => {
                setListas(LISTAS_VIDEO);
                setBusca("");
                setDialogo(null);
                if (listaAberta) router.push("/proposta/charlie/videos");
              }}
            >
              Restaurar exemplos
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Remover vídeo */}
      <Dialog open={!!remover} onOpenChange={(a) => !a && setRemover(null)}>
        <DialogContent className={vidroDialogo} showCloseButton={false}>
          <DialogHeader className="gap-1.5">
            <DialogTitle className="t-subtitulo">Remover este vídeo da lista?</DialogTitle>
            <DialogDescription className="t-corpo">{remover?.video.titulo}</DialogDescription>
          </DialogHeader>
          <DialogFooter className={rodape}>
            <button type="button" className={btn.fantasma} onClick={() => setRemover(null)}>
              Manter na lista
            </button>
            <button
              type="button"
              className={cn(btn.primario, "bg-destructive text-white hover:bg-destructive/90")}
              onClick={() => {
                if (remover) setListas((ls) => ls.map((l) => (l.id === remover.lista ? { ...l, videos: l.videos.filter((id) => id !== remover.video.id) } : l)));
                setRemover(null);
              }}
            >
              Remover vídeo
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

const campo =
  "h-10 rounded-controle bg-controle-sec px-3 text-[14.5px] outline-none placeholder:text-muted-foreground focus:bg-card focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--ring)_18%,transparent)]";
const rodape = "-mx-6 -mb-6 rounded-b-painel-lg border-t border-linha-sutil bg-transparent px-6 py-4";

function Dica({ rotulo, children }: { rotulo: string; children: React.ReactElement }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent>{rotulo}</TooltipContent>
    </Tooltip>
  );
}

function NadaEncontrado({ termo, texto, aoLimpar }: { termo: string; texto: string; aoLimpar: () => void }) {
  return (
    <div className="flex flex-col items-center gap-2 py-12 text-center">
      <p className="t-subtitulo text-[17px] text-muted-foreground">Nada encontrado para “{termo}”</p>
      <p className="t-legenda text-[13.5px]">{texto}</p>
      <button type="button" className={cn(btn.secundario, "mt-3")} onClick={aoLimpar}>
        Limpar busca
      </button>
    </div>
  );
}

/* ---------- Capa da lista (o "capa" do zip): arrastar para enquadrar ---------- */

function EditorCapa({ lista, aoCancelar, aoSalvar }: { lista: ListaVideos; aoCancelar: () => void; aoSalvar: (c: CapaLista | null) => void }) {
  const [url, setUrl] = useState(lista.capa?.url ?? "");
  const [ponto, setPonto] = useState({ x: lista.capa?.x ?? 50, y: lista.capa?.y ?? 50 });
  const arquivo = useRef<HTMLInputElement>(null);
  const comYt = videosDa(lista).filter((v) => v.yt);
  const thumb = (v: VideoEstudo) => `https://i.ytimg.com/vi/${v.yt}/hqdefault.jpg`;
  const valida = !url || /^https:/.test(url) || /^data:image\//.test(url) || url.startsWith("/");
  const usar = (u: string) => {
    setUrl(u);
    setPonto({ x: 50, y: 50 });
  };
  const doArquivo = async (f?: File | null) => {
    if (!f || !f.type.startsWith("image/")) return;
    const dado = await lerImagem(f);
    if (dado) usar(dado);
  };
  /* Ctrl+V de uma imagem também serve (decisão nossa, como a capa do estudo) */
  useEffect(() => {
    const colar = (e: ClipboardEvent) => {
      const f = imagemDoColar(e);
      if (f) (e.preventDefault(), doArquivo(f));
    };
    document.addEventListener("paste", colar);
    return () => document.removeEventListener("paste", colar);
  });
  const arrastar = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!url) return;
    e.preventDefault();
    const r = e.currentTarget.getBoundingClientRect();
    const o = { x: e.clientX, y: e.clientY, px: ponto.x, py: ponto.y };
    const mover = (m: PointerEvent) =>
      setPonto({
        x: Math.round(Math.max(0, Math.min(100, o.px - ((m.clientX - o.x) / r.width) * 100))),
        y: Math.round(Math.max(0, Math.min(100, o.py - ((m.clientY - o.y) / r.height) * 100))),
      });
    const soltar = () => {
      window.removeEventListener("pointermove", mover);
      window.removeEventListener("pointerup", soltar);
    };
    window.addEventListener("pointermove", mover);
    window.addEventListener("pointerup", soltar);
  };
  const tecla = (e: React.KeyboardEvent) => {
    const d = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[e.key];
    if (!d || !url) return;
    e.preventDefault();
    setPonto((p) => ({ x: Math.max(0, Math.min(100, p.x + d[0])), y: Math.max(0, Math.min(100, p.y + d[1])) }));
  };

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <DialogHeader className="gap-1.5">
        <DialogTitle className="t-subtitulo">Capa da lista</DialogTitle>
        <DialogDescription className="t-legenda text-[13.5px]">Arraste a imagem para escolher o que aparece no cartão. As bordas são cortadas.</DialogDescription>
      </DialogHeader>
      <div
        onPointerDown={arrastar}
        onKeyDown={tecla}
        tabIndex={url ? 0 : -1}
        role={url ? "slider" : undefined}
        aria-label={url ? "Enquadramento da capa (setas movem)" : undefined}
        aria-valuetext={url ? `${ponto.x}% na horizontal, ${ponto.y}% na vertical` : undefined}
        className={cn("relative aspect-[258/150] w-full touch-none overflow-hidden rounded-[12px] select-none", url ? "cursor-grab active:cursor-grabbing" : "")}
        style={{ background: `linear-gradient(140deg, ${lista.cor}, color-mix(in srgb, ${lista.cor} 45%, #1c2025))` }}
      >
        {url && valida && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="" draggable={false} className="pointer-events-none size-full object-cover" style={{ objectPosition: `${ponto.x}% ${ponto.y}%` }} />
        )}
        <span className="absolute inset-x-0 bottom-0 h-1" style={{ background: lista.cor }} aria-hidden />
      </div>
      {comYt.length > 0 && (
        <>
          <span className="t-rotulo mt-1 tracking-[0.05em] uppercase">Usar a imagem de um vídeo</span>
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            {comYt.map((v) => (
              <button
                key={v.id}
                type="button"
                title={v.titulo}
                aria-label={`Usar a imagem de ${v.titulo}`}
                aria-pressed={url === thumb(v)}
                onClick={() => usar(thumb(v))}
                className={cn("h-12 w-[86px] shrink-0 overflow-hidden rounded-[8px] bg-black ring-1 ring-linha-sutil transition-shadow", url === thumb(v) && "ring-2 ring-destaque")}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={thumb(v)} alt="" loading="lazy" draggable={false} className="size-full object-cover" />
              </button>
            ))}
          </div>
        </>
      )}
      <input
        value={url.startsWith("data:") ? "" : url}
        onChange={(e) => usar(e.target.value)}
        placeholder="Cole o endereço de uma imagem"
        aria-label="Endereço da imagem da capa"
        className={cn(campo, "mt-1")}
      />
      <input ref={arquivo} type="file" accept="image/*" hidden onChange={(e) => doArquivo(e.target.files?.[0])} />
      <div className="flex flex-wrap gap-2">
        <button type="button" className={cn(btn.secundario, btn.sm)} onClick={() => arquivo.current?.click()}>
          Escolher imagem
        </button>
        <button type="button" className={cn(btn.fantasma, btn.sm)} onClick={() => usar("")} disabled={!url}>
          Remover capa
        </button>
      </div>
      <DialogFooter className={cn(rodape, "mt-2")}>
        <button type="button" className={btn.fantasma} onClick={aoCancelar}>
          Cancelar
        </button>
        <button type="button" className={btn.primario} disabled={!valida} onClick={() => aoSalvar(url ? { url, x: ponto.x, y: ponto.y } : null)}>
          Salvar capa
        </button>
      </DialogFooter>
    </div>
  );
}

/* ---------- Estudar um vídeo ---------- */

function EstudarUmVideo({
  listas,
  urlRef,
  aoAbrir,
  className,
}: {
  className?: string;
  listas: ListaVideos[];
  urlRef: React.RefObject<HTMLInputElement | null>;
  aoAbrir: (yt: string, lista: string) => void;
}) {
  const [url, setUrl] = useState("");
  const [erro, setErro] = useState(false);
  const [destino, setDestino] = useState(listas[0]?.id ?? "");
  useEffect(() => {
    if (!listas.some((l) => l.id === destino)) setDestino(listas[0]?.id ?? "");
  }, [listas, destino]);
  return (
    <section aria-labelledby="h-estudar" className={cn("bloco-bib superficie-casa flex flex-col items-center justify-center gap-5 rounded-painel-lg px-5 py-9 text-center sm:px-8 sm:py-11", className)} data-bloco="estudar">
      <div className="flex max-w-xl flex-col gap-2">
        <h2 id="h-estudar" className="t-titulo">
          Estudar um vídeo
        </h2>
        <p className="t-corpo">Cole o endereço de um vídeo do YouTube: você assiste aqui e cada anotação fica carimbada no minuto.</p>
      </div>
      <form
        className="flex w-full max-w-xl flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          const id = idDoYoutube(url);
          if (!id) return setErro(true);
          aoAbrir(id, destino);
        }}
      >
        <div className="flex w-full flex-col gap-2 sm:flex-row">
          <input
            ref={urlRef}
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              setErro(false);
            }}
            type="url"
            inputMode="url"
            aria-label="Endereço do vídeo no YouTube"
            aria-invalid={erro}
            placeholder="https://www.youtube.com/watch?v=..."
            className="h-11 w-full min-w-0 rounded-controle bg-controle-sec px-4 sm:flex-1 text-[14.5px] outline-none placeholder:text-muted-foreground focus:bg-background focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--ring)_18%,transparent)] aria-invalid:shadow-[0_0_0_2px_var(--destructive)]"
          />
          <button type="submit" className={cn(btn.primario, "h-11 px-5")}>
            Abrir
            <IconeVivo icone={ArrowRight} tamanho={16} anim="deslocar" />
          </button>
        </div>
        {erro && (
          <p role="alert" className="text-left text-[13px] text-destructive">
            Não reconheci esse endereço. Cole o link de um vídeo do YouTube.
          </p>
        )}
        {listas.length > 0 && (
          <div className="flex items-center justify-center gap-2">
            <span className="t-legenda shrink-0 whitespace-nowrap">Salvar em</span>
            <Select value={destino} onValueChange={setDestino}>
              <SelectTrigger aria-label="Salvar em" className="h-9 max-w-[16rem] min-w-0 rounded-controle border-0 bg-controle-sec text-[13.5px] hover:bg-controle-sec-hover">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className={vidroMenu} position="popper">
                {listas.map((l) => (
                  <SelectItem key={l.id} value={l.id} className={itemMenu}>
                    <span className="size-2 rounded-full" style={{ background: l.cor }} aria-hidden /> {l.titulo}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </form>
      <p className="t-legenda max-w-xl text-balance">O vídeo continua no YouTube — o Charlie não baixa nem guarda nada. Só as suas anotações são salvas.</p>
    </section>
  );
}

/* ---------- Cartão de lista (capa ou mosaico de 4) ---------- */

function CartaoLista({ lista, aoEditar, aoCapa, aoApagar }: { lista: ListaVideos; aoEditar: () => void; aoCapa: () => void; aoApagar: () => void }) {
  const vs = videosDa(lista);
  const notas = vs.reduce((s, v) => s + v.notas.length, 0);
  const dur = vs.reduce((s, v) => s + v.duracao, 0);
  const [capaFalhou, setCapaFalhou] = useState(false);
  useEffect(() => setCapaFalhou(false), [lista.capa?.url]);
  const capa = lista.capa && !capaFalhou ? lista.capa : null;
  return (
    <article className="group/lista relative flex flex-col gap-3">
      <Link href={`/proposta/charlie/videos?lista=${lista.id}`} aria-label={`Abrir a lista ${lista.titulo}`} className="relative block aspect-[16/10] overflow-hidden rounded-[12px] bg-muted">
        {capa ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={capa.url}
            alt={`Capa da lista ${lista.titulo}`}
            draggable={false}
            onError={() => setCapaFalhou(true)}
            className="size-full object-cover transition-transform duration-500 ease-(--ease-out) group-hover/lista:scale-[1.03]"
            style={{ objectPosition: `${capa.x}% ${capa.y}%` }}
          />
        ) : (
          <span className="grid size-full grid-cols-2 grid-rows-2 gap-0.5">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="overflow-hidden bg-muted">
                {vs[i] && <ImgVideo fontes={fontesDaThumb(vs[i], "mosaico")} titulo={vs[i].titulo} pequena className="transition-transform duration-500 ease-(--ease-out) group-hover/lista:scale-[1.04]" />}
              </span>
            ))}
          </span>
        )}
        <span className="absolute bottom-2.5 left-2.5 rounded-full bg-black/60 px-2 py-0.5 text-[11.5px] font-medium text-white backdrop-blur-md">
          {vs.length} {vs.length === 1 ? "vídeo" : "vídeos"}
        </span>
        <span className="absolute inset-x-0 bottom-0 h-[3px]" style={{ background: lista.cor }} aria-hidden />
      </Link>
      {/* Ações da lista (as do zip), sobre a imagem; no toque, sempre à vista */}
      <div className="absolute top-2 right-2 flex gap-1.5 opacity-0 transition-opacity group-focus-within/lista:opacity-100 group-hover/lista:opacity-100 [@media(hover:none)]:opacity-100">
        <button type="button" onClick={aoEditar} className={botaoSobreImagem} title="Renomear, descrever e trocar a cor" aria-label={`Ações da lista ${lista.titulo}`}>
          <Pencil size={14} aria-hidden />
        </button>
        <button type="button" onClick={aoCapa} className={botaoSobreImagem} title="Trocar capa" aria-label={`Trocar a capa da lista ${lista.titulo}`}>
          <ImageIcon size={14} aria-hidden />
        </button>
        <button type="button" onClick={aoApagar} className={cn(botaoSobreImagem, "hover:bg-[rgb(185_28_28/0.85)]")} title="Apagar lista" aria-label={`Apagar a lista ${lista.titulo}`}>
          <Trash2 size={14} aria-hidden />
        </button>
      </div>
      <Link href={`/proposta/charlie/videos?lista=${lista.id}`} tabIndex={-1} className="flex flex-col gap-1">
        <span className="t-card group-hover/lista:underline group-hover/lista:decoration-foreground/25 group-hover/lista:underline-offset-4">{lista.titulo}</span>
        {lista.desc && <span className="t-legenda line-clamp-2">{lista.desc}</span>}
        <span className="t-legenda num mt-1 flex items-center gap-2">
          <span className="size-2 rounded-full" style={{ background: lista.cor }} aria-hidden />
          {vs.length === 0 ? "Lista sem vídeos" : `${notas} anotações · ${duracaoLonga(dur)}`}
        </span>
      </Link>
    </article>
  );
}

/* ---------- Lista aberta ---------- */

type Ordem = "manual" | "notas" | "duracao" | "titulo";
const ORDENS: { id: Ordem; nome: string }[] = [
  { id: "manual", nome: "Ordem manual" },
  { id: "notas", nome: "Mais anotados" },
  { id: "duracao", nome: "Mais longos" },
  { id: "titulo", nome: "Título (A–Z)" },
];

function ListaAberta({
  lista,
  listas,
  busca,
  setBusca,
  casa,
  mover,
  aoRemover,
}: {
  lista: ListaVideos;
  listas: ListaVideos[];
  busca: string;
  setBusca: (s: string) => void;
  casa: (v: VideoEstudo) => boolean;
  mover: (videoId: string, de: string, para: string, antesDe?: string) => void;
  aoRemover: (v: VideoEstudo) => void;
}) {
  const arrastando = useRef<string | null>(null);
  const [sobre, setSobre] = useState<string | null>(null);
  const [ordem, setOrdem] = useState<Ordem>("manual");
  const todos = videosDa(lista);
  let vs = busca.trim() ? todos.filter(casa) : todos;
  if (ordem === "notas") vs = [...vs].sort((a, b) => b.notas.length - a.notas.length);
  else if (ordem === "duracao") vs = [...vs].sort((a, b) => b.duracao - a.duracao);
  else if (ordem === "titulo") vs = [...vs].sort((a, b) => a.titulo.localeCompare(b.titulo, "pt-BR"));
  /* arrastar só quando a posição na tela é a posição guardada */
  const podeArrastar = ordem === "manual" && !busca.trim();
  const outras = listas.filter((l) => l.id !== lista.id);
  const totalNotas = todos.reduce((s, v) => s + v.notas.length, 0);
  const totalDur = todos.reduce((s, v) => s + v.duracao, 0);

  return (
    <>
      <header className="flex flex-col gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          <Link href="/proposta/charlie/videos" className={cn(btn.fantasma, "-ml-3 h-9 self-start text-[13.5px]")}>
            <IconeVivo icone={ArrowLeft} tamanho={16} anim="voltar" /> Biblioteca de vídeos
          </Link>
          <h1 className="t-titulo flex items-center gap-3">
            <span className="size-2.5 shrink-0 rounded-full" style={{ background: lista.cor }} aria-hidden />
            {lista.titulo}
          </h1>
          {lista.desc && <p className="t-legenda text-[14px]">{lista.desc}</p>}
          <p className="t-legenda num text-[13px]">
            {todos.length} {todos.length === 1 ? "vídeo" : "vídeos"} · {totalNotas} anotações · {duracaoLonga(totalDur)} no total
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <CampoBusca valor={busca} aoMudar={setBusca} placeholder="Buscar nesta lista" />
          <span className="ml-auto flex items-center gap-2">
            <span className="t-rotulo" id="rotulo-ordenar">
              Ordenar
            </span>
            <Select value={ordem} onValueChange={(v) => setOrdem(v as Ordem)}>
              <SelectTrigger aria-labelledby="rotulo-ordenar" className="h-10 min-w-[10.5rem] rounded-controle border-0 bg-controle-sec text-[13.5px] hover:bg-controle-sec-hover">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className={vidroMenu} position="popper" align="end">
                {ORDENS.map((o) => (
                  <SelectItem key={o.id} value={o.id} className={itemMenu}>
                    {o.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </span>
        </div>
      </header>

      {todos.length === 0 ? (
        <p className="t-legenda py-10 text-center">Lista sem vídeos</p>
      ) : vs.length === 0 ? (
        <NadaEncontrado termo={busca.trim()} texto="A busca olha o título do vídeo, o canal e o texto das anotações." aoLimpar={() => setBusca("")} />
      ) : (
        <div className="flex flex-col gap-4">
          <ul className="grid gap-x-4 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
            {vs.map((v) => (
              <li
                key={v.id}
                onDragOver={(e) => {
                  if (!arrastando.current) return;
                  e.preventDefault();
                  setSobre(v.id);
                }}
                onDragLeave={() => setSobre((s) => (s === v.id ? null : s))}
                onDrop={(e) => {
                  e.preventDefault();
                  const id = arrastando.current;
                  arrastando.current = null;
                  setSobre(null);
                  if (id && id !== v.id) mover(id, lista.id, lista.id, v.id);
                }}
                className={cn("rounded-[14px] transition-shadow", sobre === v.id && "shadow-[0_0_0_2px_var(--destaque)]")}
              >
                <CartaoVideo
                  video={v}
                  arrastavel={podeArrastar}
                  aoArrastar={() => (arrastando.current = v.id)}
                  acoes={
                    <>
                      <DropdownMenu>
                        <DropdownMenuTrigger className={botaoSobreImagem} aria-label="Mover para outra lista" title="Mover para outra lista">
                          <FolderInput size={15} aria-hidden />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className={vidroMenu}>
                          <DropdownMenuLabel className="t-rotulo px-2.5">Mover para outra lista</DropdownMenuLabel>
                          {outras.length === 0 && <p className="t-legenda px-2.5 py-2">Não há outra lista para onde mover.</p>}
                          {outras.map((l) => (
                            <DropdownMenuItem
                              key={l.id}
                              className={itemMenu}
                              onSelect={() => {
                                mover(v.id, lista.id, l.id);
                                toast(`Movido para ${l.titulo}`);
                              }}
                            >
                              <span className="size-2 rounded-full" style={{ background: l.cor }} aria-hidden /> {l.titulo}
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuContent>
                      </DropdownMenu>
                      <button type="button" onClick={() => aoRemover(v)} className={botaoSobreImagem} aria-label="Remover da lista" title="Remover da lista">
                        <X size={15} aria-hidden />
                      </button>
                    </>
                  }
                />
              </li>
            ))}
          </ul>
          {todos.length > 1 && (
            <p className="t-legenda max-md:hidden">
              {podeArrastar ? (
                "Arraste um vídeo pela imagem para mudar a ordem."
              ) : (
                <>
                  Para mudar a ordem, volte para <strong className="font-medium text-foreground">Ordem manual</strong> e limpe a busca — a posição na tela precisa ser a posição guardada.
                </>
              )}
            </p>
          )}
        </div>
      )}
    </>
  );
}

function GradeVideos({ videos }: { videos: VideoEstudo[] }) {
  if (!videos.length) return <p className="t-legenda py-6">Nada encontrado. {/* proposta de texto */}</p>;
  return (
    <ul className="grid gap-x-4 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
      {videos.map((v) => (
        <li key={v.id}>
          <CartaoVideo video={v} />
        </li>
      ))}
    </ul>
  );
}

const botaoSobreImagem =
  "alvo inline-flex size-8 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-md transition-colors hover:bg-black/65 data-[state=open]:bg-black/65";

/* ---------- Cartão de vídeo, com a prévia em hover ---------- */

function CartaoVideo({ video, arrastavel, aoArrastar, acoes }: { video: VideoEstudo; arrastavel?: boolean; aoArrastar?: () => void; acoes?: React.ReactNode }) {
  const [tocando, setTocando] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const href = `/proposta/charlie/videos/${video.id}`;
  const cores = [...new Set(video.notas.map((n) => n.cor))].slice(0, 3);

  const comecar = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    timer.current = setTimeout(() => setTocando(true), 350);
  };
  const parar = () => {
    if (timer.current) clearTimeout(timer.current);
    setTocando(false);
  };
  useEffect(() => parar, []);

  return (
    <article className="group/video relative flex flex-col gap-3" onPointerEnter={comecar} onPointerLeave={parar}>
      <Link
        href={href}
        draggable={arrastavel}
        onDragStart={(e) => {
          parar();
          e.dataTransfer.effectAllowed = "move";
          aoArrastar?.();
        }}
        onFocus={comecar}
        onBlur={parar}
        aria-label={`Abrir no estúdio: ${video.titulo}`}
        className={cn("previa-thumb relative block aspect-video overflow-hidden rounded-[12px] bg-muted", arrastavel && "cursor-grab active:cursor-grabbing")}
        data-tocando={tocando ? "" : undefined}
      >
        <span className="previa-img block size-full">
          <ImgVideo fontes={fontesDaThumb(video)} titulo={video.titulo} />
        </span>
        {/* Véu da prévia: entra em fade */}
        <span className={cn("pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent transition-opacity duration-300", tocando ? "opacity-100" : "opacity-0")} aria-hidden />
        <span
          className={cn(
            "pointer-events-none absolute top-2.5 left-2.5 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-medium text-white/90 backdrop-blur-md transition-opacity duration-300",
            tocando ? "opacity-100" : "opacity-0",
          )}
        >
          prévia · substituto {/* rótulo honesto: não é o vídeo */}
        </span>
        <span className="num absolute right-2.5 bottom-2.5 rounded-[6px] bg-black/70 px-1.5 py-0.5 text-[11.5px] font-semibold text-white">{relogio(video.duracao)}</span>
        <span className={cn("absolute inset-x-0 bottom-0 h-[3px] bg-white/25 transition-opacity duration-300", tocando ? "opacity-100" : "opacity-0")} aria-hidden>
          <span className="previa-barra block h-full bg-white" />
        </span>
        {arrastavel && (
          <span className="pointer-events-none absolute bottom-2.5 left-2.5 inline-flex size-7 items-center justify-center rounded-full bg-black/45 text-white opacity-0 backdrop-blur-md transition-opacity group-hover/video:opacity-100 max-md:hidden" aria-hidden>
            <GripVertical size={14} />
          </span>
        )}
      </Link>
      {acoes && (
        <div className="absolute top-2 right-2 flex gap-1.5 opacity-0 transition-opacity group-focus-within/video:opacity-100 group-hover/video:opacity-100 has-[[data-state=open]]:opacity-100 [@media(hover:none)]:opacity-100">
          {acoes}
        </div>
      )}
      <div className="flex flex-col gap-1">
        <h3 className="t-card">
          <Link href={href} className="hover:underline hover:decoration-foreground/25 hover:underline-offset-4">
            {video.titulo}
          </Link>
        </h3>
        <p className="t-legenda">{video.canal}</p>
        <div className="mt-2 flex items-center gap-3 border-t border-linha-sutil pt-3">
          <span className="t-legenda num mr-auto inline-flex items-center gap-2">
            {cores.length > 0 && (
              <span className="flex -space-x-0.5" aria-hidden>
                {cores.map((c) => (
                  <span key={c} className="size-2 rounded-full ring-2 ring-background" style={{ background: COR_NOTA[c].ponto }} />
                ))}
              </span>
            )}
            {video.notas.length ? `${video.notas.length} ${video.notas.length === 1 ? "anotação" : "anotações"}` : "Sem anotações"}
          </span>
          <Link href={href} className="inline-flex items-center gap-1 text-[13px] font-medium text-destaque hover:underline hover:underline-offset-4">
            Abrir no estúdio
          </Link>
        </div>
      </div>
    </article>
  );
}

function CampoBusca({ valor, aoMudar, placeholder }: { valor: string; aoMudar: (s: string) => void; placeholder: string }) {
  return (
    <label className="relative flex h-10 w-full items-center gap-2 rounded-controle bg-controle-sec px-3 text-muted-foreground transition-colors focus-within:bg-card focus-within:shadow-[0_0_0_3px_color-mix(in_srgb,var(--ring)_18%,transparent)] hover:bg-controle-sec-hover sm:w-72">
      <Search size={16} strokeWidth={1.75} aria-hidden />
      <input
        value={valor}
        onChange={(e) => aoMudar(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        data-sem-anel
        className="h-full min-w-0 flex-1 bg-transparent text-[14px] text-foreground outline-none placeholder:text-muted-foreground"
      />
      {valor && (
        <button type="button" onClick={() => aoMudar("")} aria-label="Limpar busca" className="inline-flex size-6 items-center justify-center rounded-full hover:text-foreground">
          <X size={14} aria-hidden />
        </button>
      )}
    </label>
  );
}
