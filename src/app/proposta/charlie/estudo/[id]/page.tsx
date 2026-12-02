import { notFound } from "next/navigation";
import { AREAS, AUTORES, EU_ID, PERFIS, POSTS } from "../../../forum/_dados/forum";
import { PONTES } from "../../../_casca/rotas";
import { CADERNO } from "../../../perfil/_dados/caderno";
import { CADERNOS, ID_NO_FORUM, idNoCharlie, idNoForum, minutosDeLeitura, porId } from "../../_dados/biblioteca";
import { EstudoPublicado, type DadosDoEstudo } from "../../_ui/EstudoPublicado";

/* Charlie · Estudo publicado (T-011): a ponte do Fórum (PONTES.estudo). Só leitura.
   Aceita o id do Charlie (c01…), o do Perfil/Fórum (doc-…) e o da publicação num post (pub-…). */
/* Site estático (T-020): uma página por id que abre um estudo (Charlie, Perfil, Fórum e caderno do Perfil). */
export const dynamicParams = false;
export function generateStaticParams() {
  const ids = new Set([
    ...CADERNOS.map((c) => c.id),
    ...Object.values(ID_NO_FORUM),
    ...PERFIS.flatMap((p) => p.estudos.map((e) => e.id)),
    ...POSTS.flatMap((p) => (p.publicacao ? [p.publicacao.id] : [])),
    ...CADERNO.flatMap((c) => c.textos.map((t) => t.id)),
  ]);
  return [...ids].filter((id) => resolver(id)).map((id) => ({ id }));
}

export default async function EstudoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const dados = resolver(decodeURIComponent(id));
  if (!dados) notFound();
  return <EstudoPublicado {...dados} />;
}

/* O mesmo endereço do Fórum (rotaPost em forum/_ui/Colunas, que é módulo de cliente). */
const rotaPost = (id: string) => `/proposta/forum/c/${id}`;

function resolver(id: string): DadosDoEstudo | null {
  const autorDe = (autorId: string) => AUTORES.find((a) => a.id === autorId) ?? null;
  const areaDe = (slug?: string) => {
    const a = AREAS.find((x) => x.slug === slug);
    return a ? { nome: a.nome, cor: a.cor.tinta } : null;
  };
  const docId = idNoForum(id);
  const noPerfil = PERFIS.flatMap((p) => p.estudos.map((e) => ({ ...e, autorId: p.autorId }))).find((e) => e.id === docId);
  const post = POSTS.find((p) => p.publicacao?.id === docId || p.publicacao?.id === id);
  const discutir = (meu: boolean) =>
    post
      ? { href: rotaPost(post.id), rotulo: "Discutir no Fórum" }
      : meu
        ? { href: PONTES.publicarEstudo(docId), rotulo: "Discutir no Fórum" }
        : { href: "/proposta/forum", rotulo: "Discutir no Fórum" };

  /* 1. Estudo da Marina que existe no caderno do Charlie: o texto inteiro. */
  const c = porId(idNoCharlie(id));
  if (c && c.tipo === "texto") {
    const eu = autorDe(EU_ID)!;
    return {
      titulo: c.titulo,
      chamada: c.descricao,
      autor: { nome: eu.nome, arroba: eu.arroba },
      area: areaDe(noPerfil?.areaSlug),
      escopo: noPerfil?.escopo ?? "completo",
      tempoMin: minutosDeLeitura(c.conteudo),
      capa: c.capa,
      html: c.conteudo,
      trecho: null,
      notas: c.margem,
      idNoCaderno: c.id,
      discutir: discutir(true),
    };
  }
  /* 2. Estudo de outra pessoa na estante do Perfil. */
  if (noPerfil) {
    const a = autorDe(noPerfil.autorId);
    return {
      titulo: noPerfil.titulo,
      chamada: noPerfil.chamada,
      autor: { nome: a?.nome ?? "—", arroba: a?.arroba ?? "" },
      area: areaDe(noPerfil.areaSlug),
      escopo: noPerfil.escopo,
      tempoMin: noPerfil.tempoLeituraMin,
      capa: null,
      html: null,
      trecho: null,
      notas: [],
      idNoCaderno: null,
      discutir: discutir(noPerfil.autorId === EU_ID),
    };
  }
  /* 3. Publicação dentro de um post. */
  if (post?.publicacao) {
    const a = autorDe(post.autorId);
    const pub = post.publicacao;
    return {
      titulo: pub.titulo,
      chamada: null,
      autor: { nome: a?.nome ?? "—", arroba: a?.arroba ?? "" },
      area: null,
      escopo: pub.escopo,
      tempoMin: pub.tempoLeituraMin,
      capa: null,
      html: null,
      trecho: pub.trecho,
      notas: [],
      idNoCaderno: null,
      discutir: { href: rotaPost(post.id), rotulo: "Discutir no Fórum" },
    };
  }
  return null;
}
