"use client";

import { useState } from "react";
import { BookOpenText, CalendarDays, ChevronRight, Video } from "lucide-react";
import { cn } from "@/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { contem, dataComSemana, dataCurta, EU, fase, HOJE, LUGARES_CHAMADA, pode, type Clube } from "../../../_dados/clube";
import { vidroMenu } from "../../ui";
import { useClube } from "../Clube";
import { Avatar, Busca, corDe } from "../pecas";
import { MeuStatus, PilulaStatus } from "../Status";
import { BotaoMais, useMembro } from "../acoes";
import { atividade } from "./presenca";
import { PontoAtividade } from "./Membros";
import { Bloco } from "./Bloco";
import type { Dialogo } from "./CabecaDoClube";

/* Os blocos que orientam, à esquerda e à direita do centro (pedido 126, em bento): as salas do clube, o cronograma (a
   etapa de agora e as chamadas marcadas) e você (o seu status). Era a coluna dos canais do Discord: saíram o "#" dos
   canais, os grupos "Salas de leitura" e "Ao vivo" (a chamada aparece dentro da sala em que está) e o painel de usuário
   no pé; cada parte virou um bloco com título. */

/** As salas do clube: o livro, o nome e quem está lendo; a sala com chamada mostra quem está nela e leva à chamada. */
export function BlocoSalas({ clube: c, salaAtiva, vista, abrir, aoNavegar, className }: { clube: Clube; salaAtiva: string | null; vista: "canais" | "mesas"; abrir: (d: Dialogo) => void; aoNavegar?: () => void; className?: string }) {
  const { ir, painel } = useClube();
  const membro = useMembro(c);
  const [busca, setBusca] = useState("");
  const arquivado = c.estado === "arquivado";
  const termo = busca.trim();
  const salas = termo ? c.salas.filter((s) => contem(s.nome, termo)) : c.salas;
  const chamadaVisivel = !arquivado && (membro || c.visibilidade === "publico");
  const navegar = (d: Parameters<typeof ir>[0]) => {
    ir(d);
    aoNavegar?.();
  };

  return (
    <Bloco
      titulo="Salas"
      icone={BookOpenText}
      tom="verde"
      extra={c.salas.length}
      acao={membro && !arquivado && pode(c, "criarSala") ? <BotaoMais rotulo="Nova sala" aoClicar={() => abrir("novaSala")} /> : null}
      className={className}
      data="salas"
    >
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-2.5 pb-3 lg:px-3 lg:pb-3.5" data-coluna-salas={c.id}>
        {c.salas.length > 3 && <Busca rotulo="Buscar nas salas deste clube" valor={busca} aoTrocar={setBusca} className="mx-1 h-9 sm:w-auto" />}
        <ul className="flex flex-col gap-1">
          {salas.map((s) => {
            const ativa = vista === "canais" && salaAtiva === s.id;
            const lendo = c.membros.filter((m) => {
              const a = atividade(c, m.id);
              return a.tipo === "lendo" && a.salaId === s.id;
            }).length;
            const naChamada = c.chamada?.salaId === s.id ? c.chamada.pessoas : [];
            return (
              <li key={s.id} className="flex flex-col">
                <button
                  type="button"
                  onClick={() => navegar({ clube: c.id, sala: s.id })}
                  aria-current={ativa ? "page" : undefined}
                  className={cn(
                    "group flex min-h-11 w-full items-center gap-2.5 rounded-controle px-2 text-left text-[14px] transition-colors",
                    ativa ? "bg-item-ativo font-medium text-foreground" : "text-ink-body hover:bg-item-hover hover:text-foreground",
                  )}
                  data-canal-sala={s.id}
                >
                  <BookOpenText size={16} className={cn("shrink-0", ativa ? "text-primary" : "text-muted-foreground")} aria-hidden />
                  <span className="min-w-0 flex-1 truncate">{s.nome}</span>
                  {lendo > 0 && (
                    <span className="num inline-flex shrink-0 items-center gap-1 text-[11.5px] text-muted-foreground" title={`${lendo} lendo agora`}>
                      <span className="size-1.5 rounded-full bg-[#3f9a56]" aria-hidden /> {lendo}
                    </span>
                  )}
                </button>
                {/* a chamada desta sala: quem está nela, antes de entrar */}
                {chamadaVisivel && naChamada.length > 0 && (
                  <button
                    type="button"
                    onClick={() => navegar({ clube: c.id, sala: s.id, chamada: true })}
                    className="mt-0.5 mb-1 ml-7 flex min-h-11 items-center gap-2 rounded-controle bg-[rgb(212_64_47/0.07)] px-2 py-1.5 text-left transition-colors hover:bg-[rgb(212_64_47/0.12)]"
                    aria-label={`Chamada em ${s.nome}: ${naChamada.length} de ${LUGARES_CHAMADA}. Entrar`}
                    data-canal-ao-vivo={s.id}
                  >
                    <Video size={14} className="shrink-0 text-[#c2402f] dark:text-[#ff8a7a]" aria-hidden />
                    <span className="flex -space-x-1.5">
                      {naChamada.slice(0, 4).map((id) => (
                        <Avatar key={id} pessoa={painel.pessoas[id]} tamanho={22} cor={corDe(c, id)} className="ring-2 ring-card" />
                      ))}
                    </span>
                    <span className="num min-w-0 flex-1 truncate text-[12px] font-medium text-[#c2402f] dark:text-[#ff8a7a]">
                      {naChamada.length}/{LUGARES_CHAMADA} · Entrar {/* proposta de texto */}
                    </span>
                  </button>
                )}
              </li>
            );
          })}
          {termo && salas.length === 0 && <li className="t-legenda px-2 py-2 text-[13px]">Nenhuma sala com «{termo}».</li>}
          {c.salas.length === 0 && <li className="t-legenda px-2 py-2 text-[13px]">Ainda não há salas neste clube.</li>}
        </ul>
      </div>
    </Bloco>
  );
}

/** O cronograma: a etapa de agora (ou a próxima) e as chamadas marcadas que vêm aí; o título abre o cronograma inteiro. */
export function BlocoCronograma({ clube: c, abrir, aoNavegar, className }: { clube: Clube; abrir: (d: Dialogo) => void; aoNavegar?: () => void; className?: string }) {
  const { ir } = useClube();
  const membro = useMembro(c);
  const etapas = [...(c.cronograma ?? [])].sort((a, b) => a.inicio.localeCompare(b.inicio));
  const etapa = etapas.find((e) => fase(e) === "agora") ?? etapas.find((e) => fase(e) === "proxima");
  const chamadas = [...(c.chamadas ?? [])].filter((q) => q.data >= HOJE).sort((a, b) => `${a.data}${a.hora}`.localeCompare(`${b.data}${b.hora}`)).slice(0, 2);
  if (!etapa && !chamadas.length) return null;
  return (
    <Bloco
      titulo="Cronograma"
      icone={CalendarDays}
      tom="roxo"
      acao={
        <button type="button" onClick={() => abrir("cronograma")} aria-label="Abrir o cronograma" className="alvo -mr-1 inline-flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-item-hover hover:text-foreground" data-ver-cronograma>
          <ChevronRight size={17} aria-hidden />
        </button>
      }
      className={className}
      data="cronograma"
    >
      <ul className="flex flex-col gap-1 px-2.5 pb-3 lg:px-3 lg:pb-3.5" data-eventos>
        {etapa && (
          <li>
            <button
              type="button"
              disabled={!etapa.salaId}
              onClick={() => {
                if (!etapa.salaId) return;
                ir({ clube: c.id, sala: etapa.salaId });
                aoNavegar?.();
              }}
              className="flex min-h-11 w-full items-start gap-2.5 rounded-controle px-2 py-2 text-left transition-colors enabled:hover:bg-item-hover"
            >
              <span className={cn("mt-1 size-2 shrink-0 rounded-full", fase(etapa) === "agora" ? "bg-primary" : "border-[1.5px] border-primary")} aria-hidden />
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-[13.5px] text-foreground">{etapa.obra}</span>
                <span className="t-legenda num text-[12px]">
                  {fase(etapa) === "agora" ? `Agora · até ${dataCurta(etapa.fim)}` : `Próxima · de ${dataCurta(etapa.inicio)}`} {/* proposta de texto */}
                </span>
              </span>
            </button>
          </li>
        )}
        {chamadas.map((q) => {
          const hoje = q.data === HOJE;
          return (
            <li key={q.id}>
              <button
                type="button"
                disabled={!(hoje && q.salaId && membro && c.estado !== "arquivado")}
                onClick={() => {
                  if (!q.salaId) return;
                  ir({ clube: c.id, sala: q.salaId, chamada: true });
                  aoNavegar?.();
                }}
                className="flex min-h-11 w-full items-start gap-2.5 rounded-controle px-2 py-2 text-left transition-colors enabled:hover:bg-item-hover"
                data-evento-chamada={q.id}
              >
                <Video size={14} className="mt-0.5 shrink-0 text-[#c2402f] dark:text-[#ff8a7a]" aria-hidden />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-[13.5px] text-foreground">{q.titulo}</span>
                  <span className="t-legenda num text-[12px]">
                    {hoje ? "Hoje" : dataComSemana(q.data)} · {q.hora}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </Bloco>
  );
}

/** Você: a sua cor e o seu status; clicar atualiza o status. */
export function BlocoVoce({ clube: c, className }: { clube: Clube; className?: string }) {
  const { painel } = useClube();
  const [aberto, setAberto] = useState(false);
  const eu = painel.pessoas[EU];
  const a = atividade(c, EU);
  const arquivado = c.estado === "arquivado";
  return (
    <div className={cn("bloco-clube painel-vidro shrink-0 rounded-painel-lg p-2.5", className)} data-voce data-bloco="voce">
      <Popover open={aberto} onOpenChange={setAberto}>
        <PopoverTrigger asChild>
          <button
            type="button"
            disabled={arquivado}
            className="flex min-h-12 w-full items-center gap-2.5 rounded-[14px] px-2 text-left transition-colors enabled:hover:bg-item-hover data-[state=open]:bg-item-ativo"
            aria-label="Seu status"
          >
            <span className="relative shrink-0">
              <Avatar pessoa={eu} tamanho={34} cor={corDe(c, EU)} />
              <span className="absolute -right-0.5 -bottom-0.5 flex rounded-full bg-card p-[2px]">
                <PontoAtividade a={a} />
              </span>
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-[13.5px] font-medium text-foreground">{eu?.nome}</span>
              {c.status?.[EU] ? <PilulaStatus status={c.status[EU]} className="text-[12px]" /> : <span className="t-legenda truncate text-[12px]">{arquivado ? "Arquivado" : "Pôr status" /* proposta de texto */}</span>}
            </span>
          </button>
        </PopoverTrigger>
        <PopoverContent side="top" align="start" sideOffset={8} className={cn(vidroMenu, "w-80 p-2")}>
          <MeuStatus clube={c} aoSalvar={() => setAberto(false)} />
        </PopoverContent>
      </Popover>
    </div>
  );
}
