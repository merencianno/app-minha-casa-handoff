import type { Metadata } from "next";
import { Legal } from "../_legal/Legal";

export const metadata: Metadata = { title: { absolute: "Termos de Uso · A Minha Casa" }, robots: { index: false } };

export default function Page() {
  return <Legal arquivo="termos-de-uso" />;
}
