import { Logo, Mac } from "../Aparelho";
import { Troca, type Quadro } from "../Troca";
import { Revela } from "../vivo";
import { enfatiza, realca } from "../realce";

/* Molde das duas seções da landing do Charlie que voltaram no §368 (07 Conectar, 09 Revisar): o rótulo com o símbolo
   verde do Charlie, o título, o texto e, no MacBook, as telas reais do app trocando no ritmo de quem usa; embaixo, os
   recursos literais da copy, entrando um a um. */
export function DobraRecursos({
  id,
  rotulo,
  titulo,
  texto,
  recursos,
  quadros,
  lado = "direita",
  enfase,
  realces = [],
}: {
  id: string;
  rotulo: string;
  titulo: string;
  texto: string;
  recursos: { titulo: string; texto: string }[];
  quadros: Quadro[];
  lado?: "direita" | "esquerda";
  /** o trecho do título em itálico verde */
  enfase: string;
  /** os trechos do texto em verde semibold */
  realces?: string[];
}) {
  return (
    <section className={`sa-dobra sa-papel sa-rec sa-rec--${lado} sa-${id}`} aria-labelledby={`sa-${id}-titulo`}>
      <div className="sa-rec__grade">
        <header className="sa-cabeca sa-rec__cabeca">
          <p className="sa-rotulo">
            <Logo id="charlie-simbolo-preto" altura="24px" />
            {rotulo}
          </p>
          <h2 id={`sa-${id}-titulo`} className="sa-titulo">
            {enfatiza(titulo, enfase)}
          </h2>
          <p className="sa-corpo">{realca(texto, ...realces)}</p>
        </header>
        <div className="sa-rec__mac">
          <Mac>
            <Troca quadros={quadros} w={1440} h={900} ms={3400} />
          </Mac>
        </div>
      </div>
      <ul className="sa-rec__lista" data-n={recursos.length}>
        {recursos.map((r, i) => (
          <Revela as="li" key={r.titulo} atraso={i * 80} className="sa-recurso">
            <h3>{r.titulo}</h3>
            <p>{r.texto}</p>
          </Revela>
        ))}
      </ul>
    </section>
  );
}
