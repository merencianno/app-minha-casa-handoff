"use client";

import { cn } from "@/lib/utils";
import { textoDoStatus, useCarregado, useStatus, type Tom } from "../_dados/guardado";

/* O selo do auto-save (T-024, lote G item 9): o ponto e o texto do zip ("Salvando automaticamente…", "Salvo
   automaticamente há 3 s", "Edição guardada neste dispositivo; aguardando conexão"…). Aviso e perigo em negrito, como
   no zip. `curto`: só o ponto, com o texto no title (barras apertadas no celular). */
const PONTO: Record<Tom, string> = {
  success: "bg-emerald-600",
  pending: "bg-amber-500",
  warning: "bg-amber-600",
  danger: "bg-destructive",
  neutral: "bg-muted-foreground/60",
};

export function PontoSalvo({ tom }: { tom: Tom }) {
  return <span className={cn("inline-block size-1.5 shrink-0 rounded-full align-middle", PONTO[tom])} aria-hidden />;
}

export function SeloSalvo({ chaves, className, curto = false, soLeitura = false }: { chaves: string[]; className?: string; curto?: boolean; soLeitura?: boolean }) {
  /* na hidratação, o mesmo do servidor ("Autosave pronto"); o estado guardado entra logo depois */
  const carregado = useCarregado();
  const e0 = useStatus(chaves);
  const e = carregado ? e0 : null;
  const { tom, texto } = soLeitura ? { tom: "neutral" as Tom, texto: "Somente leitura" } : carregado ? textoDoStatus(e) : { tom: "neutral" as Tom, texto: "Autosave pronto" };
  const forte = tom === "warning" || tom === "danger";
  return (
    <span
      role="status"
      aria-live="polite"
      aria-atomic="true"
      title={curto ? texto : undefined}
      data-selo-salvo={e?.status ?? "pronto"}
      className={cn("inline-flex min-w-0 items-center gap-1.5", forte && "font-semibold", tom === "warning" && "text-amber-700 dark:text-amber-400", tom === "danger" && "text-destructive", className)}
    >
      <PontoSalvo tom={tom} />
      <span className={cn("truncate", curto && "sr-only")}>{texto}</span>
    </span>
  );
}
