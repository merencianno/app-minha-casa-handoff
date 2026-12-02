"use client";

import { Fragment, useMemo } from "react";
import { cn } from "@/lib/utils";
import { useGuardado } from "@/components/casa";
import { ORDENS, type OrdemDoFeed, type PostDoForum } from "../_dados/forum";
import { chaveEmAlta } from "./formato";
import { useForum } from "./estado";
import { CartaoPost } from "./Post";
import { AbasDeTexto } from "./Abas";

const ORDENS_IDS = ["emAlta", "recentes"] as const;

export function ordenar(posts: PostDoForum[], ordem: OrdemDoFeed) {
  const fixados = posts.filter((p) => p.fixado);
  /* o que a pessoa acabou de publicar aparece logo abaixo dos fixados, para ela ver o post na hora (T-040) */
  const meus = posts.filter((p) => !p.fixado && p.id.startsWith("p-novo"));
  const resto = posts.filter((p) => !p.fixado && !p.id.startsWith("p-novo"));
  resto.sort((a, b) => (ordem === "emAlta" ? chaveEmAlta(b) - chaveEmAlta(a) : a.criadoMin - b.criadoMin) || a.id.localeCompare(b.id));
  return [...fixados, ...meus, ...resto];
}

/* O feed do original (Timeline.jsx:573-614), nesta ordem: a caixa de post, a régua "Em alta" / "Recentes" (à esquerda,
   sozinhas; Em alta por padrão) e a lista, com 16 px de papel entre os cartões (20 no celular). A frase do critério só
   aparece em Recentes: a do Em alta promete uma conta que o servidor real não faz (spec §1.5). Sem o seletor
   confortável/compacto (o Ícaro tirou o modo lista em 16/09). */
export function Feed({
  posts,
  ordemPadrao = "emAlta",
  chave = "praca",
  cabeca,
  intercalar,
  semTrilha = false,
  vazio,
}: {
  posts: PostDoForum[];
  ordemPadrao?: OrdemDoFeed;
  chave?: string;
  /** a caixa de publicar, antes da régua */
  cabeca?: React.ReactNode;
  /** bloco que entra depois do 5º post (sem a faixa 3, as listas dela) */
  intercalar?: React.ReactNode;
  semTrilha?: boolean;
  vazio?: React.ReactNode;
}) {
  const [ordem, setOrdem] = useGuardado<OrdemDoFeed>(`forum:ordem:${chave}`, ordemPadrao, ORDENS_IDS);
  const lista = useMemo(() => ordenar(posts, ordem), [posts, ordem]);
  const frase = ordem === "recentes" ? ORDENS.find((o) => o.id === "recentes")?.frase : undefined;

  return (
    <section className="flex flex-col" aria-label="Posts">
      {cabeca}
      <div className={cn("px-1 pt-5", frase ? "pb-2.5" : "pb-5")}>
        <AbasDeTexto opcoes={ORDENS} atual={ordem} aoTrocar={setOrdem} rotulo="Ordenar a lista" />
      </div>
      {frase && <p className="m-0 max-w-[68ch] px-1 pb-4 text-[13px] leading-[1.4] text-muted-foreground">{frase}</p>}

      {lista.length === 0 ? (
        (vazio ?? <p className="py-16 text-center t-legenda">Ainda não há nada por aqui.</p>)
      ) : (
        <div className="lista-forum flex flex-col gap-5 md:gap-4">
          {lista.map((p, i) => (
            <Fragment key={p.id}>
              <CartaoPost post={p} semTrilha={semTrilha} />
              {i === 4 && intercalar}
            </Fragment>
          ))}
          {lista.length <= 4 && intercalar}
          <p className="py-6 text-center t-legenda">Você chegou ao fim.</p>
        </div>
      )}
    </section>
  );
}

/** Posts vivos de uma discussão ou área, do estado. */
export function usePosts(filtro?: (p: PostDoForum) => boolean) {
  const f = useForum();
  return useMemo(() => (filtro ? f.posts.filter(filtro) : f.posts), [f.posts, filtro]);
}
