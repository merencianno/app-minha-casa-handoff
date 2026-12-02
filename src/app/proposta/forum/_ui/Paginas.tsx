"use client";

import { useMemo } from "react";
import Link from "next/link";
import { AtSign, CheckCheck, Mail, MessageCircle, MessagesSquare, ThumbsUp, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { IconeVivo } from "@/components/casa";
import { AVISOS, MANIFESTO, VERBO_DO_AVISO, type AvisoDoForum } from "../_dados/forum";
import { autor, grupoDoDia, tempo } from "./formato";
import { useForum } from "./estado";
import { Avatar } from "./Pessoa";
import { BlocosLaterais, rotaDiscussao, rotaPost } from "./Colunas";
import { CartaoPost, btnFantasma } from "./Post";
import { TresColunas } from "./TresColunas";
import { ADecidir } from "./ADecidir";
import { rotaMensagens } from "./Mensagens";

/* Avisos, Salvos e Regras (#agora/avisos, /salvos, /regras). Textos literais do código; no manifesto,
   as frases que a função contradiz levam o rótulo "a decidir" (modelo-do-codigo.md §7). */

function Cabeca({ titulo, texto, acao }: { titulo: string; texto: string; acao?: React.ReactNode }) {
  return (
    <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <h1 className="t-titulo">{titulo}</h1>
        <p className="t-legenda text-[14px] text-pretty">{texto}</p>
      </div>
      {acao}
    </header>
  );
}

/* ------------------------------------------------------------------ avisos */

function destinoDoAviso(a: AvisoDoForum): string | null {
  if (a.tipo === "dm" && a.conversaId) return rotaMensagens(a.conversaId);
  if (a.postId) return rotaPost(a.postId);
  if (a.discussaoId) return rotaDiscussao(a.discussaoId);
  return null;
}

/* Selo do tipo de aviso no canto do avatar (ref 03, T-024): o ícone do que aconteceu, na cor do tipo. */
const SELO: Record<AvisoDoForum["tipo"], { icone: LucideIcon; cor: string; cheio?: boolean }> = {
  resposta: { icone: MessageCircle, cor: "var(--destaque)" },
  mencao: { icone: AtSign, cor: "var(--destaque)" },
  apoio: { icone: ThumbsUp, cor: "var(--apoio-icone)", cheio: true },
  discussao: { icone: MessagesSquare, cor: "var(--ouro-texto)" },
  dm: { icone: Mail, cor: "var(--primary)" },
};

function LinhaAviso({ a, lido }: { a: AvisoDoForum; lido: boolean }) {
  const destino = destinoDoAviso(a);
  const selo = SELO[a.tipo];
  const I = selo.icone;
  const miolo = (
    <>
      <span className="relative shrink-0">
        <Avatar id={a.deQuemId} tamanho={48} />
        <span
          aria-hidden
          className="absolute -right-1 -bottom-1 inline-flex size-[22px] items-center justify-center rounded-full text-card ring-[2.5px] ring-background"
          style={{ background: selo.cor }}
        >
          <I size={12} strokeWidth={2.25} className={cn(selo.cheio && "fill-current")} />
        </span>
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-[15px] leading-snug text-ink-body">
          <span className="font-semibold text-foreground">{autor(a.deQuemId).nome}</span> {VERBO_DO_AVISO[a.tipo]}
        </span>
        {(a.trecho || a.titulo) && <span className="line-clamp-2 text-[14px] leading-[1.45] text-ink-body">“{a.trecho ?? a.titulo}”</span>}
        <span className={cn("text-[12.5px] font-medium", lido ? "text-muted-foreground" : "text-destaque")}>{tempo(a.minutos)}</span>
      </span>
      {!lido && <span role="img" aria-label="Não lido" className="size-3 shrink-0 self-center rounded-full bg-destaque" />}
    </>
  );
  const classe = cn("-mx-2 flex items-start gap-3.5 rounded-painel px-2 py-2.5 transition-[background-color,opacity]", lido && "opacity-70");
  return (
    <li>
      {destino ? (
        <Link href={destino} className={cn(classe, "hover:bg-item-hover hover:opacity-100")}>
          {miolo}
        </Link>
      ) : (
        <div className={classe}>{miolo}</div>
      )}
    </li>
  );
}

export function Avisos() {
  const f = useForum();
  const grupos = useMemo(() => {
    const g = new Map<string, AvisoDoForum[]>();
    [...AVISOS].sort((x, y) => x.minutos - y.minutos).forEach((a) => g.set(grupoDoDia(a.minutos), [...(g.get(grupoDoDia(a.minutos)) ?? []), a]));
    return [...g.entries()];
  }, []);

  return (
    <TresColunas direita={<BlocosLaterais />}>
      <Cabeca
        titulo="Notificações"
        texto="Quem respondeu, quem citou você e o que a casa publicou."
        acao={
          AVISOS.length > 0 && (
            <button type="button" onClick={f.marcarAvisosLidos} disabled={f.naoLidosAvisos === 0} className={cn(btnFantasma, "w-fit shrink-0 whitespace-nowrap disabled:opacity-40 sm:-mr-3")}>
              <IconeVivo icone={CheckCheck} tamanho={16} anim="tracar" />
              Marcar todas como lidas
            </button>
          )
        }
      />
      {AVISOS.length === 0 ? (
        <div className="flex flex-col items-center gap-1.5 py-16 text-center">
          <h2 className="t-card">Nenhum aviso ainda.</h2>
          <p className="t-legenda">Quando alguém responder ou citar você, aparece aqui.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-5 pt-1">
          {grupos.map(([dia, lista]) => (
            <section key={dia} className="flex flex-col gap-1" aria-label={dia}>
              <h2 className="text-[16px] font-semibold text-foreground">{dia}</h2>
              <ul className="flex flex-col">
                {lista.map((a) => (
                  <LinhaAviso key={a.id} a={a} lido={a.lido || f.avisosLidos} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </TresColunas>
  );
}

/* ------------------------------------------------------------------ salvos */

export function Salvos() {
  const f = useForum();
  const salvos = f.posts.filter((p) => f.salvo(p));
  return (
    <TresColunas direita={<BlocosLaterais />}>
      <Cabeca titulo="Salvos" texto="O que você guardou para depois. Só você vê esta lista." />
      {salvos.length === 0 ? (
        <div className="flex flex-col items-center gap-1.5 py-16 text-center">
          <h2 className="t-card">Você ainda não salvou nada.</h2>
          <p className="t-legenda">O marcador de qualquer post guarda aqui.</p>
        </div>
      ) : (
        <div className="lista-forum flex flex-col gap-5 pt-4 md:gap-4">
          {salvos.map((p) => (
            <CartaoPost key={p.id} post={p} />
          ))}
        </div>
      )}
    </TresColunas>
  );
}

/* ------------------------------------------------------------------ regras */

const NOTAS: Record<number, string> = {
  0: "Diz “avatar de iniciais, em todo lugar”, mas o perfil aceita foto (“Adicionar foto do perfil”). Ou a frase muda, ou a foto sai.",
  2: "Fala em quatro ordenações e numa ordem “Sem resposta”, mas o código só tem duas (Em alta e Recentes). Ou se criam as que faltam, ou o texto muda.",
  3: "“Dez prateleiras”, mas há nove macro-áreas.",
};
const NOTA_ABERTURA =
  "Chama o Fórum de “lugar de estudo em comum do Charlie”; agora ele é a rede social da casa inteira, não só do Charlie.";

/** Destaca "Apoiar" em negrito, como no código. */
function TextoDaRegra({ texto }: { texto: string }) {
  const partes = texto.split(/(Apoiar)/);
  return <>{partes.map((p, i) => (p === "Apoiar" ? <strong key={i} className="font-semibold text-foreground">Apoiar</strong> : p))}</>;
}

export function Regras() {
  return (
    <article className="forum-coluna mx-auto flex w-full max-w-[680px] flex-col gap-10 pt-2 pb-8 sm:pt-6">
      <header className="flex flex-col gap-4">
        <span className="t-rotulo text-destaque">{MANIFESTO.sobretitulo}</span>
        <h1 className="t-display text-balance">{MANIFESTO.titulo}</h1>
        <p className="font-display text-[19px] leading-[1.6] text-ink-body text-pretty sm:text-[21px]">
          {MANIFESTO.abertura}
          <ADecidir nota={NOTA_ABERTURA} />
        </p>
      </header>

      <ol className="flex flex-col gap-8">
        {MANIFESTO.regras.map((r, i) => (
          <li key={r.titulo} className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-3 sm:grid-cols-[3rem_minmax(0,1fr)]">
            <span aria-hidden className="num font-display text-[28px] leading-[1.1] text-destaque/70 sm:text-[32px]">
              {i + 1}
            </span>
            <div className="flex flex-col gap-2">
              <h2 className="font-display text-[20px] leading-[1.3] font-medium tracking-[-0.01em] text-balance sm:text-[22px]">{r.titulo}</h2>
              <p className="t-corpo text-[15.5px] text-pretty">
                <TextoDaRegra texto={r.texto} />
                {NOTAS[i] && <ADecidir nota={NOTAS[i]} />}
              </p>
            </div>
          </li>
        ))}
      </ol>

      <footer className="border-t border-linha-sutil pt-6">
        <Link href="/proposta/forum" className="text-[14.5px] font-medium text-destaque underline-offset-4 hover:underline">
          {MANIFESTO.voltar}
        </Link>
      </footer>
    </article>
  );
}
