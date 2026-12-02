"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, Camera, Upload } from "lucide-react";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { btn, vidroDialogo } from "../ui";
import { converterArquivo, ehPdf, semExtensao, type Convertido } from "./converter";

/* "Adicionar documento" (T-024, lote G, item 4): o diálogo do zip (`gf`), com os textos literais. Arrastar, clicar
   para buscar ou colar com Ctrl+V. O PDF segue para o leitor "PDF fiel"; DOCX, TXT e MD são convertidos aqui, com o
   progresso do zip, e abrem no editor. Da página, e nem o zip tinha: a foto de uma página (JPG, PNG, HEIC; arquivo,
   arrastar, Ctrl+V ou a câmera no celular) passa pelo mesmo OCR e vira texto. */

export type Pronto = { tipo: "pdf"; arquivo: File; titulo: string } | ({ tipo: "editor"; arquivo: File } & Convertido);

/** Arquivos de exemplo para a demonstração (gerados para a proposta, sem direitos de terceiros). */
export const EXEMPLOS = [
  { rotulo: "PDF escaneado", url: "/charlie/proposta/pdf/educacao-financeira-escaneado.pdf", tipo: "application/pdf" },
  { rotulo: "PDF com texto", url: "/charlie/proposta/clube/ensaios-sobre-a-atencao.pdf", tipo: "application/pdf" },
  { rotulo: "DOCX", url: "/charlie/proposta/pdf/plano-de-estudos.docx", tipo: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" },
  { rotulo: "MD", url: "/charlie/proposta/pdf/notas-de-leitura.md", tipo: "text/markdown" },
  { rotulo: "Foto de uma página", url: "/charlie/proposta/pdf/foto-de-pagina.jpg", tipo: "image/jpeg" },
];

export async function arquivoDeExemplo(url: string, tipo: string) {
  const r = await fetch(url);
  const b = await r.blob();
  return new File([b], decodeURIComponent(url.split("/").pop() || "exemplo"), { type: tipo });
}

export function AdicionarDocumento({
  aberto,
  aoFechar,
  aoPronto,
  pdfNoLeitor = false,
}: {
  aberto: boolean;
  aoFechar: () => void;
  aoPronto: (r: Pronto) => void;
  /** O PDF segue para o leitor "PDF fiel" em vez de ser convertido aqui. */
  pdfNoLeitor?: boolean;
}) {
  const [estado, setEstado] = useState<"idle" | "lendo" | "erro">("idle");
  const [msg, setMsg] = useState("");
  const [prog, setProg] = useState(0);
  const [sobre, setSobre] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const abortar = useRef<AbortController | null>(null);
  const lendo = estado === "lendo";

  useEffect(() => {
    if (!aberto) {
      setEstado("idle");
      setMsg("");
      setProg(0);
    }
  }, [aberto]);

  const receber = async (f: File | null | undefined) => {
    if (!f || lendo) return;
    if (ehPdf(f) && pdfNoLeitor) return aoPronto({ tipo: "pdf", arquivo: f, titulo: semExtensao(f.name) });
    setEstado("lendo");
    setMsg("Abrindo o arquivo…");
    setProg(0.04);
    const ac = new AbortController();
    abortar.current = ac;
    try {
      const r = await converterArquivo(
        f,
        (m, p) => {
          if (ac.signal.aborted) return;
          setMsg(m);
          if (p != null) setProg(p);
        },
        ac.signal,
      );
      if (ac.signal.aborted) throw new DOMException("Cancelado.", "AbortError");
      setProg(1);
      aoPronto({ tipo: "editor", arquivo: f, ...r });
    } catch (e) {
      setEstado("erro");
      setMsg(ac.signal.aborted ? "Reconhecimento de texto cancelado." : (e as Error).message || "Não foi possível ler este arquivo.");
    }
  };
  const receberRef = useRef(receber);
  receberRef.current = receber;

  /* Ctrl+V com um arquivo na área de transferência, enquanto o diálogo está aberto (como no zip). */
  useEffect(() => {
    if (!aberto) return;
    const colar = (e: ClipboardEvent) => {
      const item = Array.from(e.clipboardData?.items || []).find((i) => i.kind === "file");
      if (item) {
        e.preventDefault();
        receberRef.current(item.getAsFile());
      }
    };
    window.addEventListener("paste", colar);
    return () => window.removeEventListener("paste", colar);
  }, [aberto]);

  return (
    <Dialog open={aberto} onOpenChange={(a) => !a && !lendo && aoFechar()}>
      <DialogContent className={cn(vidroDialogo, "sm:max-w-lg")} showCloseButton={!lendo} onPointerDownOutside={(e) => lendo && e.preventDefault()} onEscapeKeyDown={(e) => lendo && e.preventDefault()}>
        <DialogHeader className="gap-1.5">
          <DialogTitle className="t-subtitulo">Adicionar documento</DialogTitle>
          <DialogDescription className="t-legenda text-[13px] text-pretty">
            Solte um PDF, DOCX ou TXT — ou cole com Ctrl+V. O conteúdo carrega direto no editor, pronto para anotar.
          </DialogDescription>
        </DialogHeader>

        {estado === "idle" && (
          <>
            <button
              type="button"
              data-zona-arquivo
              onDragOver={(e) => {
                e.preventDefault();
                setSobre(true);
              }}
              onDragLeave={() => setSobre(false)}
              onDrop={(e) => {
                e.preventDefault();
                setSobre(false);
                receber(e.dataTransfer.files?.[0]);
              }}
              onClick={() => inputRef.current?.click()}
              className={cn(
                "flex flex-col items-center gap-2 rounded-painel border-[1.5px] border-dashed px-5 py-9 text-center transition-colors",
                sobre ? "border-primary bg-primary/8" : "border-foreground/20 hover:border-primary/60 hover:bg-item-hover",
              )}
            >
              <span className="mb-1 inline-flex size-11 items-center justify-center rounded-full bg-controle-sec text-foreground">
                <Upload size={20} strokeWidth={1.75} aria-hidden />
              </span>
              <span className="text-[14.5px] font-semibold text-foreground">Arraste o arquivo aqui ou clique para buscar</span>
              <span className="t-legenda text-[12px]">PDF · DOCX · TXT — PDFs escaneados passam por OCR automático</span>
              {/* proposta de texto: a foto vem da página ("Transforme fotos em textos"); o zip não aceitava imagem */}
              <span className="t-legenda text-[12px]">Foto de uma página (JPG, PNG, HEIC) também vira texto</span>
            </button>
            <button type="button" className={cn(btn.secundario, "[@media(pointer:fine)]:hidden")} onClick={() => cameraRef.current?.click()}>
              <Camera size={16} strokeWidth={1.75} aria-hidden /> Tirar foto {/* proposta de texto */}
            </button>
            <input
              ref={cameraRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="sr-only"
              tabIndex={-1}
              aria-hidden
              onChange={(e) => {
                receber(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <input
              ref={inputRef}
              type="file"
              accept=".pdf,.docx,.txt,.md,application/pdf,image/*,.heic,.heif"
              className="sr-only"
              tabIndex={-1}
              aria-hidden
              onChange={(e) => {
                receber(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            {/* Exemplos para testar a proposta (não estão no zip; rótulo honesto) */}
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[12.5px]">
              <span className="t-legenda">Arquivos de exemplo para testar:</span>
              {EXEMPLOS.map((x) => (
                <button
                  key={x.url}
                  type="button"
                  className="rounded-full px-2 py-0.5 text-foreground underline decoration-foreground/25 underline-offset-4 hover:bg-item-hover hover:decoration-foreground/60"
                  onClick={async () => receber(await arquivoDeExemplo(x.url, x.tipo))}
                >
                  {x.rotulo}
                </button>
              ))}
            </div>
          </>
        )}

        {lendo && (
          <div className="flex flex-col gap-4 px-1 pt-5 pb-2" role="status" aria-live="polite">
            <div className="flex items-center gap-3">
              <Girando />
              <span className="text-[13.5px] font-medium text-foreground">{msg}</span>
            </div>
            <Barra valor={prog} />
            {/OCR|foto/i.test(msg) && (
              <button type="button" className={cn(btn.fantasma, "h-9 self-end text-[13px]")} onClick={() => abortar.current?.abort()}>
                Cancelar {/* proposta de texto */}
              </button>
            )}
          </div>
        )}

        {estado === "erro" && (
          <div className="flex flex-col gap-4 pt-1">
            <p className="flex items-start gap-2.5 rounded-controle bg-destructive/8 px-3.5 py-3 text-[13.5px] text-destructive" role="alert">
              <AlertCircle size={17} className="mt-px shrink-0" aria-hidden /> {msg}
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" className={btn.fantasma} onClick={aoFechar}>
                Fechar
              </button>
              <button type="button" className={btn.primario} onClick={() => setEstado("idle")}>
                Tentar outro arquivo
              </button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function Girando({ tamanho = 20 }: { tamanho?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={tamanho} height={tamanho} className="shrink-0 animate-spin motion-reduce:animate-none" aria-hidden>
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeOpacity="0.15" strokeWidth="3" />
      <path d="M12 3a9 9 0 0 1 9 9" fill="none" stroke="var(--primary)" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Barra({ valor, className }: { valor: number; className?: string }) {
  return (
    <div className={cn("h-1.5 overflow-hidden rounded-full bg-controle-sec", className)} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(valor * 100)}>
      <div className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out" style={{ width: `${Math.max(2, Math.min(100, valor * 100))}%` }} />
    </div>
  );
}
