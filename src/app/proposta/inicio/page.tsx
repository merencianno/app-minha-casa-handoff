import type { Metadata } from "next";
import { Inicio } from "./_ui/Inicio";

export const metadata: Metadata = { title: { absolute: "Início · Proposta · A Minha Casa" } };

/* Início, Todos (T-011). As categorias moram em ./[categoria]; a troca entre elas é na própria tela. */
export default function InicioTodos() {
  return <Inicio inicial="todos" />;
}
