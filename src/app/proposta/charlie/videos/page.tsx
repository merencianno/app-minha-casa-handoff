import { Suspense } from "react";
import { BibliotecaVideos } from "../_ui/BibliotecaVideos";
import { BibliotecaVideosDaUrl } from "./BibliotecaVideosDaUrl";

/* Charlie · Biblioteca de vídeos (T-011). `?lista=vl0` abre uma lista; `?vazio=1` mostra o estado vazio.
   Site estático (T-020): os parâmetros são lidos no cliente. */
export default function VideosPage() {
  return (
    <Suspense fallback={<BibliotecaVideos listaAberta={null} vazia={false} />}>
      <BibliotecaVideosDaUrl />
    </Suspense>
  );
}
