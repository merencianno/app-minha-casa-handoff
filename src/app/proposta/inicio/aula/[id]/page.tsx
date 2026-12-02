import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { achar, idsDeAula, proxima } from "../../_dados/catalogo";
import { Aula } from "../../_ui/Aula";
import { SerieStories } from "../../_ui/stories/SerieStories";

/* A aula (T-011): /proposta/inicio/aula/<id>. Aceita o id de uma aula, episódio ou replay, ou de uma
   coleção (abre a próxima aula dela). Ponte das outras frentes: PONTES.aula(id).
   As Sequências Proibidas são stories, não aulas (pedido 129): o id da série abre a página dela em bolinhas, e o id de
   uma sequência abre a mesma página com o visor já nessa sequência. */

export const dynamicParams = false;
export function generateStaticParams() {
  return idsDeAula().map((id) => ({ id }));
}

function resolver(id: string) {
  const achado = achar(id);
  if (!achado) return null;
  const { item, raiz } = achado;
  if (item.filhos?.length) return { item: proxima(item), raiz: item };
  return { item, raiz };
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const r = resolver(decodeURIComponent(id));
  const nome = r?.raiz.tipo === "sequencia" ? r.raiz.nome : r?.item.nome;
  return { title: { absolute: `${nome ?? "Aula"} · Proposta · A Minha Casa` } };
}

export default async function PaginaAula({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const pedido = decodeURIComponent(id);
  const r = resolver(pedido);
  if (!r) notFound();
  if (r.raiz.tipo === "sequencia") return <SerieStories serie={r.raiz} abrirId={pedido === r.raiz.id ? null : r.item.id} />;
  return <Aula item={r.item} raiz={r.raiz} />;
}
