"use client";

import { useState } from "react";
import { Globe, Lock, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { Clube, Pessoa } from "../../_dados/clube";
import { COR_NOTA } from "../ui";
import { btn, vidroDialogo } from "../ui";

/* Peças do Clube de estudos (proposta T-024, lote G item 10). */

/* Da página: "Cores diferentes, pessoas diferentes." As seis cores das anotações do Charlie mais duas, para os
   oito lugares do clube; cada pessoa tem uma cor só dela no clube. */
export type CorPessoa = { ponto: string; fundo: string; tinta: string; nome: string };
export const CORES_PESSOA: Record<string, CorPessoa> = {
  ...COR_NOTA,
  turquesa: { ponto: "#1f9488", fundo: "rgb(31 148 136 / 0.13)", tinta: "#146a62", nome: "Turquesa" },
  vinho: { ponto: "#9b3b52", fundo: "rgb(155 59 82 / 0.12)", tinta: "#7a2b3f", nome: "Vinho" },
};
const ORDEM = Object.keys(CORES_PESSOA);
/** A cor da pessoa no clube: a escolhida ou, sem escolha, a primeira livre na ordem dos participantes. */
export function corDe(c: Clube, pessoa: string): CorPessoa {
  const escolhida = c.cores?.[pessoa];
  if (escolhida && CORES_PESSOA[escolhida]) return CORES_PESSOA[escolhida];
  const usadas = new Set(Object.values(c.cores ?? {}));
  const livres = ORDEM.filter((k) => !usadas.has(k));
  const semCor = c.membros.filter((m) => !c.cores?.[m.id]).map((m) => m.id);
  const i = Math.max(0, semCor.indexOf(pessoa));
  return CORES_PESSOA[livres[i % Math.max(1, livres.length)] ?? "verde"];
}

/** Avatar do zip: as iniciais (duas) num círculo; o nome e o @ no rótulo acessível. Com `cor`, na cor da pessoa. */
export function Avatar({ pessoa, tamanho = 32, cor, className }: { pessoa: Pessoa | undefined; tamanho?: number; cor?: CorPessoa; className?: string }) {
  const nome = pessoa?.nome || "Estudante";
  const iniciais = nome
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("");
  return (
    <span
      role="img"
      aria-label={pessoa?.arroba ? `${nome}, ${pessoa.arroba}` : nome}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--primary)_14%,transparent)] font-semibold text-primary select-none",
        className,
      )}
      style={{ width: tamanho, height: tamanho, fontSize: Math.round(tamanho * 0.36), ...(cor ? { background: cor.fundo, color: cor.tinta, outline: `1.5px solid ${cor.ponto}`, outlineOffset: -1.5 } : null) }}
    >
      {iniciais}
    </span>
  );
}

/** Pilha de avatares (cartão do clube). */
export function PilhaAvatares({ pessoas, cores, max = 5, tamanho = 28 }: { pessoas: (Pessoa | undefined)[]; cores?: CorPessoa[]; max?: number; tamanho?: number }) {
  const resto = pessoas.length - max;
  return (
    <span className="flex items-center" aria-hidden>
      {pessoas.slice(0, max).map((p, i) => (
        <Avatar key={p?.id ?? i} pessoa={p} tamanho={tamanho} cor={cores?.[i]} className="-ml-1 ring-2 ring-card first:ml-0" />
      ))}
      {resto > 0 && <span className="t-legenda num ml-1.5">+{resto}</span>}
    </span>
  );
}

export const campo =
  "h-10 w-full rounded-controle border border-transparent bg-controle-sec px-3 text-[14px] text-foreground outline-none transition-colors placeholder:text-muted-foreground hover:bg-controle-sec-hover focus:border-ring/50 focus:bg-card disabled:opacity-50";

export function Campo({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[13px] font-medium text-foreground">{rotulo}</span>
      {children}
    </label>
  );
}

/** Busca do topo do zip ("Buscar nos seus clubes" / "Buscar nas salas deste clube"). */
export function Busca({ rotulo, valor, aoTrocar, className }: { rotulo: string; valor: string; aoTrocar: (v: string) => void; className?: string }) {
  return (
    <label
      className={cn(
        "relative flex h-10 w-full items-center gap-2 rounded-controle bg-controle-sec px-3 text-muted-foreground transition-colors focus-within:bg-card focus-within:shadow-[0_0_0_3px_color-mix(in_srgb,var(--ring)_18%,transparent)] hover:bg-controle-sec-hover sm:w-64",
        className,
      )}
    >
      <Search size={16} strokeWidth={1.75} aria-hidden />
      <input
        value={valor}
        onChange={(e) => aoTrocar(e.target.value)}
        placeholder={rotulo}
        aria-label={rotulo}
        data-sem-anel
        className="h-full min-w-0 flex-1 bg-transparent text-[14px] text-foreground outline-none placeholder:text-muted-foreground"
      />
      {valor && (
        <button type="button" aria-label="Limpar a busca" onClick={() => aoTrocar("")} className="alvo -mr-1 rounded-full p-1 hover:text-foreground">
          <X size={14} />
        </button>
      )}
    </label>
  );
}

export type CampoDoDialogo = { id: string; rotulo: string; placeholder?: string; obrigatorio?: boolean; multilinha?: boolean };

/** O diálogo de campos do zip: título, os campos e "Confirmar". Fechar com rascunho pede confirmação (texto do zip). */
export function DialogoCampos({
  aberto,
  titulo,
  descricao,
  campos,
  extra,
  confirmar = "Confirmar",
  aoFechar,
  aoEnviar,
}: {
  aberto: boolean;
  titulo: string;
  descricao?: string;
  campos: CampoDoDialogo[];
  extra?: React.ReactNode;
  confirmar?: string;
  aoFechar: () => void;
  aoEnviar: (v: Record<string, string>) => void;
}) {
  const [v, setV] = useState<Record<string, string>>({});
  const fechar = () => {
    if (Object.values(v).some((x) => x.trim()) && !window.confirm(DESCARTAR)) return;
    setV({});
    aoFechar();
  };
  const faltando = campos.some((c) => c.obrigatorio !== false && !(v[c.id] ?? "").trim());
  return (
    <Dialog open={aberto} onOpenChange={(a) => !a && fechar()}>
      <DialogContent className={vidroDialogo}>
        <DialogHeader className="gap-1.5">
          <DialogTitle className="t-subtitulo">{titulo}</DialogTitle>
          {descricao ? <DialogDescription className="t-legenda">{descricao}</DialogDescription> : <DialogDescription className="sr-only">{titulo}</DialogDescription>}
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (faltando) return;
            aoEnviar(v);
            setV({});
          }}
          className="flex flex-col gap-5"
        >
          {campos.map((c, i) => (
            <Campo key={c.id} rotulo={c.rotulo}>
              {c.multilinha ? (
                <textarea
                  autoFocus={i === 0}
                  rows={3}
                  value={v[c.id] ?? ""}
                  onChange={(e) => setV((x) => ({ ...x, [c.id]: e.target.value }))}
                  placeholder={c.placeholder}
                  className={cn(campo, "h-auto resize-none py-2 leading-relaxed")}
                />
              ) : (
                <input
                  autoFocus={i === 0}
                  value={v[c.id] ?? ""}
                  onChange={(e) => setV((x) => ({ ...x, [c.id]: e.target.value }))}
                  placeholder={c.placeholder}
                  className={campo}
                />
              )}
            </Campo>
          ))}
          {extra}
          <DialogFooter className="-mx-6 -mb-6 rounded-b-painel-lg border-t border-linha-sutil bg-transparent px-6 py-4">
            <button type="button" className={btn.fantasma} onClick={fechar}>
              Cancelar
            </button>
            <button type="submit" className={btn.primario} disabled={faltando}>
              {confirmar}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Texto literal do zip ao sair com rascunho. */
export const DESCARTAR = "Você tem conteúdo ainda não enviado. Sair agora descarta o que escreveu.";

/** Selo pequeno (papel, estado). */
export function Selo({ children, tom = "neutro", className }: { children: React.ReactNode; tom?: "neutro" | "verde" | "roxo" | "aviso"; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-5 shrink-0 items-center rounded-full px-2 text-[11.5px] font-medium whitespace-nowrap",
        tom === "neutro" && "bg-controle-sec text-ink-body",
        tom === "verde" && "bg-[color-mix(in_srgb,var(--primary)_13%,transparent)] text-primary",
        tom === "roxo" && "bg-destaque-suave text-destaque",
        tom === "aviso" && "bg-[rgb(212_165_20/0.16)] text-[#7f6208] dark:text-[#e6c25a]",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Público ou privado (da página: "Salas públicas, privadas e encerradas"). */
export function SeloVisibilidade({ clube: c }: { clube: Clube }) {
  return c.visibilidade === "publico" ? (
    <Selo tom="verde" className="gap-1">
      <Globe size={11} aria-hidden /> Público
    </Selo>
  ) : (
    <Selo className="gap-1">
      <Lock size={11} aria-hidden /> Privado
    </Selo>
  );
}
