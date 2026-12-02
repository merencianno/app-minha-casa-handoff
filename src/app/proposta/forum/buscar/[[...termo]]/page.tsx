import { Busca } from "../../_ui/Busca";

/* #agora/buscar e #agora/buscar/<termo>
   Site estático (T-020): a busca vazia e os termos que os links internos usam. O termo digitado
   muda a URL no próprio navegador (history.replaceState), sem pedir página nova. */
const TERMOS_COM_LINK = ["revis"];
export const dynamicParams = false;
export function generateStaticParams() {
  return [{ termo: [] as string[] }, ...TERMOS_COM_LINK.map((t) => ({ termo: [t] }))];
}

export default async function BuscaDoForum({ params }: { params: Promise<{ termo?: string[] }> }) {
  const { termo } = await params;
  return <Busca inicial={termo?.[0] ? decodeURIComponent(termo[0]) : ""} />;
}
