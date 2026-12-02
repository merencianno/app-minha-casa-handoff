import { Suspense } from "react";
import { PdfDaUrl } from "./PdfDaUrl";

/* Charlie · Leitor "PDF fiel" (T-024, lote G, item 4). Parâmetros:
   ?id=<id> abre o PDF recém-adicionado ou um estudo salvo do leitor (guardados neste navegador, com as marcas, as notas e a página)
   ?exemplo=escaneado | texto abre um PDF de exemplo (o folheto escaneado ou o PDF de texto do zip).
   Site estático (T-020): os parâmetros são lidos no cliente. */
export default function PdfPage() {
  return (
    <Suspense>
      <PdfDaUrl />
    </Suspense>
  );
}
