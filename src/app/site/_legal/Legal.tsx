import fs from "node:fs";
import path from "node:path";
import Link from "next/link";
import { MarcaCasa } from "../_ui/Aparelho";

/* Páginas legais do /site (T-043): o texto literal de appaminhacasa.com.br/termos-de-uso/ e /politicas/, lido em
   2026-10-26. Lido do .txt no build; linha curta sem pontuação final vira título. */
export function Legal({ arquivo }: { arquivo: "termos-de-uso" | "politicas" }) {
  const texto = fs.readFileSync(path.join(process.cwd(), "src/app/site/_legal", `${arquivo}.txt`), "utf8");
  const [titulo, ...linhas] = texto
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  return (
    <main className="sa">
      <article className="sa-dobra sa-papel sa-legal">
        <header className="sa-legal__topo">
          <Link href="/site" aria-label="Voltar ao site d'A Minha Casa">
            <MarcaCasa altura="34px" papel />
          </Link>
        </header>
        <h1 className="sa-titulo">{titulo}</h1>
        {linhas.map((l, i) =>
          l.length < 64 && !/[.:;,]$/.test(l) && !/^\d/.test(l) ? <h2 key={i}>{l}</h2> : <p key={i}>{l}</p>,
        )}
      </article>
    </main>
  );
}
