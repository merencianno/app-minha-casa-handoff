"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Bell, BookOpen, CalendarDays, Camera, Check, CircleDot, Hand, MessageSquareText, Mic, MicOff, MonitorUp, MonitorX, PhoneOff, Pin, PinOff, Play, Presentation, SendHorizontal, SmilePlus, StickyNote, Users, Video, VideoOff, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { acharClube, contarComentarios, dataCurta, EU, HOJE, LUGARES_CHAMADA, novoId, PDF_ENSAIOS, type Clube, type Comentario, type Gravacao, type MarcaGravacao, type Material, type Sala } from "../../../_dados/clube";
import { noMaterial } from "../Comentarios";
import { btn, relogio, vidroDialogo } from "../../ui";
import { useClube } from "../Clube";
import { corDe, CORES_PESSOA, type CorPessoa } from "../pecas";
import { MENSAGEM_CAMERA, useCamera } from "./useCamera";
import { Quadro, QuadroTela, type Reacao } from "./Quadro";
import { MENSAGEM_TELA, telaDisponivel, useTela } from "./useTela";
import { LeitorGrupo } from "../LeitorGrupo";
import { FaixaApresentacao, materialDaChamada, useLerJunto } from "./LerJunto";
import { AgendarChamada, podeAgendar } from "../Cronograma";

/* A chamada em grupo do clube (proposta T-024, lote G, "Fila do §100" item 2). Da página, e nem o zip tinha (o ao
   vivo do zip só existia na Sala de Aula, que fica fora): "Discutam ao-vivo, asisstam tudo gravado", "Reúna as
   pessoas, apresente o conteúdo, entre ao-vivo e guarde tudo gravado em um só lugar" e, no FAQ, "em grupo há leitura
   e vídeo com até oito pessoas". Nasce dentro do clube: os mesmos participantes, as mesmas cores e o mesmo limite de
   8. Tudo SIMULADO: as outras pessoas chegam, falam, levantam a mão e reagem sozinhas; a sua câmera de verdade só
   abre se você pedir, e não sai desta aba.

   Três telas na mesma URL (`?clube=…&sala=…&chamada=1`): a pré-sala, a chamada e "Você saiu da chamada".

   No jeito do Meet (pedido 122): a grade de até 8, "fixar" um quadro no palco, compartilhar a tela DE VERDADE
   (getDisplayMedia, opcional, com o estado de negado), a lateral com as pessoas e os comentários do material, e a barra
   com a hora e a sala à esquerda, os controles no meio e as pessoas e os comentários à direita. As regras de gravar são
   as mesmas. Sem chat (pedido 126): o clube é sala de estudo e o chat é do Fórum; no lugar dele, os mesmos comentários
   do material que ficam na sala. */

type Fase = "pre" | "na" | "fim";
export type Resumo = { duracao: number; pessoas: string[]; continuam: string[]; gravacao?: string | null };

const CAMERA_DESLIGADA_DE_INICIO = ["caio", "fabio"]; // exemplo
const MICROFONE_DESLIGADO_DE_INICIO = ["renata", "sofia"]; // exemplo
export const REACOES = ["👏", "👍", "❤️", "😂", "🤔"];

/** Botão redondo da barra da chamada. */
export const tecla =
  "pressionar alvo inline-flex size-11 shrink-0 items-center justify-center rounded-full transition-colors disabled:pointer-events-none disabled:opacity-35 sm:size-12";
export const teclaNeutra = "bg-white/12 text-white hover:bg-white/20";
export const teclaDesligada = "bg-[#f1f0f3] text-[#1c1722] hover:bg-white";
export const teclaAtiva = "bg-[#c9b8ff] text-[#1c1722] hover:bg-[#d8cbff]";

export function Chamada({ clube: c, sala, materialId }: { clube: Clube; sala: Sala; materialId: string | null }) {
  const { painel, mudar, ir } = useClube();
  const membro = painel.clubes.some((x) => x.id === c.id);
  const cam = useCamera();
  const [fase, setFase] = useState<Fase>("pre");
  const [mic, setMic] = useState(true);
  const [video, setVideo] = useState(true);
  const [nome, setNome] = useState(painel.pessoas[EU]?.nome ?? "Você");
  const [corLocal, setCorLocal] = useState<string | null>(null);
  const [resumo, setResumo] = useState<Resumo | null>(null);
  /* As cores dos outros (as escolhidas e as dadas pela ordem); a sua não pode repetir nenhuma. */
  /* Quem é do clube não repete a cor de outro participante; quem visita não repete a de quem está na chamada. */
  const usadas = useMemo(() => {
    const outros = membro ? c.membros.map((m) => m.id) : c.chamada?.pessoas ?? [];
    return new Set(outros.filter((id) => id !== EU).map((id) => chaveDaCor(corDe(c, id))));
  }, [c, membro]);
  const padrao = membro ? corDe(c, EU) : CORES_PESSOA[Object.keys(CORES_PESSOA).find((k) => !usadas.has(k)) ?? "roxo"];
  const minhaCor: CorPessoa = (corLocal && CORES_PESSOA[corLocal]) || padrao;

  /* A chamada ocupa a tela: a página de trás não rola. */
  useEffect(() => {
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = antes;
    };
  }, []);

  const escolherCor = (k: string) => {
    setCorLocal(k);
    if (membro)
      mudar((p) => {
        const cl = p.clubes.find((x) => x.id === c.id);
        if (cl) cl.cores = { ...cl.cores, [EU]: k };
      });
  };
  const voltar = () => {
    cam.parar();
    ir(materialId ? { clube: c.id, material: materialId } : { clube: c.id });
  };

  return (
    <section
      aria-label={`Chamada do clube ${c.nome}`}
      className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-[#120f16] text-white [color-scheme:dark]"
      data-chamada={fase}
    >
      {fase === "pre" && (
        <PreSala
          clube={c}
          sala={sala}
          membro={membro}
          cam={cam}
          mic={mic}
          setMic={setMic}
          video={video}
          setVideo={setVideo}
          nome={nome}
          setNome={setNome}
          cor={minhaCor}
          usadas={usadas}
          escolherCor={escolherCor}
          aoVoltar={voltar}
          aoEntrar={() => setFase("na")}
        />
      )}
      {fase === "na" && (
        <NaChamada
          clube={c}
          sala={sala}
          materialId={materialId}
          membro={membro}
          cam={cam}
          mic={mic}
          setMic={setMic}
          video={video}
          setVideo={setVideo}
          nome={nome}
          cor={minhaCor}
          aoSair={(r) => {
            cam.parar();
            setResumo(r);
            setFase("fim");
          }}
        />
      )}
      {fase === "fim" && resumo && (
        <Fim
          clube={c}
          sala={sala}
          resumo={resumo}
          aoVoltarAChamada={() => {
            setResumo(null);
            setFase("pre");
          }}
          aoVoltarAoClube={() => ir({ clube: c.id })}
        />
      )}
    </section>
  );
}

type Cam = ReturnType<typeof useCamera>;
const chaveDaCor = (x: CorPessoa) => Object.keys(CORES_PESSOA).find((k) => CORES_PESSOA[k] === x) ?? "";

/* ---------- Pré-sala ---------- */

function PreSala({
  clube: c,
  sala,
  membro,
  cam,
  mic,
  setMic,
  video,
  setVideo,
  nome,
  setNome,
  cor,
  usadas,
  escolherCor,
  aoVoltar,
  aoEntrar,
}: {
  clube: Clube;
  sala: Sala;
  membro: boolean;
  cam: Cam;
  mic: boolean;
  setMic: (v: boolean) => void;
  video: boolean;
  setVideo: (v: boolean) => void;
  nome: string;
  setNome: (v: string) => void;
  cor: CorPessoa;
  usadas: Set<string>;
  escolherCor: (k: string) => void;
  aoVoltar: () => void;
  aoEntrar: () => void;
}) {
  const { painel, mudar, ir } = useClube();
  const ativa = c.chamada?.salaId === sala.id ? c.chamada : null;
  const outraSala = c.chamada && c.chamada.salaId !== sala.id ? c.salas.find((s) => s.id === c.chamada?.salaId) : null;
  const pessoas = ativa?.pessoas ?? [];
  const cheia = pessoas.length >= LUGARES_CHAMADA;
  const arquivado = c.estado === "arquivado";
  const podeEntrar = !arquivado && (membro || c.visibilidade === "publico");
  const [esperando, setEsperando] = useState(false);
  const primeiro = (id: string) => painel.pessoas[id]?.nome.split(" ")[0] ?? "Alguém";
  const nomes = (ids: string[]) => (ids.length <= 1 ? ids.map(primeiro).join("") : `${ids.slice(0, -1).map(primeiro).join(", ")} e ${primeiro(ids[ids.length - 1])}`);
  const apresentando = ativa?.apresentando && pessoas.includes(ativa.apresentando) ? ativa.apresentando : null;
  const material = ativa?.materialId ? c.salas.flatMap((s) => s.materiais).find((m) => m.id === ativa.materialId) : null;

  /* "Avisar quando abrir um lugar" (SIMULADO): alguém sai da chamada cheia depois de uns segundos. */
  useEffect(() => {
    if (!esperando || !cheia) return;
    const t = setTimeout(() => {
      const sai = pessoas[2] ?? pessoas[pessoas.length - 1];
      mudar((p) => {
        const cl = acharClube(p, c.id);
        if (cl?.chamada) cl.chamada.pessoas = cl.chamada.pessoas.filter((x) => x !== sai);
      });
      toast("Abriu um lugar na chamada", { description: `${primeiro(sai)} saiu. Simulado.` }); // proposta de texto
      setEsperando(false);
    }, 5000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [esperando, cheia]);

  const alternarVideo = () => {
    setVideo(!video);
    cam.trilhas("video", !video);
  };
  const alternarMic = () => {
    setMic(!mic);
    cam.trilhas("audio", !mic);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <header className="flex items-center gap-3 px-4 pt-4 sm:px-6">
        <button type="button" onClick={aoVoltar} className="pressionar alvo inline-flex h-10 items-center gap-2 rounded-controle px-3 text-[13.5px] text-white/80 hover:bg-white/10 hover:text-white">
          <ArrowLeft size={16} aria-hidden /> {c.nome}
        </button>
      </header>
      <div className="mx-auto grid w-full max-w-5xl flex-1 grid-cols-[minmax(0,1fr)] content-center gap-8 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-12">
        {/* o seu quadro e as teclas */}
        <div className="flex flex-col gap-3">
          <Quadro nome={nome || "Você"} cor={cor} camera={video} microfone={mic} falando={mic && cam.falando} voce stream={cam.stream} className="aspect-video w-full" />
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button type="button" onClick={alternarMic} aria-pressed={!mic} aria-label={mic ? "Desligar o microfone" : "Ligar o microfone"} title={mic ? "Desligar o microfone" : "Ligar o microfone"} className={cn(tecla, mic ? teclaNeutra : teclaDesligada)}>
              {mic ? <Mic size={19} aria-hidden /> : <MicOff size={19} aria-hidden />}
            </button>
            <button type="button" onClick={alternarVideo} aria-pressed={!video} aria-label={video ? "Desligar a câmera" : "Ligar a câmera"} title={video ? "Desligar a câmera" : "Ligar a câmera"} className={cn(tecla, video ? teclaNeutra : teclaDesligada)}>
              {video ? <Video size={19} aria-hidden /> : <VideoOff size={19} aria-hidden />}
            </button>
          </div>
          <div className="flex min-h-11 flex-col items-center gap-1.5 text-center" data-camera-real={cam.estado}>
            {cam.estado === "desligada" && (
              <button type="button" onClick={cam.pedir} className="pressionar alvo inline-flex h-10 items-center gap-2 rounded-controle px-3 text-[13px] text-white/85 hover:bg-white/10 hover:text-white">
                <Camera size={15} aria-hidden /> Testar a minha câmera e o microfone {/* proposta de texto; o zip dizia "Testar câmera e microfone" */}
              </button>
            )}
            {cam.estado === "pedindo" && <p className="text-[13px] text-white/70">Aguardando o navegador… {/* texto do zip */}</p>}
            {cam.estado === "ligada" && (
              <p className="text-[12.5px] text-white/65">
                Só você se vê e se ouve aqui. {/* texto do zip */}
                <button type="button" onClick={cam.parar} className="ml-1 underline underline-offset-2 hover:text-white">
                  Fechar a câmera {/* proposta de texto */}
                </button>
              </p>
            )}
            {MENSAGEM_CAMERA[cam.estado] && (
              <p role="alert" className="max-w-md text-[13px] text-[#ffb4a8]">
                {MENSAGEM_CAMERA[cam.estado]}{" "}
                <span className="text-white/65">Sem câmera, a chamada segue com as suas iniciais. {/* proposta de texto */}</span>
              </p>
            )}
            {cam.estado === "desligada" && <p className="text-[12px] text-white/50">Opcional. Sem a câmera, o seu quadro mostra as suas iniciais. {/* proposta de texto */}</p>}
          </div>
        </div>

        {/* quem está, nome, cor e entrar */}
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <p className="text-[12.5px] font-medium tracking-wide text-white/60 uppercase">Chamada do clube {/* proposta de texto */}</p>
            <h1 className="font-display text-[1.75rem] leading-tight text-balance text-white">{sala.nome}</h1>
            <p className="text-[14px] text-pretty text-white/70">
              {pessoas.length === 0
                ? "Ninguém na chamada ainda. Você começa, e quem é do clube pode entrar." /* proposta de texto */
                : `${nomes(pessoas)} ${pessoas.length > 1 ? "estão" : "está"} na chamada.` /* proposta de texto */}
            </p>
            {pessoas.length > 0 && (
              <div className="mt-1 flex items-center gap-3">
                <span className="flex" aria-hidden>
                  {pessoas.slice(0, 8).map((id) => (
                    <span
                      key={id}
                      className="-ml-1.5 inline-flex size-8 items-center justify-center rounded-full text-[11.5px] font-semibold text-white ring-2 ring-[#120f16] first:ml-0"
                      style={{ background: corDe(c, id).ponto }}
                    >
                      {(painel.pessoas[id]?.nome ?? "?").split(" ").slice(0, 2).map((p) => p[0]).join("")}
                    </span>
                  ))}
                </span>
                <span className="num text-[13px] text-white/65" data-lugares-chamada={`${pessoas.length}/${LUGARES_CHAMADA}`}>
                  {pessoas.length} de {LUGARES_CHAMADA} lugares {/* proposta de texto */}
                </span>
              </div>
            )}
            {apresentando && material && (
              <p className="text-[13px] text-pretty text-white/70">
                {primeiro(apresentando)} está apresentando “{material.titulo}”. {/* proposta de texto */}
              </p>
            )}
          </div>

          {outraSala ? (
            <div className="flex flex-col gap-3 rounded-painel bg-white/8 p-4">
              <p className="text-[14px] text-white/85">A chamada do clube está na sala “{outraSala.nome}”. Uma chamada por clube. {/* proposta de texto */}</p>
              <button type="button" onClick={() => ir({ clube: c.id, sala: outraSala.id, chamada: true })} className="pressionar alvo inline-flex h-11 items-center justify-center rounded-controle bg-white px-4 text-[14px] font-medium text-[#1c1722] hover:bg-white/90">
                Ir para essa chamada {/* proposta de texto */}
              </button>
            </div>
          ) : !podeEntrar ? (
            <p className="rounded-painel bg-white/8 p-4 text-[14px] text-white/80">
              {arquivado ? "Este clube está arquivado e disponível somente para leitura." : "Para entrar na chamada, entre no clube." /* proposta de texto */}
            </p>
          ) : cheia ? (
            <div className="flex flex-col gap-3 rounded-painel bg-white/8 p-4" role="status" data-sala-cheia>
              <p className="text-[15px] font-semibold text-white">Sala cheia {/* proposta de texto */}</p>
              <p className="text-[14px] text-white/75">
                A chamada chegou a {LUGARES_CHAMADA} pessoas, o limite do clube: leitura e vídeo com até oito pessoas. {/* proposta de texto; "leitura e vídeo com até oito pessoas" é da página */}
              </p>
              <button
                type="button"
                disabled={esperando}
                onClick={() => setEsperando(true)}
                className="pressionar alvo inline-flex h-11 items-center justify-center gap-2 rounded-controle bg-white/14 px-4 text-[14px] text-white hover:bg-white/20 disabled:opacity-60"
              >
                <Bell size={15} aria-hidden /> {esperando ? "Você será avisado quando abrir um lugar" : "Avisar quando abrir um lugar"} {/* proposta de texto */}
              </button>
            </div>
          ) : (
            <>
              <label className="flex flex-col gap-1.5">
                <span className="text-[13px] font-medium text-white/85">Seu nome na chamada {/* proposta de texto */}</span>
                <input
                  value={nome}
                  maxLength={40}
                  onChange={(e) => setNome(e.target.value)}
                  className="h-11 rounded-controle border border-white/12 bg-white/8 px-3 text-[14px] text-white outline-none placeholder:text-white/40 focus:border-white/40"
                />
              </label>
              <div className="flex flex-col gap-1.5">
                <span className="text-[13px] font-medium text-white/85" id="cor-chamada">
                  Sua cor {/* proposta de texto */}
                </span>
                <div role="radiogroup" aria-labelledby="cor-chamada" className="flex flex-wrap items-center gap-2">
                  {Object.entries(CORES_PESSOA).map(([k, x]) => {
                    const ocupada = usadas.has(k);
                    const minha = x === cor;
                    return (
                      <button
                        key={k}
                        type="button"
                        role="radio"
                        aria-checked={minha}
                        aria-label={ocupada ? `${x.nome} (já é de outra pessoa)` : x.nome}
                        disabled={ocupada}
                        onClick={() => escolherCor(k)}
                        className="alvo inline-flex size-9 items-center justify-center rounded-full transition-transform hover:scale-110 disabled:opacity-40 disabled:hover:scale-100"
                        style={{ background: x.ponto, boxShadow: minha ? "0 0 0 2px #120f16, 0 0 0 4px #fff" : undefined }}
                      >
                        {minha && <Check size={16} className="text-white" aria-hidden />}
                        {ocupada && <span className="h-0.5 w-7 rotate-45 rounded-full bg-white" aria-hidden />}
                      </button>
                    );
                  })}
                </div>
                <span className="text-[12px] text-white/55">Cores diferentes, pessoas diferentes.</span>
              </div>
              <button
                type="button"
                onClick={aoEntrar}
                disabled={!nome.trim()}
                className="pressionar alvo inline-flex h-12 items-center justify-center gap-2 rounded-controle bg-white px-5 text-[15px] font-semibold text-[#1c1722] shadow-botao hover:bg-white/90 disabled:opacity-50"
                data-entrar
              >
                {pessoas.length ? "Entrar na chamada" : "Começar a chamada" /* proposta de texto */}
              </button>
            </>
          )}
          <p className="text-[12px] text-white/50">
            Chamada simulada: as outras pessoas são de exemplo e nada sai desta aba. {/* proposta de texto */}
          </p>
        </div>
      </div>
    </div>
  );
}

/* ---------- Na chamada ---------- */

type EstadoPessoa = { camera: boolean; microfone: boolean };
const estadoInicial = (id: string): EstadoPessoa => ({ camera: !CAMERA_DESLIGADA_DE_INICIO.includes(id), microfone: !MICROFONE_DESLIGADO_DE_INICIO.includes(id) });

export function useCalmo() {
  const [calmo, setCalmo] = useState(false);
  useEffect(() => setCalmo(window.matchMedia("(prefers-reduced-motion: reduce)").matches), []);
  return calmo;
}

/** O que as outras pessoas fazem sozinhas (SIMULADO): chegam, falam, levantam a mão e reagem. */
function useSimulacao(c: Clube, sala: Sala, materialId: string | null) {
  const { painel, mudar } = useClube();
  const calmo = useCalmo();
  const pessoas = useMemo(() => (c.chamada?.salaId === sala.id ? c.chamada.pessoas : []), [c.chamada, sala.id]);
  const ref = useRef(pessoas);
  ref.current = pessoas;
  const [estados, setEstados] = useState<Record<string, EstadoPessoa>>({});
  const [falando, setFalando] = useState<string | null>(null);
  const [maos, setMaos] = useState<string[]>([]);
  const [reacoes, setReacoes] = useState<Record<string, Reacao[]>>({});
  const seq = useRef(0);
  const nome = useRef(painel.pessoas);
  nome.current = painel.pessoas;

  const reagir = useCallback((id: string, emoji: string) => {
    const r = { id: ++seq.current, emoji };
    setReacoes((x) => ({ ...x, [id]: [...(x[id] ?? []), r] }));
    setTimeout(() => setReacoes((x) => ({ ...x, [id]: (x[id] ?? []).filter((y) => y.id !== r.id) })), 2700);
  }, []);

  /* Entrar: a chamada passa a existir no clube (com quem já estava). */
  useEffect(() => {
    mudar((p) => {
      const cl = acharClube(p, c.id);
      if (cl && (!cl.chamada || cl.chamada.salaId !== sala.id)) cl.chamada = { salaId: sala.id, materialId, pessoas: [] };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Quem é do clube e não está chega aos poucos, até os 8 lugares. */
  useEffect(() => {
    const ja = c.chamada?.salaId === sala.id ? c.chamada.pessoas : [];
    const chegam = c.membros
      .map((m) => m.id)
      .filter((id) => id !== EU && !ja.includes(id))
      .slice(0, Math.max(0, LUGARES_CHAMADA - 1 - ja.length));
    const timers = chegam.map((id, i) =>
      setTimeout(
        () => {
          if (ref.current.includes(id) || ref.current.length >= LUGARES_CHAMADA - 1) return;
          mudar((p) => {
            const cl = acharClube(p, c.id);
            if (cl?.chamada && !cl.chamada.pessoas.includes(id)) cl.chamada.pessoas.push(id);
          });
          toast(`${nome.current[id]?.nome.split(" ")[0]} entrou na chamada`, { description: "Simulado." }); // proposta de texto
        },
        2200 + i * 2600,
      ),
    );
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Quem fala: alguém com o microfone aberto, ou ninguém. */
  useEffect(() => {
    const t = setInterval(
      () => {
        const abertos = ref.current.filter((id) => (estados[id] ?? estadoInicial(id)).microfone);
        setFalando(!abertos.length || Math.random() < 0.28 ? null : abertos[Math.floor(Math.random() * abertos.length)]);
      },
      calmo ? 4800 : 2800,
    );
    return () => clearInterval(t);
  }, [estados, calmo]);

  /* Uma mão levantada e algumas reações, de vez em quando. */
  useEffect(() => {
    const mao = setTimeout(() => {
      const id = ref.current[ref.current.length - 1];
      if (!id) return;
      setMaos((m) => [...m, id]);
      setTimeout(() => setMaos((m) => m.filter((x) => x !== id)), 14000);
    }, 9000);
    const r = setInterval(() => {
      const l = ref.current;
      if (!l.length || Math.random() < 0.4) return;
      reagir(l[Math.floor(Math.random() * l.length)], REACOES[Math.floor(Math.random() * REACOES.length)]);
    }, 9000);
    return () => {
      clearTimeout(mao);
      clearInterval(r);
    };
  }, [reagir]);

  const estadoDe = (id: string) => estados[id] ?? estadoInicial(id);
  return { pessoas, estadoDe, setEstados, falando, maos, reacoes, reagir };
}

function NaChamada({
  clube: c,
  sala,
  materialId,
  membro,
  cam,
  mic,
  setMic,
  video,
  setVideo,
  nome,
  cor,
  aoSair,
}: {
  clube: Clube;
  sala: Sala;
  materialId: string | null;
  membro: boolean;
  cam: Cam;
  mic: boolean;
  setMic: (v: boolean) => void;
  video: boolean;
  setVideo: (v: boolean) => void;
  nome: string;
  cor: CorPessoa;
  aoSair: (r: Resumo) => void;
}) {
  const { painel, mudar } = useClube();
  const calmo = useCalmo();
  const sim = useSimulacao(c, sala, materialId);
  const [seg, setSeg] = useState(0);
  const [mao, setMao] = useState(false);
  const [reagindo, setReagindo] = useState(false);
  /* a lateral do Meet: as pessoas ou os comentários do material (pedido 126: não há chat no clube; o chat é do Fórum) */
  const [lateral, setLateral] = useState<"pessoas" | "comentarios" | null>(null);
  /* o quadro fixado no palco: uma pessoa ou a tela ("tela") */
  const [fixado, setFixado] = useState<string | null>(null);
  const pessoas = sim.pessoas;
  const [podeTela, setPodeTela] = useState(false);
  useEffect(() => setPodeTela(telaDisponivel()), []);

  /* Gravar (da página: "guarde tudo gravado em um só lugar"). SIMULADO: guarda quem estava, a duração e as marcações de
     tempo (destaques, notas, páginas apresentadas e a tela compartilhada). Decisão nossa: grava quem cria o clube ou
     modera, só no computador; todos na chamada veem o aviso e o selo "Gravando". */
  const podeGravar = membro && c.estado !== "arquivado" && c.meuPapel !== "participante";
  const [gravando, setGravando] = useState<{ inicio: number; marcas: MarcaGravacao[]; pessoas: string[] } | null>(null);
  const gravRef = useRef(gravando);
  gravRef.current = gravando;
  const segRef = useRef(seg);
  segRef.current = seg;
  const [confirmarGravar, setConfirmarGravar] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [nota, setNota] = useState<string | null>(null);
  const meuPrimeiro = (nome || "Você").split(" ")[0];
  const marcar = useCallback((m: Omit<MarcaGravacao, "t">) => setGravando((g) => (g ? { ...g, marcas: [...g.marcas, { ...m, t: segRef.current - g.inicio }] } : g)), []);
  const avisar = useCallback((texto: string) => {
    setAviso(texto);
    window.setTimeout(() => setAviso((a) => (a === texto ? null : a)), 6000);
  }, []);

  /* Compartilhar a tela de verdade (Meet). A tela vai para o palco; os outros continuam simulados. */
  const tela = useTela(() => {
    avisar("Você parou de compartilhar a tela."); // proposta de texto
  });
  const telaAtiva = tela.estado === "ligada" && !!tela.stream;

  /* Ler junto: o material da chamada ao lado da grade. Se alguém já apresenta, a leitura já abre. */
  const material = materialDaChamada(c, sala, materialId);
  const leitura = useLerJunto({
    clube: c,
    material,
    pessoas,
    calmo,
    aoApresentarPagina: (quem, pagina) => marcar({ pessoa: quem, tipo: "pagina", texto: `Apresentou a p. ${pagina + 1}`, pagina: pagina + 1 }), // proposta de texto
  });
  const [lendo, setLendo] = useState(() => !!material && !!leitura.apresentando);
  const podeMarcar = membro && c.estado !== "arquivado";
  /* Uma apresentação por vez, como no Meet: a tela e o material não dividem o palco. */
  const abrirLeitura = (abrir: boolean) => {
    if (abrir && telaAtiva) tela.parar();
    setLendo(abrir);
  };
  const apresentar = () => {
    if (!material) return;
    abrirLeitura(true);
    const antes = leitura.apresentando;
    leitura.setApresentando(EU);
    toast(antes && antes !== EU ? `Você assumiu a apresentação de ${leitura.primeiro(antes)}` : "Você está apresentando", { description: "Todos seguem a sua página. Simulado." }); // proposta de texto
  };
  const compartilhar = async () => {
    if (telaAtiva) {
      tela.parar();
      avisar("Você parou de compartilhar a tela."); // proposta de texto
      return;
    }
    if (leitura.apresentando === EU) leitura.setApresentando(null);
    setLendo(false);
    const ok = await tela.pedir();
    if (ok) {
      setFixado("tela");
      marcar({ pessoa: EU, tipo: "tela", texto: "Compartilhou a tela" }); // proposta de texto
      toast("Você está compartilhando a tela", { description: "A tela aparece nesta aba. Os outros participantes são simulados." }); // proposta de texto
    }
  };

  useEffect(() => {
    const t = setInterval(() => setSeg((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, []);

  const alternarMic = () => {
    setMic(!mic);
    cam.trilhas("audio", !mic);
  };
  const alternarVideo = () => {
    setVideo(!video);
    cam.trilhas("video", !video);
  };
  /* Quem entra durante a gravação também esteve nela. */
  useEffect(() => {
    setGravando((g) => (g && pessoas.some((id) => !g.pessoas.includes(id)) ? { ...g, pessoas: [...g.pessoas, ...pessoas.filter((id) => !g.pessoas.includes(id))] } : g));
  }, [pessoas]);
  /* Alguém do exemplo marca uma nota durante a gravação (SIMULADO). */
  const gravandoDesde = gravando?.inicio ?? null;
  useEffect(() => {
    if (gravandoDesde === null) return;
    const t = setTimeout(() => {
      const quem = pessoas[0];
      if (!quem) return;
      marcar({ pessoa: quem, tipo: "nota", texto: "Vale voltar neste trecho na próxima chamada." }); // proposta de texto
      toast(`${painel.pessoas[quem]?.nome.split(" ")[0]} marcou uma nota na gravação`, { description: "Simulado." }); // proposta de texto
    }, 12000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gravandoDesde]);

  const comecarGravacao = () => {
    setGravando({ inicio: seg, marcas: telaAtiva ? [{ t: 0, pessoa: EU, tipo: "tela", texto: "Compartilhando a tela" }] : [], pessoas: [EU, ...pessoas] }); // proposta de texto
    setConfirmarGravar(false);
    avisar(`${meuPrimeiro} começou a gravar. Todos na chamada foram avisados.`); // proposta de texto
  };
  /** Guarda a gravação na sala (em "Gravações") e devolve o id. */
  const guardarGravacao = (): string | null => {
    const g = gravRef.current;
    if (!g) return null;
    const agora = new Date();
    const nova: Gravacao = {
      id: novoId("g"),
      titulo: `Chamada de ${dataCurta(HOJE)}`, // proposta de texto
      data: HOJE,
      hora: `${String(agora.getHours()).padStart(2, "0")}:${String(agora.getMinutes()).padStart(2, "0")}`,
      duracao: Math.max(1, segRef.current - g.inicio),
      por: EU,
      pessoas: g.pessoas,
      materialId: material?.id ?? null,
      marcas: g.marcas,
    };
    mudar((p) => {
      const s = acharClube(p, c.id)?.salas.find((x) => x.id === sala.id);
      if (s) s.gravacoes = [nova, ...(s.gravacoes ?? [])];
    });
    setGravando(null);
    return nova.id;
  };
  const pararGravacao = () => {
    if (!guardarGravacao()) return;
    avisar("A gravação parou."); // proposta de texto
    toast(`Gravação guardada em Gravações · ${sala.nome}`, { description: "Simulada." }); // proposta de texto
  };

  const sair = () => {
    const continuam = [...pessoas];
    const gravacao = guardarGravacao();
    tela.parar();
    mudar((p) => {
      const cl = acharClube(p, c.id);
      if (cl?.chamada && !cl.chamada.pessoas.length) cl.chamada = null;
    });
    aoSair({ duracao: seg, pessoas: [EU, ...pessoas], continuam, gravacao });
  };

  const quadros = [
    { id: EU, nome: nome || "Você", cor, camera: video, microfone: mic, falando: mic && cam.falando, mao, voce: true, pagina: leitura.minhaPagina },
    ...pessoas.map((id) => ({
      pagina: leitura.posicoes[id]?.pagina ?? null,
      id,
      nome: painel.pessoas[id]?.nome ?? "Participante",
      cor: corDe(c, id),
      camera: sim.estadoDe(id).camera,
      microfone: sim.estadoDe(id).microfone,
      falando: sim.falando === id,
      mao: sim.maos.includes(id),
      voce: false,
    })),
  ];
  const total = quadros.length;
  /* O palco (Meet): a tela fixada, ou a pessoa fixada; a leitura tem o seu próprio arranjo. */
  const fixo = fixado === "tela" ? (telaAtiva ? "tela" : null) : fixado && quadros.some((q) => q.id === fixado) ? fixado : null;
  const modo: "leitura" | "palco" | "grade" = lendo && material && !telaAtiva ? "leitura" : fixo ? "palco" : "grade";
  /* fixar alguém (ou a tela) leva ao palco; com a leitura aberta, ela fecha, como trocar de apresentação no Meet */
  const fixar = (id: string) => {
    if (fixo !== id && lendo) setLendo(false);
    setFixado((f) => (f === id ? null : id));
  };
  const desenhar = (q: (typeof quadros)[number], extra: { compacto?: boolean; className?: string; pagina?: boolean }) => (
    <Quadro
      key={q.id}
      nome={q.nome}
      cor={q.cor}
      camera={q.camera}
      microfone={q.microfone}
      falando={q.falando}
      mao={q.mao}
      voce={q.voce}
      apresentando={extra.pagina ? leitura.apresentando === q.id : undefined}
      pagina={extra.pagina ? q.pagina : undefined}
      stream={q.voce ? cam.stream : null}
      reacoes={q.voce ? sim.reacoes[EU] : sim.reacoes[q.id]}
      compacto={extra.compacto}
      fixado={fixo === q.id}
      aoFixar={() => fixar(q.id)}
      className={extra.className}
    />
  );
  const quadroTela = (compacto: boolean, className: string) =>
    telaAtiva && tela.stream ? <QuadroTela key="tela" stream={tela.stream} nome={meuPrimeiro} fixado={fixo === "tela"} aoFixar={() => fixar("tela")} compacto={compacto} className={className} /> : null;
  /* A grade: 1, 2, 2×2, 3 colunas, 4 colunas (a tela sem fixar conta como um quadro); no celular, em pilha. */
  const naGrade = total + (telaAtiva ? 1 : 0);
  const cols = naGrade <= 1 ? 1 : naGrade <= 4 ? 2 : naGrade <= 6 ? 3 : 4;
  const linhas = Math.ceil(naGrade / cols);

  /* Os comentários da lateral: os do material lido junto ou, sem ele, o primeiro material da sala. */
  const materialComentado = material ?? sala.materiais[0] ?? null;
  const totalComentarios = materialComentado ? contarComentarios(materialComentado.comentarios) : 0;
  const botaoLateral = (qual: "pessoas" | "comentarios", className?: string) =>
    qual === "comentarios" && !materialComentado ? null : (
    <button
      type="button"
      onClick={() => setLateral((l) => (l === qual ? null : qual))}
      aria-pressed={lateral === qual}
      aria-label={qual === "pessoas" ? `Pessoas na chamada: ${total} de ${LUGARES_CHAMADA}` : `Comentários: ${totalComentarios}`}
      title={qual === "pessoas" ? "Pessoas" : "Comentários" /* proposta de texto */}
      className={cn("pressionar alvo relative inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-[13px] transition-colors", lateral === qual ? "bg-[#c9b8ff] text-[#1c1722]" : "bg-white/10 text-white hover:bg-white/16", className)}
      data-lateral={qual}
      data-total={qual === "pessoas" ? `${total}/${LUGARES_CHAMADA}` : undefined}
    >
      {qual === "pessoas" ? <Users size={16} aria-hidden /> : <MessageSquareText size={16} aria-hidden />}
      {qual === "pessoas" && <span className="num">{total}/{LUGARES_CHAMADA}</span>}
      {qual === "comentarios" && totalComentarios > 0 && <span className="num">{totalComentarios}</span>}
    </button>
  );

  return (
    <>
      <header className="flex items-center gap-3 px-4 pt-3 pb-2 sm:px-6">
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-[12px] text-white/60">{c.nome}</span>
          <span className="truncate text-[15px] font-semibold text-white">{sala.nome}</span>
        </div>
        {gravando && (
          <span role="status" className="num inline-flex items-center gap-1.5 rounded-full bg-[#d4402f] px-2.5 py-1 text-[12px] font-semibold text-white" data-gravando>
            <span className="pulso-gravando size-2 rounded-full bg-white" aria-hidden /> Gravando {relogio(seg - gravando.inicio)} {/* proposta de texto */}
          </span>
        )}
        {telaAtiva && (
          <span className="hidden items-center gap-1.5 rounded-full bg-[#c9b8ff] px-2.5 py-1 text-[12px] font-semibold text-[#1c1722] sm:inline-flex" data-compartilhando>
            <MonitorUp size={13} aria-hidden /> Você está compartilhando a tela {/* proposta de texto */}
          </span>
        )}
        <span className="hidden rounded-full bg-white/10 px-2 py-0.5 text-[11.5px] text-white/70 sm:inline">Simulada {/* proposta de texto */}</span>
        {botaoLateral("pessoas", "lg:hidden")}
        {botaoLateral("comentarios", "lg:hidden")}
      </header>

      <div className={cn("relative flex min-h-0 flex-1 gap-3 px-3 pb-2 sm:px-6", modo === "leitura" && "flex-col lg:flex-row")}>
        {aviso && (
          <p role="status" className="entra absolute top-2 left-1/2 z-20 flex max-w-[calc(100%-2rem)] -translate-x-1/2 items-center gap-2 rounded-full bg-[#2a2331] px-4 py-2 text-[13px] text-white shadow-2xl" data-aviso-gravacao>
            <span className="size-2 shrink-0 rounded-full bg-[#ff5a47]" aria-hidden /> {aviso}
          </p>
        )}
        {MENSAGEM_TELA[tela.estado] && (
          <div role="alert" className="entra absolute inset-x-3 bottom-3 z-20 mx-auto flex max-w-xl items-start gap-3 rounded-[14px] bg-[#2a2331] px-4 py-3 text-[13px] text-white shadow-2xl sm:inset-x-6" data-tela-negada={tela.estado}>
            <MonitorUp size={16} className="mt-0.5 shrink-0 text-[#ffb4a8]" aria-hidden />
            <p className="min-w-0 flex-1 text-pretty">{MENSAGEM_TELA[tela.estado]}</p>
            <button type="button" onClick={() => tela.parar()} aria-label="Fechar o aviso" className="alvo -m-1 inline-flex size-8 shrink-0 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white">
              <X size={15} />
            </button>
          </div>
        )}
        {modo === "leitura" && material ? (
          <>
            {/* a leitura (no celular, embaixo dos quadros) */}
            <div className="order-2 flex min-h-0 flex-1 flex-col overflow-hidden rounded-painel bg-background text-foreground [color-scheme:normal] lg:order-1" data-ler-junto>
              <FaixaApresentacao l={leitura} podeApresentar />
              <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-6 sm:py-5">
                <LeitorGrupo
                  clube={c}
                  material={material}
                  membro={membro}
                  podeMarcar={podeMarcar}
                  naChamada={{
                    presentes: leitura.presentes,
                    conduzir: leitura.conduzir,
                    aoVirar: leitura.aoVirar,
                    aoDestacar: (d) => {
                      const trecho = PDF_ENSAIOS.paginas[d.pagina].paragrafos[d.paragrafo].slice(d.ini, d.fim);
                      marcar({ pessoa: EU, tipo: "destaque", texto: `“${trecho}”${d.nota ? ` · ${d.nota}` : ""}`, pagina: d.pagina + 1 });
                    },
                  }}
                />
              </div>
            </div>
            {/* os quadros: carrossel no celular, coluna no computador */}
            <div
              className="order-1 flex shrink-0 snap-x snap-mandatory gap-2 overflow-x-auto pb-1 lg:order-2 lg:w-64 lg:snap-none lg:flex-col lg:overflow-x-hidden lg:overflow-y-auto lg:pb-0"
              aria-label="Quem está na chamada"
              data-carrossel={total}
            >
              {quadros.map((q) => desenhar(q, { compacto: true, pagina: true, className: "aspect-[4/3] w-[40%] shrink-0 snap-start sm:w-[30%] lg:aspect-video lg:w-full" }))}
            </div>
          </>
        ) : modo === "palco" ? (
          <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-2 lg:flex-row lg:gap-3" data-palco={fixo}>
            <div className="flex min-h-0 min-w-0 flex-1 items-center justify-center">
              {fixo === "tela"
                ? quadroTela(false, "aspect-video max-h-full w-full")
                : quadros.filter((q) => q.id === fixo).map((q) => desenhar(q, { className: "aspect-video max-h-full w-full" }))}
            </div>
            <div className="flex shrink-0 snap-x gap-2 overflow-x-auto pb-1 lg:w-56 lg:flex-col lg:overflow-x-hidden lg:overflow-y-auto lg:pb-0" aria-label="Quem está na chamada" data-faixa={total}>
              {fixo !== "tela" && quadroTela(true, "aspect-video w-[40%] shrink-0 snap-start sm:w-[30%] lg:w-full")}
              {quadros.filter((q) => q.id !== fixo).map((q) => desenhar(q, { compacto: true, className: "aspect-video w-[40%] shrink-0 snap-start sm:w-[30%] lg:w-full" }))}
            </div>
          </div>
        ) : (
          <div
            className="flex min-h-0 min-w-0 flex-1 flex-col gap-2 overflow-y-auto sm:grid sm:content-stretch sm:gap-3 sm:overflow-hidden sm:[grid-template-columns:repeat(var(--cols),minmax(0,1fr))] sm:[grid-template-rows:repeat(var(--linhas),minmax(0,1fr))]"
            style={{ "--cols": cols, "--linhas": linhas } as React.CSSProperties}
            data-grade={total}
          >
            {quadroTela(false, "aspect-video shrink-0 sm:aspect-auto")}
            {quadros.map((q) => desenhar(q, { className: "aspect-video shrink-0 sm:aspect-auto" }))}
          </div>
        )}

        {lateral && (
          <aside
            className="entra absolute inset-x-3 top-0 bottom-2 z-10 flex flex-col overflow-hidden rounded-painel bg-[#221c29] shadow-2xl sm:static sm:inset-auto sm:w-80 sm:shrink-0"
            aria-label={lateral === "pessoas" ? "Pessoas na chamada" : "Comentários"}
            data-lateral-aberta={lateral}
          >
            <div className="flex items-center gap-1 border-b border-white/8 p-2">
              <div role="tablist" aria-label="Lateral da chamada" className="flex flex-1 gap-1">
                {(materialComentado ? (["pessoas", "comentarios"] as const) : (["pessoas"] as const)).map((x) => (
                  <button
                    key={x}
                    type="button"
                    role="tab"
                    aria-selected={lateral === x}
                    onClick={() => setLateral(x)}
                    className={cn("inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] transition-colors", lateral === x ? "bg-white/14 font-semibold text-white" : "text-white/70 hover:bg-white/8 hover:text-white")}
                  >
                    {x === "pessoas" ? "Pessoas" : "Comentários"} {/* proposta de texto */}
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => setLateral(null)} aria-label="Fechar" className="alvo inline-flex size-9 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white">
                <X size={16} />
              </button>
            </div>
            {lateral === "pessoas" ? (
              <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4">
                <p className="num text-[12.5px] text-white/60">
                  {total} de {LUGARES_CHAMADA} lugares {/* proposta de texto */}
                </p>
                <ul className="flex flex-col gap-1">
                  {telaAtiva && (
                    <li className="flex min-h-11 items-center gap-2.5">
                      <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-[#c9b8ff] text-[#1c1722]" aria-hidden>
                        <MonitorUp size={15} />
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[13.5px]">Sua tela {/* proposta de texto */}</span>
                      <BotaoFixarLista fixado={fixo === "tela"} nome="a tela" aoFixar={() => fixar("tela")} />
                    </li>
                  )}
                  {quadros.map((q) => (
                    <li key={q.id} className="flex min-h-11 items-center gap-2.5" data-pessoa-chamada={q.id}>
                      <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-[11.5px] font-semibold text-white" style={{ background: q.cor.ponto }} aria-hidden>
                        {q.nome.split(" ").slice(0, 2).map((p) => p[0]).join("")}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[13.5px]">
                        {q.nome}
                        {q.voce && <span className="text-white/55"> (você)</span>}
                      </span>
                      {q.mao && <Hand size={15} className="text-[#f2c94c]" aria-label="Mão levantada" />}
                      {q.microfone ? <Mic size={15} className="text-white/60" aria-label="Microfone ligado" /> : <MicOff size={15} className="text-[#ff8a80]" aria-label="Microfone desligado" />}
                      {q.camera ? <Video size={15} className="text-white/60" aria-label="Câmera ligada" /> : <VideoOff size={15} className="text-white/45" aria-label="Câmera desligada" />}
                      <BotaoFixarLista fixado={fixo === q.id} nome={q.nome} aoFixar={() => fixar(q.id)} />
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              materialComentado && <ComentariosDaChamada clube={c} material={materialComentado} membro={membro} />
            )}
          </aside>
        )}
      </div>

      {/* a barra: à esquerda a hora e a sala, no meio os controles, à direita as pessoas e os comentários */}
      <footer className="relative flex items-center justify-center gap-2 px-3 pt-2 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:gap-3 sm:pb-5 lg:grid lg:grid-cols-[1fr_auto_1fr]" aria-label="Controles da chamada">
        <div className="hidden min-w-0 items-center gap-2 text-[14px] text-white/80 lg:flex">
          <span className="num font-medium text-white" aria-label={`${relogio(seg)} de chamada`}>
            {relogio(seg)}
          </span>
          <span className="text-white/35" aria-hidden>
            |
          </span>
          <span className="truncate">{sala.nome}</span>
        </div>
        <div className="flex items-center justify-center gap-2 sm:gap-3">
          <button type="button" onClick={alternarMic} aria-pressed={!mic} aria-label={mic ? "Desligar o microfone" : "Ligar o microfone"} title={mic ? "Desligar o microfone" : "Ligar o microfone"} className={cn(tecla, mic ? teclaNeutra : teclaDesligada)}>
            {mic ? <Mic size={19} aria-hidden /> : <MicOff size={19} aria-hidden />}
          </button>
          <button type="button" onClick={alternarVideo} aria-pressed={!video} aria-label={video ? "Desligar a câmera" : "Ligar a câmera"} title={video ? "Desligar a câmera" : "Ligar a câmera"} className={cn(tecla, video ? teclaNeutra : teclaDesligada)}>
            {video ? <Video size={19} aria-hidden /> : <VideoOff size={19} aria-hidden />}
          </button>
          <button
            type="button"
            onClick={() => {
              setMao(!mao);
              if (!mao) toast("Você levantou a mão", { description: "Todos na chamada veem. Simulado." }); // proposta de texto
            }}
            aria-pressed={mao}
            aria-label={mao ? "Abaixar a mão" : "Levantar a mão"}
            title={mao ? "Abaixar a mão" : "Levantar a mão"}
            className={cn(tecla, mao ? teclaAtiva : teclaNeutra)}
          >
            <Hand size={19} aria-hidden />
          </button>
          <div className="relative">
            <button type="button" onClick={() => setReagindo((r) => !r)} aria-expanded={reagindo} aria-label="Reagir" title="Reagir" className={cn(tecla, reagindo ? teclaAtiva : teclaNeutra)}>
              <SmilePlus size={19} aria-hidden />
            </button>
            {reagindo && (
              <div className="entra absolute bottom-full left-1/2 mb-2 flex -translate-x-1/2 gap-1 rounded-full bg-[#2a2331] p-1.5 shadow-2xl" role="group" aria-label="Reações">
                {REACOES.map((e) => (
                  <button
                    key={e}
                    type="button"
                    onClick={() => {
                      sim.reagir(EU, e);
                      setReagindo(false);
                    }}
                    className="alvo inline-flex size-11 items-center justify-center rounded-full text-[1.4rem] transition-transform hover:scale-115 hover:bg-white/10"
                    aria-label={`Reagir com ${e}`}
                  >
                    {e}
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => abrirLeitura(!lendo)}
            disabled={!material}
            aria-pressed={lendo && !telaAtiva}
            aria-label={lendo && !telaAtiva ? "Fechar a leitura" : "Ler junto"}
            title={material ? (lendo ? "Fechar a leitura" : `Ler junto: ${material.titulo}`) : "Esta sala não tem um PDF para ler junto" /* proposta de texto */}
            className={cn(tecla, lendo && !telaAtiva ? teclaAtiva : teclaNeutra)}
            data-ler
          >
            <BookOpen size={19} aria-hidden />
          </button>
          {/* Apresentar o material: só no computador (decisão nossa: no celular, ler e seguir) */}
          <button
            type="button"
            onClick={() => (leitura.apresentando === EU ? leitura.setApresentando(null) : apresentar())}
            disabled={!material}
            aria-pressed={leitura.apresentando === EU}
            aria-label={leitura.apresentando === EU ? "Parar de apresentar" : leitura.apresentando ? `Apresentar no lugar de ${leitura.primeiro(leitura.apresentando)}` : "Apresentar o material"}
            title={leitura.apresentando === EU ? "Parar de apresentar" : "Apresentar o material: quem apresenta conduz a página dos outros" /* proposta de texto */}
            className={cn(tecla, "hidden lg:inline-flex", leitura.apresentando === EU ? teclaAtiva : teclaNeutra)}
            data-apresentar
          >
            <Presentation size={19} aria-hidden />
          </button>
          {/* Compartilhar a tela de verdade (Meet): só onde o navegador sabe (no computador) */}
          {podeTela && (
            <button
              type="button"
              onClick={compartilhar}
              disabled={tela.estado === "pedindo"}
              aria-pressed={telaAtiva}
              aria-label={telaAtiva ? "Parar de compartilhar a tela" : "Compartilhar a tela"}
              title={telaAtiva ? "Parar de compartilhar a tela" : "Compartilhar a tela" /* proposta de texto */}
              className={cn(tecla, "hidden lg:inline-flex", telaAtiva ? teclaAtiva : teclaNeutra)}
              data-compartilhar-tela={tela.estado}
            >
              {telaAtiva ? <MonitorX size={19} aria-hidden /> : <MonitorUp size={19} aria-hidden />}
            </button>
          )}
          {/* Gravar: só no computador, e só quem cria o clube ou modera (decisões nossas) */}
          <button
            type="button"
            onClick={() => (gravando ? pararGravacao() : setConfirmarGravar(true))}
            disabled={!podeGravar}
            aria-pressed={!!gravando}
            aria-label={gravando ? "Parar de gravar" : "Gravar a chamada"}
            title={!podeGravar ? "Só quem cria o clube e quem modera gravam" /* proposta de texto */ : gravando ? "Parar de gravar" : "Gravar a chamada"}
            className={cn(tecla, "hidden lg:inline-flex", gravando ? "bg-[#d4402f] text-white hover:bg-[#e04a38]" : teclaNeutra)}
            data-gravar
          >
            <CircleDot size={19} aria-hidden />
          </button>
          {gravando && (
            <div className="relative hidden lg:block">
              <button type="button" onClick={() => setNota((n) => (n === null ? "" : null))} aria-expanded={nota !== null} aria-label="Marcar uma nota neste minuto" title="Marcar uma nota neste minuto" className={cn(tecla, nota !== null ? teclaAtiva : teclaNeutra)} data-nota>
                <StickyNote size={19} aria-hidden />
              </button>
              {nota !== null && (
                <form
                  className="entra absolute bottom-full left-1/2 mb-2 flex w-80 -translate-x-1/2 gap-1.5 rounded-[14px] bg-[#2a2331] p-1.5 shadow-2xl"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!nota.trim()) return;
                    marcar({ pessoa: EU, tipo: "nota", texto: nota.trim() });
                    toast(`Nota marcada em ${relogio(seg - gravando.inicio)}`); // proposta de texto
                    setNota(null);
                  }}
                >
                  <input
                    autoFocus
                    value={nota}
                    maxLength={140}
                    onChange={(e) => setNota(e.target.value)}
                    onKeyDown={(e) => e.key === "Escape" && setNota(null)}
                    placeholder="Curto e direto…"
                    aria-label="Nota neste minuto da gravação"
                    className="h-10 min-w-0 flex-1 rounded-[10px] border border-white/12 bg-white/8 px-3 text-[14px] text-white outline-none placeholder:text-white/40 focus:border-white/40"
                  />
                  <button type="submit" className="pressionar alvo inline-flex h-10 items-center rounded-[10px] bg-white px-3 text-[13px] font-semibold text-[#1c1722]">
                    Marcar {/* proposta de texto */}
                  </button>
                </form>
              )}
            </div>
          )}
          <button type="button" onClick={sair} className="pressionar alvo ml-1 inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-[#d4402f] px-4 text-[14px] font-semibold text-white hover:bg-[#e04a38] sm:h-12 sm:px-5" data-sair>
            <PhoneOff size={18} aria-hidden /> <span className="hidden sm:inline">Sair</span>
            <span className="sr-only sm:hidden">Sair da chamada</span>
          </button>
        </div>
        <div className="hidden items-center justify-end gap-2 lg:flex">
          {botaoLateral("pessoas")}
          {botaoLateral("comentarios")}
        </div>
      </footer>

      <Dialog open={confirmarGravar} onOpenChange={setConfirmarGravar}>
        <DialogContent className={vidroDialogo}>
          <DialogHeader className="gap-1.5">
            <DialogTitle className="t-subtitulo">Gravar esta chamada? {/* proposta de texto */}</DialogTitle>
            <DialogDescription className="t-legenda text-pretty">
              Todos na chamada veem o aviso de que ela está sendo gravada. A gravação fica em Gravações, na sala “{sala.nome}”, para quem é do clube, com os destaques e as notas marcados no tempo. {/* proposta de texto */}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="-mx-6 -mb-6 rounded-b-painel-lg border-t border-linha-sutil bg-transparent px-6 py-4">
            <button type="button" className={btn.fantasma} onClick={() => setConfirmarGravar(false)}>
              Cancelar
            </button>
            <button type="button" className={btn.primario} onClick={comecarGravacao} data-comecar-gravacao>
              <CircleDot size={15} aria-hidden /> Começar a gravar {/* proposta de texto */}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function BotaoFixarLista({ fixado, nome, aoFixar }: { fixado: boolean; nome: string; aoFixar: () => void }) {
  return (
    <button
      type="button"
      onClick={aoFixar}
      aria-pressed={fixado}
      aria-label={fixado ? `Desafixar ${nome}` : `Fixar ${nome}`}
      title={fixado ? "Desafixar" : "Fixar no palco" /* proposta de texto */}
      className={cn("alvo inline-flex size-8 shrink-0 items-center justify-center rounded-full transition-colors", fixado ? "bg-[#c9b8ff] text-[#1c1722]" : "text-white/60 hover:bg-white/10 hover:text-white")}
    >
      {fixado ? <PinOff size={14} aria-hidden /> : <Pin size={14} aria-hidden />}
    </button>
  );
}

/** Os comentários da lateral (pedido 126, no lugar do chat): os do material, os mesmos da sala, que ficam depois da
    chamada. Cada um com quem escreveu (na cor dela) e as respostas logo abaixo; no pé, "Escreva um comentário". */
function ComentariosDaChamada({ clube: c, material: m, membro }: { clube: Clube; material: Material; membro: boolean }) {
  const { painel, mudar } = useClube();
  const [texto, setTexto] = useState("");
  const fim = useRef<HTMLLIElement>(null);
  const total = contarComentarios(m.comentarios);
  const bloqueado = !membro || c.estado === "arquivado";
  useEffect(() => {
    fim.current?.scrollIntoView({ block: "end" });
  }, [total]);
  const linha = (x: Comentario, resposta: boolean) => {
    const cor = corDe(c, x.autor);
    return (
      <li key={x.id} className={cn("flex flex-col gap-0.5", resposta && "ml-4 border-l border-white/12 pl-3")} data-comentario-chamada={x.id}>
        <span className="flex items-baseline gap-2 text-[12.5px]">
          <b className="font-semibold" style={{ color: `color-mix(in srgb, ${cor.ponto} 60%, white)` }}>
            {x.autor === EU ? `${painel.pessoas[EU]?.nome.split(" ")[0] ?? "Você"} (você)` : painel.pessoas[x.autor]?.nome.split(" ")[0]}
          </b>
        </span>
        <span className="text-[14px] leading-snug text-pretty whitespace-pre-wrap text-white/90">{x.corpo}</span>
      </li>
    );
  };
  return (
    <div className="flex min-h-0 flex-1 flex-col" data-comentarios-chamada={m.id}>
      <p className="truncate border-b border-white/8 px-4 py-2.5 text-[12px] text-white/55">
        em “{m.titulo}” · <span className="num">{total}</span> {total === 1 ? "comentário" : "comentários"} {/* proposta de texto */}
      </p>
      <ol className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 py-3" aria-live="polite">
        {m.comentarios.length === 0 && <li className="py-6 text-center text-[13px] text-white/50">Nenhum comentário ainda. {/* proposta de texto */}</li>}
        {m.comentarios.flatMap((x) => [linha(x, false), ...x.respostas.flatMap(function tudo(r): React.ReactNode[] { return [linha(r, true), ...r.respostas.flatMap(tudo)]; })])}
        <li ref={fim} aria-hidden />
      </ol>
      {bloqueado ? (
        <p className="border-t border-white/8 px-4 py-3 text-[13px] text-white/55">
          {c.estado === "arquivado" ? "Este clube está arquivado e disponível somente para leitura." : "Entre no clube para comentar." /* proposta de texto */}
        </p>
      ) : (
        <form
          className="flex gap-1.5 border-t border-white/8 p-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!texto.trim()) return;
            const novo: Comentario = { id: novoId("e"), parentId: null, autor: EU, corpo: texto.trim(), minutos: 0, respostas: [] };
            mudar((p) => noMaterial(p, c.id, m.id, (lista) => void lista.push(novo)));
            setTexto("");
          }}
        >
          <input
            value={texto}
            maxLength={500}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Escreva um comentário"
            aria-label={`Escreva um comentário em “${m.titulo}”`}
            data-sem-anel
            className="h-10 min-w-0 flex-1 rounded-full border border-white/12 bg-white/8 px-4 text-[14px] text-white outline-none placeholder:text-white/40 focus:border-white/40"
          />
          <button type="submit" disabled={!texto.trim()} aria-label="Enviar" className="pressionar alvo inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-[#c9b8ff] text-[#1c1722] disabled:opacity-35">
            <SendHorizontal size={16} aria-hidden />
          </button>
        </form>
      )}
    </div>
  );
}

/* ---------- Depois da chamada ---------- */

function Fim({ clube: c, sala, resumo, aoVoltarAChamada, aoVoltarAoClube }: { clube: Clube; sala: Sala; resumo: Resumo; aoVoltarAChamada: () => void; aoVoltarAoClube: () => void }) {
  const { painel, ir } = useClube();
  const primeiro = (id: string) => painel.pessoas[id]?.nome.split(" ")[0] ?? "Alguém";
  const continuam = resumo.continuam;
  const agenda = podeAgendar(c, !painel.clubes.some((x) => x.id === c.id));
  const [agendando, setAgendando] = useState(false);
  return (
    <div className="flex flex-1 items-center justify-center overflow-y-auto px-4 py-10">
      <div className="flex w-full max-w-lg flex-col items-center gap-5 text-center" data-fim-chamada>
        <h1 className="font-display text-[1.75rem] text-white">Você saiu da chamada {/* proposta de texto */}</h1>
        <p className="num text-[14px] text-white/70">
          {sala.nome} · {relogio(resumo.duracao)} · {resumo.pessoas.length} {resumo.pessoas.length === 1 ? "pessoa" : "pessoas"} {/* proposta de texto */}
        </p>
        {continuam.length > 0 && (
          <p className="text-[14px] text-white/75">
            A chamada continua com {continuam.length === 1 ? primeiro(continuam[0]) : `${continuam.slice(0, -1).map(primeiro).join(", ")} e ${primeiro(continuam[continuam.length - 1])}`}. {/* proposta de texto */}
          </p>
        )}
        {resumo.gravacao && (
          <div className="flex w-full flex-col items-center gap-2 rounded-painel bg-white/8 p-4">
            <p className="text-[14px] text-pretty text-white/80">A gravação ficou em Gravações, na sala “{sala.nome}”. {/* proposta de texto */}</p>
            <button type="button" onClick={() => ir({ clube: c.id, gravacao: resumo.gravacao })} className="pressionar alvo inline-flex h-11 items-center justify-center gap-2 rounded-controle bg-white/14 px-4 text-[14px] text-white hover:bg-white/20" data-assistir-gravado>
              <Play size={15} aria-hidden /> Assistir gravado {/* proposta de texto */}
            </button>
          </div>
        )}
        <div className="flex w-full flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-center">
          {continuam.length > 0 && (
            <button type="button" onClick={aoVoltarAChamada} className="pressionar alvo inline-flex h-11 items-center justify-center rounded-controle bg-white/12 px-4 text-[14px] text-white hover:bg-white/20">
              Voltar à chamada {/* proposta de texto */}
            </button>
          )}
          {agenda && (
            <button type="button" onClick={() => setAgendando(true)} className="pressionar alvo inline-flex h-11 items-center justify-center gap-2 rounded-controle bg-white/12 px-4 text-[14px] text-white hover:bg-white/20" data-agendar-proxima>
              <CalendarDays size={15} aria-hidden /> Agendar a próxima {/* proposta de texto */}
            </button>
          )}
          <button type="button" onClick={aoVoltarAoClube} className="pressionar alvo inline-flex h-11 items-center justify-center rounded-controle bg-white px-4 text-[14px] font-semibold text-[#1c1722] hover:bg-white/90">
            Voltar ao clube {/* proposta de texto */}
          </button>
        </div>
        {agenda && <AgendarChamada aberto={agendando} clube={c} salaId={sala.id} aoFechar={() => setAgendando(false)} />}
        <p className="text-[12px] text-white/50">{c.nome}</p>
      </div>
    </div>
  );
}
