import { depoimentos } from "../copy";
import { Revela } from "../vivo";

/* 11 · Os comentários de verdade (ideia 1). Os três depoimentos do site, cada um no formato nativo dele (um comentário:
   avatar real de quem falou, arroba, o título e o texto), desalinhados de leve como respostas numa conversa. Sem título
   (o site atual não tem), sem logotipo de rede, sem número de alunos. Entram um a um, uma vez. */
export function Depoimentos() {
  return (
    <section className="sa-dobra sa-noite sa-depoimentos" aria-label="Depoimentos">
      <ul className="sa-depoimentos__lista">
        {depoimentos.map((d, i) => (
          <Revela key={d.arroba} as="li" className="sa-comentario" atraso={i * 160}>
            <img src={d.avatar} alt="" width={67} height={67} loading="lazy" decoding="async" />
            <div>
              <p className="sa-comentario__arroba">{d.arroba}</p>
              <p className="sa-comentario__titulo">{d.titulo}</p>
              <p className="sa-comentario__texto">{d.texto}</p>
            </div>
          </Revela>
        ))}
      </ul>
    </section>
  );
}
