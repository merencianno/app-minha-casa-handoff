"use client";

import { notFound, useSearchParams } from "next/navigation";
import { videoPorId, type VideoEstudo } from "../../_dados/videos";
import { CadernoVideo } from "../../_ui/CadernoVideo";

export function CadernoVideoDaUrl({ id }: { id: string }) {
  const p = useSearchParams();
  const yt = p.get("yt");
  let video: VideoEstudo | null = videoPorId(id);
  if (!video && id === "novo" && yt) {
    video = { id: "novo", titulo: "Estudar um vídeo", canal: "YouTube", yt, duracao: 600, thumb: null, notas: [] };
  }
  if (!video) notFound();
  /* auto-save (lote G, item 9): cada vídeo guarda as anotações, os comentários e o minuto; o vídeo colado em "Estudar
     um vídeo" guarda pelo id do YouTube. O estado de demonstração `?vazio=1` não guarda. */
  const demo = p.get("vazio") === "1";
  const chave = demo ? null : `video:${video.id === "novo" ? `yt-${video.yt}` : video.id}`;
  return <CadernoVideo video={video} vazio={demo || id === "novo"} simulado={p.get("player") === "simulado"} chave={chave} />;
}
