import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Play } from "lucide-react";
import { achar, capa, categoriaDe, curta, duracaoTotal, metaColecao, proxima, raizes, semNumero, titulo } from "../../_dados/catalogo";
import "./curso.css";

export const dynamicParams = false;
export function generateStaticParams() {
  return raizes().filter((c) => c.filhos?.length && c.tipo !== "sequencia").map((c) => ({ id: c.id }));
}
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return { title: { absolute: `${achar(id)?.item.nome ?? "Curso"} · A Minha Casa` } };
}

export default async function PaginaCurso({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const curso = achar(id)?.item;
  if (!curso?.filhos?.length || curso.tipo === "sequencia") notFound();
  const categoria = categoriaDe(curso);
  const destino = categoria && categoria !== "todos" ? `/proposta/inicio/${categoria}` : "/proposta/inicio";
  const primeiro = proxima(curso);
  return (
    <div className="conteudo-casa curso-pagina pb-24 pt-28 sm:pt-32">
      <Link href={destino} className="curso-voltar"><ChevronLeft size={17} aria-hidden /> Voltar para A Minha Casa</Link>
      <header className="curso-cabecalho">
        <img src={capa(curso)} alt="" className="curso-capa" />
        <div className="curso-apresentacao">
          <p className="text-sm text-muted-foreground">{metaColecao(curso)}</p>
          <h1>{titulo(curso)}</h1>
          {curso.descricao && <p className="curso-descricao">{curso.descricao}</p>}
          <Link href={`/proposta/inicio/aula/${primeiro.id}`} className="curso-comecar"><Play size={16} fill="currentColor" aria-hidden /> {primeiro.progresso?.posicaoS ? "Continuar" : "Começar"}</Link>
        </div>
      </header>
      <section aria-labelledby="curso-aulas-t" className="curso-aulas">
        <div className="curso-aulas-cab"><h2 id="curso-aulas-t">Aulas</h2><span>{curta(duracaoTotal(curso))}</span></div>
        <ol>
          {curso.filhos.map((aula, indice) => (
            <li key={aula.id}>
              <Link href={`/proposta/inicio/aula/${aula.id}`} className="curso-aula">
                <span className="curso-numero">{String(indice + 1).padStart(2, "0")}</span>
                <img src={capa(aula)} alt="" loading="lazy" />
                <span className="curso-aula-texto"><strong>{semNumero(aula.nome) || aula.nome}</strong><small>{aula.duracaoS ? curta(aula.duracaoS) : "Aula"}</small></span>
                <Play size={17} aria-hidden className="curso-aula-play" />
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
