import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import { idsDeAula } from "../inicio/_dados/catalogo";
import { ExplorarComVersao } from "./_ui/v2/Estante";

/* Explorar (T-024, item 32, log §70): o catálogo inteiro, de A a Z. Texto proposto (§70): "Explorar"; virou "Aulas" no menu e no título (§114) e voltou a "Explorar" (Figma, §J68). A rota segue /proposta/explorar. */
export const metadata: Metadata = { title: { absolute: "Explorar · Proposta · A Minha Casa" } };

/** As capas que o pacote não trouxe viram slot rotulado (sem imagem inventada). Lido no build (export estático). */
function semCapa() {
  const pasta = join(process.cwd(), "public/casa/proposta/inicio/capas");
  return idsDeAula().filter((id) => !existsSync(join(pasta, `${id}.webp`)));
}

export default function ExplorarPagina() {
  return <ExplorarComVersao semCapa={semCapa()} />; /* a atual; a estante (v2) com ?versao=2 (pedido 116) */
}
