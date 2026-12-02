"use client";

import { memo, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Dialog as D } from "radix-ui";
import { Maximize2, Pause, Play, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useDaPosicao } from "../../../_player/PlayerGlobal";
import { relogio } from "../../../_player/regras";
import {
  alvoDoToque,
  estadoDaLinha,
  fraseAtual,
  JANELA_DO_CARTAO,
  JANELA_DO_DESKTOP,
  janelaDeLinhas,
  mostrarFalante,
  normalizarTranscricao,
  POSICAO_DA_ATUAL,
  PRAZO_RETOMAR_SEGUIR_MS,
  rotuloIrPara,
  type Frase,
  type TranscricaoBruta,
} from "../../../_player/transcricao";
import type { Vista } from "./TelaAudio";

/* A transcrição ao lado (T-025, #24, tarefa 14 da call de 14/10: "durante o áudio ficava a transcrição mesmo… e tava bem
   mais clinha"; e a direção em 15/10: "a aula tem que ter a transcrição do lado"). Porte de TranscricaoEpisodio.jsx,
   LinhaTranscricao.jsx e LetraInteira.jsx do original (spec-aula.md §1.4):
   · o cartão: janela FIXA (sem rolagem animada), 1 antes + atual + 2 depois no celular e 2 antes + atual + 9 depois a
     partir de 901 px, presa às bordas; a atual acesa em branco e 2% maior, as que passaram a 62%, as que vêm a 45%;
     clicar numa linha vai até ela e TOCA no áudio, e só SALTA no vídeo; "Ver a transcrição inteira";
   · a transcrição inteira por cima, estilo letra: a linha atual a 30% do topo, rolar à mão suspende o seguir por 4 s e
     mostra "Voltar para a linha atual"; relógio e play/pausa no pé; Esc fecha e o foco volta.
   Sem transcrição, o cartão não nasce (nem esqueleto, nem aviso). Fundo neutro com o brilho roxo da casa (#192). */

const Linha = memo(function Linha({ frase, i, estado, nome, podeIr, aoIr, classe }: { frase: Frase; i: number; estado: string; nome: boolean; podeIr: boolean; aoIr: (f: Frase) => void; classe?: string }) {
  return (
    <li className={classe} data-indice={i}>
      <button
        type="button"
        className={cn("trn-linha", estado)}
        aria-label={`${rotuloIrPara(frase)}: ${frase.texto}`}
        aria-current={estado === "agora" ? "true" : undefined}
        aria-disabled={podeIr ? undefined : true}
        onClick={() => podeIr && aoIr(frase)}
      >
        {nome && frase.falante && (
          <span className="trn-falante" aria-hidden>
            {frase.falante}
          </span>
        )}
        {frase.texto}
      </button>
    </li>
  );
});

function useFrases(bruto: TranscricaoBruta | null) {
  return useMemo(() => normalizarTranscricao(bruto)?.frases ?? null, [bruto]);
}

export function CartaoTranscricao({ id, titulo, bruto, vista, className }: { id: string; titulo: string; bruto: TranscricaoBruta | null; vista: Vista; className?: string }) {
  const idTitulo = useId();
  const frases = useFrases(bruto);
  const atual = useDaPosicao(id, (s) => fraseAtual(frases, s * 1000));
  const [aberta, setAberta] = useState(false);
  const podeIr = vista.duracao > 0;
  /* No áudio, ir até a linha e tocar dali (como o app e a letra do Spotify); no vídeo, só saltar (como no app). */
  const aoIr = useCallback((f: Frase) => (vista.modo === "audio" ? vista.tocarDe(alvoDoToque(f)) : vista.irPara(alvoDoToque(f))), [vista]);
  if (!frases) return null;
  const n = frases.length;
  const desk = janelaDeLinhas(n, atual, JANELA_DO_DESKTOP);
  const cel = janelaDeLinhas(n, atual, JANELA_DO_CARTAO);
  const linhas = [];
  for (let i = desk.inicio; i < desk.fim; i++) {
    linhas.push(
      <Linha
        key={`${frases[i]!.inicioMs}-${i}`}
        frase={frases[i]!}
        i={i}
        estado={estadoDaLinha(i, atual)}
        nome={mostrarFalante(frases, i)}
        podeIr={podeIr}
        aoIr={aoIr}
        classe={i >= cel.inicio && i < cel.fim ? undefined : "trn-so-desktop"}
      />,
    );
  }
  return (
    <section className={cn("epi-trans", className)} aria-labelledby={idTitulo}>
      <div className="epi-trans-cab">
        <h2 id={idTitulo}>Transcrição</h2>
        <button type="button" className="epi-trans-ampliar" onClick={() => setAberta(true)} aria-label="Ver a transcrição inteira" aria-haspopup="dialog">
          <Maximize2 size={15} strokeWidth={2} aria-hidden />
        </button>
      </div>
      <ol className="epi-trans-janela">{linhas}</ol>
      <button type="button" className="trn-pilula epi-trans-ver" onClick={() => setAberta(true)} aria-haspopup="dialog">
        Ver a transcrição inteira
      </button>
      <LetraInteira aberta={aberta} aoFechar={() => setAberta(false)} id={id} titulo={titulo} frases={frases} vista={vista} podeIr={podeIr} aoIr={aoIr} />
    </section>
  );
}

const TECLAS_DE_ROLAGEM = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "]);
const movimentoReduzido = () =>
  typeof window !== "undefined" && (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.movimento === "reduzido");

function LetraInteira({
  aberta,
  aoFechar,
  id,
  titulo,
  frases,
  vista,
  podeIr,
  aoIr,
}: {
  aberta: boolean;
  aoFechar: () => void;
  id: string;
  titulo: string;
  frases: Frase[];
  vista: Vista;
  podeIr: boolean;
  aoIr: (f: Frase) => void;
}) {
  return (
    <D.Root open={aberta} onOpenChange={(o) => !o && aoFechar()}>
      <D.Portal>
        <D.Content className="letra ui-casa dark" aria-describedby={undefined} onOpenAutoFocus={(e) => e.preventDefault()}>
          {aberta && <CorpoDaLetra id={id} titulo={titulo} frases={frases} vista={vista} podeIr={podeIr} aoIr={aoIr} />}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}

function CorpoDaLetra({ id, titulo, frases, vista, podeIr, aoIr }: { id: string; titulo: string; frases: Frase[]; vista: Vista; podeIr: boolean; aoIr: (f: Frase) => void }) {
  const atual = useDaPosicao(id, (s) => fraseAtual(frases, s * 1000));
  const segundos = useDaPosicao(id, (s) => Math.floor(s));
  const lista = useRef<HTMLOListElement>(null);
  const fechar = useRef<HTMLButtonElement>(null);
  const manualDesde = useRef<number | null>(null);
  const relogioRetomar = useRef<number | undefined>(undefined);
  const pularProxima = useRef(true);
  const [livre, setLivre] = useState(false);

  useEffect(() => {
    fechar.current?.focus({ preventScroll: true });
    return () => window.clearTimeout(relogioRetomar.current);
  }, []);

  const irParaAtual = useCallback((pular: boolean) => {
    const l = lista.current;
    const el = l?.querySelector('[aria-current="true"]')?.parentElement;
    if (!l || !el) return;
    const topo = l.scrollTop + (el.getBoundingClientRect().top - l.getBoundingClientRect().top);
    const alvo = Math.max(0, topo - l.clientHeight * POSICAO_DA_ATUAL);
    if (Math.abs(l.scrollTop - alvo) <= 4) return;
    l.scrollTo({ top: alvo, behavior: !pular && !movimentoReduzido() ? "smooth" : "auto" });
  }, []);

  /* A frase virou (ou a letra abriu): vai até ela, se ninguém estiver rolando à mão. */
  useLayoutEffect(() => {
    if (manualDesde.current != null) return;
    const pular = pularProxima.current;
    pularProxima.current = false;
    irParaAtual(pular);
  }, [atual, irParaAtual]);

  const voltar = useCallback(() => {
    window.clearTimeout(relogioRetomar.current);
    manualDesde.current = null;
    setLivre(false);
    irParaAtual(false);
  }, [irParaAtual]);
  const aMao = useCallback(() => {
    manualDesde.current = Date.now();
    setLivre(true);
    window.clearTimeout(relogioRetomar.current);
    const retomar = () => {
      const desde = manualDesde.current;
      if (desde == null) return;
      const falta = desde + PRAZO_RETOMAR_SEGUIR_MS - Date.now();
      if (falta > 0) {
        relogioRetomar.current = window.setTimeout(retomar, Math.max(50, falta));
        return;
      }
      manualDesde.current = null;
      setLivre(false);
      irParaAtual(false);
    };
    relogioRetomar.current = window.setTimeout(retomar, PRAZO_RETOMAR_SEGUIR_MS);
  }, [irParaAtual]);
  /* O clique numa linha é gesto de ir, não de rolar: volta a seguir, e a ida até ela pula. */
  const irParaLinha = useCallback(
    (f: Frase) => {
      window.clearTimeout(relogioRetomar.current);
      manualDesde.current = null;
      setLivre(false);
      pularProxima.current = true;
      aoIr(f);
    },
    [aoIr],
  );

  return (
    <>
      <div className="lr-barra">
        <D.Close asChild>
          <button ref={fechar} type="button" className="lr-fechar" aria-label="Fechar a transcrição">
            <X size={22} strokeWidth={1.75} aria-hidden />
          </button>
        </D.Close>
        <div className="lr-tit">
          <D.Title asChild>
            <h2>Transcrição</h2>
          </D.Title>
          <p>{titulo}</p>
        </div>
        <span aria-hidden />
      </div>

      <ol
        ref={lista}
        className="lr-lista"
        onWheel={aMao}
        onTouchMove={aMao}
        onPointerDown={(e) => !(e.target as Element).closest(".trn-linha") && aMao()}
        onKeyDown={(e) => {
          if (e.key === " " && (e.target as Element).closest("button")) return;
          if (TECLAS_DE_ROLAGEM.has(e.key)) aMao();
        }}
        onFocus={(e) => (e.target as Element).closest(".trn-linha") && aMao()}
      >
        {frases.map((f, i) => (
          <Linha key={`${f.inicioMs}-${i}`} frase={f} i={i} estado={estadoDaLinha(i, atual)} nome={mostrarFalante(frases, i)} podeIr={podeIr} aoIr={irParaLinha} />
        ))}
      </ol>

      <div className="lr-pe">
        <span className="lr-relogio num">{relogio(segundos)}</span>
        <button type="button" className="lr-toca" onClick={vista.alternar} disabled={!podeIr} aria-label={vista.tocando ? "Pausar" : "Tocar"}>
          {vista.tocando ? <Pause size={24} fill="currentColor" strokeWidth={0} aria-hidden /> : <Play size={24} fill="currentColor" strokeWidth={0} className="translate-x-px" aria-hidden />}
        </button>
        {livre && (
          <button type="button" className="trn-pilula lr-voltar" onClick={voltar}>
            Voltar para a linha atual
          </button>
        )}
      </div>
      <p className="sr-only" aria-live="polite">
        {atual >= 0 ? frases[atual]?.texto : ""}
      </p>
    </>
  );
}
