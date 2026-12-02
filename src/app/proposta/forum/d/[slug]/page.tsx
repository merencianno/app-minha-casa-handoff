import { DISCUSSOES } from "../../_dados/forum";
import { Discussao } from "../../_ui/AreaDiscussao";

/* Site estático (T-020): uma página por discussão. */
export const dynamicParams = false;
export function generateStaticParams() {
  return DISCUSSOES.map((d) => ({ slug: d.id }));
}

export default async function DiscussaoDoForum({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <Discussao id={slug} />;
}
