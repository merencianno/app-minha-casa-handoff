"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Bold,
  ChartColumnBig,
  ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  Plus,
  Strikethrough,
  Underline,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { DISCUSSOES, EU_ID, LIMITES, TIPOS_DE_MIDIA, type ImagemDoForum, type MidiaDoPost, type PostDoForum } from "../_dados/forum";
import { area, autor, discussao, primeiroNome } from "./formato";
import { useForum, type CamadaInicial, type DestinoDoCompositor } from "./estado";
import { Avatar } from "./Pessoa";
import { CartaoPost } from "./Post";
import { CartaoDeLink, VideoYoutube } from "./Midia";
import { alternarLista, alternarMarca, listaLigada, marcaLigada, travessao, type Lista, type Marca } from "./marcacao";
import { dominioDe, previaDoLink, primeiraUrl, urlValida, youtubeDe } from "./links";

/* A caixa de post do original (Compositor.jsx, agora-r3.css:141-312; spec §3; T-025, pedido 155, tarefa 11), com as
   cores, a fonte e os ícones da casa.
   - Acima de 820: inline, no topo do feed, sem modal ("Criar o post ali mesmo, não nessa animação de box saltada", o
     Ícaro). Em repouso, o avatar 40, a pílula "No que você está estudando, Marina?" e os atalhos Fotos e vídeos · Link ·
     Enquete; aberta, a régua de formatação, o título, o corpo grande, a porta de mídia com "Usar link de vídeo", as
     camadas com ×, "Ativar prévia" e o rodapé (onde publica · contador · Limpar · Publicar).
   - Até 820: o convite no topo do feed e o "+" abrem a mesma caixa num modal de tela cheia.
   Tipos: texto, imagem (1) ou álbum (2 a 5), vídeo (arquivo, link ou YouTube, que toca no cartão), link colado com
   prévia e enquete ("Opção N", de 2 a 6). Vídeo e link ocupam a mídia sozinhos; imagem e enquete podem ir juntas. O
   rascunho guarda só o título e o texto (o Ícaro). Fora do original, de propósito: o aviso que diz que o texto não é
   salvo (ele é), o recado técnico da capa do vídeo e o Publicar que parece ativo quando não publica. */

/** Caixas inline montadas numa tela larga: com uma delas, o pedido de escrever vai para ela e o modal não abre. */
let caixasInline = 0;
const ACIMA_DE_820 = "(min-width: 821px)";

function destinoTexto(d: DestinoDoCompositor) {
  if (d.tipo === "discussao") return `Publicando em ${discussao(d.discussaoId)?.titulo ?? ""}`;
  if (d.tipo === "nova-discussao") return `Nova discussão em ${area(d.areaSlug)?.nome ?? ""}`;
  if (d.tipo === "area") return `Publicando em ${area(d.areaSlug)?.nome ?? ""}`;
  return "Publicando no Fórum";
}

function placeholderDe(d: DestinoDoCompositor, nome: string) {
  if (d.tipo === "discussao") return `Escrever em ${discussao(d.discussaoId)?.titulo ?? ""}…`;
  if (d.tipo === "nova-discussao" || d.tipo === "area") return `Escrever em ${area(d.areaSlug)?.nome ?? ""}…`;
  return nome ? `No que você está estudando, ${nome}?` : "No que você está estudando?";
}

const discussaoDo = (d: DestinoDoCompositor) =>
  d.tipo === "discussao" ? d.discussaoId : d.tipo === "nova-discussao" || d.tipo === "area" ? (DISCUSSOES.find((x) => x.areaSlug === d.areaSlug)?.id ?? "d-cafe") : "d-cafe";

const CHAVE_RASCUNHO = `forum:rascunho:post:${EU_ID}`;

/* ----------------------------------------------------------------- régua */

type BotaoRegua = { id: string; nome: string; icone: LucideIcon; atalho?: string };
const MARCAS: (BotaoRegua & { marca: Marca })[] = [
  { id: "b", nome: "Negrito", icone: Bold, atalho: "Ctrl+B", marca: "forte" },
  { id: "i", nome: "Itálico", icone: Italic, atalho: "Ctrl+I", marca: "enfase" },
  { id: "u", nome: "Sublinhado", icone: Underline, atalho: "Ctrl+U", marca: "sublinhado" },
  { id: "s", nome: "Tachado", icone: Strikethrough, marca: "risco" },
];
const LISTAS: (BotaoRegua & { lista: Lista })[] = [
  { id: "ul", nome: "Lista com marcador", icone: List, lista: "marcador" },
  { id: "ol", nome: "Lista numerada", icone: ListOrdered, lista: "numerada" },
];

/* Botão da régua (agora-r3.css:205-241): 44 × 44, ícone de 20, raio 8; aceso, a lavagem e a tinta. */
const BTN_REGUA =
  "inline-flex size-11 shrink-0 items-center justify-center rounded-[8px] text-muted-foreground transition-colors hover:bg-item-hover hover:text-foreground focus-visible:outline-offset-[-3px] disabled:cursor-default disabled:bg-transparent disabled:text-muted-foreground/40 aria-pressed:bg-controle-sec aria-pressed:text-foreground";
const SEP_REGUA = <span aria-hidden className="mx-2 h-5 w-px shrink-0 bg-filete" />;

/* ---------------------------------------------------------------- camadas */

function Camada({ titulo, rotuloRemover, aoRemover, children }: { titulo: string; rotuloRemover: string; aoRemover: () => void; children: React.ReactNode }) {
  return (
    <div data-camada-viva className="mt-3 rounded-[8px] border border-filete px-3.5 py-3">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <span className={KICKER}>{titulo}</span>
        <button
          type="button"
          onClick={aoRemover}
          aria-label={rotuloRemover}
          title={rotuloRemover}
          className="-my-2 -mr-2 inline-flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-item-hover hover:text-foreground"
        >
          <X size={16} strokeWidth={1.75} aria-hidden />
        </button>
      </div>
      {children}
    </div>
  );
}

const CAMPO =
  "w-full rounded-[8px] border border-[var(--input)] bg-card px-3.5 py-[11px] text-[15.5px] leading-[1.6] text-foreground outline-none placeholder:text-muted-foreground focus:border-ring focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--ring)_18%,transparent)]";
const KICKER = "text-[10.5px] leading-none font-bold tracking-[0.14em] text-muted-foreground uppercase";

type Foto = ImagemDoForum & { nome: string };
type EstadoDoLink = { url: string; doTexto: boolean; estado: "carregando" | "pronto" | "erro"; previa?: Extract<MidiaDoPost, { tipo: "link" }> };

const ehTipo = (f: File, lista: readonly string[]) => lista.includes(f.type);

/* --------------------------------------------------------------- o editor */

function EditorDePost({
  destino,
  modo,
  pedido,
  aoFechar,
}: {
  destino: DestinoDoCompositor;
  modo: "inline" | "modal";
  /** a camada com que abrir e um contador, para repetir o gesto */
  pedido?: { camada?: CamadaInicial; n: number };
  /** recolher (inline) ou fechar o modal */
  aoFechar: () => void;
}) {
  const f = useForum();
  const eu = autor(EU_ID);
  const nova = destino.tipo === "nova-discussao";
  const [titulo, setTitulo] = useState("");
  const [corpo, setCorpo] = useState("");
  const [sel, setSel] = useState({ inicio: 0, fim: 0 });
  const [fotos, setFotos] = useState<Foto[]>([]);
  const [descricao, setDescricao] = useState("");
  const [descAberta, setDescAberta] = useState(false);
  const [videoArquivo, setVideoArquivo] = useState<{ nome: string; mb: number } | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoTitulo, setVideoTitulo] = useState("");
  const [youtube, setYoutube] = useState<{ id: string; inicio?: number; url: string } | null>(null);
  const [link, setLink] = useState<EstadoDoLink | null>(null);
  const [campoLink, setCampoLink] = useState<string | null>(null);
  const [dispensas, setDispensas] = useState<string[]>([]);
  const [enquete, setEnquete] = useState<string[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [tentou, setTentou] = useState(false);
  const [previaAberta, setPreviaAberta] = useState(modo === "modal");
  const [confirma, setConfirma] = useState(false);
  const [publicando, setPublicando] = useState(false);
  const [arrastando, setArrastando] = useState(false);
  const corpoRef = useRef<HTMLTextAreaElement>(null);
  const arquivoRef = useRef<HTMLInputElement>(null);
  const linkRef = useRef<HTMLInputElement>(null);

  const temVideo = !!youtube || !!videoArquivo || videoUrl !== null;
  const temLink = !!link || campoLink !== null;
  const album = fotos.length > 1;
  const vazio = !titulo.trim() && !corpo.trim() && !fotos.length && !temVideo && !temLink && !enquete;

  /* rascunho: só título e texto, 800 ms depois de parar (o Ícaro: "Pode salvar apenas título e texto.") */
  useEffect(() => {
    try {
      const r = JSON.parse(sessionStorage.getItem(CHAVE_RASCUNHO) ?? "null") as { titulo?: string; corpo?: string } | null;
      if (r) {
        setTitulo(r.titulo ?? "");
        setCorpo(r.corpo ?? "");
      }
    } catch {}
  }, []);
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        if (titulo || corpo) sessionStorage.setItem(CHAVE_RASCUNHO, JSON.stringify({ titulo, corpo }));
        else sessionStorage.removeItem(CHAVE_RASCUNHO);
      } catch {}
    }, 800);
    return () => clearTimeout(t);
  }, [titulo, corpo]);

  /* o corpo cresce com o texto, de 160 a 480, e depois rola por dentro */
  useEffect(() => {
    const ta = corpoRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${Math.min(Math.max(ta.scrollHeight, 160), 480)}px`;
  }, [corpo]);

  const abrirLink = () => {
    if (temVideo || fotos.length || enquete) return setErro("Remova a mídia ou a enquete antes de adicionar um link.");
    if (temLink) {
      if (!link && !campoLink) setCampoLink(null);
      return;
    }
    setErro(null);
    setCampoLink("");
    requestAnimationFrame(() => linkRef.current?.focus());
  };

  /* abrir: o cursor no fim do corpo; a camada pedida pelo atalho */
  useEffect(() => {
    if (!pedido) return;
    const ta = corpoRef.current;
    if (pedido.camada === "arquivo") arquivoRef.current?.click();
    else if (pedido.camada === "link") abrirLink();
    else if (pedido.camada === "enquete") setEnquete((e) => e ?? ["", ""]);
    if (ta && pedido.camada !== "link") {
      ta.focus({ preventScroll: true });
      ta.setSelectionRange(ta.value.length, ta.value.length);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pedido?.n]);

  /* o endereço colado no texto: YouTube vira vídeo no cartão; a primeira URL externa vira cartão de link */
  useEffect(() => {
    const u = primeiraUrl(corpo);
    if (!u || dispensas.includes(u)) return;
    const yt = youtubeDe(u);
    if (yt) {
      if (youtube?.url === u) return;
      if (fotos.length || videoArquivo || videoUrl !== null || link || enquete) {
        setErro("Remova a mídia, o link ou a enquete antes de incorporar este vídeo do YouTube.");
        return;
      }
      setYoutube({ ...yt, url: u });
      return;
    }
    if (link?.url === u || temVideo || fotos.length || enquete || campoLink !== null) return;
    setLink({ url: u, doTexto: true, estado: "carregando" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [corpo]);

  /* a prévia do link chega 600 ms depois da última mudança (na proposta, de exemplo) */
  useEffect(() => {
    if (!link || link.estado !== "carregando") return;
    const t = setTimeout(() => {
      try {
        const previa = previaDoLink(link.url);
        setLink((l) => (l && l.url === link.url ? { ...l, estado: "pronto", previa } : l));
      } catch {
        setLink((l) => (l ? { ...l, estado: "erro" } : l));
      }
    }, 600);
    return () => clearTimeout(t);
  }, [link]);

  const removerLink = () => {
    if (link?.doTexto) setDispensas((d) => [...d, link.url]);
    setLink(null);
    setCampoLink(null);
  };

  const removerYoutube = () => {
    if (youtube) setDispensas((d) => [...d, youtube.url]);
    setYoutube(null);
    setVideoUrl(null);
  };

  const anexar = useCallback(
    (lista: File[]) => {
      setErro(null);
      if (!lista.length) return;
      if (link || campoLink !== null) return setErro("Remova a prévia de link antes de adicionar fotos ou vídeos.");
      if (youtube) return setErro("Remova o vídeo do YouTube antes de adicionar fotos ou outro vídeo.");
      const imgs = lista.filter((x) => ehTipo(x, TIPOS_DE_MIDIA.imagem));
      const vids = lista.filter((x) => ehTipo(x, TIPOS_DE_MIDIA.video));
      if (imgs.length + vids.length < lista.length) return setErro("Use PNG, JPEG, WebP, GIF, AVIF, MP4, WebM ou MOV.");
      if (imgs.length && vids.length) return setErro("Escolha fotos ou um vídeo por vez.");
      if (vids.length) {
        if (vids.length > 1) return setErro("Você pode anexar um vídeo por publicação.");
        if (enquete) return setErro("Remova a mídia ou a enquete antes de adicionar um vídeo.");
        const mb = vids[0].size / 1_000_000;
        if (vids[0].size > LIMITES.videoMB * 1_000_000)
          return setErro(`Este vídeo tem ${mb.toFixed(0)} MB e excede o limite de ${LIMITES.videoMB} MB. Escolha um arquivo menor.`);
        setFotos([]);
        setVideoUrl(null);
        setVideoArquivo({ nome: vids[0].name, mb });
        if (!titulo.trim()) setTitulo(vids[0].name.replace(/\.[^.]+$/, "").slice(0, LIMITES.tituloDoPost));
        return;
      }
      if (imgs.length > LIMITES.fotosPorPost) return setErro("Um álbum precisa ter de 2 a 5 imagens.");
      if (imgs.some((x) => x.size > LIMITES.fotoMB * 1024 * 1024)) return setErro("A imagem passa de 12 MB. Escolha uma menor por enquanto.");
      if (imgs.length > 1 && enquete) return setErro("Remova a enquete antes de montar um álbum.");
      setVideoArquivo(null);
      const novas: Foto[] = imgs.map((x, i) => ({ id: `foto-${Date.now()}-${i}`, largura: 1200, altura: 900, alt: "", src: URL.createObjectURL(x), nome: x.name }));
      setFotos(novas);
      novas.forEach((n) => {
        const im = new Image();
        im.onload = () => setFotos((fs) => fs.map((x) => (x.id === n.id ? { ...x, largura: im.naturalWidth, altura: im.naturalHeight } : x)));
        im.src = n.src!;
      });
    },
    [link, campoLink, youtube, enquete, titulo],
  );

  /* -------------------------------------------------------- régua e teclas */

  const aplicar = (ed: { texto: string; inicio: number; fim: number }) => {
    if (ed.texto.length > LIMITES.corpoDoPost) return;
    setCorpo(ed.texto);
    setSel({ inicio: ed.inicio, fim: ed.fim });
    requestAnimationFrame(() => {
      const ta = corpoRef.current;
      if (!ta) return;
      ta.focus({ preventScroll: true });
      ta.setSelectionRange(ed.inicio, ed.fim);
    });
  };
  const lerSel = () => {
    const ta = corpoRef.current;
    if (ta) setSel({ inicio: ta.selectionStart, fim: ta.selectionEnd });
  };
  const marca = (m: Marca) => aplicar(alternarMarca(corpo, sel.inicio, sel.fim, m));
  const lista = (l: Lista) => aplicar(alternarLista(corpo, sel.inicio, sel.fim, l));

  /* "--" vira "—" em todo campo de escrita (o Ícaro), menos nos endereços */
  const comTravessao = (valor: string, el: HTMLInputElement | HTMLTextAreaElement, set: (v: string) => void, teto: number) => {
    const ed = travessao(valor, el.selectionStart ?? valor.length);
    set((ed ? ed.texto : valor).slice(0, teto));
    if (ed) requestAnimationFrame(() => el.setSelectionRange(ed.inicio, ed.fim));
  };

  /* --------------------------------------------------------- publicação */

  const preenchidas = (enquete ?? []).filter((o) => o.trim());
  const enqueteValida = !enquete || preenchidas.length >= LIMITES.opcoesDeEnquete.min;
  const perguntaValida = !enquete || (titulo.trim() || corpo.trim()).length >= 2;
  const videoUrlValida = videoUrl === null || !!youtube || urlValida(videoUrl.trim());
  const linkPronto = !temLink || link?.estado === "pronto";
  const podePublicar =
    !!corpo.trim() && (!nova || !!titulo.trim()) && enqueteValida && perguntaValida && videoUrlValida && linkPronto && !publicando;

  const midia = useMemo<MidiaDoPost | null>(() => {
    const img: ImagemDoForum[] = fotos.map((x) => ({
      id: x.id,
      largura: x.largura,
      altura: x.altura,
      src: x.src,
      alt: descricao.trim() || titulo.trim() || `Imagem publicada por ${eu.nome}`,
    }));
    if (enquete)
      return {
        tipo: "enquete",
        opcoes: enquete.filter((o) => o.trim()).map((t, i) => ({ id: `o-novo-${i}`, texto: t.trim(), votos: 0 })),
        encerraEmMin: LIMITES.enqueteDuracaoMin,
        meuVotoId: null,
        ...(img[0] ? { imagens: [img[0]] } : {}),
      };
    if (img.length === 1) return { tipo: "imagem", imagens: [img[0]] };
    if (img.length > 1) return { tipo: "album", imagens: img };
    if (youtube) return { tipo: "youtube", id: youtube.id, inicio: youtube.inicio, titulo: videoTitulo.trim() || undefined };
    if (videoArquivo || (videoUrl && urlValida(videoUrl.trim()))) {
      const nome = videoTitulo.trim() || videoArquivo?.nome || dominioDe(videoUrl ?? "");
      return {
        tipo: "video",
        capa: { id: `capa-${nome}`, largura: 1600, altura: 900, alt: nome },
        duracaoSeg: 0,
        dominio: videoUrl ? dominioDe(videoUrl) : "",
        temLegenda: false,
        titulo: nome,
        ...(videoUrl ? { url: videoUrl.trim() } : {}),
      };
    }
    if (link?.previa) return link.previa;
    return null;
  }, [fotos, descricao, titulo, eu.nome, enquete, youtube, videoTitulo, videoArquivo, videoUrl, link]);

  const previa: PostDoForum = {
    id: "previa",
    discussaoId: discussaoDo(destino),
    autorId: EU_ID,
    fixado: false,
    titulo: titulo.trim() || null,
    corpo: corpo.trim() || "Escreva aqui. Vale a dúvida de duas linhas.",
    midia,
    publicacao: null,
    respostasFechadas: false,
    apoios: 0,
    respostas: 0,
    apoiado: false,
    salvo: false,
    criadoMin: 0,
  };

  const limparTudo = () => {
    setTitulo("");
    setCorpo("");
    setFotos([]);
    setDescricao("");
    setDescAberta(false);
    setVideoArquivo(null);
    setVideoUrl(null);
    setVideoTitulo("");
    setYoutube(null);
    setLink(null);
    setCampoLink(null);
    setDispensas([]);
    setEnquete(null);
    setErro(null);
    setTentou(false);
    setConfirma(false);
    try {
      sessionStorage.removeItem(CHAVE_RASCUNHO);
    } catch {}
  };

  const publicar = () => {
    setTentou(true);
    if (!corpo.trim()) {
      corpoRef.current?.focus();
      return;
    }
    if (!podePublicar) return;
    setPublicando(true);
    f.publicar({ discussaoId: discussaoDo(destino), titulo: titulo.trim() || null, corpo: corpo.trim(), midia });
    setTimeout(() => {
      setPublicando(false);
      limparTudo();
      aoFechar();
    }, 700);
  };

  const limpar = () => {
    if (vazio) {
      limparTudo();
      aoFechar();
    } else setConfirma(true);
  };

  /* ------------------------------------------------------------- desenho */

  /* vídeo ocupa a mídia sozinho (tira Link e Enquete); link também (tira Fotos e Enquete); álbum não leva enquete */
  const bloqueia = { fotos: temLink || publicando, link: temVideo || !!fotos.length || !!enquete || publicando, enquete: temVideo || temLink || album || publicando };

  const regua = (
    <div role="toolbar" aria-label="Formatar o texto" className="mb-2 flex min-h-11 flex-wrap items-center border-b border-filete px-1">
      {MARCAS.map((b) => (
        <button
          key={b.id}
          type="button"
          title={b.atalho ? `${b.nome} (${b.atalho})` : b.nome}
          aria-label={b.nome}
          aria-pressed={marcaLigada(corpo, sel.inicio, sel.fim, b.marca)}
          disabled={publicando}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => marca(b.marca)}
          className={BTN_REGUA}
        >
          <b.icone size={20} strokeWidth={1.7} aria-hidden />
        </button>
      ))}
      {SEP_REGUA}
      {LISTAS.map((b) => (
        <button
          key={b.id}
          type="button"
          title={b.nome}
          aria-label={b.nome}
          aria-pressed={listaLigada(corpo, sel.inicio, sel.fim, b.lista)}
          disabled={publicando}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => lista(b.lista)}
          className={BTN_REGUA}
        >
          <b.icone size={20} strokeWidth={1.7} aria-hidden />
        </button>
      ))}
      {SEP_REGUA}
      <button type="button" title="Fotos e vídeos" aria-label="Fotos e vídeos" disabled={bloqueia.fotos} onClick={() => arquivoRef.current?.click()} className={BTN_REGUA}>
        <ImageIcon size={20} strokeWidth={1.7} aria-hidden />
      </button>
      <button type="button" title="Link" aria-label="Link" aria-pressed={temLink} disabled={bloqueia.link && !temLink} onClick={abrirLink} className={BTN_REGUA}>
        <Link2 size={20} strokeWidth={1.7} aria-hidden />
      </button>
      <button
        type="button"
        title="Enquete"
        aria-label="Enquete"
        aria-pressed={!!enquete}
        disabled={bloqueia.enquete && !enquete}
        onClick={() => {
          if (enquete && !enquete.some((o) => o.trim())) setEnquete(null);
          else setEnquete((e) => e ?? ["", ""]);
        }}
        className={BTN_REGUA}
      >
        <ChartColumnBig size={20} strokeWidth={1.7} aria-hidden />
      </button>
    </div>
  );

  const campos = (
    <>
      <input
        value={titulo}
        onChange={(e) => comTravessao(e.target.value, e.target, setTitulo, LIMITES.tituloDoPost)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && modo === "inline") {
            e.preventDefault();
            corpoRef.current?.focus();
          }
        }}
        placeholder={nova ? "Título da nova discussão" : "Título (opcional)"}
        aria-label={nova ? "Título da nova discussão" : "Título (opcional)"}
        data-sem-anel
        className="block w-full bg-transparent py-2 text-[17px] leading-[1.3] font-medium tracking-[-0.008em] text-foreground outline-none placeholder:text-muted-foreground"
      />
      <textarea
        ref={corpoRef}
        value={corpo}
        onChange={(e) => {
          comTravessao(e.target.value, e.target, setCorpo, LIMITES.corpoDoPost);
          lerSel();
        }}
        onSelect={lerSel}
        onKeyUp={lerSel}
        onClick={lerSel}
        onPaste={(e) => {
          const arquivos = [...e.clipboardData.files].filter((x) => ehTipo(x, TIPOS_DE_MIDIA.imagem));
          if (arquivos.length) {
            e.preventDefault();
            anexar(arquivos);
          }
        }}
        onKeyDown={(e) => {
          const mod = e.ctrlKey || e.metaKey;
          if (mod && e.key === "Enter") {
            e.preventDefault();
            publicar();
          } else if (mod && ["b", "i", "u"].includes(e.key.toLowerCase())) {
            e.preventDefault();
            marca(({ b: "forte", i: "enfase", u: "sublinhado" } as const)[e.key.toLowerCase() as "b" | "i" | "u"]);
          }
        }}
        placeholder="Escreva aqui. Vale a dúvida de duas linhas."
        aria-label="Escreva aqui. Vale a dúvida de duas linhas."
        data-sem-anel
        rows={5}
        className="block min-h-40 w-full resize-none overflow-y-auto bg-transparent py-2 font-sans text-[16px] leading-[1.5] text-ink-body outline-none placeholder:text-muted-foreground placeholder:italic"
      />
      {modo === "modal" && corpo.length >= LIMITES.corpoContadorDesde && (
        <p className={cn("m-0 text-right text-[12px] tabular-nums", corpo.length >= LIMITES.corpoDoPost ? "text-destructive" : "text-muted-foreground")}>
          {corpo.length} / {LIMITES.corpoDoPost}
        </p>
      )}
    </>
  );

  /* A porta de mídia (Compositor.jsx:1827-1869; agora-r4.css:1440-1482): tracejada, 126 de altura (112 no celular). */
  const porta = youtube ? (
    <p className="mt-2 mb-0 text-[13px] leading-[1.4] text-muted-foreground">
      Um vídeo do YouTube já ocupa a mídia desta publicação. Remova-o para adicionar fotos ou outro vídeo.
    </p>
  ) : (
    <div className="mt-2 flex flex-col">
      <button
        type="button"
        onClick={() => (temLink ? setErro("Remova a prévia de link antes de adicionar fotos ou vídeos.") : arquivoRef.current?.click())}
        className="flex min-h-28 w-full flex-col items-center justify-center gap-[3px] rounded-[8px] border-2 border-dashed border-[var(--input)] bg-[color-mix(in_srgb,var(--foreground)_2.5%,transparent)] p-3 text-center transition-colors hover:border-destaque hover:bg-destaque-suave/60 min-[821px]:min-h-[126px] min-[821px]:p-4"
      >
        <span className="relative mb-1.5 inline-flex size-11 items-center justify-center rounded-full border border-filete bg-card text-destaque">
          <ImageIcon size={22} strokeWidth={1.6} aria-hidden />
          <span className="absolute -right-1 -bottom-1 inline-flex size-[18px] items-center justify-center rounded-full bg-destaque text-card">
            <Plus size={12} strokeWidth={2.5} aria-hidden />
          </span>
        </span>
        <span className="text-[14px] leading-[1.4] font-medium text-foreground">{fotos.length || videoArquivo ? "Trocar fotos ou vídeos" : "Adicionar fotos ou vídeos"}</span>
        <span className="text-[13px] leading-[1.4] text-muted-foreground">ou arraste e solte</span>
        <span className="text-[13px] leading-[1.4] text-muted-foreground">Até 5 fotos de 12 MB cada ou 1 vídeo de até 200 MB</span>
      </button>
      {!fotos.length && !videoArquivo && videoUrl === null && !temLink && (
        <button
          type="button"
          onClick={() => {
            if (enquete) return setErro("Remova a mídia ou a enquete antes de adicionar um vídeo.");
            setErro(null);
            setVideoUrl("");
          }}
          className="inline-flex min-h-11 w-fit items-center self-start text-[13px] text-muted-foreground underline underline-offset-2 hover:text-foreground"
        >
          Usar link de vídeo
        </button>
      )}
      {erro && (
        <p role="alert" className="m-0 mt-1 text-[13px] leading-[1.4] text-destructive">
          {erro}
        </p>
      )}
    </div>
  );

  const camadas = (
    <>
      {fotos.length === 1 && (
        <Camada titulo="Imagem" rotuloRemover="Remover imagem" aoRemover={() => setFotos([])}>
          <div className="flex justify-center rounded-[8px] bg-controle-sec">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={fotos[0].src} alt="" className="max-h-[420px] w-auto max-w-full rounded-[8px] object-contain" />
          </div>
          {descAberta || descricao ? (
            <label className="mt-3 flex flex-col gap-1.5">
              <span className={KICKER}>Descrição escrita</span>
              <textarea
                autoFocus={descAberta && !descricao}
                value={descricao}
                rows={2}
                onChange={(e) => comTravessao(e.target.value, e.target, setDescricao, 420)}
                onBlur={() => !descricao.trim() && setDescAberta(false)}
                placeholder="O que aparece na imagem? Um gráfico, uma página, uma foto de quê?"
                className={cn(CAMPO, "resize-none text-[14.5px]")}
              />
              <span className="text-[13px] text-muted-foreground">Quem não pode ver a imagem ouve este texto no lugar dela. Opcional.</span>
            </label>
          ) : (
            <button
              type="button"
              onClick={() => setDescAberta(true)}
              className="mt-2 inline-flex min-h-9 items-center text-[13px] text-muted-foreground underline underline-offset-2 hover:text-foreground"
            >
              Descrever para quem não enxerga
            </button>
          )}
        </Camada>
      )}
      {album && (
        <Camada titulo={`Álbum · ${fotos.length} imagens`} rotuloRemover="Remover álbum" aoRemover={() => setFotos([])}>
          <ul className="m-0 grid list-none grid-cols-2 gap-1.5 p-0 min-[821px]:grid-cols-5">
            {fotos.map((x) => (
              <li key={x.id} className="flex min-w-0 flex-col gap-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={x.src} alt="" className="aspect-square w-full rounded-[8px] object-cover" />
                <span className="truncate text-[13px] text-muted-foreground">{x.nome}</span>
              </li>
            ))}
          </ul>
          <p className="m-0 mt-2 text-[13px] text-muted-foreground">A ordem acima é a ordem do álbum.</p>
        </Camada>
      )}
      {videoArquivo && (
        <Camada titulo="Vídeo" rotuloRemover="Remover vídeo" aoRemover={() => setVideoArquivo(null)}>
          <p className="m-0 flex items-center justify-between gap-3 text-[14px]">
            <span className="min-w-0 truncate font-medium">{videoArquivo.nome}</span>
            <span className="shrink-0 text-[13px] text-muted-foreground tabular-nums">{videoArquivo.mb.toFixed(1).replace(".", ",")} MB</span>
          </p>
        </Camada>
      )}
      {youtube ? (
        <div data-camada-viva className="group/yt relative mt-3 overflow-hidden rounded-[8px]">
          <VideoYoutube id={youtube.id} inicio={youtube.inicio} />
          <button
            type="button"
            onClick={removerYoutube}
            aria-label="Remover vídeo incorporado"
            title="Remover vídeo incorporado"
            className="absolute top-2 right-2 inline-flex size-11 items-center justify-center rounded-full bg-black/60 text-white transition-opacity [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/yt:opacity-100 [@media(hover:hover)]:focus-visible:opacity-100"
          >
            <X size={18} strokeWidth={2} aria-hidden />
          </button>
        </div>
      ) : (
        videoUrl !== null && (
          <Camada titulo="Vídeo" rotuloRemover="Remover vídeo" aoRemover={() => setVideoUrl(null)}>
            <label className="flex flex-col gap-1.5">
              <span className={KICKER}>Link do vídeo</span>
              <input
                type="url"
                autoFocus
                value={videoUrl}
                maxLength={2048}
                onChange={(e) => {
                  const v = e.target.value;
                  setVideoUrl(v);
                  const yt = youtubeDe(v.trim());
                  if (yt) setYoutube({ ...yt, url: v.trim() });
                }}
                placeholder="https://…"
                aria-label="URL do vídeo"
                className={CAMPO}
              />
            </label>
            <label className="mt-3 flex flex-col gap-1.5">
              <span className={KICKER}>Título do vídeo (opcional)</span>
              <input value={videoTitulo} onChange={(e) => comTravessao(e.target.value, e.target, setVideoTitulo, 140)} className={CAMPO} />
            </label>
            {tentou && !videoUrlValida && (
              <p role="alert" className="m-0 mt-2 text-[13px] text-destructive">
                Escolha um vídeo ou informe uma URL http(s) de até 2.048 caracteres.
              </p>
            )}
          </Camada>
        )
      )}
      {temLink && (
        <Camada titulo="Link" rotuloRemover="Remover link" aoRemover={removerLink}>
          {!link && (
            <input
              ref={linkRef}
              type="url"
              value={campoLink ?? ""}
              onChange={(e) => {
                const v = e.target.value;
                setCampoLink(v);
                const u = primeiraUrl(v);
                if (u && urlValida(u)) setLink({ url: u, doTexto: false, estado: "carregando" });
              }}
              placeholder="Cole um link"
              aria-label="Endereço do link"
              className={CAMPO}
            />
          )}
          {link?.estado === "carregando" && (
            <div className="flex flex-col gap-2" aria-busy>
              <div className="h-[84px] animate-pulse rounded-[8px] bg-controle-sec motion-reduce:animate-none" />
              <p className="m-0 text-[13px] text-muted-foreground">Preparando prévia do link…</p>
            </div>
          )}
          {link?.estado === "erro" && (
            <div className="flex flex-wrap items-center gap-2">
              <p className="m-0 text-[13px] text-destructive">Não foi possível preparar esta prévia agora.</p>
              <button
                type="button"
                onClick={() => setLink({ ...link, estado: "carregando" })}
                className="inline-flex min-h-9 items-center rounded-[8px] px-2 text-[13px] font-medium hover:bg-item-hover"
              >
                Tentar novamente
              </button>
            </div>
          )}
          {link?.estado === "pronto" && link.previa && <CartaoDeLink m={link.previa} className="overflow-hidden rounded-[8px] border border-filete" />}
        </Camada>
      )}
      {enquete && (
        <Camada titulo="Enquete" rotuloRemover="Remover enquete" aoRemover={() => setEnquete(null)}>
          <p className="m-0 mb-3 text-[13px] leading-[1.4] text-muted-foreground">Escreva a pergunta no texto da publicação e ofereça de 2 a 6 opções.</p>
          <ol className="m-0 flex list-none flex-col gap-2 p-0">
            {enquete.map((o, i) => (
              <li key={i} className="grid grid-cols-[30px_minmax(0,1fr)_44px] items-center gap-2">
                <span aria-hidden className="inline-flex size-[30px] items-center justify-center rounded-full bg-destaque-suave text-[13px] font-medium text-destaque tabular-nums">
                  {i + 1}
                </span>
                <input
                  value={o}
                  onChange={(e) => comTravessao(e.target.value, e.target, (v) => setEnquete((en) => (en ?? []).map((x, j) => (j === i ? v : x))), 80)}
                  placeholder={`Opção ${i + 1}`}
                  aria-label={`Opção ${i + 1} da enquete`}
                  className={CAMPO}
                />
                {enquete.length > LIMITES.opcoesDeEnquete.min ? (
                  <button
                    type="button"
                    onClick={() => setEnquete(enquete.filter((_, j) => j !== i))}
                    aria-label={`Remover a opção ${i + 1}`}
                    className="inline-flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-item-hover hover:text-foreground"
                  >
                    <X size={16} strokeWidth={1.75} aria-hidden />
                  </button>
                ) : (
                  <span />
                )}
              </li>
            ))}
          </ol>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 max-[820px]:flex-col max-[820px]:items-start">
            {enquete.length < LIMITES.opcoesDeEnquete.max ? (
              <button type="button" onClick={() => setEnquete([...enquete, ""])} className="inline-flex min-h-9 items-center text-[13px] text-muted-foreground transition-colors hover:text-destaque">
                + Adicionar opção
              </button>
            ) : (
              <span className="text-[13px] text-muted-foreground">Limite de 6 opções atingido</span>
            )}
            <span className="text-[13px] text-muted-foreground tabular-nums">
              {preenchidas.length} de {enquete.length} preenchidas
            </span>
          </div>
          {tentou && !enqueteValida && (
            <p role="alert" className="m-0 mt-2 text-[13px] text-destructive">
              Uma enquete precisa de pelo menos duas opções preenchidas.
            </p>
          )}
        </Camada>
      )}
    </>
  );

  const botaoPrevia = (
    <button
      type="button"
      onClick={() => setPreviaAberta(!previaAberta)}
      aria-expanded={previaAberta}
      className="mt-3 inline-flex h-8 w-fit items-center rounded-[8px] px-2 text-[13.5px] text-muted-foreground transition-colors hover:bg-item-hover hover:text-foreground"
    >
      {previaAberta ? "Desativar prévia" : "Ativar prévia"}
    </button>
  );
  const previaDoCartao = previaAberta && (
    <div aria-label="Como o card vai ficar" className="mt-2 rounded-[14px] bg-[color-mix(in_srgb,var(--foreground)_3%,transparent)] p-2" inert>
      <CartaoPost post={previa} />
    </div>
  );

  const botaoPublicar = (
    <button
      type="button"
      onClick={publicar}
      aria-disabled={!podePublicar}
      className={cn(
        "pressionar inline-flex min-h-11 shrink-0 items-center justify-center rounded-full bg-primary px-[22px] text-[14px] leading-[1.4] font-medium text-primary-foreground shadow-botao transition-[background-color,opacity] hover:bg-primary-hover",
        !podePublicar && "opacity-45 hover:bg-primary",
      )}
    >
      {publicando ? "Publicando…" : "Publicar"}
    </button>
  );

  const confirmacao = (
    <Dialog open={confirma} onOpenChange={setConfirma}>
      <DialogContent role="alertdialog" showCloseButton={false} className="vidro-casa-espesso gap-5 rounded-[14px] p-6 sm:max-w-[400px]">
        <DialogTitle className="text-[17px] leading-[1.3] font-semibold">Apagar o que você escreveu?</DialogTitle>
        <DialogDescription className="sr-only">O título, o texto e o que você anexou saem da caixa.</DialogDescription>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            autoFocus
            onClick={() => setConfirma(false)}
            className="inline-flex min-h-10 items-center rounded-full border border-filete px-4 text-[14px] font-medium hover:bg-item-hover"
          >
            Continuar escrevendo
          </button>
          <button
            type="button"
            onClick={() => {
              limparTudo();
              aoFechar();
            }}
            className="inline-flex min-h-10 items-center rounded-full bg-destructive px-4 text-[14px] font-medium text-white"
          >
            Apagar
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );

  const arquivo = (
    <input
      ref={arquivoRef}
      type="file"
      multiple
      tabIndex={-1}
      aria-label="Selecionar fotos e vídeos"
      accept={[...TIPOS_DE_MIDIA.imagem, ...TIPOS_DE_MIDIA.video].join(",")}
      className="sr-only"
      onChange={(e) => {
        anexar([...(e.target.files ?? [])]);
        e.target.value = "";
      }}
    />
  );

  /* arrastar arquivos: a caixa inteira recebe */
  const soltar = {
    onDragOver: (e: React.DragEvent) => {
      if (!e.dataTransfer.types.includes("Files") || temLink) return;
      e.preventDefault();
      setArrastando(true);
    },
    onDragLeave: (e: React.DragEvent) => {
      if (!(e.currentTarget as Element).contains(e.relatedTarget as Node)) setArrastando(false);
    },
    onDrop: (e: React.DragEvent) => {
      if (!e.dataTransfer.files.length) return;
      e.preventDefault();
      setArrastando(false);
      anexar([...e.dataTransfer.files]);
    },
  };
  const avisoSoltar = arrastando && (
    <div className="pointer-events-none absolute inset-0 z-10 flex items-start justify-center rounded-[12px] outline-2 -outline-offset-4 outline-destaque outline-dashed">
      <span className="mt-3 rounded-full bg-destaque-suave px-4 py-1.5 text-[14px] font-medium text-destaque">Solte para adicionar fotos ou vídeos</span>
    </div>
  );

  if (modo === "modal")
    return (
      <div {...soltar} className="relative flex min-h-0 flex-1 flex-col">
        {avisoSoltar}
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pb-4 [&>*]:shrink-0">
          <p className="m-0 mb-3 truncate text-[13px] text-muted-foreground">{destinoTexto(destino)}</p>
          <div className="mb-3 flex items-center gap-3">
            <Avatar id={EU_ID} tamanho={40} />
            <div className="flex min-w-0 flex-col">
              <span className="text-[15px] leading-[1.3] font-medium">{eu.nome}</span>
              <span className="text-[13px] text-muted-foreground">Identidade real — é assim que o Fórum funciona.</span>
            </div>
          </div>
          {regua}
          {campos}
          {porta}
          {camadas}
          {previaDoCartao}
        </div>
        <div className="flex items-center gap-2 border-t border-filete px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button type="button" onClick={aoFechar} className="inline-flex min-h-11 items-center rounded-full border border-filete px-[18px] text-[14px] font-medium hover:bg-item-hover">
            Cancelar
          </button>
          <div className="flex flex-1 [&>button]:w-full">{botaoPublicar}</div>
        </div>
        {arquivo}
        {confirmacao}
      </div>
    );

  return (
    <div {...soltar} className="relative flex flex-col">
      {avisoSoltar}
      <div className="flex flex-col [&>*]:animate-[caixa-abre_200ms_cubic-bezier(.2,.8,.3,1)_both] motion-reduce:[&>*]:animate-none">
        {regua}
        {campos}
        {porta}
        {camadas}
        {botaoPrevia}
        {previaDoCartao}
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-filete pt-3">
          <span className="min-w-0 flex-1 truncate text-[13px] leading-[1.4] text-muted-foreground">{destinoTexto(destino)}</span>
          {corpo.length >= LIMITES.corpoContadorDesde && (
            <span className={cn("shrink-0 text-[12px] tabular-nums", corpo.length >= LIMITES.corpoDoPost ? "text-destructive" : "text-muted-foreground")}>
              {corpo.length} / {LIMITES.corpoDoPost}
            </span>
          )}
          <button
            type="button"
            onClick={limpar}
            className="inline-flex min-h-11 shrink-0 items-center rounded-[8px] px-3 text-[14px] leading-[1.4] font-medium text-muted-foreground transition-colors hover:bg-[color-mix(in_srgb,var(--destructive)_9%,transparent)] hover:text-destructive"
          >
            Limpar
          </button>
          {botaoPublicar}
        </div>
      </div>
      {arquivo}
      {confirmacao}
    </div>
  );
}

/* --------------------------------------------------------------- a caixa */

function useAcimaDe820() {
  const [largo, setLargo] = useState(false);
  useEffect(() => {
    const m = matchMedia(ACIMA_DE_820);
    const ver = () => setLargo(m.matches);
    ver();
    m.addEventListener("change", ver);
    return () => m.removeEventListener("change", ver);
  }, []);
  return largo;
}

const ATALHOS: { camada: CamadaInicial; nome: string; curto: string; icone: LucideIcon }[] = [
  { camada: "arquivo", nome: "Fotos e vídeos", curto: "Fotos ou vídeo", icone: ImageIcon },
  { camada: "link", nome: "Link", curto: "Link", icone: Link2 },
  { camada: "enquete", nome: "Enquete", curto: "Enquete", icone: ChartColumnBig },
];

/** A caixa de post no topo do feed. Acima de 820, inline (repouso e aberta); até 820, o convite que abre o modal. */
export function CaixaDePost({ destino = { tipo: "forum" } }: { destino?: DestinoDoCompositor }) {
  const f = useForum();
  const largo = useAcimaDe820();
  const nome = primeiroNome(autor(EU_ID).nome);
  const [aberta, setAberta] = useState(false);
  const [pedido, setPedido] = useState<{ camada?: CamadaInicial; n: number }>({ n: 0 });
  const [alvo, setAlvo] = useState<DestinoDoCompositor>(destino);
  const caixa = useRef<HTMLDivElement>(null);
  const frase = placeholderDe(destino, nome);

  /* uma caixa inline montada numa tela larga recebe os pedidos de escrever (o "+", "Abrir discussão"…) */
  useEffect(() => {
    if (!largo) return;
    caixasInline += 1;
    return () => {
      caixasInline -= 1;
    };
  }, [largo]);
  useEffect(() => {
    if (!largo || !f.compositor) return;
    const { camada, ...resto } = f.compositor;
    const d: DestinoDoCompositor =
      resto.tipo === "discussao"
        ? { tipo: "discussao", discussaoId: resto.discussaoId }
        : resto.tipo === "nova-discussao" || resto.tipo === "area"
          ? { tipo: resto.tipo, areaSlug: resto.areaSlug }
          : { tipo: "forum" };
    f.fecharCompositor();
    setAlvo(d);
    setAberta(true);
    setPedido((p) => ({ camada, n: p.n + 1 }));
    requestAnimationFrame(() => caixa.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f.compositor, largo]);

  /* abre sozinha quando há rascunho */
  useEffect(() => {
    try {
      if (sessionStorage.getItem(CHAVE_RASCUNHO)) setAberta(true);
    } catch {}
  }, []);

  const abrir = (camada?: CamadaInicial) => {
    setAlvo(destino);
    setAberta(true);
    setPedido((p) => ({ camada, n: p.n + 1 }));
  };

  /* clicar fora com a caixa vazia recolhe; Esc com ela vazia recolhe, com texto devolve o foco ao feed */
  useEffect(() => {
    if (!aberta) return;
    const el = caixa.current;
    const vazia = () =>
      !el ||
      ([...el.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input:not([type=file]), textarea")].every((c) => !c.value.trim()) &&
        !el.querySelector("[data-camada-viva]"));
    const fora = (e: MouseEvent) => {
      const alvo = e.target as Element;
      if (!el || el.contains(alvo) || alvo.closest("[role='dialog'], [role='alertdialog']")) return;
      if (vazia()) setAberta(false);
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      if (vazia()) setAberta(false);
      else (document.activeElement as HTMLElement | null)?.blur();
    };
    document.addEventListener("mousedown", fora);
    el?.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("mousedown", fora);
      el?.removeEventListener("keydown", tecla);
    };
  }, [aberta]);

  return (
    <>
      {/* Até 820: o convite (ConviteDeEscrita), que abre o modal. */}
      <div className="cartao-forum mb-2 flex items-center gap-2 px-4 py-3 min-[821px]:hidden">
        <Avatar id={EU_ID} tamanho={32} />
        <button
          type="button"
          onClick={() => f.abrirCompositor(destino)}
          className="flex min-h-11 min-w-0 flex-1 items-center rounded-full bg-controle-sec px-4 text-left text-[16px] leading-[1.5] text-muted-foreground italic transition-colors hover:bg-controle-sec-hover"
        >
          <span className="truncate">{frase}</span>
        </button>
        {ATALHOS.map((a) => (
          <button
            key={a.camada}
            type="button"
            aria-label={a.curto}
            onClick={() => f.abrirCompositor(destino, a.camada)}
            className="-mx-1 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-item-hover hover:text-foreground"
          >
            <a.icone size={20} strokeWidth={1.6} aria-hidden />
          </button>
        ))}
      </div>

      {/* Acima de 820: a caixa inline. */}
      <div
        ref={caixa}
        className={cn(
          "cartao-forum mb-2 hidden px-5 py-4 min-[821px]:block",
          aberta && "shadow-[0_2px_4px_rgb(28_32_37/0.05),0_14px_36px_rgb(28_32_37/0.08)]",
        )}
      >
        {aberta ? (
          <EditorDePost destino={alvo} modo="inline" pedido={pedido} aoFechar={() => setAberta(false)} />
        ) : (
          <>
            <button type="button" onClick={() => abrir()} className="group/convite flex w-full items-center gap-3 text-left">
              <Avatar id={EU_ID} tamanho={40} />
              <span className="flex min-h-11 min-w-0 flex-1 items-center truncate rounded-full bg-controle-sec px-4 text-[16px] leading-[1.5] text-muted-foreground italic transition-colors group-hover/convite:bg-controle-sec-hover group-hover/convite:text-ink-body">
                {frase}
              </span>
            </button>
            <div className="mt-3 flex items-stretch border-t border-filete pt-2">
              {ATALHOS.map((a) => (
                <button
                  key={a.camada}
                  type="button"
                  onClick={() => abrir(a.camada)}
                  className="inline-flex min-h-11 min-w-11 flex-1 basis-0 items-center justify-center gap-2 rounded-[8px] text-[13px] leading-[1.4] text-muted-foreground transition-colors hover:bg-item-hover hover:text-foreground"
                >
                  <a.icone size={20} strokeWidth={1.6} aria-hidden />
                  {a.nome}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
}

/** O modal de tela cheia (até 820, ou quando não há caixa inline na tela): "Criar publicação". */
export function Compositor() {
  const f = useForum();
  const d = f.compositor;
  const aberto = !!d && caixasInline === 0;
  const fechar = () => f.fecharCompositor();
  return (
    <Dialog open={aberto} onOpenChange={(v) => !v && fechar()}>
      <DialogContent
        showCloseButton={false}
        className="reset-casa vidro-casa-espesso flex max-h-[min(88dvh,820px)] flex-col gap-0 overflow-hidden rounded-[14px] p-0 max-sm:inset-0 max-sm:h-dvh max-sm:max-h-none max-sm:max-w-none max-sm:translate-0 max-sm:rounded-none sm:max-w-[640px]"
      >
        <div className="flex items-center gap-3 px-4 pt-3 pb-2">
          <DialogTitle className="flex-1 text-[18px] leading-[1.3] font-medium">Criar publicação</DialogTitle>
          <DialogDescription className="sr-only">{d ? destinoTexto(d) : ""}</DialogDescription>
          <button
            type="button"
            onClick={fechar}
            aria-label="Fechar"
            className="-mr-2 inline-flex size-11 items-center justify-center rounded-full text-muted-foreground hover:bg-item-hover hover:text-foreground"
          >
            <X size={18} strokeWidth={1.75} aria-hidden />
          </button>
        </div>
        {d && <EditorDePost destino={d} modo="modal" pedido={{ camada: d.camada, n: d.n }} aoFechar={fechar} />}
      </DialogContent>
    </Dialog>
  );
}
