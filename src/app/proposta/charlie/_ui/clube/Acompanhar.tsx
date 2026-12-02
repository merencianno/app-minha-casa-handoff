"use client";

import { toast } from "sonner";
import { BellRing, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { atrasados, EU, MARGEM_ATRASO, medidos, pct, posicao, type Clube, type Material } from "../../_dados/clube";
import { btn, RotuloExemplo } from "../ui";
import { useClube } from "./Clube";
import { Avatar, corDe, Selo } from "./pecas";
import { PilulaStatus } from "./Status";

/* Da página (nem o zip tinha): "Todos acompanham todos. […] Veja onde todo mundo está, modere o conteúdo, envie
   push para os que estão ficando pra trás." O progresso é de exemplo e o aviso (push) é SIMULADO: nada sai da aba.
   Quem avisa: o criador e o moderador (decisão nossa; a página põe o push junto de "modere o conteúdo"). */

export const podeAvisar = (c: Clube, visitante: boolean) => !visitante && c.estado !== "arquivado" && c.meuPapel !== "participante";

/** Avisa (push simulado) e guarda quem já foi avisado nesta aba. */
export function useAvisar(c: Clube) {
  const { painel, mudar } = useClube();
  return (ids: string[]) => {
    const novos = ids.filter((id) => !(c.avisados ?? []).includes(id));
    if (!novos.length) return;
    mudar((p) => {
      const cl = p.clubes.find((x) => x.id === c.id);
      if (cl) cl.avisados = [...(cl.avisados ?? []), ...novos];
    });
    const nomes = novos.map((id) => painel.pessoas[id]?.nome.split(" ")[0]).join(", ");
    toast(`Aviso enviado para ${nomes}`, { description: "Simulado: nenhuma notificação sai desta aba." }); // proposta de texto
  };
}

/** No material: cada pessoa com a barra, a posição e, se ficou para trás, "Avisar". */
export function OndeCadaUm({ clube: c, material: m, visitante }: { clube: Clube; material: Material; visitante: boolean }) {
  const { painel } = useClube();
  const avisar = useAvisar(c);
  const atras = atrasados(c, m);
  const pode = podeAvisar(c, visitante);
  const linhas = c.membros
    .map((x) => ({ id: x.id, v: pct(m, x.id) ?? 0 }))
    .sort((a, b) => b.v - a.v || (a.id === EU ? -1 : 0));

  return (
    <section aria-labelledby="h-onde" className="flex flex-col gap-3" data-onde>
      <div className="flex items-end justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 id="h-onde" className="t-subtitulo">
            Onde cada um está {/* proposta de texto; a página diz "Veja onde todo mundo está" */}
          </h2>
          <p className="t-legenda">Veja onde todo mundo está.</p>
        </div>
        {pode && atras.length > 1 && (
          <button type="button" onClick={() => avisar(atras)} className={cn(btn.secundario, "h-9 px-3 text-[12.5px]")}>
            <BellRing size={14} aria-hidden /> Avisar todos {/* proposta de texto */}
          </button>
        )}
      </div>
      <ul className="flex flex-col gap-2.5">
        {linhas.map(({ id, v }) => {
          const p = painel.pessoas[id];
          const atrasado = atras.includes(id);
          const avisado = (c.avisados ?? []).includes(id);
          return (
            <li key={id} className="flex items-start gap-2.5" data-progresso={`${id}:${v}`}>
              <Avatar pessoa={p} tamanho={28} cor={corDe(c, id)} className="mt-px" />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-[13.5px] text-foreground">
                    {p?.nome.split(" ")[0]}
                    {id === EU && <span className="text-muted-foreground"> (você)</span>}
                  </span>
                  <span className="t-legenda num shrink-0 text-[12px]">{posicao(m, id)}</span>
                </div>
                <span className="relative h-1.5 overflow-hidden rounded-full bg-controle-sec" aria-hidden>
                  <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${Math.max(v, 2)}%`, background: corDe(c, id).ponto }} />
                </span>
                {atrasado && (
                  <span className="flex items-center gap-2">
                    <Selo tom="aviso">ficou para trás {/* proposta de texto */}</Selo>
                    {pode && (
                      <button
                        type="button"
                        disabled={avisado}
                        onClick={() => avisar([id])}
                        className={cn(btn.fantasma, "h-8 px-2 text-[12px] text-destaque disabled:text-muted-foreground disabled:opacity-100")}
                      >
                        {avisado ? <Check size={13} aria-hidden /> : <BellRing size={13} aria-hidden />} {avisado ? "Avisado" : "Avisar"} {/* proposta de texto */}
                      </button>
                    )}
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <RotuloExemplo>
        Progresso de exemplo. “Ficou para trás”: {MARGEM_ATRASO} pontos ou mais abaixo da mediana do grupo. O aviso é simulado. {/* proposta de texto */}
      </RotuloExemplo>
    </section>
  );
}

/** No clube: cada pessoa com a média do que leu e onde ficou para trás; o moderador avisa. */
export function TodosAcompanham({ clube: c, visitante }: { clube: Clube; visitante: boolean }) {
  const { painel, ir } = useClube();
  const avisar = useAvisar(c);
  const pode = podeAvisar(c, visitante);
  const itens = medidos(c);
  if (!itens.length) return null;

  const linhas = c.membros.map((x) => {
    const vals = itens.map(({ m }) => pct(m, x.id) ?? 0);
    const media = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
    const atrasoEm = itens.filter(({ m }) => atrasados(c, m).includes(x.id));
    return { id: x.id, media, atrasoEm };
  });
  const atras = linhas.filter((l) => l.atrasoEm.length).map((l) => l.id);
  const pendentes = atras.filter((id) => !(c.avisados ?? []).includes(id));

  return (
    <section aria-labelledby="h-acompanham" className="flex flex-col gap-3" data-acompanham>
      <div className="flex flex-col gap-0.5">
        <h2 id="h-acompanham" className="t-subtitulo">
          Todos acompanham todos
        </h2>
        <p className="t-legenda">Veja onde todo mundo está.</p>
      </div>
      <ul className="flex flex-col gap-2.5">
        {linhas.map((l) => {
          const p = painel.pessoas[l.id];
          const avisado = (c.avisados ?? []).includes(l.id);
          return (
            <li key={l.id} className="flex items-start gap-2.5">
              <Avatar pessoa={p} tamanho={28} cor={corDe(c, l.id)} className="mt-px" />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-[13.5px] text-foreground">
                    {p?.nome.split(" ")[0]}
                    {l.id === EU && <span className="text-muted-foreground"> (você)</span>}
                  </span>
                  <span className="t-legenda num shrink-0 text-[12px]">{l.media}%</span>
                </div>
                <PilulaStatus status={c.status?.[l.id]} />
                <span className="relative h-1.5 overflow-hidden rounded-full bg-controle-sec" aria-hidden>
                  <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${Math.max(l.media, 2)}%`, background: corDe(c, l.id).ponto }} />
                </span>
                {l.atrasoEm.length > 0 && (
                  <span className="t-legenda flex flex-wrap items-center gap-x-1.5 text-[12px]">
                    ficou para trás em {/* proposta de texto */}
                    {l.atrasoEm.map(({ m }, i) => (
                      <button key={m.id} type="button" onClick={() => ir({ clube: c.id, material: m.id })} className="text-left text-ink-body underline decoration-linha-sutil underline-offset-2 hover:text-foreground">
                        {m.titulo}
                        {i < l.atrasoEm.length - 1 ? ";" : ""}
                      </button>
                    ))}
                    {avisado && <span className="inline-flex items-center gap-1 text-muted-foreground">· <Check size={12} aria-hidden /> avisado</span>}
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {pode && atras.length > 0 && (
        <button type="button" disabled={!pendentes.length} onClick={() => avisar(pendentes)} className={cn(btn.secundario, "h-10 self-start text-[13px]")}>
          <BellRing size={15} aria-hidden /> {pendentes.length ? `Avisar quem ficou para trás (${pendentes.length})` : "Todos avisados"} {/* proposta de texto */}
        </button>
      )}
      <RotuloExemplo>Média do que cada um leu ou viu nos materiais do clube. Progresso de exemplo; o aviso é simulado. {/* proposta de texto */}</RotuloExemplo>
    </section>
  );
}
