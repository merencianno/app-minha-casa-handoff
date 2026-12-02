import { Redirecionar } from "@/components/casa/Redirecionar";
import { PONTES } from "../../_casca/rotas";

/* O endereço antigo da "Sua lista" (log §23): desde o pedido 132 os Salvos têm tela própria, fora do Perfil. A casca já
   lê este caminho como Salvos (rotas.ts), então o redirecionamento acontece no escuro, sem passar pelo branco. */
export default function SuaListaAntiga() {
  return <Redirecionar para={PONTES.salvos} />;
}
