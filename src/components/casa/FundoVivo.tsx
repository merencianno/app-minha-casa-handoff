import { cn } from "@/lib/utils";

/* Fundo vivo (log §28, T-005): ruído fino no branco + duas ou três manchas desfocadas de vermelho e
   amarelo, em opacidade muito baixa, derivando devagar (26–38 s) atrás do vidro da navegação e dos
   painéis flutuantes. Cores pelos tokens da paleta (--mancha-vermelha, --mancha-amarela); intensidade
   pelo `data-fundo` ("nenhum" | "sutil" | "visivel") de um ancestral. Para em prefers-reduced-motion
   e some em prefers-reduced-transparency (ui-casa.css). Sem JS: só marcação.
   - padrão: fixo atrás da página inteira (monte uma vez, dentro do `.ui-casa`);
   - `local`: preso a uma caixa com `position: relative` (amostras), por baixo do conteúdo dela. */
export function FundoVivo({ local = false, className }: { local?: boolean; className?: string }) {
  return (
    <div aria-hidden data-local={local ? "" : undefined} className={cn("fundo-vivo", className)}>
      <span className="fundo-vivo-mancha" data-m="1" />
      <span className="fundo-vivo-mancha" data-m="2" />
      <span className="fundo-vivo-mancha" data-m="3" />
      <span className="fundo-vivo-ruido" />
    </div>
  );
}
