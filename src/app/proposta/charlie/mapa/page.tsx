import { Suspense } from "react";
import { MapaDaUrl } from "./MapaDaUrl";

/* Charlie · Mapa mental (T-024, lote G, item 7; §146 no jeito do MindMeister). Sem `?id`: "Meus mapas" (pastas,
   favoritos, lixeira, modelos e a grade de mapas); com `?id=<mapa>`: o editor (`&vista=mapa|topicos|linha`). Site
   estático (T-020): os parâmetros são lidos no cliente. */
export default function MapaPage() {
  return (
    <Suspense>
      <MapaDaUrl />
    </Suspense>
  );
}
