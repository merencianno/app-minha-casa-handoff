import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import { idsDeAula } from "../inicio/_dados/catalogo";
import { TelaDeSalvos } from "./_ui/Salvos";

/* Salvos (T-024, #23, pedido 132): a tela única, fora do Perfil, sempre no escuro. Texto proposto (§72): "Salvos". */
export const metadata: Metadata = { title: { absolute: "Salvos · Proposta · A Minha Casa" } };

/** As capas que o pacote não trouxe ficam sem imagem (a mesma regra das Aulas). Lido no build (export estático). */
function semCapa() {
  const pasta = join(process.cwd(), "public/casa/proposta/inicio/capas");
  return idsDeAula().filter((id) => !existsSync(join(pasta, `${id}.webp`)));
}

export default function SalvosPagina() {
  return <TelaDeSalvos semCapa={semCapa()} />;
}
