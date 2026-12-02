"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { btn } from "../_ui/ui";
import { LeitorPdf, resolverFonte, type Fonte } from "../_ui/pdf/LeitorPdf";

export function PdfDaUrl() {
  const p = useSearchParams();
  const id = p.get("id");
  const exemplo = p.get("exemplo");
  const [fonte, setFonte] = useState<Fonte | null | undefined>(undefined);
  useEffect(() => {
    let ok = true;
    setFonte(undefined);
    resolverFonte(id, exemplo)
      .then((f) => ok && setFonte(f))
      .catch(() => ok && setFonte(null));
    return () => {
      ok = false;
    };
  }, [id, exemplo]);
  if (fonte === undefined) return null;
  if (!fonte)
    return (
      <div className="mx-auto mt-16 flex max-w-md flex-col items-center gap-4 px-(--gutter) text-center">
        <p className="t-corpo">O PDF original não está disponível</p>
        <p className="t-legenda">Ele não está guardado neste navegador: foi apagado, os exemplos foram restaurados ou foi aberto em outro aparelho. {/* proposta de texto */}</p>
        <Link href="/proposta/charlie" className={btn.secundario}>
          Voltar à Biblioteca
        </Link>
      </div>
    );
  return <LeitorPdf key={`${id}-${exemplo}`} fonte={fonte} />;
}
