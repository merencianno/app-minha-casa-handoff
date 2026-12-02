"use client";

import { useState } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { EU, TIPOS_STATUS, type Clube, type Status, type TipoStatus } from "../../_dados/clube";
import { btn } from "../ui";
import { useClube } from "./Clube";
import { campo } from "./pecas";

/* Da página (nem o zip tinha): "Cada um estuda no seu próprio ritmo. […] atualize o status para que todo mundo saiba
   onde você está." Quatro status e uma frase curta, se quiser; todo mundo do clube vê. Os nomes são texto proposto. */

const TOM: Record<TipoStatus, string> = {
  lendo: "#3d77c7",
  "em-dia": "#3f9a56",
  atrasado: "#d1801f",
  pausado: "#8a8494",
};

export function PilulaStatus({ status, className }: { status: Status | undefined; className?: string }) {
  if (!status) return null;
  const nome = TIPOS_STATUS.find((t) => t.id === status.tipo)?.nome;
  return (
    <span className={cn("inline-flex min-w-0 items-center gap-1.5 text-[12px] text-ink-body", className)} data-status={status.tipo}>
      <span className="size-1.5 shrink-0 rounded-full" style={{ background: TOM[status.tipo] }} aria-hidden />
      <span className="truncate">
        {nome}
        {status.texto && <span className="text-muted-foreground"> · {status.texto}</span>}
      </span>
    </span>
  );
}

/** "Seu status": mostra e atualiza o seu. */
export function MeuStatus({ clube: c, aoSalvar }: { clube: Clube; aoSalvar?: () => void }) {
  const { mudar } = useClube();
  const atual = c.status?.[EU];
  const [editando, setEditando] = useState(!!aoSalvar);
  const [tipo, setTipo] = useState<TipoStatus>(atual?.tipo ?? "lendo");
  const [texto, setTexto] = useState(atual?.texto ?? "");

  const salvar = () => {
    mudar((p) => {
      const cl = p.clubes.find((x) => x.id === c.id);
      if (cl) cl.status = { ...cl.status, [EU]: { tipo, texto: texto.trim() || undefined } };
    });
    toast("Status atualizado: o clube vê onde você está"); // proposta de texto
    setEditando(false);
    aoSalvar?.();
  };

  return (
    <section aria-labelledby="h-meu-status" className={cn("flex flex-col gap-2.5 rounded-painel", aoSalvar ? "p-2" : "bg-card p-4 shadow-suave")} data-meu-status>
      <div className="flex items-center justify-between gap-2">
        <h2 id="h-meu-status" className="t-rotulo">
          Seu status {/* proposta de texto */}
        </h2>
        {!editando && (
          <button type="button" onClick={() => setEditando(true)} className={cn(btn.fantasma, "-mr-2 h-8 px-2 text-[12.5px] text-destaque")}>
            {atual ? "Atualizar" : "Pôr status"} {/* proposta de texto */}
          </button>
        )}
      </div>
      {!editando &&
        (atual ? (
          <PilulaStatus status={atual} className="text-[13.5px]" />
        ) : (
          <p className="t-legenda">Atualize o status para que todo mundo saiba onde você está.</p>
        ))}
      {editando && (
        <form
          className="entra flex flex-col gap-2.5"
          onSubmit={(e) => {
            e.preventDefault();
            salvar();
          }}
        >
          <div role="radiogroup" aria-label="Status" className="flex flex-wrap gap-1.5">
            {TIPOS_STATUS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={tipo === t.id}
                onClick={() => setTipo(t.id)}
                className={cn(
                  "alvo inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[12.5px] transition-colors",
                  tipo === t.id ? "bg-foreground text-background" : "bg-controle-sec text-ink-body hover:bg-controle-sec-hover",
                )}
              >
                <span className="size-1.5 rounded-full" style={{ background: TOM[t.id] }} aria-hidden />
                {t.nome}
              </button>
            ))}
          </div>
          <input
            value={texto}
            maxLength={60}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Uma frase, se quiser" /* proposta de texto */
            aria-label="Frase do status"
            className={campo}
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => (aoSalvar ? aoSalvar() : setEditando(false))} className={cn(btn.fantasma, "h-9")}>
              Cancelar
            </button>
            <button type="submit" className={cn(btn.primario, "h-9")}>
              Salvar {/* proposta de texto */}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
