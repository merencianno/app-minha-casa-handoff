"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { porId } from "../../_dados/biblioteca";
import { ler } from "../../_dados/guardado";
import { chaveDoEstudo, type EstudoSalvo } from "../../_dados/estudos";
import { mapaDe, useIndiceMapas } from "../../_dados/mapas";
import { btn } from "../ui";
import { FerramentaDoEstudo } from "./Ferramenta";
import { CHAVE_PASTA } from "./MeusMapas";
import type { VistaEstudo } from "./pecas";

/* Charlie · Mapa mental, o editor (§146): o canvas ocupa a área inteira, sem cabeçalho de página; as ilhas do
   MindMeister ficam nos cantos (./MapaMental). A seta volta a "Meus mapas", na pasta de onde se veio. O mapa de um
   estudo também abre pelo painel "Mapa" do editor do estudo (o mesmo `mapa:<id>`). */

/** O critério do editor para o celular: tela até 820 px E toque. */
export function useSoLeitura() {
  const [so, setSo] = useState(false);
  useEffect(() => {
    const estreita = window.matchMedia("(max-width: 820px)");
    const toque = window.matchMedia("(pointer: coarse)");
    const f = () => setSo(estreita.matches && toque.matches);
    f();
    estreita.addEventListener("change", f);
    toque.addEventListener("change", f);
    return () => {
      estreita.removeEventListener("change", f);
      toque.removeEventListener("change", f);
    };
  }, []);
  return so;
}

export function TelaMapa({ id, vista }: { id: string; vista: VistaEstudo }) {
  const router = useRouter();
  const soLeitura = useSoLeitura();
  const indice = useIndiceMapas();
  const meta = indice.mapas.find((m) => m.id === id) ?? null;
  const estudoId = meta?.estudoId ?? (porId(id) ? id : null);
  const estudo = estudoId ? porId(estudoId) : null;
  const titulo = meta?.titulo ?? estudo?.titulo ?? "Mapa sem título";
  const pasta = ler<string>(CHAVE_PASTA);
  const voltarPara = `/proposta/charlie/mapa${pasta && pasta !== "todos" ? `?pasta=${encodeURIComponent(pasta)}` : ""}`;
  const url = (v: VistaEstudo) => `/proposta/charlie/mapa?id=${encodeURIComponent(id)}${v !== "mapa" ? `&vista=${v}` : ""}`;
  /* o texto como está no editor do estudo (auto-save), para "Gerar do texto" */
  const lerHtml = estudo ? () => ler<EstudoSalvo>(chaveDoEstudo(estudo.id))?.html ?? estudo.conteudo : undefined;

  if (!meta && !estudo && !mapaDe(id)) {
    return (
      <div className="flex min-h-[50vh] flex-col items-start justify-center gap-3 md:items-center md:text-center">
        <h1 className="t-titulo">Mapa não encontrado</h1>
        <p className="t-corpo max-w-md">Ele pode ter sido apagado, ou foi feito em outro navegador: os mapas ficam guardados no navegador em que foram criados.</p>
        <Link href="/proposta/charlie/mapa" className={cn(btn.secundario, "mt-2")}>
          Voltar a Meus mapas
        </Link>
      </div>
    );
  }

  return (
    <div className="mmtela doc-charlie rounded-painel-lg" data-tema="papel">
      <FerramentaDoEstudo
        id={id}
        titulo={titulo}
        lerHtml={lerHtml}
        vista={vista}
        aoVista={(v) => router.replace(url(v))}
        voltar={{ rotulo: "Voltar a Meus mapas", href: voltarPara }}
        extras={estudo && !soLeitura ? [{ rotulo: "Abrir o estudo no editor", href: `/proposta/charlie/editor?id=${estudo.id}` }] : []}
        soLeitura={soLeitura}
      />
    </div>
  );
}
