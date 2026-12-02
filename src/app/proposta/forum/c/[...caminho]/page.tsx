import { POSTS, RESPOSTAS } from "../../_dados/forum";
import { Conversa } from "../../_ui/Conversa";

/* #agora/c/<post> e /c/<post>/<resposta> (a 2ª forma abre já na resposta).
   Site estático (T-020): uma página por post e uma por resposta. */
export const dynamicParams = false;
export function generateStaticParams() {
  return [
    ...POSTS.map((p) => ({ caminho: [p.id] })),
    ...RESPOSTAS.map((r) => ({ caminho: [r.postId, r.id] })),
  ];
}

export default async function ConversaDoPost({ params }: { params: Promise<{ caminho: string[] }> }) {
  const { caminho } = await params;
  return <Conversa postId={caminho[0]} respostaId={caminho[1]} />;
}
