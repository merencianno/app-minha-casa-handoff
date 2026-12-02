import { Suspense } from "react";
import { Clube } from "../_ui/clube/Clube";
import { ClubeDaUrl } from "./ClubeDaUrl";

/* Charlie · Clube de estudos (T-024, lote G item 10): o do zip mais o que a página de vendas promete.
   `?clube=<id>` abre um clube (c1, c2); `&material=<id>` abre um material (d1…d5); `&aovivo=1` já entra na leitura ao vivo.
   A chamada em grupo (da página, simulada): `?clube=<id>&sala=<id>&chamada=1` ou `?clube=<id>&material=<id>&chamada=1`
   abrem a pré-sala; `?clube=<id>&gravacao=<id>` abre uma gravação (g1). Site estático (T-020): os parâmetros são lidos no cliente.
   No formato Discord e Meet (pedidos 121 e 122): `?clube=<id>&sala=<id>` abre a sala como canal (sem `chamada=1`) e
   `?clube=<id>&vista=mesas` abre a "Sala de leitura", as salas como mesas vistas de cima. */
export default function ClubePage() {
  return (
    <Suspense fallback={<Clube />}>
      <ClubeDaUrl />
    </Suspense>
  );
}
