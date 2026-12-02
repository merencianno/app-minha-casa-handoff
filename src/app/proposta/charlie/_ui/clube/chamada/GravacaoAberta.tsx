"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ChevronRight, FileText, Highlighter, MonitorUp, Pause, Play, Presentation, RotateCcw, RotateCw, StickyNote, Video } from "lucide-react";
import { cn } from "@/lib/utils";
import { IconeVivo } from "@/components/casa";
import { dataCurta, EU, type Clube, type Gravacao, type MarcaGravacao, type Sala } from "../../../_dados/clube";
import { btn, relogio, RotuloExemplo } from "../../ui";
import { useClube } from "../Clube";
import { corDe } from "../pecas";
import { Quadro } from "./Quadro";

/* "Assistam tudo gravado" (da página): a gravação de uma chamada do clube, na sala onde aconteceu. SIMULADA: não há
   vídeo nem áudio; o player anda no tempo, mostra quem estava (e quem fala, de exemplo) e as marcações feitas
   durante a chamada: os destaques, as notas e as páginas apresentadas. Clicar numa marcação leva àquele minuto. */

const ICONE: Record<MarcaGravacao["tipo"], typeof Highlighter> = { destaque: Highlighter, nota: StickyNote, pagina: Presentation, tela: MonitorUp };
const ROTULO: Record<MarcaGravacao["tipo"], string> = { destaque: "Destaque", nota: "Nota", pagina: "Página", tela: "Tela" }; // proposta de texto
const VELOCIDADES = [1, 1.5, 2];

export function GravacaoAberta({ clube: c, sala, gravacao: g }: { clube: Clube; sala: Sala; gravacao: Gravacao }) {
  const { ir, painel } = useClube();
  const [t, setT] = useState(0);
  const [tocando, setTocando] = useState(false);
  const [vel, setVel] = useState(1);
  const marcas = [...g.marcas].sort((a, b) => a.t - b.t);
  const material = g.materialId ? sala.materiais.find((m) => m.id === g.materialId) : null;
  const nome = (id: string) => (id === EU ? "Você" : (painel.pessoas[id]?.nome ?? "Participante"));
  const primeiro = (id: string) => nome(id).split(" ")[0];
  /* a marcação "no ar": a última até 8 s atrás */
  const atual = [...marcas].reverse().find((m) => m.t <= t && t - m.t < 8) ?? null;

  useEffect(() => {
    if (!tocando) return;
    const passo = setInterval(() => setT((x) => Math.min(g.duracao, x + 0.25 * vel)), 250);
    return () => clearInterval(passo);
  }, [tocando, vel, g.duracao]);
  useEffect(() => {
    if (t >= g.duracao) setTocando(false);
  }, [t, g.duracao]);

  const pular = (s: number, tocar = true) => {
    setT(Math.max(0, Math.min(g.duracao, s)));
    if (tocar) setTocando(true);
  };

  /* Quem fala, de exemplo: muda a cada 7 s, com silêncios. */
  const fala = Math.floor(t / 7);
  const falando = fala % 4 === 3 ? null : g.pessoas[(fala * 7 + 3) % g.pessoas.length];
  const cols = g.pessoas.length <= 1 ? 1 : g.pessoas.length <= 4 ? 2 : g.pessoas.length <= 6 ? 3 : 4;

  return (
    <div className="flex min-h-0 flex-1 flex-col" data-gravacao={g.id}>
      <div className="flex min-h-14 shrink-0 items-center border-b border-linha-sutil px-4 py-2 lg:px-5">
        <button type="button" onClick={() => ir({ clube: c.id, sala: sala.id })} className={cn(btn.fantasma, "-ml-2 h-9 px-2 text-[13.5px]")}>
          <IconeVivo icone={ArrowLeft} tamanho={16} anim="voltar" /> <span className="max-w-56 truncate">{sala.nome}</span>
        </button>
      </div>
      <div className="@container/gravacao flex min-h-0 flex-1 flex-col gap-8 overflow-y-auto px-4 py-5 lg:px-5">
      <header className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <span aria-hidden className="inline-flex size-8 shrink-0 items-center justify-center rounded-[9px] bg-[rgb(212_64_47/0.1)] text-[#c2402f]">
              <Video size={16} strokeWidth={1.75} />
            </span>
            <div className="flex min-w-0 flex-col gap-1">
              <p className="t-legenda">Gravação · {sala.nome} {/* proposta de texto */}</p>
              <h1 className="t-titulo">{g.titulo}</h1>
              <p className="t-legenda num">
                {dataCurta(g.data)} · {g.hora} · {relogio(g.duracao)} · gravada por {primeiro(g.por)} {/* proposta de texto */}
              </p>
            </div>
          </div>
          {material && (
            <button type="button" onClick={() => ir({ clube: c.id, material: material.id })} className={cn(btn.secundario, "self-start sm:self-auto")}>
              <FileText size={15} aria-hidden /> Abrir o material {/* proposta de texto */}
            </button>
          )}
        </div>
      </header>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-10 @min-[46rem]/gravacao:grid-cols-[minmax(0,1fr)_18rem] @min-[46rem]/gravacao:gap-7">
        <section aria-label="Player da gravação" className="flex min-w-0 flex-col gap-3">
          <div className="relative aspect-video overflow-hidden rounded-painel bg-[#120f16] p-2 shadow-suave sm:p-3" data-player>
            <div className="grid size-full gap-1.5 sm:gap-2" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0,1fr))`, gridTemplateRows: `repeat(${Math.ceil(g.pessoas.length / cols)}, minmax(0,1fr))` }}>
              {g.pessoas.map((id) => (
                <Quadro
                  key={id}
                  nome={nome(id) === "Você" ? (painel.pessoas[EU]?.nome ?? "Você") : nome(id)}
                  cor={corDe(c, id)}
                  camera
                  microfone
                  falando={tocando && falando === id}
                  voce={id === EU}
                  compacto
                  className={cn("size-full", !tocando && "[&_.quadro-respira]:[animation:none]")}
                />
              ))}
            </div>
            {atual && (
              <p className="entra absolute inset-x-4 bottom-4 mx-auto w-fit max-w-[90%] rounded-[10px] bg-black/70 px-3 py-2 text-center text-[13px] leading-snug text-white" aria-live="polite" data-legenda>
                <b style={{ color: corDe(c, atual.pessoa).ponto }}>{primeiro(atual.pessoa)}</b> · {atual.texto}
              </p>
            )}
            {!tocando && (
              <button
                type="button"
                onClick={() => pular(t >= g.duracao ? 0 : t)}
                aria-label="Assistir"
                className="absolute inset-0 flex items-center justify-center bg-black/25 transition-colors hover:bg-black/15"
              >
                <span className="inline-flex size-16 items-center justify-center rounded-full bg-white/92 text-[#141018] shadow-lg">
                  <Play size={26} fill="currentColor" aria-hidden />
                </span>
              </button>
            )}
          </div>

          {/* a linha do tempo com as marcações */}
          <div className="relative h-8" data-linha-do-tempo>
            <input
              type="range"
              min={0}
              max={g.duracao}
              step={1}
              value={Math.round(t)}
              onChange={(e) => pular(Number(e.target.value), tocando)}
              aria-label="Posição na gravação"
              aria-valuetext={`${relogio(t)} de ${relogio(g.duracao)}`}
              className="absolute inset-x-0 top-1/2 h-8 w-full -translate-y-1/2 cursor-pointer accent-primary"
            />
            {marcas.map((m, i) => (
              <button
                key={i}
                type="button"
                onClick={() => pular(m.t)}
                title={`${relogio(m.t)} · ${primeiro(m.pessoa)}: ${m.texto}`}
                aria-label={`Ir a ${relogio(m.t)}: ${ROTULO[m.tipo]} de ${primeiro(m.pessoa)}`}
                className="absolute top-0 size-3 -translate-x-1/2 rounded-full ring-2 ring-background transition-transform hover:scale-150"
                style={{ left: `${(m.t / g.duracao) * 100}%`, background: corDe(c, m.pessoa).ponto }}
              />
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => (tocando ? setTocando(false) : pular(t >= g.duracao ? 0 : t))} className={btn.icone} aria-label={tocando ? "Pausar" : "Assistir"}>
              {tocando ? <Pause size={18} aria-hidden /> : <Play size={18} aria-hidden />}
            </button>
            <button type="button" onClick={() => pular(t - 10, tocando)} className={btn.icone} aria-label="Voltar 10 segundos">
              <RotateCcw size={17} aria-hidden />
            </button>
            <button type="button" onClick={() => pular(t + 10, tocando)} className={btn.icone} aria-label="Avançar 10 segundos">
              <RotateCw size={17} aria-hidden />
            </button>
            <span className="t-legenda num ml-1" data-tempo>
              {relogio(t)} / {relogio(g.duracao)}
            </span>
            <button
              type="button"
              onClick={() => setVel((v) => VELOCIDADES[(VELOCIDADES.indexOf(v) + 1) % VELOCIDADES.length])}
              className={cn(btn.secundario, "num ml-auto h-9 px-3 text-[13px]")}
              aria-label={`Velocidade ${vel}×`}
            >
              {String(vel).replace(".", ",")}×
            </button>
          </div>
          <RotuloExemplo>Gravação simulada: não há vídeo nem áudio, só quem estava e as marcações de tempo. {/* proposta de texto */}</RotuloExemplo>
        </section>

        <aside className="flex min-w-0 flex-col gap-3">
          <h2 className="t-subtitulo">
            Marcações <span className="num font-normal text-muted-foreground">({marcas.length})</span> {/* proposta de texto */}
          </h2>
          {marcas.length ? (
            <ol className="flex flex-col gap-1">
              {marcas.map((m, i) => {
                const I = ICONE[m.tipo];
                const ativa = atual === m;
                return (
                  <li key={i}>
                    <button
                      type="button"
                      onClick={() => pular(m.t)}
                      className={cn("-mx-2 flex w-[calc(100%+1rem)] items-start gap-3 rounded-controle px-2 py-2 text-left transition-colors hover:bg-item-hover", ativa && "bg-item-ativo")}
                      aria-current={ativa ? "true" : undefined}
                      data-marca={m.tipo}
                    >
                      <span className="num w-12 shrink-0 pt-0.5 text-[12.5px] font-medium text-primary">{relogio(m.t)}</span>
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="flex items-center gap-1.5 text-[12.5px]">
                          <span className="size-2 rounded-full" style={{ background: corDe(c, m.pessoa).ponto }} aria-hidden />
                          <b className="font-semibold" style={{ color: corDe(c, m.pessoa).tinta }}>
                            {primeiro(m.pessoa)}
                          </b>
                          <span className="inline-flex items-center gap-1 text-muted-foreground">
                            <I size={12} aria-hidden /> {ROTULO[m.tipo]}
                            {m.pagina ? ` · p. ${m.pagina}` : ""}
                          </span>
                        </span>
                        <span className="text-[13.5px] leading-snug text-pretty text-foreground">{m.texto}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="t-legenda rounded-painel border border-dashed border-linha-sutil px-4 py-6 text-[13.5px] text-pretty">
              Nenhum destaque nem nota durante esta chamada. {/* proposta de texto */}
            </p>
          )}
          <p className="t-legenda">
            Estiveram na chamada: {g.pessoas.map(primeiro).join(", ")}. {/* proposta de texto */}
          </p>
        </aside>
      </div>
      </div>
    </div>
  );
}

/** As gravações da sala, no cartão da sala do clube. */
export function GravacoesDaSala({ clube: c, sala }: { clube: Clube; sala: Sala }) {
  const { ir } = useClube();
  const l = sala.gravacoes ?? [];
  if (!l.length) return null;
  return (
    <div className="mt-3 flex flex-col border-t border-linha-sutil pt-2" data-gravacoes>
      <h4 className="t-rotulo mb-1">Gravações {/* proposta de texto */}</h4>
      <ul className="flex flex-col">
        {l.map((g) => (
          <li key={g.id}>
            <button
              type="button"
              onClick={() => ir({ clube: c.id, gravacao: g.id })}
              className="group -mx-2 flex min-h-12 w-[calc(100%+1rem)] items-center gap-3 rounded-controle px-2 py-2 text-left transition-colors hover:bg-item-hover"
              data-gravacao-linha={g.id}
            >
              <span aria-hidden className="inline-flex size-8 shrink-0 items-center justify-center rounded-[9px] bg-[rgb(212_64_47/0.1)] text-[#c2402f]">
                <Video size={15} strokeWidth={1.75} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-[14px] text-foreground">{g.titulo}</span>
                <span className="t-legenda num text-[12px]">
                  {dataCurta(g.data)} · {relogio(g.duracao)} · {g.pessoas.length} pessoas · {g.marcas.length} {g.marcas.length === 1 ? "marcação" : "marcações"} {/* proposta de texto */}
                </span>
              </span>
              <ChevronRight size={16} className="shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
