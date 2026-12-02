"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowRight, BookOpen, Check, ClipboardCopy, Download, FileAudio, FilePlus2, GraduationCap, Pause, Play, Search, Send, Upload, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { IconeVivo } from "@/components/casa";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { CADERNOS } from "../_dados/biblioteca";
import { idDoYoutube, videoPorId } from "../_dados/videos";
import { btn, itemMenu, relogio, RotuloExemplo, vidroMenu } from "./ui";

/* Transcritor do Charlie (proposta T-015). Hoje é "Em breve": a tela nasce aqui, no padrão da transcrição
   da aula em áudio do Início (linha atual acesa, as outras recuam).
   Entrada por arquivo, link do YouTube ou aula do Início; fila com progresso; transcrição com minuto
   clicável e quem fala; busca; selecionar um trecho → "Enviar para um estudo"; exportar.
   Toda a microcopy desta tela é proposta (a função não existe no produto): marcada no código. */

type Linha = { t: number; voz: string; texto: string };
type Origem = "arquivo" | "youtube" | "aula";
type Item = { id: string; nome: string; origem: Origem; duracao: number; progresso: number; linhas: Linha[] };

/* Aula do Início: as falas são as do print da aula em áudio (literais); os minutos são estimados. */
const FALAS_AULA = [
  "Fala, meu amigo!",
  "Fala, minha amiga!",
  "Sejam todos muito bem-vindos.",
  "Antes de qualquer outra coisa, muito obrigado.",
  "Muito obrigado pela confiança de ter atendido ao meu chamado, de ter acreditado na minha promessa.",
  "E eu te prometo, em troca disso, a melhor aula e a mais simples,",
  "a mais objetiva sobre proteção e construção patrimonial que você terá na sua vida.",
  "Antes que você venha aqui esperando então que eu resolva para você em uma única aula todos os problemas financeiros da sua vida.",
  "Eu te adianto, essa aula não será a melhor aula sobre construção, proteção e multiplicação de patrimônio que você terá na vida.",
  "E eu espero que eu possa cumprir essa promessa, estou muito confiante, vou dar toda a minha energia.",
  "E ela não será porque ela vai te oferecer as ações que mais vão subir, quando comprar Bitcoin ou quando vender,",
  "quais são as empresas que vão multiplicar por 100,",
];
function comMinutos(falas: string[], voz = "Voz 1"): Linha[] {
  let t = 0;
  return falas.map((texto) => {
    const l = { t: Math.round(t), voz, texto };
    t += 1.2 + texto.split(" ").length / 2.6;
    return l;
  });
}
const JUROS = videoPorId("c12")!.transcricao!.map((l) => ({ t: l.t, voz: "Voz 1", texto: l.texto }));
const APRENDER = videoPorId("c13")!.transcricao!.map((l) => ({ t: l.t, voz: "Voz 1", texto: l.texto }));

const AULAS_INICIO = [
  { id: "a1", nome: "Aposente-se em 8 Anos · Aula 1", duracao: 2161 },
  { id: "a2", nome: "Aposente-se em 8 Anos · Aula 2", duracao: 5940 },
];

const FILA: Item[] = [
  { id: "f1", nome: "Aposente-se em 8 Anos · Aula 1", origem: "aula", duracao: 2161, progresso: 100, linhas: comMinutos(FALAS_AULA) },
  { id: "f2", nome: "aula-de-sexta-juros.m4a", origem: "arquivo", duracao: 1262, progresso: 100, linhas: JUROS },
  { id: "f3", nome: "Palestra: aprender a aprender", origem: "youtube", duracao: 2340, progresso: 42, linhas: APRENDER },
];

const ICONE: Record<Origem, typeof FileAudio> = { arquivo: FileAudio, youtube: Play, aula: GraduationCap };
const ROTULO_ORIGEM: Record<Origem, string> = { arquivo: "Arquivo", youtube: "YouTube", aula: "Aula do Início" }; // proposta de texto

export function Transcritor() {
  const [fila, setFila] = useState<Item[]>(FILA);
  const [aberto, setAberto] = useState("f1");
  const [entrada, setEntrada] = useState<Origem>("arquivo");
  const item = fila.find((f) => f.id === aberto) ?? fila[0];

  /* Fila: quem não terminou avança sozinho (simulado). */
  useEffect(() => {
    const id = setInterval(() => {
      setFila((l) => {
        let andou = false;
        const n = l.map((f) => {
          if (f.progresso >= 100 || andou) return f;
          andou = true; // um por vez, como fila
          return { ...f, progresso: Math.min(100, f.progresso + 3) };
        });
        return andou ? n : l;
      });
    }, 260);
    return () => clearInterval(id);
  }, []);

  const adicionar = (nome: string, origem: Origem, duracao: number, linhas: Linha[] = JUROS) => {
    const novo = { id: `f-${Date.now()}`, nome, origem, duracao, progresso: 0, linhas };
    setFila((l) => [...l, novo]);
    toast(`“${nome}” entrou na fila`); // proposta de texto
  };

  return (
    <div className="pilha-pagina">
      <header className="flex flex-col gap-1.5">
        <h1 className="t-titulo">Transcritor</h1>
        <p className="t-legenda text-[14px]">Áudio e vídeo viram texto com os minutos, pronto para estudar. {/* proposta de texto */}</p>
      </header>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[22rem_minmax(0,1fr)] lg:gap-12">
        {/* ---------- Entrada e fila ---------- */}
        <div className="flex min-w-0 flex-col gap-8">
          <section aria-labelledby="h-entrada" className="flex flex-col gap-4">
            <h2 id="h-entrada" className="t-subtitulo">
              Transcrever {/* proposta de texto */}
            </h2>
            <div role="tablist" aria-label="De onde vem" className="grid grid-cols-3 gap-1 rounded-controle bg-controle-sec p-0.5">
              {(["arquivo", "youtube", "aula"] as Origem[]).map((o) => (
                <button
                  key={o}
                  type="button"
                  role="tab"
                  aria-selected={entrada === o}
                  onClick={() => setEntrada(o)}
                  className={cn(
                    "h-9 truncate rounded-[8px] px-2 text-[13px] transition-[background-color,box-shadow]",
                    entrada === o ? "bg-card font-medium text-foreground shadow-suave" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {o === "aula" ? "Aula" : ROTULO_ORIGEM[o]}
                </button>
              ))}
            </div>
            {entrada === "arquivo" && <EntradaArquivo aoEscolher={(f) => adicionar(f.name, "arquivo", 900)} />}
            {entrada === "youtube" && <EntradaYoutube aoEnviar={(id) => adicionar(`youtube.com/watch?v=${id}`, "youtube", 900)} />}
            {entrada === "aula" && (
              <ul className="flex flex-col gap-1">
                {AULAS_INICIO.map((a) => (
                  <li key={a.id}>
                    <button
                      type="button"
                      onClick={() => adicionar(a.nome, "aula", a.duracao, comMinutos(FALAS_AULA))}
                      className="flex w-full items-center gap-3 rounded-controle-lg px-2 py-2.5 text-left transition-colors hover:bg-item-hover"
                    >
                      <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-controle-sec">
                        <GraduationCap size={17} aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="t-card block truncate">{a.nome}</span>
                        <span className="t-legenda num">{Math.round(a.duracao / 60)} min · áudio</span>
                      </span>
                      <IconeVivo icone={ArrowRight} tamanho={16} anim="deslocar" className="text-muted-foreground" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="h-fila" className="flex flex-col gap-3">
            <h2 id="h-fila" className="t-subtitulo">
              Fila {/* proposta de texto */}
            </h2>
            <ul className="flex flex-col gap-1">
              {fila.map((f) => {
                const Icone = ICONE[f.origem];
                const pronta = f.progresso >= 100;
                const naFila = f.progresso === 0;
                return (
                  <li key={f.id}>
                    <button
                      type="button"
                      disabled={!pronta}
                      onClick={() => setAberto(f.id)}
                      aria-current={f.id === item.id ? "true" : undefined}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-controle-lg px-2 py-2.5 text-left transition-colors enabled:hover:bg-item-hover",
                        f.id === item.id && "bg-item-ativo",
                      )}
                    >
                      <span className={cn("inline-flex size-10 shrink-0 items-center justify-center rounded-full", pronta ? "bg-destaque-suave text-destaque" : "bg-controle-sec text-ink-body")}>
                        {pronta ? <Check size={16} aria-hidden /> : <Icone size={16} aria-hidden />}
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col gap-1">
                        <span className="t-card truncate">{f.nome}</span>
                        {pronta ? (
                          <span className="t-legenda num">
                            {ROTULO_ORIGEM[f.origem]} · {relogio(f.duracao)} · pronta {/* proposta de texto */}
                          </span>
                        ) : (
                          <span className="flex items-center gap-2">
                            <span className="h-1 flex-1 overflow-hidden rounded-full bg-controle-sec">
                              <span className="block h-full rounded-full bg-primary transition-[width] duration-200" style={{ width: `${f.progresso}%` }} />
                            </span>
                            <span className="t-rotulo num w-20 text-right">{naFila ? "na fila" : `${f.progresso}%`}</span>
                          </span>
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <RotuloExemplo />
          </section>
        </div>

        {/* ---------- Transcrição ---------- */}
        <PainelTranscricao key={item.id} item={item} />
      </div>
    </div>
  );
}

function EntradaArquivo({ aoEscolher }: { aoEscolher: (f: File) => void }) {
  const [sobre, setSobre] = useState(false);
  return (
    <label
      onDragOver={(e) => {
        e.preventDefault();
        setSobre(true);
      }}
      onDragLeave={() => setSobre(false)}
      onDrop={(e) => {
        e.preventDefault();
        setSobre(false);
        const f = e.dataTransfer.files[0];
        if (f) aoEscolher(f);
      }}
      className={cn(
        "flex cursor-pointer flex-col items-center gap-2 rounded-painel border border-dashed px-4 py-7 text-center transition-colors",
        sobre ? "border-destaque bg-destaque-suave" : "border-input hover:bg-item-hover",
      )}
    >
      <Upload size={20} className="text-muted-foreground" aria-hidden />
      <span className="text-[14px] text-foreground">Solte um áudio ou vídeo aqui {/* proposta de texto */}</span>
      <span className="t-legenda">ou escolha no computador {/* proposta de texto */}</span>
      <input type="file" accept="audio/*,video/*" className="sr-only" onChange={(e) => e.target.files?.[0] && aoEscolher(e.target.files[0])} />
    </label>
  );
}

function EntradaYoutube({ aoEnviar }: { aoEnviar: (id: string) => void }) {
  const [url, setUrl] = useState("");
  const [erro, setErro] = useState(false);
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const id = idDoYoutube(url);
        if (!id) return setErro(true);
        aoEnviar(id);
        setUrl("");
      }}
    >
      <input
        value={url}
        onChange={(e) => {
          setUrl(e.target.value);
          setErro(false);
        }}
        type="url"
        inputMode="url"
        aria-label="Endereço do vídeo no YouTube"
        aria-invalid={erro}
        placeholder="https://youtube.com/watch?v=…"
        className="h-11 w-full rounded-controle bg-controle-sec px-3.5 text-[14px] outline-none placeholder:text-muted-foreground focus:bg-card focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--ring)_18%,transparent)] aria-invalid:shadow-[0_0_0_2px_var(--destructive)]"
      />
      {erro && (
        <p role="alert" className="text-[13px] text-destructive">
          Não reconheci esse endereço. Cole o link de um vídeo do YouTube.
        </p>
      )}
      <button type="submit" className={cn(btn.primario, "h-11 sm:h-10")}>
        Transcrever {/* proposta de texto */}
      </button>
    </form>
  );
}

/* ---------- Painel da transcrição ---------- */

function PainelTranscricao({ item }: { item: Item }) {
  const [t, setT] = useState(0);
  const [tocando, setTocando] = useState(false);
  const [busca, setBusca] = useState("");
  const [trecho, setTrecho] = useState("");
  const textoRef = useRef<HTMLOListElement>(null);
  const termo = busca.trim().toLowerCase();

  useEffect(() => {
    if (!tocando) return;
    const id = setInterval(() => setT((x) => Math.min(item.duracao, x + 0.5)), 500);
    return () => clearInterval(id);
  }, [tocando, item.duracao]);

  /* Seleção dentro do texto → barra "Enviar para um estudo". */
  useEffect(() => {
    const aoSelecionar = () => {
      const sel = document.getSelection();
      const el = textoRef.current;
      if (!sel || !el || sel.isCollapsed || sel.rangeCount === 0) return setTrecho("");
      if (!el.contains(sel.getRangeAt(0).commonAncestorContainer)) return;
      setTrecho(sel.toString().trim());
    };
    document.addEventListener("selectionchange", aoSelecionar);
    return () => document.removeEventListener("selectionchange", aoSelecionar);
  }, []);

  const atual = useMemo(() => {
    let i = 0;
    item.linhas.forEach((l, j) => {
      if (l.t <= t) i = j;
    });
    return i;
  }, [t, item.linhas]);
  const achados = termo ? item.linhas.filter((l) => l.texto.toLowerCase().includes(termo)).length : 0;
  const textoInteiro = item.linhas.map((l) => `[${relogio(l.t)}] ${l.voz}: ${l.texto}`).join("\n");

  const baixar = (ext: "txt" | "srt") => {
    const corpo =
      ext === "txt"
        ? textoInteiro
        : item.linhas
            .map((l, i) => {
              const fim = item.linhas[i + 1]?.t ?? l.t + 4;
              const ts = (s: number) => `${new Date(s * 1000).toISOString().slice(11, 19)},000`;
              return `${i + 1}\n${ts(l.t)} --> ${ts(fim)}\n${l.texto}\n`;
            })
            .join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([corpo], { type: "text/plain" }));
    a.download = `${item.nome.replace(/[\\/:*?"<>|]/g, "")}.${ext}`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <section aria-labelledby="h-transcricao" className="superficie-casa relative flex min-w-0 flex-col gap-5 p-5 sm:p-7">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 id="h-transcricao" className="t-subtitulo">
            Transcrição
          </h2>
          <p className="t-legenda truncate">{item.nome}</p>
        </div>
        <div className="flex items-center gap-2">
          <label className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-controle bg-controle-sec px-3 text-muted-foreground focus-within:bg-background sm:w-56 sm:flex-none">
            <Search size={15} aria-hidden />
            <input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar na transcrição" // proposta de texto
              aria-label="Buscar na transcrição"
              data-sem-anel
              className="h-full min-w-0 flex-1 bg-transparent text-[13.5px] text-foreground outline-none placeholder:text-muted-foreground"
            />
            {termo && <span className="t-rotulo num shrink-0">{achados}</span>}
          </label>
          <DropdownMenu>
            <DropdownMenuTrigger className={cn(btn.secundario, "h-9 px-3 text-[13px]")}>
              <Download size={15} aria-hidden /> <span className="max-sm:sr-only">Exportar</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className={vidroMenu}>
              <DropdownMenuItem className={itemMenu} onSelect={() => baixar("txt")}>
                Baixar .txt
              </DropdownMenuItem>
              <DropdownMenuItem className={itemMenu} onSelect={() => baixar("srt")}>
                Baixar .srt (legenda) {/* proposta de texto */}
              </DropdownMenuItem>
              <DropdownMenuItem
                className={itemMenu}
                onSelect={() => {
                  navigator.clipboard?.writeText(textoInteiro).catch(() => {});
                  toast("Copiado");
                }}
              >
                <ClipboardCopy size={15} aria-hidden /> Copiar o texto {/* proposta de texto */}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Player do áudio (simulado) */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setTocando((x) => !x)}
          aria-label={tocando ? "Pausar" : "Ouvir"}
          className="pressionar inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-botao"
        >
          {tocando ? <Pause size={18} fill="currentColor" aria-hidden /> : <Play size={18} fill="currentColor" className="translate-x-px" aria-hidden />}
        </button>
        <input
          type="range"
          min={0}
          max={item.duracao}
          value={Math.floor(t)}
          onChange={(e) => setT(Number(e.target.value))}
          aria-label="Tempo do áudio"
          className="barra-audio h-4 min-w-0 flex-1"
          style={{ ["--p" as string]: `${(t / item.duracao) * 100}%` }}
        />
        <span className="num shrink-0 text-[12.5px] text-muted-foreground">
          {relogio(t)} / {relogio(item.duracao)}
        </span>
      </div>

      <ol ref={textoRef} className="flex flex-col">
        {item.linhas.map((l, i) => {
          const agora = i === atual && (tocando || t > 0);
          const casa = termo && l.texto.toLowerCase().includes(termo);
          return (
            <li key={`${l.t}-${i}`} className={cn("grid grid-cols-[3.5rem_minmax(0,1fr)] gap-3 rounded-controle-lg px-2 py-2", agora && "bg-destaque-suave")}>
              <button type="button" onClick={() => (setT(l.t), setTocando(true))} className="flex flex-col items-start gap-0.5 pt-0.5 text-left" title="Ouvir deste ponto">
                <span className="num text-[12.5px] font-medium text-destaque hover:underline">{relogio(l.t)}</span>
                <span className="text-[11px] text-muted-foreground">{l.voz}</span>
              </button>
              <p
                className={cn(
                  "leitura-charlie text-[17px] leading-relaxed transition-colors select-text",
                  t > 0 || tocando ? (agora ? "text-foreground" : "text-ink-body/70") : "text-foreground",
                  termo && !casa && "opacity-45",
                )}
              >
                {termo ? marcar(l.texto, termo) : l.texto}
              </p>
            </li>
          );
        })}
      </ol>
      <RotuloExemplo>Minutos estimados e falas de exemplo {/* proposta de texto */}</RotuloExemplo>

      {/* Selecionou um trecho → enviar para um estudo */}
      {trecho && (
        <div className="entra vidro-casa sticky bottom-24 z-10 flex flex-col gap-2 rounded-painel-lg p-3 sm:flex-row sm:items-center md:bottom-6" role="region" aria-label="Trecho selecionado">
          <p className="leitura-charlie line-clamp-2 min-w-0 flex-1 px-1 text-[14px] text-foreground italic">“{trecho}”</p>
          <div className="flex shrink-0 items-center gap-1">
            <DropdownMenu>
              <DropdownMenuTrigger className={cn(btn.primario, "h-10")}>
                <Send size={15} aria-hidden /> Enviar para um estudo
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className={cn(vidroMenu, "max-h-80 max-w-[calc(100vw-2rem)] overflow-y-auto")}>
                <DropdownMenuLabel className="t-rotulo px-2.5">Para qual estudo {/* proposta de texto */}</DropdownMenuLabel>
                <DropdownMenuItem className={itemMenu} asChild>
                  <Link href="/proposta/charlie/editor?novo=1">
                    <FilePlus2 size={15} aria-hidden /> Novo texto
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator className="bg-linha-sutil" />
                {CADERNOS.filter((c) => c.tipo === "texto").map((c) => (
                  <DropdownMenuItem
                    key={c.id}
                    className={itemMenu}
                    onSelect={() =>
                      toast(`Trecho enviado para “${c.titulo}”`, {
                        // proposta de texto
                        action: { label: "Abrir", onClick: () => (window.location.href = `/proposta/charlie/editor?id=${c.id}`) },
                      })
                    }
                  >
                    <BookOpen size={15} aria-hidden /> <span className="truncate">{c.titulo}</span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <button type="button" onClick={() => (document.getSelection()?.removeAllRanges(), setTrecho(""))} className={btn.icone} aria-label="Desfazer a seleção">
              <X size={16} aria-hidden />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

function marcar(texto: string, termo: string) {
  const partes: React.ReactNode[] = [];
  const baixo = texto.toLowerCase();
  let i = 0;
  let k = baixo.indexOf(termo);
  while (k >= 0) {
    partes.push(texto.slice(i, k), <mark key={k} className="rounded-[3px] bg-[rgb(250_214_92/0.7)] text-inherit">{texto.slice(k, k + termo.length)}</mark>);
    i = k + termo.length;
    k = baixo.indexOf(termo, i);
  }
  partes.push(texto.slice(i));
  return partes;
}
