import type { Metadata } from "next";
import { Legal } from "../_legal/Legal";

export const metadata: Metadata = { title: { absolute: "Políticas de Privacidade · A Minha Casa" }, robots: { index: false } };

export default function Page() {
  return <Legal arquivo="politicas" />;
}
