import { Suspense } from "react";
import { Gravador } from "../_ui/Gravador";
import { GravadorDaUrl } from "./GravadorDaUrl";

/* Charlie · Gravador (T-015). `?mic=negado` simula o microfone negado; `?estado=texto` abre na transcrição pronta.
   Site estático (T-020): os parâmetros são lidos no cliente. */
export default function GravadorPage() {
  return (
    <Suspense fallback={<Gravador micNegado={false} estadoInicial="pronto" />}>
      <GravadorDaUrl />
    </Suspense>
  );
}
