import { cn } from "@/lib/utils";

/* O miolo do Fórum na grade do original (T-025, pedido 155, tarefas 8 e 9; agora.css §1.2): a praça de 600 px (cartões
   de 576 abaixo de 1560, pelo recuo de 12 de cada lado; de 600 a partir dele) e a faixa 3, leve, só de 1360 em diante.
   A navegação (a estante do original) é o nosso menu da esquerda (SubnavForum). As medidas e as posições moram no
   ui-casa.css ("Grade do Fórum"), em px de tela: esta grade desfaz o zoom do Fórum. Sem a faixa 3, o que ia nela desce
   para o feed (use SO_SEM_DIREITA). A faixa 3 rola sozinha, presa abaixo do topo. */

/** Mostra só quando a faixa 3 (a coluna da direita) não está na tela: abaixo de 1360. */
export const SO_SEM_DIREITA = "min-[85rem]:hidden";

export function TresColunas({
  direita,
  children,
  className,
}: {
  direita?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  const lateral =
    "sticky top-[calc(var(--topo-h)+var(--e-4))] max-h-[calc((var(--dvh-escala)*100)-var(--topo-h)-var(--e-8))] self-start overflow-y-auto [scrollbar-width:none]";
  return (
    <div className={cn("forum-grade grid justify-center md:grid-cols-[minmax(0,600px)]", className)}>
      {/* A praça: recuo de 12 em volta dos cartões abaixo de 1560 (o padding `24px 12px` do original; o alto já vem da
          casca) e 112 de folga no pé. */}
      <div className="forum-praca flex min-w-0 flex-col pb-14 md:px-3 md:pb-28 min-[97.5rem]:px-0">{children}</div>
      <aside className={cn(lateral, "hidden flex-col gap-8 pb-12 min-[85rem]:flex")}>{direita}</aside>
    </div>
  );
}
