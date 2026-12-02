"use client";

import { useSearchParams } from "next/navigation";
import { TelaMapa } from "../_ui/mapa/TelaMapa";
import { MeusMapas } from "../_ui/mapa/MeusMapas";
import { ehVista } from "../_ui/mapa/pecas";
import { useCarregado } from "../_dados/guardado";

/* Sem `id`: "Meus mapas" (§146, a entrada do MindMeister), com `?pasta=` guardando a pasta aberta. Com `id`: o editor,
   com `?vista=mapa|topicos|linha`. O mapa salvo entra na primeira pintura (auto-save): espera a carga do armazenamento. */
export function MapaDaUrl() {
  const p = useSearchParams();
  const carregado = useCarregado();
  const id = p.get("id");
  if (!id) return <MeusMapas pastaInicial={p.get("pasta")} />;
  if (!carregado) return null;
  const v = p.get("vista");
  return <TelaMapa key={id} id={id} vista={ehVista(v) ? v : "mapa"} />;
}
