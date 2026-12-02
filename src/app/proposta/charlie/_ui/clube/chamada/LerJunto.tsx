"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Presentation } from "lucide-react";
import { cn } from "@/lib/utils";
import { acharClube, EU, PDF_DO_ZIP, PDF_ENSAIOS, type Clube, type Material, type Sala } from "../../../_dados/clube";
import { btn } from "../../ui";
import { useClube } from "../Clube";
import type { Presenca } from "../LeitorGrupo";

/* Ler junto na chamada (da página: "Reúna as pessoas, apresente o conteúdo, entre ao-vivo"). O material do clube fica
   ao lado da grade, com a página de cada um (a mesma leitura do clube, com os destaques e as cores). "Apresentar":
   quem apresenta conduz a página dos outros; quem segue pode "Ler no meu ritmo" e "Voltar a seguir". SIMULADO: os
   outros andam sozinhos no texto e, quando alguém do exemplo apresenta, vira a página de tempos em tempos. */

/** Só o texto que o Charlie lê página a página (o PDF de teste do zip) dá para ler junto. */
export const daParaLerJunto = (m: Material) => m.tipo === "pdf" && m.url === PDF_DO_ZIP;

/** O material da chamada: o que veio na URL ou o da chamada, se der para ler junto; se não, o primeiro da sala. */
export function materialDaChamada(c: Clube, sala: Sala, materialId: string | null) {
  const l = sala.materiais.filter(daParaLerJunto);
  return l.find((m) => m.id === (materialId ?? c.chamada?.materialId)) ?? l[0] ?? null;
}

type Pos = { pagina: number; paragrafo: number };
const ULTIMA = PDF_ENSAIOS.paginas.length - 1;
const limitar = (n: number) => Math.min(ULTIMA, Math.max(0, n));

export function useLerJunto({
  clube: c,
  material: m,
  pessoas,
  calmo,
  aoApresentarPagina,
}: {
  clube: Clube;
  material: Material | null;
  pessoas: string[];
  calmo: boolean;
  /** quem apresenta virou a página (para as marcações da gravação) */
  aoApresentarPagina?: (quem: string, pagina: number) => void;
}) {
  const { painel, mudar } = useClube();
  const chamada = c.chamada;
  const [apresentando, setApresentandoLocal] = useState<string | null>(() =>
    chamada?.apresentando && chamada.pessoas.includes(chamada.apresentando) ? chamada.apresentando : null,
  );
  const [paginaApresentada, setPaginaApresentada] = useState(() => limitar(chamada?.pagina ?? 0));
  const [seguindo, setSeguindo] = useState(true);
  const [minhaPagina, setMinhaPagina] = useState(() => limitar((m?.progresso?.[EU] ?? 1) - 1));
  const [posicoes, setPosicoes] = useState<Record<string, Pos>>({});
  const aviso = useRef(aoApresentarPagina);
  aviso.current = aoApresentarPagina;
  const primeiro = useCallback((id: string) => (id === EU ? "Você" : (painel.pessoas[id]?.nome.split(" ")[0] ?? "Alguém")), [painel.pessoas]);

  /* Quem apresenta e em que página fica no clube (a pré-sala mostra "… está apresentando"). */
  const guardar = useCallback(
    (quem: string | null, pagina: number) =>
      mudar((p) => {
        const cl = acharClube(p, c.id);
        if (cl?.chamada) {
          cl.chamada.apresentando = quem === EU ? null : quem; // você não fica apresentando depois de sair
          cl.chamada.pagina = pagina;
        }
      }),
    [c.id, mudar],
  );
  const setApresentando = (quem: string | null) => {
    setApresentandoLocal(quem);
    setSeguindo(true);
    if (quem === EU) {
      setPaginaApresentada(minhaPagina);
      aviso.current?.(EU, minhaPagina);
    }
    guardar(quem, quem === EU ? minhaPagina : paginaApresentada);
  };

  /* Onde cada um está: quem chega começa onde parou; depois, segue quem apresenta ou anda no seu ritmo. */
  useEffect(() => {
    if (!m) return;
    setPosicoes((x) => {
      const n = { ...x };
      for (const id of pessoas) if (!n[id]) n[id] = { pagina: apresentando ? paginaApresentada : limitar((m.progresso?.[id] ?? 1) - 1), paragrafo: 0 };
      return n;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pessoas, m]);
  useEffect(() => {
    if (!m) return;
    const t = setInterval(
      () =>
        setPosicoes((x) => {
          const n: Record<string, Pos> = {};
          for (const [id, pos] of Object.entries(x)) {
            if (apresentando && apresentando !== id) {
              n[id] = pos.pagina === paginaApresentada ? pos : { pagina: paginaApresentada, paragrafo: 0 };
              continue;
            }
            if (apresentando === id) {
              n[id] = { pagina: paginaApresentada, paragrafo: pos.pagina === paginaApresentada ? pos.paragrafo : 0 };
              continue;
            }
            if (Math.random() < 0.5) {
              n[id] = pos;
              continue;
            }
            const total = PDF_ENSAIOS.paginas[pos.pagina].paragrafos.length;
            n[id] = pos.paragrafo + 1 < total ? { ...pos, paragrafo: pos.paragrafo + 1 } : pos.pagina < ULTIMA && Math.random() < 0.5 ? { pagina: pos.pagina + 1, paragrafo: 0 } : pos;
          }
          return n;
        }),
      calmo ? 6000 : 2400,
    );
    return () => clearInterval(t);
  }, [m, apresentando, paginaApresentada, calmo]);

  /* Quem do exemplo apresenta vira a página de tempos em tempos. */
  useEffect(() => {
    if (!m || !apresentando || apresentando === EU) return;
    const t = setInterval(
      () =>
        setPaginaApresentada((p) => {
          if (p >= ULTIMA) return p;
          aviso.current?.(apresentando, p + 1);
          guardar(apresentando, p + 1);
          return p + 1;
        }),
      calmo ? 40000 : 24000,
    );
    return () => clearInterval(t);
  }, [m, apresentando, calmo, guardar]);

  /** A sua página virou (pelo leitor). */
  const aoVirar = (n: number) => {
    setMinhaPagina(n);
    if (apresentando === EU) {
      setPaginaApresentada(n);
      aviso.current?.(EU, n);
      guardar(EU, n);
    } else if (apresentando && seguindo) {
      setSeguindo(false);
      toast(`Você está lendo no seu ritmo`, { description: `${primeiro(apresentando)} segue apresentando.` }); // proposta de texto
    }
  };

  const conduzir = apresentando && apresentando !== EU && seguindo ? paginaApresentada : null;
  /* Seguindo alguém, a sua página é a dela. */
  useEffect(() => {
    if (conduzir !== null) setMinhaPagina(conduzir);
  }, [conduzir]);

  /* Quem apresenta está sempre na página apresentada (os outros chegam a ela no passo seguinte). */
  const pos: Record<string, Pos> = {};
  for (const id of pessoas) {
    const x = posicoes[id];
    if (x) pos[id] = id === apresentando && x.pagina !== paginaApresentada ? { pagina: paginaApresentada, paragrafo: 0 } : x;
  }
  const presentes: Presenca[] = pessoas.filter((id) => pos[id]).map((id) => ({ pessoa: id, ...pos[id] }));
  return { apresentando, setApresentando, paginaApresentada, seguindo, setSeguindo, minhaPagina, posicoes: pos, presentes, aoVirar, conduzir, primeiro };
}

export type LerJunto = ReturnType<typeof useLerJunto>;

/** A faixa de cima da leitura: quem apresenta e o que você pode fazer. */
export function FaixaApresentacao({ l, podeApresentar }: { l: LerJunto; podeApresentar: boolean }) {
  const quem = l.apresentando;
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-linha-sutil px-4 py-2.5 text-[13px] sm:px-6",
        quem ? "bg-[color-mix(in_srgb,var(--destaque)_9%,var(--card))]" : "bg-card",
      )}
      data-faixa-apresentacao={quem ? (quem === EU ? "voce" : "outro") : "ninguem"}
    >
      <Presentation size={15} className={cn("shrink-0", quem ? "text-destaque" : "text-muted-foreground")} aria-hidden />
      <span className="min-w-0 flex-1 text-pretty text-ink-body" aria-live="polite">
        {!quem
          ? "Cada um lê no seu ritmo. Os quadros mostram a página de cada um." /* proposta de texto */
          : quem === EU
            ? "Você está apresentando. Todos seguem a sua página." /* proposta de texto */
            : l.seguindo
              ? `${l.primeiro(quem)} está apresentando. Você acompanha a página da apresentação.` /* proposta de texto */
              : `${l.primeiro(quem)} está apresentando na p. ${l.paginaApresentada + 1}. Você lê no seu ritmo.` /* proposta de texto */}
      </span>
      {quem === EU && (
        <button type="button" onClick={() => l.setApresentando(null)} className={cn(btn.secundario, "h-9 px-3 text-[13px]")}>
          Parar de apresentar {/* proposta de texto */}
        </button>
      )}
      {quem && quem !== EU && (l.seguindo ? (
        <button type="button" onClick={() => l.setSeguindo(false)} className={cn(btn.fantasma, "h-9 px-3 text-[13px]")}>
          Ler no meu ritmo {/* proposta de texto */}
        </button>
      ) : (
        <button type="button" onClick={() => l.setSeguindo(true)} className={cn(btn.secundario, "h-9 px-3 text-[13px]")} data-voltar-a-seguir>
          Voltar a seguir {/* proposta de texto */}
        </button>
      ))}
      {!quem && podeApresentar && (
        <button type="button" onClick={() => l.setApresentando(EU)} className={cn(btn.secundario, "hidden h-9 px-3 text-[13px] lg:inline-flex")}>
          <Presentation size={14} aria-hidden /> Apresentar {/* proposta de texto */}
        </button>
      )}
    </div>
  );
}
