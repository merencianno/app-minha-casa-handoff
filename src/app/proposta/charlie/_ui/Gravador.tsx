"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { AudioLines, BookOpen, Bookmark, Check, Mic, MicOff, Pause, Play, Square, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { IconeVivo } from "@/components/casa";
import { videoPorId } from "../_dados/videos";
import { btn, relogio, RotuloExemplo } from "./ui";

/* Gravador do Charlie (proposta T-015). Hoje é "Em breve": a tela nasce aqui.
   Gravar, pausar, retomar e marcar momento; forma de onda ao vivo (SIMULADA) com cronômetro e nome;
   ao parar, "Transcrevendo…" e depois o texto com os minutos e "Abrir no caderno"; lista de gravações;
   erro de microfone negado. Celular primeiro: controles de 44 px ou mais, ao alcance do polegar.
   Toda a microcopy desta tela é proposta (a função não existe no produto): marcada no código. */

type Estado = "pronto" | "gravando" | "pausado" | "transcrevendo" | "texto" | "erro";
type Gravacao = { id: string; nome: string; quando: string; duracao: number; estado: "transcrita" | "transcrevendo"; progresso?: number };

const BARRAS = 72;
const EXEMPLO = videoPorId("c12")!.transcricao!; // transcrição fictícia do pacote (aula de juros compostos)

/* Gravações de exemplo (fictícias). */
const GRAVACOES: Gravacao[] = [
  { id: "g1", nome: "Aula de sexta: juros compostos", quando: "hoje, 9:12", duracao: 1262, estado: "transcrita" }, // proposta de texto
  { id: "g2", nome: "Ideias para o TCC", quando: "ontem, 22:40", duracao: 318, estado: "transcrevendo", progresso: 64 }, // proposta de texto
  { id: "g3", nome: "Conversa sobre o orçamento da casa", quando: "8 de out.", duracao: 1745, estado: "transcrita" }, // proposta de texto
];

export function Gravador({ micNegado = false, estadoInicial = "pronto" }: { micNegado?: boolean; estadoInicial?: "pronto" | "texto" }) {
  const [estado, setEstado] = useState<Estado>(estadoInicial);
  const [seg, setSeg] = useState(estadoInicial === "texto" ? 512 : 0);
  const [nome, setNome] = useState("Gravação de 11 de out."); // proposta de texto
  const [ondas, setOndas] = useState<number[]>(() => Array.from({ length: BARRAS }, () => 0));
  const [marcas, setMarcas] = useState<number[]>(estadoInicial === "texto" ? [95, 410] : []);
  const [progresso, setProgresso] = useState(0);
  const [gravacoes, setGravacoes] = useState(GRAVACOES);
  const [tocandoEm, setTocandoEm] = useState<number | null>(null);
  const nivel = useRef(0.4);

  /* Cronômetro + onda simulada (amplitude suavizada, anda da direita para a esquerda). */
  useEffect(() => {
    if (estado !== "gravando") return;
    const calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const relogioId = setInterval(() => setSeg((s) => s + 0.1), 100);
    const ondaId = setInterval(
      () => {
        nivel.current = Math.min(1, Math.max(0.08, nivel.current + (Math.random() - 0.5) * 0.5));
        const fala = Math.random() < 0.12 ? 0.1 : nivel.current;
        setOndas((o) => [...o.slice(1), fala * (0.6 + Math.random() * 0.4)]);
      },
      calmo ? 400 : 90,
    );
    return () => {
      clearInterval(relogioId);
      clearInterval(ondaId);
    };
  }, [estado]);

  /* Transcrevendo… → texto */
  useEffect(() => {
    if (estado !== "transcrevendo") return;
    setProgresso(0);
    const id = setInterval(() => setProgresso((p) => (p >= 100 ? 100 : p + 4)), 110);
    const fim = setTimeout(() => setEstado("texto"), 2900);
    return () => {
      clearInterval(id);
      clearTimeout(fim);
    };
  }, [estado]);

  const gravar = () => {
    if (micNegado) return setEstado("erro");
    setSeg(0);
    setMarcas([]);
    setOndas(Array.from({ length: BARRAS }, () => 0));
    setEstado("gravando");
  };
  const parar = () => {
    setEstado("transcrevendo");
    setGravacoes((g) => [{ id: `g-${Date.now()}`, nome, quando: "agora", duracao: Math.floor(seg), estado: "transcrevendo", progresso: 0 }, ...g]);
  };
  const marcar = () => {
    setMarcas((m) => [...m, Math.floor(seg)]);
    toast(`Momento marcado em ${relogio(seg)}`); // proposta de texto
  };
  useEffect(() => {
    if (estado === "texto") setGravacoes((g) => g.map((x) => (x.estado === "transcrevendo" && x.quando === "agora" ? { ...x, estado: "transcrita" } : x)));
  }, [estado]);

  const ativo = estado === "gravando" || estado === "pausado";

  return (
    <div className="pilha-pagina">
      <header className="flex flex-col gap-1.5">
        <h1 className="t-titulo">Gravador</h1>
        <p className="t-legenda text-[14px]">Grave uma aula, uma conversa ou uma ideia. O Charlie transcreve com os minutos. {/* proposta de texto */}</p>
      </header>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-12">
        <div className="flex min-w-0 flex-col gap-8">
          {/* ---------- Gravador ---------- */}
          {estado !== "texto" && (
            <section aria-label="Gravador" className="superficie-casa flex flex-col items-center gap-6 px-5 pt-6 pb-8 sm:px-8">
              {/* Nome */}
              <label className="flex w-full max-w-md items-center justify-center gap-2">
                <span className="sr-only">Nome da gravação {/* proposta de texto */}</span>
                <input
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  maxLength={60}
                  className="t-subtitulo w-full rounded-controle bg-transparent px-2 py-1 text-center outline-none hover:bg-item-hover focus:bg-controle-sec"
                />
              </label>

              {estado === "erro" ? (
                <div role="alert" className="entra flex max-w-sm flex-col items-center gap-3 py-6 text-center">
                  <span className="inline-flex size-14 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--destructive)_10%,transparent)] text-destructive">
                    <MicOff size={24} aria-hidden />
                  </span>
                  <p className="t-subtitulo">O Charlie não conseguiu usar o microfone. {/* proposta de texto */}</p>
                  <p className="t-corpo">Permita o acesso ao microfone nas configurações do navegador e tente de novo. {/* proposta de texto */}</p>
                  <button type="button" onClick={() => setEstado("pronto")} className={cn(btn.secundario, "mt-2 h-11")}>
                    Tentar de novo {/* proposta de texto */}
                  </button>
                </div>
              ) : (
                <>
                  {/* Cronômetro */}
                  <div className="flex flex-col items-center gap-1.5">
                    <p className="num text-[3rem] leading-none font-light tracking-tight text-foreground sm:text-[3.5rem]" aria-live="off">
                      {relogio(seg)}
                      <span className="text-[0.45em] text-muted-foreground">,{Math.floor((seg % 1) * 10)}</span>
                    </p>
                    <p className="t-rotulo inline-flex h-5 items-center gap-1.5" aria-live="polite">
                      {estado === "gravando" && <span className="pulso-gravando size-2 rounded-full bg-[#d4402f]" aria-hidden />}
                      {estado === "gravando" ? "Gravando" : estado === "pausado" ? "Pausado" : estado === "transcrevendo" ? "Transcrevendo…" : "Pronto para gravar"} {/* proposta de texto */}
                    </p>
                  </div>

                  {/* Onda ao vivo (simulada) com as marcas */}
                  <div className="relative flex h-24 w-full max-w-xl items-center gap-[3px]" aria-hidden>
                    {ondas.map((a, i) => (
                      <span
                        key={i}
                        className={cn(
                          "flex-1 rounded-full transition-[height,background-color] duration-100",
                          estado === "gravando" ? "bg-destaque" : estado === "pausado" ? "bg-destaque/35" : "bg-foreground/12",
                        )}
                        style={{ height: `${Math.max(4, a * 100)}%`, opacity: 0.35 + (i / BARRAS) * 0.65 }}
                      />
                    ))}
                    <span className="absolute inset-y-0 right-0 w-px bg-[#d4402f]/70" />
                  </div>
                  <p className="sr-only">Forma de onda ao vivo, simulada</p>

                  {marcas.length > 0 && (
                    <ul className="flex max-w-xl flex-wrap justify-center gap-1.5" aria-label="Momentos marcados">
                      {marcas.map((m, i) => (
                        <li key={i} className="num inline-flex h-7 items-center gap-1 rounded-full bg-destaque-suave px-2.5 text-[12px] font-medium text-destaque">
                          <Bookmark size={12} aria-hidden /> {relogio(m)}
                        </li>
                      ))}
                    </ul>
                  )}

                  {estado === "transcrevendo" ? (
                    <div className="flex w-full max-w-sm flex-col gap-2" role="status">
                      <div className="h-1.5 overflow-hidden rounded-full bg-controle-sec">
                        <div className="h-full rounded-full bg-primary transition-[width] duration-150" style={{ width: `${progresso}%` }} />
                      </div>
                      <p className="t-legenda num text-center">Transcrevendo… {progresso}%</p>
                    </div>
                  ) : (
                    /* Controles: polegar. Marcar · Gravar/Pausar/Retomar · Parar */
                    <div className="grid w-full max-w-sm grid-cols-3 items-center justify-items-center">
                      <ControleRedondo rotulo="Marcar momento" icone={Bookmark} onClick={marcar} disabled={!ativo} />
                      {estado === "pronto" ? (
                        <BotaoGravar rotulo="Gravar" onClick={gravar} />
                      ) : (
                        <BotaoGravar
                          rotulo={estado === "gravando" ? "Pausar" : "Retomar"}
                          pausar={estado === "gravando"}
                          onClick={() => setEstado(estado === "gravando" ? "pausado" : "gravando")}
                        />
                      )}
                      <ControleRedondo rotulo="Parar" icone={Square} onClick={parar} disabled={!ativo || seg < 1} />
                    </div>
                  )}
                </>
              )}
            </section>
          )}

          {/* ---------- Transcrição pronta ---------- */}
          {estado === "transcrevendo" && <Esqueleto />}
          {estado === "texto" && (
            <section aria-labelledby="h-texto" className="entra flex flex-col gap-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div className="flex flex-col gap-1">
                  <p className="t-rotulo inline-flex items-center gap-1.5 text-emerald-700">
                    <Check size={14} aria-hidden /> Transcrição pronta {/* proposta de texto */}
                  </p>
                  <h2 id="h-texto" className="t-titulo">
                    {nome}
                  </h2>
                  <p className="t-legenda num">
                    {relogio(seg)} · {marcas.length} {marcas.length === 1 ? "momento marcado" : "momentos marcados"} {/* proposta de texto */}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={cn(btn.secundario, "h-11 sm:h-10")} onClick={() => setEstado("pronto")}>
                    <Mic size={16} aria-hidden /> Gravar outra {/* proposta de texto */}
                  </button>
                  <Link href="/proposta/charlie/editor?novo=1" className={cn(btn.primario, "h-11 sm:h-10")}>
                    <IconeVivo icone={BookOpen} tamanho={16} /> Abrir no caderno
                  </Link>
                </div>
              </div>
              <ol className="flex flex-col">
                {EXEMPLO.map((l) => {
                  const marcada = marcas.some((m) => m >= l.t && m < l.fim);
                  return (
                    <li key={l.t}>
                      <button
                        type="button"
                        onClick={() => setTocandoEm(l.t)}
                        className={cn(
                          "grid w-full grid-cols-[3.25rem_1fr] gap-3 rounded-controle-lg px-2 py-2.5 text-left transition-colors hover:bg-item-hover",
                          tocandoEm === l.t && "bg-destaque-suave",
                        )}
                        title="Ouvir deste ponto" // proposta de texto
                      >
                        <span className="num inline-flex items-start gap-1 pt-1 text-[12.5px] font-medium text-destaque">
                          {relogio(l.t)}
                          {marcada && <Bookmark size={12} className="mt-0.5" aria-label="momento marcado" />}
                        </span>
                        <span className="leitura-charlie text-[16.5px] leading-relaxed text-foreground">{l.texto}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
              <RotuloExemplo>Transcrição de exemplo, fictícia</RotuloExemplo>
            </section>
          )}
        </div>

        {/* ---------- Gravações ---------- */}
        <section aria-labelledby="h-gravacoes" className="flex flex-col gap-3">
          <h2 id="h-gravacoes" className="t-subtitulo">
            Gravações {/* proposta de texto */}
          </h2>
          <ul className="flex flex-col gap-1">
            {gravacoes.map((g) => (
              <li key={g.id} className="group/grav flex items-center gap-3 rounded-controle-lg px-2 py-2.5 hover:bg-item-hover">
                <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-controle-sec text-ink-body">
                  {g.estado === "transcrevendo" ? <AudioLines size={18} className="pulso-gravando" aria-hidden /> : <Play size={16} className="translate-x-px" aria-hidden />}
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="t-card truncate">{g.nome}</span>
                  <span className="t-legenda num truncate">
                    {g.quando} · {relogio(g.duracao)} ·{" "}
                    {g.estado === "transcrita" ? "transcrita" : `transcrevendo${g.progresso ? ` ${g.progresso}%` : "…"}`} {/* proposta de texto */}
                  </span>
                </span>
                <button
                  type="button"
                  aria-label={`Apagar ${g.nome}`}
                  onClick={() => setGravacoes((l) => l.filter((x) => x.id !== g.id))}
                  className="alvo inline-flex size-9 shrink-0 items-center justify-center rounded-controle text-muted-foreground opacity-0 transition-opacity group-hover/grav:opacity-100 hover:bg-item-hover hover:text-foreground focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
                >
                  <Trash2 size={15} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
          <RotuloExemplo />
        </section>
      </div>
    </div>
  );
}

function BotaoGravar({ rotulo, pausar, onClick }: { rotulo: string; pausar?: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="pressionar group/rec flex flex-col items-center gap-2" aria-label={rotulo}>
      <span className="inline-flex size-[4.5rem] items-center justify-center rounded-full bg-[#d4402f] text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_10px_26px_-10px_rgb(212_64_47/0.8)] transition-transform group-hover/rec:scale-105">
        {rotulo === "Gravar" ? <span className="size-6 rounded-full bg-white" /> : pausar ? <Pause size={26} fill="currentColor" aria-hidden /> : <Mic size={26} aria-hidden />}
      </span>
      <span className="text-[13px] font-medium text-foreground">{rotulo}</span>
    </button>
  );
}

function ControleRedondo({ rotulo, icone: Icone, onClick, disabled }: { rotulo: string; icone: typeof Mic; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className="pressionar flex flex-col items-center gap-2 disabled:opacity-35" aria-label={rotulo}>
      <span className="inline-flex size-12 items-center justify-center rounded-full bg-controle-sec text-foreground transition-colors hover:bg-controle-sec-hover">
        <Icone size={19} aria-hidden />
      </span>
      <span className="text-[12.5px] text-ink-body">{rotulo}</span>
    </button>
  );
}

function Esqueleto() {
  return (
    <div className="flex flex-col gap-3" aria-hidden>
      {[92, 78, 85, 60].map((w, i) => (
        <span key={i} className="h-3.5 animate-pulse rounded-full bg-controle-sec" style={{ width: `${w}%` }} />
      ))}
    </div>
  );
}
