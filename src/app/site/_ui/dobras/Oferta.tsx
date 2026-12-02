import { Check } from "lucide-react";
import { oferta as c } from "../copy";
import { Logo } from "../Aparelho";
import { BotaoCompra, Revela } from "../vivo";

/* 13 · O cartão (ideia 1; §382). Só o checkout, centralizado: a marca, o preço do site atual (copy.md § 13), "O que
   você levará:" com check, as bandeiras em cinza e, embaixo de tudo, o botão dourado (com a luz
   que passa). A foto saiu; a chave já tinha saído. */
export function Oferta() {
  return (
    <section className="sa-dobra sa-noite sa-oferta" aria-labelledby="sa-oferta-titulo">
      <header className="sa-cabeca sa-cabeca--centro">
        <h2 id="sa-oferta-titulo" className="sa-titulo">
          {c.titulo}
        </h2>
        <p className="sa-oferta__apoio">
          {c.apoio} <em>{c.apoioEnfase}</em>
        </p>
      </header>

      <Revela className="sa-cartao">
        <Logo id="casa-medalhao-horizontal-marrom-no-claro" altura="clamp(40px, 4vw, 52px)" alt="A Minha Casa" className="sa-cartao__marca" />
        <div className="sa-preco">
          <p className="sa-preco__de">{c.precoDe}</p>
          <p className="sa-preco__por">{c.precoPor}</p>
          <p className="sa-preco__valor">{c.precoValor}</p>
          <p className="sa-preco__vista">{c.precoVista}</p>
        </div>
        <div className="sa-cartao__lista">
          <p>{c.listaTitulo}</p>
          <ul>
            {c.lista.map((l) => (
              <li key={l}>
                <Check size={18} strokeWidth={2.2} aria-hidden="true" />
                <span>{l}</span>
              </li>
            ))}
          </ul>
        </div>
        <BotaoCompra className="sa-cartao__botao sa-botao--ouro">{c.botao}</BotaoCompra>
        <Logo id="bandeiras" altura="30px" className="sa-cartao__bandeiras" alt="Formas de pagamento" />
      </Revela>
    </section>
  );
}
