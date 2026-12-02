"use client";

import { useState } from "react";
import { toast } from "sonner";
import { BellRing, Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { atrasados, EU, medidos, pct, pode, type Clube, type Membro } from "../../../_dados/clube";
import { btn, vidroDialogo, vidroMenu } from "../../ui";
import { useClube } from "../Clube";
import { Avatar, corDe, Selo } from "../pecas";
import { PilulaStatus } from "../Status";
import { podeAvisar, TodosAcompanham, useAvisar } from "../Acompanhar";
import { Lugares, useMembro } from "../acoes";
import { atividade, gruposDeMembros, type Atividade } from "./presenca";

/* Os membros, no bloco da direita (pedidos 121, 122 e 126): quem está estudando agora, quem está por aqui e os
   ausentes, cada um na sua cor, com o papel num selo e o que está fazendo ("lendo · cap. 3 · p. 12", "na chamada",
   "ausente"). Clicar numa pessoa abre o cartão dela, com o progresso e as ações do zip: "Papel" (Promover, Remover
   papel) e "Remover". Os 8 lugares e os convites enviados continuam aqui; "Todos acompanham todos" fica no pé. */

const COR_ATIVIDADE: Record<Atividade["tipo"], string> = { chamada: "#d4402f", lendo: "#3f9a56", online: "#3f9a56", ausente: "transparent" };

export function PontoAtividade({ a, className }: { a: Atividade; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("inline-block size-2.5 shrink-0 rounded-full", a.tipo === "chamada" && "pulso-gravando", a.tipo === "ausente" && "border-[1.5px] border-muted-foreground/60", className)}
      style={{ background: COR_ATIVIDADE[a.tipo] }}
    />
  );
}

export function ColunaMembros({ clube: c, semTitulo = false }: { clube: Clube; semTitulo?: boolean }) {
  const { painel, mudar } = useClube();
  const membro = useMembro(c);
  const arquivado = c.estado === "arquivado";
  const [papel, setPapel] = useState<string | null>(null);
  const [progresso, setProgresso] = useState(false);
  const alvo = papel ? c.membros.find((m) => m.id === papel) : null;
  const grupos = gruposDeMembros(c);
  const mudarPapel = (id: string, novo: Membro["papel"]) => {
    mudar((x) => {
      const m = x.clubes.find((y) => y.id === c.id)?.membros.find((y) => y.id === id);
      if (m) m.papel = novo;
    });
    toast(novo === "moderador" ? `${painel.pessoas[id]?.nome} agora é moderador` : `${painel.pessoas[id]?.nome} voltou a participante`); // proposta de texto
    setPapel(null);
  };

  return (
    <div className={cn("flex min-h-0 flex-col gap-5 px-3.5 lg:px-4", semTitulo ? "pt-1.5 pb-4" : "py-5")} data-coluna-membros>
      <div className="flex flex-col gap-2 px-1">
        {!semTitulo && (
          <h2 className="t-rotulo flex items-baseline gap-1.5">
            Membros <span className="num font-normal text-muted-foreground">— {c.membros.length}</span>
          </h2>
        )}
        <Lugares clube={c} />
      </div>

      {grupos.map((g) => (
        <section key={g.id} aria-label={g.nome} className="flex flex-col gap-0.5" data-grupo={g.id}>
          <h3 className="px-1 pb-1 text-[11px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
            {g.nome} — <span className="num">{g.membros.length}</span>
          </h3>
          <ul className="flex flex-col gap-0.5">
            {g.membros.map((m) => (
              <LinhaMembro key={m.id} clube={c} membro={m} ausente={g.id === "ausentes"} aoPapel={() => setPapel(m.id)} />
            ))}
          </ul>
        </section>
      ))}

      {membro && !arquivado && c.convitesEnviados.length > 0 && (
        <section aria-label="Convites enviados" className="flex flex-col gap-0.5">
          <h3 className="px-1 pb-1 text-[11px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
            Convites enviados — <span className="num">{c.convitesEnviados.length}</span>
          </h3>
          <ul className="flex flex-col">
            {c.convitesEnviados.map((cv) => {
              const p = painel.pessoas[cv.para];
              return (
                <li key={cv.id} className="flex min-h-11 items-center gap-2.5 px-1">
                  <Avatar pessoa={p} tamanho={30} className="opacity-60" />
                  <span className="min-w-0 flex-1 truncate text-[13px] text-ink-body">{p?.nome || p?.arroba || "Convite pendente"}</span>
                  {pode(c, "convidar") && (
                    <button
                      type="button"
                      onClick={() => {
                        mudar((x) => {
                          const cl = x.clubes.find((y) => y.id === c.id);
                          if (cl) cl.convitesEnviados = cl.convitesEnviados.filter((y) => y.id !== cv.id);
                        });
                        toast("Convite cancelado"); // proposta de texto
                      }}
                      className={cn(btn.fantasma, "h-8 px-2 text-[12px]")}
                    >
                      Cancelar convite
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {membro && medidos(c).length > 0 && (
        <section className="flex flex-col gap-3 border-t border-linha-sutil pt-3">
          <button type="button" aria-expanded={progresso} onClick={() => setProgresso((x) => !x)} className={cn(btn.fantasma, "-mx-1 h-9 justify-between px-2 text-[13px]")} data-progresso-do-clube>
            Progresso do clube {/* proposta de texto */}
            <ChevronDown size={15} className={cn("transition-transform", progresso && "rotate-180")} aria-hidden />
          </button>
          {progresso && <TodosAcompanham clube={c} visitante={!membro} />}
        </section>
      )}

      <Dialog open={!!alvo} onOpenChange={(a) => !a && setPapel(null)}>
        <DialogContent className={vidroDialogo}>
          <DialogHeader className="gap-1.5">
            <DialogTitle className="t-subtitulo">Papel de {alvo ? painel.pessoas[alvo.id]?.nome : ""}</DialogTitle>
            <DialogDescription className="t-legenda">
              O moderador convida, cria salas, adiciona materiais, remove participantes e modera os comentários. {/* proposta de texto */}
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-2">
            <button type="button" disabled={alvo?.papel === "moderador"} onClick={() => alvo && mudarPapel(alvo.id, "moderador")} className={cn(btn.primario, "flex-1")}>
              Promover
            </button>
            <button type="button" disabled={!alvo?.papel} onClick={() => alvo && mudarPapel(alvo.id, null)} className={cn(btn.secundario, "flex-1")}>
              Remover papel
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* Uma pessoa do clube. "Papel" (criador) e "Remover" (criador e moderador) como no zip, para os outros, no cartão que
   abre ao clicar. Decisão nossa: ninguém remove o criador nem muda o papel dele, e o moderador só remove quem não tem
   papel. */
function LinhaMembro({ clube: c, membro: m, ausente, aoPapel }: { clube: Clube; membro: Membro; ausente: boolean; aoPapel: () => void }) {
  const { painel, mudar, ir } = useClube();
  const membro = useMembro(c);
  const avisar = useAvisar(c);
  const [aberto, setAberto] = useState(false);
  const p = painel.pessoas[m.id];
  const a = atividade(c, m.id);
  const cor = corDe(c, m.id);
  const outro = m.id !== EU && m.papel !== "criador";
  const ativo = c.estado !== "arquivado";
  const podePapel = ativo && outro && pode(c, "gerenciarPapeis");
  const podeRemover = ativo && outro && pode(c, "removerParticipante") && (c.meuPapel === "criador" || !m.papel);
  const itens = medidos(c);
  const media = itens.length ? Math.round(itens.reduce((s, { m: mm }) => s + (pct(mm, m.id) ?? 0), 0) / itens.length) : null;
  const atrasoEm = itens.filter(({ m: mm }) => atrasados(c, mm).includes(m.id));
  const avisado = (c.avisados ?? []).includes(m.id);
  const salaDaAtividade = a.salaId ? c.salas.find((s) => s.id === a.salaId) : null;

  return (
    <li data-membro={m.id} data-atividade={a.tipo}>
      <Popover open={aberto} onOpenChange={setAberto}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className={cn(
              "group flex min-h-11 w-full items-center gap-2.5 rounded-controle px-1 py-1 text-left transition-colors hover:bg-item-hover data-[state=open]:bg-item-ativo",
              ausente && "opacity-60 hover:opacity-100",
            )}
          >
            <span className="relative shrink-0">
              <Avatar pessoa={p} tamanho={32} cor={cor} />
              <span className="absolute -right-0.5 -bottom-0.5 flex rounded-full bg-card p-[2px]">
                <PontoAtividade a={a} />
              </span>
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="flex min-w-0 items-center gap-1.5">
                <span
                  className={cn("truncate text-[13.5px] font-medium", ausente ? "text-foreground" : "nome-na-cor")}
                  style={{ "--np-tinta": cor.tinta, "--np-ponto": cor.ponto } as React.CSSProperties}
                >
                  {p?.nome}
                </span>
                {m.id === EU && <span className="shrink-0 text-[12px] text-muted-foreground">(você)</span>}
                {m.papel && (
                  <Selo tom={m.papel === "criador" ? "verde" : "roxo"} className="shrink-0 px-1.5 py-0 text-[10.5px]">
                    {m.papel}
                  </Selo>
                )}
              </span>
              <span className="truncate text-[12px] text-muted-foreground" data-texto-atividade>
                {a.tipo === "ausente" && c.status?.[m.id] ? <PilulaStatus status={c.status[m.id]} className="text-[12px]" /> : a.texto}
              </span>
            </span>
          </button>
        </PopoverTrigger>
        <PopoverContent side="left" align="start" sideOffset={10} className={cn(vidroMenu, "w-72 p-0")}>
          <div className="flex flex-col gap-3 p-4">
            <div className="flex items-center gap-3">
              <Avatar pessoa={p} tamanho={48} cor={cor} />
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-[15px] font-semibold text-foreground">{p?.nome}</span>
                <span className="t-legenda truncate text-[12.5px]">{p?.arroba}</span>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {m.papel && <Selo tom={m.papel === "criador" ? "verde" : "roxo"}>{m.papel}</Selo>}
              <span className="inline-flex items-center gap-1.5 text-[12.5px] text-ink-body">
                <PontoAtividade a={a} className="size-2" /> {a.texto}
              </span>
            </div>
            {c.status?.[m.id] && <PilulaStatus status={c.status[m.id]} className="text-[12.5px]" />}
            {media !== null && membro && (
              <div className="flex flex-col gap-1">
                <span className="flex items-baseline justify-between text-[12px] text-muted-foreground">
                  Média do que leu ou viu {/* proposta de texto */} <span className="num">{media}%</span>
                </span>
                <span className="relative h-1.5 overflow-hidden rounded-full bg-controle-sec" aria-hidden>
                  <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${Math.max(media, 2)}%`, background: cor.ponto }} />
                </span>
                {atrasoEm.length > 0 && (
                  <span className="t-legenda text-[12px]">
                    ficou para trás em {atrasoEm.map(({ m: mm }) => mm.titulo).join("; ")} {/* proposta de texto */}
                  </span>
                )}
              </div>
            )}
          </div>
          {(salaDaAtividade || podePapel || podeRemover || (atrasoEm.length > 0 && podeAvisar(c, !membro))) && (
            <div className="flex flex-col gap-0.5 border-t border-linha-sutil p-1.5">
              {salaDaAtividade && (
                <button
                  type="button"
                  onClick={() => {
                    setAberto(false);
                    ir(a.tipo === "chamada" ? { clube: c.id, sala: salaDaAtividade.id, chamada: true } : { clube: c.id, sala: salaDaAtividade.id });
                  }}
                  className={cn(btn.fantasma, "h-9 justify-start px-2.5 text-[13px]")}
                >
                  {a.tipo === "chamada" ? "Ir para a chamada" : `Ir para “${salaDaAtividade.nome}”`} {/* proposta de texto */}
                </button>
              )}
              {atrasoEm.length > 0 && podeAvisar(c, !membro) && (
                <button type="button" disabled={avisado} onClick={() => avisar([m.id])} className={cn(btn.fantasma, "h-9 justify-start px-2.5 text-[13px] text-destaque disabled:text-muted-foreground")}>
                  {avisado ? <Check size={14} aria-hidden /> : <BellRing size={14} aria-hidden />} {avisado ? "Avisado" : "Avisar"} {/* proposta de texto */}
                </button>
              )}
              {podePapel && (
                <button
                  type="button"
                  onClick={() => {
                    setAberto(false);
                    aoPapel();
                  }}
                  className={cn(btn.fantasma, "h-9 justify-start px-2.5 text-[13px]")}
                  aria-label={`Papel de ${p?.nome}`}
                >
                  Papel
                </button>
              )}
              {podeRemover && (
                <button
                  type="button"
                  onClick={() => {
                    setAberto(false);
                    mudar((x) => {
                      const cl = x.clubes.find((y) => y.id === c.id);
                      if (cl) cl.membros = cl.membros.filter((y) => y.id !== m.id);
                    });
                    toast(`${p?.nome} saiu do clube`); // proposta de texto
                  }}
                  className={cn(btn.fantasma, "h-9 justify-start px-2.5 text-[13px] text-[#c2402f] hover:text-[#c2402f] dark:text-[#ff8a7a]")}
                  aria-label={`Remover ${p?.nome}`}
                >
                  Remover
                </button>
              )}
            </div>
          )}
        </PopoverContent>
      </Popover>
    </li>
  );
}
