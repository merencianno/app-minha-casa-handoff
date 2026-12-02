"use client";

import { useState } from "react";
import { toast } from "sonner";
import { CalendarDays, Megaphone, Plus, Video, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { acharClube, dataComSemana, fase, HOJE, novoId, periodo, type ChamadaAgendada, type Clube, type EtapaCronograma } from "../../_dados/clube";
import { btn, RotuloExemplo, vidroDialogo } from "../ui";
import { useClube } from "./Clube";
import { Campo, campo, Selo } from "./pecas";

/* Da página (nem o zip tinha; a agenda do zip era só dos cursos): "Crie um clube de leitura ou estudo. Escolha as
   suas obras preferidas, crie um cronograma de estudo e avise os seus amigos." Cada etapa tem a obra (ou o
   trecho), a sala e as datas; o criador e o moderador montam, e "Avisar amigos" é SIMULADO. */

const ROTULO_FASE = { concluida: "Concluída", agora: "Agora", proxima: "Próxima" } as const; // proposta de texto

/* Da página, para a chamada do clube: a próxima chamada também entra no cronograma ("crie um cronograma de estudo e
   avise os seus amigos"). Quem edita o cronograma agenda; no dia, "Entrar" abre a pré-sala. Sem venda, sem preço. */
export const podeAgendar = (c: Clube, visitante: boolean) => !visitante && c.estado !== "arquivado" && c.meuPapel !== "participante";

type Item = { tipo: "etapa"; e: EtapaCronograma; data: string } | { tipo: "chamada"; q: ChamadaAgendada; data: string };

export function Cronograma({ clube: c, visitante, aoIrParaSala }: { clube: Clube; visitante: boolean; aoIrParaSala?: (salaId: string) => void }) {
  const { mudar, ir } = useClube();
  const [novo, setNovo] = useState(false);
  const [agendando, setAgendando] = useState(false);
  const edita = podeAgendar(c, visitante);
  const etapas = [...(c.cronograma ?? [])].sort((a, b) => a.inicio.localeCompare(b.inicio));
  const chamadas = c.chamadas ?? [];
  const itens: Item[] = [...etapas.map((e) => ({ tipo: "etapa" as const, e, data: e.inicio })), ...chamadas.map((q) => ({ tipo: "chamada" as const, q, data: `${q.data}T${q.hora}` }))].sort((a, b) =>
    a.data.localeCompare(b.data),
  );
  if (!itens.length && !edita) return null;
  const tirarChamada = (id: string) =>
    mudar((p) => {
      const cl = acharClube(p, c.id);
      if (cl) cl.chamadas = (cl.chamadas ?? []).filter((q) => q.id !== id);
    });

  const tirar = (id: string) =>
    mudar((p) => {
      const cl = p.clubes.find((x) => x.id === c.id);
      if (cl) cl.cronograma = (cl.cronograma ?? []).filter((e) => e.id !== id);
    });
  /* No formato Discord (pedido 122), "Ir à sala" abre a sala como canal. */
  const irParaSala = (salaId: string) => (aoIrParaSala ? aoIrParaSala(salaId) : ir({ clube: c.id, sala: salaId }));

  return (
    <section aria-labelledby="h-cronograma" className="flex flex-col gap-3" data-cronograma>
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="h-cronograma" className="t-subtitulo flex-1">
          Cronograma
        </h2>
        {edita && etapas.length > 0 && (
          <button
            type="button"
            onClick={() => toast(`Cronograma enviado a ${c.membros.length - 1} pessoas`, { description: "Simulado: nenhuma notificação sai desta aba." })} // proposta de texto
            className={cn(btn.secundario, "h-9 px-3 text-[13px]")}
          >
            <Megaphone size={14} aria-hidden /> Avisar amigos {/* proposta de texto; a página diz "avise os seus amigos" */}
          </button>
        )}
        {edita && (
          <button type="button" onClick={() => setAgendando(true)} className={cn(btn.fantasma, "h-9 px-3 text-[13px] text-destaque")} data-agendar>
            <Video size={14} aria-hidden /> Chamada {/* proposta de texto */}
          </button>
        )}
        {edita && (
          <button type="button" onClick={() => setNovo(true)} className={cn(btn.fantasma, "h-9 px-3 text-[13px] text-destaque")}>
            <Plus size={14} aria-hidden /> Etapa {/* proposta de texto */}
          </button>
        )}
      </div>
      {itens.length ? (
        <ol className="flex flex-col overflow-hidden rounded-painel bg-card shadow-suave">
          {itens.map((it) => {
            if (it.tipo === "chamada") {
              const q = it.q;
              const sala = q.salaId ? c.salas.find((s) => s.id === q.salaId) : null;
              const hoje = q.data === HOJE;
              const passou = q.data < HOJE;
              return (
                <li key={q.id} className="flex items-center gap-3 border-b border-linha-sutil px-4 py-3 last:border-b-0" data-chamada-agendada={q.id}>
                  <span className={cn("num w-[6.5rem] shrink-0 text-[12.5px]", hoje ? "font-semibold text-primary" : "text-muted-foreground")}>{dataComSemana(q.data)}</span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className={cn("inline-flex items-center gap-1.5 text-[14px]", passou ? "text-muted-foreground" : "text-foreground")}>
                      <Video size={14} className="shrink-0 text-[#c2402f]" aria-hidden /> {q.titulo}
                    </span>
                    <span className="t-legenda num text-[12px]">
                      {q.hora}
                      {sala ? ` · ${sala.nome}` : ""}
                    </span>
                  </span>
                  {hoje && !visitante && c.estado !== "arquivado" && sala ? (
                    <button type="button" onClick={() => ir({ clube: c.id, sala: sala.id, chamada: true })} className={cn(btn.primario, "h-8 px-3 text-[12.5px]")}>
                      Entrar {/* proposta de texto */}
                    </button>
                  ) : (
                    <Selo tom={hoje ? "verde" : "neutro"} className={passou ? "opacity-70" : undefined}>
                      {hoje ? "Hoje" : "Chamada" /* proposta de texto */}
                    </Selo>
                  )}
                  {edita && (
                    <button type="button" onClick={() => tirarChamada(q.id)} aria-label={`Desmarcar “${q.titulo}”`} className="alvo -mr-1 rounded-full p-1 text-muted-foreground hover:text-foreground">
                      <X size={14} />
                    </button>
                  )}
                </li>
              );
            }
            const e = it.e;
            const f = fase(e);
            const sala = e.salaId ? c.salas.find((s) => s.id === e.salaId) : null;
            return (
              <li key={e.id} className={cn("flex items-center gap-3 border-b border-linha-sutil px-4 py-3 last:border-b-0", f === "agora" && "bg-[color-mix(in_srgb,var(--primary)_6%,transparent)]")} data-fase={f}>
                <span className={cn("num w-[6.5rem] shrink-0 text-[12.5px]", f === "agora" ? "font-semibold text-primary" : "text-muted-foreground")}>{periodo(e.inicio, e.fim)}</span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className={cn("text-[14px]", f === "concluida" ? "text-muted-foreground" : "text-foreground")}>{e.obra}</span>
                  {sala && sala.nome !== e.obra && (
                    <button type="button" onClick={() => irParaSala(sala.id)} className="t-legenda self-start text-[12px] hover:text-foreground hover:underline">
                      Sala: {sala.nome} {/* proposta de texto */}
                    </button>
                  )}
                  {sala && sala.nome === e.obra && (
                    <button type="button" onClick={() => irParaSala(sala.id)} className="t-legenda self-start text-[12px] hover:text-foreground hover:underline">
                      Ir à sala {/* proposta de texto */}
                    </button>
                  )}
                </span>
                <Selo tom={f === "agora" ? "verde" : "neutro"} className={f === "concluida" ? "opacity-70" : undefined}>
                  {ROTULO_FASE[f]}
                </Selo>
                {edita && (
                  <button type="button" onClick={() => tirar(e.id)} aria-label={`Tirar “${e.obra}” do cronograma`} className="alvo -mr-1 rounded-full p-1 text-muted-foreground hover:text-foreground">
                    <X size={14} />
                  </button>
                )}
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="t-legenda rounded-painel border border-dashed border-linha-sutil px-5 py-6 text-[13.5px]">
          Escolha as obras, ponha as datas e avise os seus amigos. {/* proposta de texto */}
        </p>
      )}
      {itens.length > 0 && <RotuloExemplo>Datas de exemplo (hoje, na demonstração, é 13 de outubro). O aviso é simulado. {/* proposta de texto */}</RotuloExemplo>}
      {edita && <NovaEtapa aberto={novo} clube={c} aoFechar={() => setNovo(false)} />}
      {edita && <AgendarChamada aberto={agendando} clube={c} aoFechar={() => setAgendando(false)} />}
    </section>
  );
}

function NovaEtapa({ aberto, clube: c, aoFechar }: { aberto: boolean; clube: Clube; aoFechar: () => void }) {
  const { mudar } = useClube();
  const [obra, setObra] = useState("");
  const [salaId, setSalaId] = useState("");
  const [inicio, setInicio] = useState(HOJE);
  const [fim, setFim] = useState("");
  const valido = obra.trim() && inicio && fim && fim >= inicio;
  const fechar = () => {
    setObra("");
    setSalaId("");
    setInicio(HOJE);
    setFim("");
    aoFechar();
  };
  return (
    <Dialog open={aberto} onOpenChange={(a) => !a && fechar()}>
      <DialogContent className={vidroDialogo}>
        <DialogHeader className="gap-1.5">
          <DialogTitle className="t-subtitulo">Nova etapa do cronograma {/* proposta de texto */}</DialogTitle>
          <DialogDescription className="t-legenda">Escolha as suas obras preferidas, crie um cronograma de estudo e avise os seus amigos.</DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (!valido) return;
            const etapa: EtapaCronograma = { id: novoId("k"), obra: obra.trim(), salaId: salaId || undefined, inicio, fim };
            mudar((p) => {
              const cl = p.clubes.find((x) => x.id === c.id);
              if (cl) cl.cronograma = [...(cl.cronograma ?? []), etapa];
            });
            toast(`“${etapa.obra}” entrou no cronograma`); // proposta de texto
            fechar();
          }}
        >
          <Campo rotulo="Obra ou trecho">
            {/* proposta de texto */}
            <input autoFocus value={obra} onChange={(e) => setObra(e.target.value)} placeholder="Ex.: Capítulo 4" className={campo} />
          </Campo>
          {c.salas.length > 0 && (
            <Campo rotulo="Sala (opcional)">
              {/* proposta de texto */}
              <select value={salaId} onChange={(e) => setSalaId(e.target.value)} className={campo}>
                <option value="">Sem sala</option>
                {c.salas.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nome}
                  </option>
                ))}
              </select>
            </Campo>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Campo rotulo="Início">
              <input type="date" value={inicio} onChange={(e) => setInicio(e.target.value)} className={campo} />
            </Campo>
            <Campo rotulo="Fim">
              <input type="date" value={fim} min={inicio} onChange={(e) => setFim(e.target.value)} className={campo} />
            </Campo>
          </div>
          <DialogFooter className="-mx-6 -mb-6 rounded-b-painel-lg border-t border-linha-sutil bg-transparent px-6 py-4">
            <button type="button" className={btn.fantasma} onClick={fechar}>
              Cancelar
            </button>
            <button type="submit" className={btn.primario} disabled={!valido}>
              <CalendarDays size={15} aria-hidden /> Pôr no cronograma {/* proposta de texto */}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Agendar a próxima chamada do clube (no cronograma). */
export function AgendarChamada({ aberto, clube: c, salaId: salaInicial, aoFechar }: { aberto: boolean; clube: Clube; salaId?: string; aoFechar: () => void }) {
  const { mudar } = useClube();
  const [titulo, setTitulo] = useState("");
  const [data, setData] = useState("");
  const [hora, setHora] = useState("20:00");
  const [salaId, setSalaId] = useState(salaInicial ?? "");
  const valido = !!data && data >= HOJE && /^\d{2}:\d{2}$/.test(hora);
  const fechar = () => {
    setTitulo("");
    setData("");
    setHora("20:00");
    setSalaId(salaInicial ?? "");
    aoFechar();
  };
  return (
    <Dialog open={aberto} onOpenChange={(a) => !a && fechar()}>
      <DialogContent className={vidroDialogo}>
        <DialogHeader className="gap-1.5">
          <DialogTitle className="t-subtitulo">Agendar chamada {/* proposta de texto */}</DialogTitle>
          <DialogDescription className="t-legenda text-pretty">A chamada entra no cronograma do clube. No dia, “Entrar” abre a chamada. {/* proposta de texto */}</DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (!valido) return;
            const q: ChamadaAgendada = { id: novoId("q"), titulo: titulo.trim() || "Chamada do clube", data, hora, salaId: salaId || undefined }; // proposta de texto
            mudar((p) => {
              const cl = acharClube(p, c.id);
              if (cl) cl.chamadas = [...(cl.chamadas ?? []), q];
            });
            toast(`Chamada marcada: ${dataComSemana(data)} · ${hora}`, { description: "Está no cronograma. Use “Avisar amigos” para avisar o clube." }); // proposta de texto
            fechar();
          }}
        >
          <Campo rotulo="Título (opcional)">
            {/* proposta de texto */}
            <input autoFocus value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Chamada do clube" className={campo} />
          </Campo>
          <div className="grid grid-cols-2 gap-3">
            <Campo rotulo="Dia">
              <input type="date" value={data} min={HOJE} onChange={(e) => setData(e.target.value)} className={campo} aria-label="Dia da chamada" />
            </Campo>
            <Campo rotulo="Hora">
              <input type="time" value={hora} onChange={(e) => setHora(e.target.value)} className={campo} aria-label="Hora da chamada" />
            </Campo>
          </div>
          {c.salas.length > 0 && (
            <Campo rotulo="Sala (opcional)">
              <select value={salaId} onChange={(e) => setSalaId(e.target.value)} className={campo}>
                <option value="">Sem sala</option>
                {c.salas.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nome}
                  </option>
                ))}
              </select>
            </Campo>
          )}
          <DialogFooter className="-mx-6 -mb-6 rounded-b-painel-lg border-t border-linha-sutil bg-transparent px-6 py-4">
            <button type="button" className={btn.fantasma} onClick={fechar}>
              Cancelar
            </button>
            <button type="submit" className={btn.primario} disabled={!valido} data-confirmar-agenda>
              <CalendarDays size={15} aria-hidden /> Agendar {/* proposta de texto */}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
