import { notFound } from "next/navigation";
import { Suspense } from "react";
import { VIDEOS, videoPorId } from "../../_dados/videos";
import { CadernoVideo } from "../../_ui/CadernoVideo";
import { CadernoVideoDaUrl } from "./CadernoVideoDaUrl";

/* Charlie · Caderno de vídeo (T-011). /proposta/charlie/videos/<id> (vv0_0…, c12, c13).
   /proposta/charlie/videos/novo?yt=<id do YouTube> abre um vídeo colado em "Estudar um vídeo".
   `?vazio=1` mostra o estado sem anotações; `?player=simulado` troca o player do YouTube pelo simulado (o mesmo
   que aparece quando o YouTube não abre).
   Site estático (T-020): uma página por vídeo e a "novo"; ?yt= e ?vazio= são lidos no cliente. */
export const dynamicParams = false;
export function generateStaticParams() {
  return [...VIDEOS.map((v) => ({ id: v.id })), { id: "novo" }];
}

export default async function CadernoVideoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const video = videoPorId(id);
  if (!video && id !== "novo") notFound();
  return (
    <Suspense fallback={video ? <CadernoVideo video={video} vazio={false} /> : null}>
      <CadernoVideoDaUrl id={id} />
    </Suspense>
  );
}
