"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { useGuardado } from "@/components/casa";
import { AVISOS, DISCUSSOES, LIMITES, ONLINE_TOTAL, PRESENCA, VERBO_DO_AVISO } from "../_dados/forum";
import { area, autor, corDa, discussao, estadoDePresenca, tempo } from "./formato";
import { useForum } from "./estado";
import { Avatar, rotaPerfil } from "./Pessoa";
import { AbasDeTexto } from "./Abas";

export const rotaArea = (slug: string) => `/proposta/forum/a/${slug}`;
export const rotaDiscussao = (id: string) => `/proposta/forum/d/${id}`;
export const rotaPost = (id: string) => `/proposta/forum/c/${id}`;

/** Ponto na cor viva da área. */
export function PontoArea({ slug, className }: { slug?: string; className?: string }) {
  return <span aria-hidden className={cn("inline-block size-2 shrink-0 rounded-full", className)} style={{ background: corDa(slug).viva }} />;
}

/** Bloco da faixa 3. No original ela é leve, "trilho é tipografia, não caixinha" (Contexto.jsx:39-43): sem cartão, só o
    texto no papel; é o respiro à direita que o CTO viu na call (T-025, pedido 155). */
export const CARTAO_LATERAL = "";
export function CartaoLateral({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn(CARTAO_LATERAL, className)}>{children}</div>;
}

/** Quem está online e as visitadas há pouco, em cartões (saíram do menu da esquerda, T-024). */
export function BlocosLaterais() {
  return (
    <>
      <CartaoLateral>
        <BlocoOnline />
      </CartaoLateral>
      <CartaoLateral>
        <BlocoVisitadas />
      </CartaoLateral>
    </>
  );
}

export function Bloco({ titulo, children, inicial = true }: { titulo: string; children: React.ReactNode; inicial?: boolean }) {
  const [aberto, setAberto] = useState(inicial);
  return (
    <section className="flex flex-col gap-2">
      <button
        type="button"
        onClick={() => setAberto(!aberto)}
        aria-expanded={aberto}
        className="group -mx-2 flex h-8 items-center justify-between rounded-controle px-2 text-left t-rotulo hover:bg-item-hover hover:text-foreground"
      >
        {titulo}
        <ChevronDown size={16} aria-hidden className={cn("transition-transform duration-200", !aberto && "-rotate-90")} />
      </button>
      {aberto && children}
    </section>
  );
}

const linha =
  "-mx-2 flex h-9 items-center gap-2.5 rounded-controle px-2 text-[13.5px] text-ink-body transition-colors hover:bg-item-hover hover:text-foreground";

/* Blocos do menu do Fórum (MenuForum, em SubnavForum.tsx). A antiga coluna de navegação do código
   ("Navegação do Fórum") virou o menu lateral; o cartão de perfil saiu (crítica: repetia em toda tela). */
export function BlocoDiscussoesSalvas({ ativo, inicial = true }: { ativo?: string; inicial?: boolean }) {
  const f = useForum();
  const salvas = DISCUSSOES.filter((d) => f.favorita(d.id));
  if (salvas.length === 0) return null;
  return (
    <Bloco titulo="Discussões salvas" inicial={inicial || salvas.some((d) => d.id === ativo)}>
      <ul className="flex list-none flex-col p-0">
        {salvas.map((d) => (
          <li key={d.id}>
            <Link href={rotaDiscussao(d.id)} aria-current={ativo === d.id ? "page" : undefined} className={cn(linha, ativo === d.id && "bg-item-ativo font-medium text-foreground")}>
              <PontoArea slug={d.areaSlug} />
              <span className="flex-1 truncate">{d.titulo}</span>
              <Star size={12} aria-label="Discussão salva" className="fill-current text-[#b08a2e]" />
            </Link>
          </li>
        ))}
      </ul>
    </Bloco>
  );
}

export function BlocoOnline({ inicial = true }: { inicial?: boolean }) {
  const f = useForum();
  const online = PRESENCA.filter((p) => estadoDePresenca(p.autorId)).slice(0, LIMITES.presencaVisivel);
  return (
    <Bloco titulo={`Quem está online · ${ONLINE_TOTAL}`} inicial={inicial}>
      <ul className="flex list-none flex-col p-0">
        {online.map((p) => (
          <li key={p.autorId}>
            <Link href={rotaPerfil(p.autorId)} className={linha}>
              <Avatar id={p.autorId} tamanho={24} presenca />
              <span className="truncate">{autor(p.autorId).nome}</span>
            </Link>
          </li>
        ))}
      </ul>
      <button type="button" className="-mx-2 h-8 w-fit rounded-controle px-2 text-left text-[13px] text-muted-foreground hover:bg-item-hover hover:text-foreground">
        Ver todos ({ONLINE_TOTAL})
      </button>
      <p className="mt-1 mb-0 t-legenda">
        {f.visivel ? "Você está visível no Fórum." : "Agora você está invisível."}{" "}
        <button type="button" onClick={f.alternarVisivel} className="font-medium text-destaque underline-offset-2 hover:underline">
          {f.visivel ? "Ficar invisível" : "Aparecer online"}
        </button>
      </p>
    </Bloco>
  );
}

export function BlocoVisitadas({ inicial = true }: { inicial?: boolean }) {
  const visitadas = ["d-cafe", "d-resumo", "d-prompts", "d-filhos", "d-recados"].map((id) => discussao(id)!).filter(Boolean);
  return (
    <Bloco titulo="Visitadas há pouco" inicial={inicial}>
      <ul className="flex list-none flex-col p-0">
        {visitadas.map((d) => (
          <li key={d.id}>
            <Link href={rotaDiscussao(d.id)} className={linha}>
              <PontoArea slug={d.areaSlug} />
              <span className="truncate">{d.titulo}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Bloco>
  );
}

/* Faixa 3 na praça (Contexto.jsx:62-65): o seletor tipográfico "Novas discussões" / "Atualizações", que guarda a escolha,
   e a lista embaixo (as novas discussões, ou os avisos em miniatura). */
const ABAS_DA_FAIXA = [
  { id: "novas", rotulo: "Novas discussões" },
  { id: "atualizacoes", rotulo: "Atualizações" },
] as const;
type AbaDaFaixa = (typeof ABAS_DA_FAIXA)[number]["id"];

export function ColunaNovidades({ className }: { className?: string }) {
  const [aba, setAba] = useGuardado<AbaDaFaixa>("forum:faixa3", "novas", ["novas", "atualizacoes"]);
  const novas = [...DISCUSSOES].sort((a, b) => a.criadaMin - b.criadaMin).slice(0, 6);
  return (
    <section className={cn("flex flex-col gap-3", className)}>
      <div className="flex min-h-11 items-center">
        <AbasDeTexto opcoes={ABAS_DA_FAIXA} atual={aba} aoTrocar={setAba} rotulo="O que mostrar nesta coluna" />
      </div>
      {aba === "novas" ? (
        <ul className="m-0 flex list-none flex-col p-0">
          {novas.map((d) => (
            <li key={d.id}>
              <Link href={rotaDiscussao(d.id)} className="group -mx-2 flex flex-col gap-0.5 rounded-controle-lg px-2 py-2 transition-colors hover:bg-item-hover">
                <span className="text-[14.5px] leading-[1.35] font-medium text-foreground group-hover:underline group-hover:underline-offset-2">{d.titulo}</span>
                <span className="flex items-center gap-1.5 text-[13px] leading-[1.4] text-muted-foreground">
                  <PontoArea slug={d.areaSlug} />
                  <span className="truncate">{area(d.areaSlug)?.nome}</span>
                  <span aria-hidden>·</span>
                  <span className="shrink-0">{tempo(d.criadaMin)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="m-0 flex list-none flex-col p-0">
          {AVISOS.slice(0, 6).map((a) => (
            <li key={a.id}>
              <Link href="/proposta/forum/avisos" className="-mx-2 flex gap-2.5 rounded-controle-lg px-2 py-2 transition-colors hover:bg-item-hover">
                <Avatar id={a.deQuemId} tamanho={28} />
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-[13.5px] leading-snug">
                    <span className="font-medium">{autor(a.deQuemId).nome}</span> {VERBO_DO_AVISO[a.tipo]}
                  </span>
                  {(a.trecho || a.titulo) && <span className="line-clamp-2 text-[13px] leading-[1.4] text-muted-foreground">“{a.trecho ?? a.titulo}”</span>}
                  <span className="text-[12px] text-muted-foreground">{tempo(a.minutos)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
