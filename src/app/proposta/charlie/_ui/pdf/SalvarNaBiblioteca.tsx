"use client";

import { useEffect, useMemo, useState } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CADERNOS, GRUPOS } from "../../_dados/biblioteca";
import { criarLista, importados, listasCriadas } from "../../_dados/importados";
import { ler } from "../../_dados/guardado";
import { btn, vidroDialogo } from "../ui";

/* "Salvar na biblioteca" do leitor "PDF fiel" (o diálogo do zip, textos literais): lista existente ou nova, título
   do estudo (60) e subtítulo (H2, 170), e a contagem do que vai junto. */

const campo =
  "w-full rounded-controle border border-transparent bg-controle-sec px-3 text-[14px] text-foreground outline-none transition-colors placeholder:text-muted-foreground hover:bg-controle-sec-hover focus:border-ring/50 focus:bg-card";

export function SalvarNaBiblioteca({
  aberto,
  titulo,
  marcas,
  notas,
  aoFechar,
  aoSalvar,
}: {
  aberto: boolean;
  titulo: string;
  marcas: number;
  notas: number;
  aoFechar: () => void;
  aoSalvar: (d: { titulo: string; desc: string; grupo: string | null }) => void;
}) {
  /* as listas da Biblioteca como estão neste navegador (auto-save), com as criadas aqui */
  const listas = useMemo(() => {
    if (!aberto) return [];
    const daBiblioteca = ler<{ id: string; nome: string }[]>("biblioteca:listas") ?? GRUPOS;
    return [...daBiblioteca, ...listasCriadas().filter((l) => !daBiblioteca.some((g) => g.id === l.id))];
  }, [aberto]);
  const [modo, setModo] = useState<"existente" | "nova">("existente");
  const [lid, setLid] = useState<string | null>(null);
  const [docTitulo, setDocTitulo] = useState("");
  const [docSub, setDocSub] = useState("");
  const [novoNome, setNovoNome] = useState("");
  useEffect(() => {
    if (!aberto) return;
    setModo("existente");
    setLid(listas[0]?.id ?? null);
    setDocTitulo(titulo.replace(/\.pdf$/i, "").slice(0, 60));
    setDocSub("");
    setNovoNome("");
  }, [aberto, titulo, listas]);
  const quantos = (id: string) => [...CADERNOS, ...importados()].filter((c) => c.grupo === id).length;
  const pode = !!docTitulo.trim() && (modo === "nova" ? !!novoNome.trim() : !!lid);
  const salvar = () => {
    if (!pode) return;
    const grupo = modo === "nova" ? criarLista(novoNome.trim()).id : lid;
    aoSalvar({ titulo: docTitulo.trim(), desc: docSub.trim(), grupo });
  };

  return (
    <Dialog open={aberto} onOpenChange={(a) => !a && aoFechar()}>
      <DialogContent className={cn(vidroDialogo, "max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg")} showCloseButton={false}>
        <DialogHeader className="gap-1">
          <div className="flex items-start gap-3">
            <DialogTitle className="t-subtitulo flex-1">Salvar na biblioteca</DialogTitle>
            <button type="button" className={cn(btn.iconeSm, "-mt-1 -mr-2")} title="Fechar sem salvar" aria-label="Fechar sem salvar" onClick={aoFechar}>
              <span aria-hidden className="text-[18px] leading-none">×</span>
            </button>
          </div>
          <DialogDescription className="t-legenda truncate">“{titulo}”</DialogDescription>
          <p className="t-legenda num text-[12.5px]">
            {marcas} marcações · {notas} notas preservadas
          </p>
        </DialogHeader>

        <div className="flex gap-1 rounded-controle bg-controle-sec p-1" role="tablist">
          {(
            [
              ["existente", "Lista existente"],
              ["nova", "Criar nova lista"],
            ] as const
          ).map(([m, rotulo]) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={modo === m}
              onClick={() => setModo(m)}
              className={cn("h-9 flex-1 rounded-[8px] text-[13px] transition-colors", modo === m ? "bg-card font-medium text-foreground shadow-suave" : "text-ink-body hover:text-foreground")}
            >
              {rotulo}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="flex items-baseline justify-between">
              <span className="t-rotulo uppercase">Título do estudo</span>
              <span className="num text-[11px] text-muted-foreground">{60 - docTitulo.length}</span>
            </span>
            <input autoFocus value={docTitulo} maxLength={60} onChange={(e) => setDocTitulo(e.target.value)} placeholder="Título do documento" className={cn(campo, "h-10")} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="flex items-baseline justify-between">
              <span className="t-rotulo uppercase">Subtítulo (H2)</span>
              <span className="num text-[11px] text-muted-foreground">{170 - docSub.length}</span>
            </span>
            <textarea value={docSub} maxLength={170} rows={2} onChange={(e) => setDocSub(e.target.value)} placeholder="Uma linha que descreve o estudo." className={cn(campo, "min-h-[58px] resize-y py-2.5 leading-normal")} />
          </label>
        </div>

        <div className="flex flex-col gap-2">
          <p className="t-rotulo uppercase">{modo === "existente" ? "Salvar em" : "Nova lista"}</p>
          {modo === "existente" ? (
            listas.length === 0 ? (
              <p className="t-legenda py-7 text-center leading-relaxed">
                Você ainda não tem listas.
                <br />
                Use <strong className="text-primary">Criar nova lista</strong> acima.
              </p>
            ) : (
              <div className="flex max-h-56 flex-col gap-1.5 overflow-y-auto" role="radiogroup" aria-label="Salvar em">
                {listas.map((l) => {
                  const on = lid === l.id;
                  const n = quantos(l.id);
                  return (
                    <button
                      key={l.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => setLid(l.id)}
                      className={cn("flex min-h-11 items-center gap-3 rounded-controle border px-3 text-left transition-colors", on ? "border-primary/50 bg-primary/8" : "border-linha-sutil hover:bg-item-hover")}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13.5px] font-medium text-foreground">{l.nome}</span>
                        <span className="t-legenda block text-[11.5px]">
                          {n} {n === 1 ? "estudo" : "estudos"}
                        </span>
                      </span>
                      {on && <Check size={16} className="shrink-0 text-primary" aria-hidden />}
                    </button>
                  );
                })}
              </div>
            )
          ) : (
            <label className="flex flex-col gap-1.5">
              <span className="text-[13px] font-medium text-foreground">Nome da lista</span>
              <input value={novoNome} maxLength={60} onChange={(e) => setNovoNome(e.target.value)} onKeyDown={(e) => e.key === "Enter" && salvar()} placeholder="Ex.: História Econômica" className={cn(campo, "h-10")} />
            </label>
          )}
        </div>

        <DialogFooter className="-mx-6 -mb-6 rounded-b-painel-lg border-t border-linha-sutil bg-transparent px-6 py-4">
          <button type="button" className={btn.fantasma} onClick={aoFechar}>
            Cancelar
          </button>
          <button type="button" className={btn.primario} disabled={!pode} onClick={salvar}>
            Salvar estudo
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
