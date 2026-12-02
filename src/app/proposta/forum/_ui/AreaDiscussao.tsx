"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Plus, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { IconeVivo } from "@/components/casa";
import { DISCUSSOES, PRESENCA, type PostDoForum } from "../_dados/forum";
import { area, autor, corDa, discussao, estiloArea, tempo } from "./formato";
import { useForum } from "./estado";
import { Avatar, NomePessoa } from "./Pessoa";
import { CARTAO_LATERAL, rotaDiscussao } from "./Colunas";
import { CaixaDePost } from "./Compositor";
import { Feed } from "./Feed";
import { NaoExiste } from "./Conversa";
import { btnPrimario, btnSecundario } from "./Post";
import { SO_SEM_DIREITA, TresColunas } from "./TresColunas";

/* Macro-área (#agora/a/<slug>) e discussão (#agora/d/<id>), no cabeçalho do original (MacroArea.jsx; agora.css:1803-1820;
   T-025, pedido 155): o kicker "Macro-área" na cor da área (700 10,5, caixa alta), o nome em 400 32/1,15 (28 no
   celular), a descrição em itálico 16/1,5 em até 2 linhas, "Abrir discussão" e a tira de discussões; depois a caixa de
   post (que publica na área) e o feed em Em alta. As 9 macro-áreas são as do Ícaro, fixas, com os nomes literais. A cor
   da área entra na lavagem do cabeçalho (viva a 10 %); o resto segue o papel. */

function Lavagem({ slug, children }: { slug: string; children: React.ReactNode }) {
  const cor = corDa(slug);
  return (
    <header
      className="relative mb-2 flex flex-col gap-2 overflow-hidden rounded-[12px] px-5 py-5 min-[821px]:px-6 min-[821px]:py-6"
      style={{ background: `color-mix(in srgb, ${cor.viva} 10%, var(--card))` }}
    >
      <span aria-hidden className="absolute inset-y-0 left-0 w-1" style={{ background: cor.viva }} />
      {children}
    </header>
  );
}

function BotaoAbrir({ slug, rotulo = "Abrir discussão", primario = false, className }: { slug: string; rotulo?: string; primario?: boolean; className?: string }) {
  const f = useForum();
  return (
    <button type="button" onClick={() => f.abrirCompositor({ tipo: "nova-discussao", areaSlug: slug })} className={cn(primario ? btnPrimario : btnSecundario, className)}>
      <IconeVivo icone={Plus} tamanho={16} anim="girar" />
      {rotulo}
    </button>
  );
}

const contarPosts = (posts: PostDoForum[], id: string) => posts.filter((p) => p.discussaoId === id).length;
const nPosts = (n: number) => `${n} ${n === 1 ? "post" : "posts"}`;

export function Area({ slug }: { slug: string }) {
  const f = useForum();
  const a = area(slug);
  const discussoes = useMemo(() => DISCUSSOES.filter((d) => d.areaSlug === slug), [slug]);
  const ids = useMemo(() => new Set(discussoes.map((d) => d.id)), [discussoes]);
  const posts = useMemo(() => f.posts.filter((p) => ids.has(p.discussaoId)), [f.posts, ids]);

  if (!a) return <NaoExiste titulo="Essa área não existe (ou foi desativada)." texto="" />;
  const cor = corDa(slug);
  const ativas = [...discussoes].sort((x, y) => contarPosts(f.posts, y.id) - contarPosts(f.posts, x.id)).slice(0, 5);

  const direita = (
    <div className="flex flex-col gap-8">
      <section className={cn(CARTAO_LATERAL, "flex flex-col gap-2")}>
        <h2 className="t-rotulo">O que é esta área</h2>
        <p className="font-display text-[15.5px] leading-[1.55] text-ink-body italic">{a.descricao}</p>
      </section>
      {ativas.length > 0 && (
        <section className={cn(CARTAO_LATERAL, "flex flex-col gap-1")}>
          <h2 className="t-rotulo">Discussões mais ativas</h2>
          <ul className="flex flex-col">
            {ativas.map((d) => (
              <li key={d.id}>
                <Link href={rotaDiscussao(d.id)} className="-mx-2 flex flex-col rounded-controle-lg px-2 py-2 hover:bg-item-hover">
                  <span className="t-card">{d.titulo}</span>
                  <span className="num t-legenda">{nPosts(contarPosts(f.posts, d.id))}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );

  return (
    <TresColunas direita={direita}>
      <Lavagem slug={slug}>
        <span className="cor-area text-[10.5px] leading-none font-bold tracking-[0.14em] uppercase" style={estiloArea(slug)}>
          Macro-área
        </span>
        <h1 className="m-0 text-[28px] leading-[1.15] font-normal tracking-[-0.012em] min-[821px]:text-[32px]">{a.nome}</h1>
        <p className="m-0 line-clamp-2 max-w-[62ch] text-[16px] leading-[1.5] text-ink-body italic">{a.descricao}</p>
        <BotaoAbrir slug={slug} rotulo="Abrir discussão" className="mt-2 w-fit bg-card shadow-suave hover:bg-card" />
        {discussoes.length > 0 && (
          <ul className="m-0 mt-2 flex list-none flex-wrap gap-2 p-0" aria-label="Discussões da área">
            {discussoes.map((d) => (
              <li key={d.id}>
                <Link
                  href={rotaDiscussao(d.id)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full bg-card px-3 text-[13px] text-ink-body shadow-suave transition-colors hover:text-foreground"
                >
                  {f.favorita(d.id) && <Star size={12} className="fill-current text-[#b08a2e]" aria-label="Discussão salva" />}
                  {d.titulo}
                  <span className="num text-muted-foreground">{contarPosts(f.posts, d.id)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Lavagem>

      {discussoes.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-16 text-center">
          <h2 className="t-card">Nenhuma discussão aberta aqui ainda.</h2>
          <BotaoAbrir slug={slug} rotulo="Abrir a primeira" primario className="mt-3" />
        </div>
      ) : (
        <>
          <Feed
            posts={posts}
            chave={`area:${slug}`}
            cabeca={<CaixaDePost destino={{ tipo: "area", areaSlug: slug }} />}
          />
        </>
      )}
    </TresColunas>
  );
}

export function Discussao({ id }: { id: string }) {
  const f = useForum();
  const d = discussao(id);
  const posts = useMemo(() => f.posts.filter((p) => p.discussaoId === id), [f.posts, id]);
  if (!d)
    return (
      <NaoExiste
        titulo="Esta discussão não existe mais"
        texto="Ela pode ter sido encerrada pela moderação. O resto do Fórum continua no lugar."
      />
    );
  const a = area(d.areaSlug);
  const cor = corDa(d.areaSlug);
  const ids = new Set(posts.map((p) => p.id));
  const pessoas = [...new Set([...posts.map((p) => p.autorId), ...f.respostas.filter((r) => ids.has(r.postId)).map((r) => r.autorId)])];
  // quem está nesta área agora, mais você
  const lendo = PRESENCA.filter((p) => p.ondeSlug === d.areaSlug).length + 1;
  const favorita = f.favorita(d.id);

  const direita = (
    <div className="flex flex-col gap-8">
      <section className={cn(CARTAO_LATERAL, "flex flex-col gap-3")}>
        <h2 className="t-rotulo">Sobre esta discussão</h2>
        <p className="font-display text-[15.5px] leading-[1.55] text-ink-body italic">{d.descricao}</p>
        <div className="flex items-center gap-2.5">
          <Avatar id={d.abertaPorId} tamanho={32} />
          <span className="flex flex-col">
            <NomePessoa id={d.abertaPorId} className="text-[14px]" />
            <span className="t-legenda">Abriu esta discussão {tempo(d.criadaMin)}</span>
          </span>
        </div>
        {pessoas.length > 0 && (
          <div className="flex items-center gap-2.5">
            <span className="flex -space-x-2">
              {pessoas.slice(0, 5).map((p) => (
                <Avatar key={p} id={p} tamanho={26} className="rounded-full ring-2 ring-background" />
              ))}
            </span>
          </div>
        )}
        <p className="num t-legenda">
          {pessoas.length} {pessoas.length === 1 ? "pessoa já escreveu" : "pessoas já escreveram"} aqui · {lendo} lendo agora
        </p>
      </section>
    </div>
  );

  return (
    <TresColunas direita={direita}>
      <Lavagem slug={d.areaSlug}>
        <Link href={`/proposta/forum/a/${d.areaSlug}`} className="cor-area w-fit text-[12.5px] font-semibold hover:underline" style={estiloArea(d.areaSlug)}>
          {a?.nome}
        </Link>
        <h1 className="m-0 text-[28px] leading-[1.15] font-normal tracking-[-0.012em] min-[821px]:text-[32px]">{d.titulo}</h1>
        <p className="m-0 line-clamp-2 max-w-[62ch] text-[16px] leading-[1.5] text-ink-body italic">{d.descricao}</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-2">
          <button
            type="button"
            onClick={() => f.alternarFavorita(d.id)}
            aria-pressed={favorita}
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-card px-3 text-[13px] font-medium shadow-suave"
          >
            <Star size={16} className={cn(favorita ? "fill-current text-[#b08a2e]" : "text-muted-foreground")} aria-hidden />
            {/* "Salvar"/"Salva" (pedido 132): a discussão entra nas "Discussões salvas" e nos Salvos */}
            {favorita ? "Salva" : "Salvar"}
          </button>
          <span className="t-legenda">
            Aberta por {autor(d.abertaPorId).nome} {tempo(d.criadaMin)} · {pessoas.length} {pessoas.length === 1 ? "pessoa" : "pessoas"}
          </span>
        </div>
      </Lavagem>

      {posts.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-16 text-center">
          <h2 className="t-card">Ninguém escreveu nesta discussão ainda.</h2>
          <p className="max-w-[44ch] t-legenda">Ela existe porque alguém achou o assunto importante. A primeira palavra pode ser a sua.</p>
          <button type="button" onClick={() => f.abrirCompositor({ tipo: "discussao", discussaoId: d.id })} className={cn(btnPrimario, "mt-3")}>
            Escrever aqui
          </button>
        </div>
      ) : (
        <>
          <Feed
            posts={posts}
            chave={`discussao:${d.id}`}
            ordemPadrao="recentes"
            semTrilha
            cabeca={<CaixaDePost destino={{ tipo: "discussao", discussaoId: d.id }} />}
          />
        </>
      )}
      <div className={cn("pt-6", SO_SEM_DIREITA)}>{direita}</div>
    </TresColunas>
  );
}
