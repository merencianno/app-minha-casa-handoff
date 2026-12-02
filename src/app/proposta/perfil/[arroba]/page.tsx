import { AUTORES } from "../../forum/_dados/forum";
import { Perfil } from "../_ui/Perfil";

/* Perfil de outra pessoa: /proposta/perfil/<@> (sem as abas da conta).
   Site estático (T-020): uma página por pessoa do Fórum. */
export const dynamicParams = false;
export function generateStaticParams() {
  return AUTORES.map((a) => ({ arroba: a.arroba }));
}

export default async function PerfilDeAlguem({ params }: { params: Promise<{ arroba: string }> }) {
  const { arroba } = await params;
  const a = decodeURIComponent(arroba);
  return <Perfil key={a} arroba={a} />;
}
