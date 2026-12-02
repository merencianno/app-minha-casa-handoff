import { useMemo } from "react";
import { cn } from "@/lib/utils";
import { caminho, espessura, estimar, layoutMapa, limites, normalizar } from "./arvore";
import { rgbDo, type No } from "./modelo";

/* A miniatura do cartão em "Meus mapas" (§146): o próprio mapa, desenhado pequeno com o mesmo layout do editor
   (medidas estimadas). O texto vira traço (não lê nesse tamanho): a raiz em caixa, o nível 1 em pílula da cor do ramo,
   do nível 2 em diante o sublinhado do ramo. No MindMeister, a miniatura é uma ilustração genérica; aqui é o mapa. */
export function MiniaturaMapa({ nos, className }: { nos: No[] | null; className?: string }) {
  const desenho = useMemo(() => {
    if (!nos?.length) return null;
    const n = normalizar(nos);
    const cx = layoutMapa(n, estimar);
    const { x0, y0, x1, y1 } = limites(cx);
    const M = 28;
    return { n, cx, vb: `${x0 - M} ${y0 - M} ${x1 - x0 + 2 * M} ${y1 - y0 + 2 * M}` };
  }, [nos]);
  if (!desenho) return <span className={cn("block size-full", className)} aria-hidden />;
  const { n, cx, vb } = desenho;
  return (
    <svg viewBox={vb} preserveAspectRatio="xMidYMid meet" className={cn("block size-full", className)} aria-hidden>
      {n.map((t) => {
        const c = cx[t.id];
        const p = t.parentId ? cx[t.parentId] : null;
        if (!c || !p) return null;
        return <path key={`l-${t.id}`} d={caminho(p, c)} fill="none" stroke={`rgb(${rgbDo(c.cor)})`} strokeWidth={espessura(c.nivel) * 1.6} strokeLinecap="round" />;
      })}
      {n.map((t) => {
        const c = cx[t.id];
        if (!c) return null;
        const rgb = rgbDo(c.cor);
        if (c.nivel === 0)
          return (
            <g key={t.id}>
              <rect x={c.x} y={c.y} width={c.w} height={c.h} rx={18} fill="var(--doc-fundo, #fff)" stroke="var(--cor-charlie, #3f7d4e)" strokeWidth={3.5} />
              <rect x={c.x + c.w * 0.18} y={c.y + c.h / 2 - 6} width={c.w * 0.64} height={12} rx={6} fill="var(--doc-tinta, #1c2024)" opacity={0.75} />
            </g>
          );
        if (c.nivel === 1)
          return (
            <g key={t.id}>
              <rect x={c.x} y={c.y} width={c.w} height={c.h} rx={Math.min(16, c.h / 2)} fill={`rgba(${rgb}, 0.22)`} />
              <rect x={c.x + 14} y={c.y + c.h / 2 - 4.5} width={Math.max(10, c.w - 28)} height={9} rx={4.5} fill={`rgb(${rgb})`} opacity={0.75} />
            </g>
          );
        return <rect key={t.id} x={c.x + 4} y={c.y + c.h - 14} width={Math.max(8, c.w - 8)} height={7} rx={3.5} fill="var(--doc-tinta, #1c2024)" opacity={0.28} />;
      })}
    </svg>
  );
}
