import { Suspense } from "react";
import { Perfil } from "./_ui/Perfil";
import { PerfilDaUrl } from "./PerfilDaUrl";

/* Meu perfil (o perfil único da casa). ?publicar=<texto> abre "Publicar um estudo" (ponte do Charlie).
   Site estático (T-020): o ?publicar= é lido no cliente. */
export default function MeuPerfil() {
  return (
    <Suspense fallback={<Perfil key="eu" />}>
      <PerfilDaUrl />
    </Suspense>
  );
}
