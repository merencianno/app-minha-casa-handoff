import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CATEGORIAS, ehCategoria } from "../_dados/catalogo";
import { Inicio } from "../_ui/Inicio";

/* Início de uma categoria (familia, investimentos, essenciais): a mesma tela com o foco dela. */

export const dynamicParams = false;
export function generateStaticParams() {
  return CATEGORIAS.filter((c) => c.id !== "todos").map((c) => ({ categoria: c.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ categoria: string }> }): Promise<Metadata> {
  const { categoria } = await params;
  const nome = CATEGORIAS.find((c) => c.id === categoria)?.nome ?? "Início";
  return { title: { absolute: `${nome} · Início · Proposta · A Minha Casa` } };
}

export default async function InicioCategoria({ params }: { params: Promise<{ categoria: string }> }) {
  const { categoria } = await params;
  if (!ehCategoria(categoria) || categoria === "todos") notFound();
  return <Inicio inicial={categoria} />;
}
