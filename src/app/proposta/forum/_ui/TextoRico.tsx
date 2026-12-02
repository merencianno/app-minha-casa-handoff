import { Fragment } from "react";
import { lerBlocos, type Trecho } from "./marcacao";

/* O texto do post desenhado como no original (TextoRico.jsx; agora-r3.css:339-351): só strong, em, u, s, ul, ol e p,
   nunca HTML vindo do texto. Parágrafos com 10 px entre eles, itens de lista com 4. */

function Trechos({ trechos }: { trechos: Trecho[] }) {
  return (
    <>
      {trechos.map((t, i) => {
        if (t.tipo === "texto") return <Fragment key={i}>{t.texto}</Fragment>;
        const filhos = <Trechos trechos={t.filhos} />;
        if (t.tipo === "forte") return <strong key={i} className="font-bold">{filhos}</strong>;
        if (t.tipo === "enfase") return <em key={i}>{filhos}</em>;
        if (t.tipo === "sublinhado") return <u key={i} className="underline-offset-2">{filhos}</u>;
        return <s key={i}>{filhos}</s>;
      })}
    </>
  );
}

export function TextoRico({ texto }: { texto: string }) {
  return (
    <>
      {lerBlocos(texto).map((b, i) => {
        if (b.tipo === "p")
          return (
            <p key={i} className="m-0 mb-2.5 last:mb-0">
              <Trechos trechos={b.trechos} />
            </p>
          );
        const itens = b.itens.map((t, j) => (
          <li key={j} className="mb-1">
            <Trechos trechos={t} />
          </li>
        ));
        return b.tipo === "ul" ? (
          <ul key={i} className="m-0 mb-2.5 list-disc pl-6 last:mb-0">
            {itens}
          </ul>
        ) : (
          <ol key={i} start={b.inicio} className="m-0 mb-2.5 list-decimal pl-6 last:mb-0">
            {itens}
          </ol>
        );
      })}
    </>
  );
}
