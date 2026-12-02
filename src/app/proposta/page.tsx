import { Suspense } from "react";
import { ParaAVitrine } from "./ParaAVitrine";

/* A vitrine dos átomos mudou para /proposta/atomos/<frente>; o endereço antigo (?frente=…) segue valendo.
   Site estático (T-020): o ?frente= é lido e redirecionado no cliente. */
export default function Proposta() {
  return (
    <Suspense>
      <ParaAVitrine />
    </Suspense>
  );
}
