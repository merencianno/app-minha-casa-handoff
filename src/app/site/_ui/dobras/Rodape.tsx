import Link from "next/link";
import { LINK_APP, rodape as c } from "../copy";
import { MarcaCasa } from "../Aparelho";

/* 14 · O pé da casa (ideia 1). Silêncio depois da oferta: a citação de Munger (fecha o trecho do Charlie), a marca, o
   ENTRAR e a linha dos legais, que agora abrem (/site/termos-de-uso e /site/politicas, texto literal do site no ar).
   Nada se mexe. */
export function Rodape() {
  return (
    <footer className="sa-dobra sa-noite sa-rodape">
      <blockquote className="sa-rodape__citacao">{c.citacao}</blockquote>
      <div className="sa-rodape__casa">
        <MarcaCasa altura="clamp(40px, 4vw, 52px)" />
        <a className="sa-botao sa-botao--contorno" href={LINK_APP}>
          {c.entrar}
        </a>
      </div>
      <div className="sa-rodape__linha">
        <p>{c.direitos}</p>
        <p>
          <Link href="/site/termos-de-uso">{c.termos}</Link> | <Link href="/site/politicas">{c.politicas}</Link>
        </p>
      </div>
    </footer>
  );
}
