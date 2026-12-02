import { AREAS } from "../../_dados/forum";
import { Area } from "../../_ui/AreaDiscussao";

/* Site estático (T-020): uma página por área. */
export const dynamicParams = false;
export function generateStaticParams() {
  return AREAS.map((a) => ({ slug: a.slug }));
}

export default async function AreaDoForum({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <Area slug={slug} />;
}
