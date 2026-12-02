"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { importadoPorId } from "../_dados/importados";
import { useCarregado } from "../_dados/guardado";
import { ehVista, type VistaEstudo } from "../_ui/mapa/pecas";
import { Editor, type Modo } from "../_ui/Editor";
import { EsqueletoEditor } from "../_ui/editor/Esqueleto";

export function EditorDaUrl() {
  const p = useSearchParams();
  /* O editor abre depois da carga do armazenamento (auto-save): as abas, o texto e a posição de onde se parou já
     entram na primeira pintura. A carga leva milissegundos; o HTML do servidor já não tinha o editor (Suspense). */
  const carregado = useCarregado();
  const modoUrl = p.get("modo");
  const painelUrl = p.get("painel");
  const modo: Modo = modoUrl === "leitura" || modoUrl === "foco" ? modoUrl : "editar";
  const painel = painelUrl === "ia" || painelUrl === "mapa" ? painelUrl : null;
  /* PDF salvo do leitor "PDF fiel" (com marcas e notas) reabre no leitor (lote G, item 4). */
  const router = useRouter();
  const id = p.get("id");
  const doLeitor = carregado && !!importadoPorId(id)?.pdfFiel;
  useEffect(() => {
    if (doLeitor) router.replace(`/proposta/charlie/pdf?id=${id}`);
  }, [doLeitor, id, router]);
  /* T-040: enquanto o armazenamento carrega, a folha-esqueleto já está na tela (a mesma do HTML do servidor) */
  if (doLeitor || !carregado) return <EsqueletoEditor />;
  return (
    <Editor
      idInicial={p.get("id")}
      novo={p.get("novo") === "1"}
      modoInicial={modo}
      painelInicial={painel}
      vistaInicial={ehVista(p.get("vista")) ? (p.get("vista") as VistaEstudo) : "mapa"}
      iaComErro={p.get("ia") === "erro"}
    />
  );
}
