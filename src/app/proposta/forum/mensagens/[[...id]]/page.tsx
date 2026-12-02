import { CONVERSAS } from "../../_dados/forum";
import { Mensagens } from "../../_ui/Mensagens";

/* Site estático (T-020): a caixa de entrada e uma página por conversa. */
export const dynamicParams = false;
export function generateStaticParams() {
  return [{ id: [] as string[] }, ...CONVERSAS.map((c) => ({ id: [c.id] }))];
}

export default async function MensagensDoForum({ params }: { params: Promise<{ id?: string[] }> }) {
  const { id } = await params;
  return <Mensagens conversaId={id?.[0]} />;
}
