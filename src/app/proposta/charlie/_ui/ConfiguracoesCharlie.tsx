"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { IconeVivo } from "@/components/casa";
import { espaco, semArmazenamento, useCarregado } from "../_dados/guardado";
import { RestaurarExemplos } from "./RestaurarExemplos";
import { btn } from "./ui";

/* Charlie · Configurações (T-011; T-024, lote G item 9). As preferências seguem para a próxima rodada; o que entra
   agora é o que o auto-save pede: onde o Charlie guarda (este navegador), quanto ocupa e o "Restaurar exemplos".
   Textos: proposta de texto, salvo o "Restaurar exemplos" (o do zip na biblioteca de vídeos). */
const mb = (b: number) => (b < 1e6 ? `${Math.max(1, Math.round(b / 1e3))} KB` : b < 1e9 ? `${(b / 1e6).toFixed(b < 1e7 ? 1 : 0).replace(".", ",")} MB` : `${(b / 1e9).toFixed(1).replace(".", ",")} GB`);

export function ConfiguracoesCharlie() {
  const carregado = useCarregado();
  const [uso, setUso] = useState<{ usado: number; total: number } | null>(null);
  const [restaurar, setRestaurar] = useState(false);
  useEffect(() => {
    if (carregado) void espaco().then(setUso);
  }, [carregado]);
  const sem = carregado && semArmazenamento();

  return (
    <div className="pilha-pagina max-w-2xl">
      <header className="flex flex-col gap-1.5">
        <h1 className="t-titulo">Configurações</h1>
        <p className="t-legenda text-[14px]">
          As preferências do Charlie: leitura, editor e notificações.<span data-rotulo-exemplo=""> Próxima rodada da proposta.</span>
        </p>
      </header>

      {/* T-040 (§356): as preferências de leitura, editor e avisos (exemplo: guardadas só nesta aba) */}
      <Preferencias />

      <section aria-labelledby="dados-navegador" data-rotulo-exemplo="" className="flex flex-col gap-4 rounded-painel-lg bg-card p-5 shadow-suave sm:p-6">
        <div className="flex flex-col gap-1.5">
          <h2 id="dados-navegador" className="t-card">
            Seus estudos neste navegador
          </h2>
          <p className="t-corpo">
            {sem
              ? "Este navegador não deixa o Charlie guardar nada (aba anônima ou armazenamento bloqueado). O que você fizer fica só nesta aba e some ao fechar."
              : "O Charlie salva sozinho tudo o que você cria ou muda — textos, notas, PDFs, mapas, vídeos e clubes — e volta exatamente onde você parou. Fica guardado aqui, neste navegador e neste aparelho."}
          </p>
          {uso && !sem && (
            <p className="t-legenda num" data-espaco>
              Usando {mb(uso.usado)} de {mb(uso.total)} disponíveis.
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={cn(btn.secundario)} onClick={() => setRestaurar(true)} data-abrir-restaurar>
            <IconeVivo icone={RotateCcw} tamanho={16} anim="girar" /> Restaurar exemplos
          </button>
          <Link href="/proposta/charlie" className={btn.fantasma}>
            Voltar à Biblioteca
          </Link>
        </div>
      </section>

      <RestaurarExemplos aberto={restaurar} aoFechar={() => setRestaurar(false)} />
    </div>
  );
}

const CARTAO = "flex flex-col gap-1 rounded-painel-lg bg-card p-5 shadow-suave sm:p-6";

function Segmentado<T extends string>({ rotulo, opcoes, valor, mudar }: { rotulo: string; opcoes: readonly (readonly [T, string])[]; valor: T; mudar: (v: T) => void }) {
  return (
    <div className="flex min-h-12 items-center justify-between gap-4 py-1.5">
      <span className="text-[14.5px] text-foreground">{rotulo}</span>
      <div role="radiogroup" aria-label={rotulo} className="inline-flex h-9 items-center rounded-controle bg-controle-sec p-1">
        {opcoes.map(([id, nome]) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={valor === id}
            onClick={() => mudar(id)}
            className={cn("h-7 rounded-[8px] px-3 text-[13px] transition-[background-color,color,box-shadow]", valor === id ? "bg-card text-foreground shadow-suave" : "text-muted-foreground hover:text-foreground")}
          >
            {nome}
          </button>
        ))}
      </div>
    </div>
  );
}

function Chave({ rotulo, detalhe, valor, mudar }: { rotulo: string; detalhe?: string; valor: boolean; mudar: (v: boolean) => void }) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center justify-between gap-4 py-1.5">
      <span className="flex flex-col">
        <span className="text-[14.5px] text-foreground">{rotulo}</span>
        {detalhe && <span className="t-legenda text-[12.5px]">{detalhe}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={valor}
        onClick={() => mudar(!valor)}
        className={cn("relative h-6 w-10 shrink-0 rounded-full transition-colors", valor ? "bg-primary" : "bg-controle-sec-hover")}
      >
        <span className={cn("absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform", valor && "translate-x-4")} />
      </button>
    </label>
  );
}

function Preferencias() {
  const [fonte, setFonte] = useState<"serifa" | "sem">("serifa");
  const [tamanho, setTamanho] = useState<"p" | "m" | "g">("m");
  const [largura, setLargura] = useState<"estreita" | "larga">("estreita");
  const [autosalvar, setAutosalvar] = useState(true);
  const [contar, setContar] = useState(true);
  const [clube, setClube] = useState(true);
  const [respostas, setRespostas] = useState(true);
  const [resumo, setResumo] = useState(false);
  return (
    <>
      <section aria-labelledby="pref-leitura" className={CARTAO}>
        <h2 id="pref-leitura" className="t-card mb-1">Leitura</h2>
        <Segmentado rotulo="Fonte do texto" opcoes={[["serifa", "Serifa"], ["sem", "Sem serifa"]] as const} valor={fonte} mudar={setFonte} />
        <Segmentado rotulo="Tamanho" opcoes={[["p", "Menor"], ["m", "Padrão"], ["g", "Maior"]] as const} valor={tamanho} mudar={setTamanho} />
        <Segmentado rotulo="Largura da coluna" opcoes={[["estreita", "Estreita"], ["larga", "Larga"]] as const} valor={largura} mudar={setLargura} />
      </section>
      <section aria-labelledby="pref-editor" className={CARTAO}>
        <h2 id="pref-editor" className="t-card mb-1">Editor</h2>
        <Chave rotulo="Salvar sozinho" detalhe="Cada mudança fica guardada na hora." valor={autosalvar} mudar={setAutosalvar} />
        <Chave rotulo="Mostrar palavras e laudas" detalhe="No pé da folha, enquanto você escreve." valor={contar} mudar={setContar} />
      </section>
      <section aria-labelledby="pref-avisos" className={CARTAO}>
        <h2 id="pref-avisos" className="t-card mb-1">Avisos</h2>
        <Chave rotulo="Clube de estudos" detalhe="Quando uma leitura ou chamada do seu clube começa." valor={clube} mudar={setClube} />
        <Chave rotulo="Respostas aos seus estudos" detalhe="Quando alguém comenta um estudo que você publicou." valor={respostas} mudar={setRespostas} />
        <Chave rotulo="Resumo da semana" detalhe="Um e-mail no domingo com o que você estudou." valor={resumo} mudar={setResumo} />
      </section>
    </>
  );
}
