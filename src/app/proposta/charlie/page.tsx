import { Suspense } from "react";
import { Biblioteca } from "./_ui/Biblioteca";
import { BibliotecaDaUrl } from "./BibliotecaDaUrl";

/* Charlie · Biblioteca de pensamentos (T-011). `?vazio=1` mostra o estado vazio (com a ilustração).
   Site estático (T-020): o parâmetro é lido no cliente; o HTML sai com a biblioteca cheia. */
export default function Charlie() {
  return (
    <Suspense fallback={<Biblioteca vazia={false} />}>
      <BibliotecaDaUrl />
    </Suspense>
  );
}
