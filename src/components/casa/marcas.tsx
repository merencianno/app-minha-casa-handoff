import { cn } from "@/lib/utils";

/* As marcas das frentes, desenhadas no Figma (§J44 e §J49; os originais estão em marca/figma/). Cada uma tem o
   ícone e o nome desenhado (logotipo), em SVG. Entram por máscara (.marca-mascara): a forma recorta e a cor vem do
   currentColor, então a mesma marca serve no escuro e no claro, na cor que o lugar pedir.
   Junção na dev (§136, T-024): a logo da Minha Casa dela não entra (a da casa segue a LogoCasa, arco-branco.webp), e o
   ícone do Charlie foi a poltrona simplificada do Figma. No §196, a direção escolheu a gravura do leitor;
   o nome passa a ser texto real em Newsreader, como nas provas da direção. */

export type IdMarca = "charlie" | "forum";

export const MARCAS: Record<IdMarca, { icone: string; iconeProporcao: [number, number]; nome: string; nomeProporcao: [number, number]; texto: string }> = {
  charlie: { icone: "/id/medalhao/charlie-preto.png", iconeProporcao: [243, 233], nome: "/id/medalhao/charlie-nome-preto.svg", nomeProporcao: [709, 165], texto: "Charlie" },
  forum: { icone: "/id/marcas/forum-icon.svg", iconeProporcao: [369, 379], nome: "/id/marcas/forum-nome.svg", nomeProporcao: [1539, 364], texto: "Fórum" },
};

function mascara(src: string) {
  return { WebkitMaskImage: `url(${src})`, maskImage: `url(${src})` };
}

/** O ícone da frente, com `altura` em px; a largura sai da proporção do desenho. */
export function IconeMarca({ marca, altura, className, anim }: { marca: IdMarca; altura: number; className?: string; anim?: string }) {
  const m = MARCAS[marca];
  const [w, h] = m.iconeProporcao;
  if (marca === "charlie") {
    return <img aria-hidden data-anim={anim} className={cn("marca-gravura-charlie shrink-0", anim && "icone-vivo", className)} src={m.icone} width={Math.round((altura * w) / h)} height={altura} alt="" />;
  }
  return (
    <span
      aria-hidden
      data-anim={anim}
      className={cn("marca-mascara shrink-0", anim && "icone-vivo", className)}
      style={{ width: Math.round((altura * w) / h), height: altura, ...mascara(m.icone) }}
    />
  );
}

/** O nome desenhado da frente (logotipo), com `altura` em px. */
export function NomeMarca({ marca, altura, className }: { marca: IdMarca; altura: number; className?: string }) {
  if (marca === "charlie") {
    return <img aria-hidden alt="" className={cn("marca-nome-charlie-vetor shrink-0", className)} src={MARCAS.charlie.nome} style={{ height: altura, width: "auto" }} />;
  }
  const m = MARCAS[marca];
  const [w, h] = m.nomeProporcao;
  return (
    <span
      aria-hidden
      className={cn("marca-mascara marca-nome shrink-0", className)}
      style={{ width: Math.round((altura * w) / h), height: altura, ...mascara(m.nome) }}
    />
  );
}
