import { Suspense } from "react";
import { EditorDaUrl } from "./EditorDaUrl";
import { EsqueletoEditor } from "../_ui/editor/Esqueleto";

/* Charlie · Editor (T-011). Parâmetros:
   ?id=c01 abre um estudo da biblioteca · ?novo=1 abre em branco · ?modo=leitura | foco
   ?painel=ia | mapa abre o painel (o mapa cobre a folha; &vista=linha abre a linha do tempo) · ?ia=erro mostra o erro da Expansão I.A.
   Site estático (T-020): os parâmetros são lidos no cliente. */
export default function EditorPage() {
  return (
    <Suspense fallback={<EsqueletoEditor />}>
      <EditorDaUrl />
    </Suspense>
  );
}
