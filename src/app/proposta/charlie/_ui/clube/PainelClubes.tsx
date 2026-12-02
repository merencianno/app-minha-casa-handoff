"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Globe, Lock, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { IconeVivo } from "@/components/casa";
import { contem, dataCurta, etapaAtual, EU, fase, LUGARES, lotado, novoId, ocupados, type Clube } from "../../_dados/clube";
import { btn, RotuloExemplo } from "../ui";
import { useClube } from "./Clube";
import { Avatar, Busca, corDe, DialogoCampos, PilhaAvatares, SeloVisibilidade } from "./pecas";

/* Painel do Clube ("Seus clubes"), como no zip: sobrelinha, título, "Criar clube", os cartões dos clubes
   (participantes · estado · descrição) e a busca. Textos literais do zip. */
export function PainelClubes() {
  const { painel, mudar, ir } = useClube();
  const [busca, setBusca] = useState("");
  const [criando, setCriando] = useState(false);

  const termo = busca.trim();
  const filtro = (l: Clube[]) => (termo ? l.filter((c) => contem(c.nome, termo) || contem(c.descricao, termo)) : l);
  const clubes = filtro(painel.clubes);
  const comunidade = filtro(painel.comunidade);

  /* Aceitar faz o que a API falsa do zip faz: o clube entra com quem convidou (criador) e você, e a
     "Primeira sala" ("Bem-vinda ao clube."). Recusar só some com o convite. */
  const responder = (id: string, acao: "aceitar" | "recusar") => {
    const cv = painel.convites.find((x) => x.id === id);
    if (!cv) return;
    mudar((p) => {
      p.convites = p.convites.filter((x) => x.id !== id);
      if (acao === "aceitar")
        p.clubes.push({
          ...cv.clube,
          meuPapel: "participante",
          membros: [{ id: cv.de, papel: "criador" }, { id: EU, papel: null }],
          salas: [{ id: novoId("b"), nome: "Primeira sala", descricao: "Bem-vinda ao clube.", materiais: [] }],
        });
    });
    toast(acao === "aceitar" ? `Você entrou em “${cv.clube.nome}”` : "Convite recusado"); // proposta de texto
  };

  return (
    <div className="pilha-pagina px-4 py-6 lg:px-8 lg:py-8" data-inicio-do-clube>
      <header className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-1.5">
          <p className="text-[11.5px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">Sua comunidade</p>
          <h1 className="t-titulo">Seus clubes</h1>
          <p className="t-legenda text-[14px]">Salas, materiais e conversas compartilhadas.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Busca rotulo="Buscar nos seus clubes" valor={busca} aoTrocar={setBusca} className="order-first lg:order-none" />
          <button type="button" className={btn.primario} onClick={() => setCriando(true)}>
            <IconeVivo icone={Plus} tamanho={16} anim="girar" /> Criar clube
          </button>
        </div>
      </header>

      {painel.convites.length > 0 && (
        <section aria-labelledby="h-convites" className="flex flex-col gap-3">
          <h2 id="h-convites" className="t-subtitulo">
            Convites recebidos
          </h2>
          <ul className="flex flex-col gap-2">
            {painel.convites.map((cv) => {
              const de = painel.pessoas[cv.de];
              return (
                <li key={cv.id} className="flex flex-wrap items-center gap-x-3 gap-y-3 rounded-painel bg-card px-4 py-3 shadow-suave sm:flex-nowrap">
                  <Avatar pessoa={de} tamanho={34} />
                  <p className="min-w-0 flex-1 basis-48 text-[14.5px] leading-snug text-foreground">
                    <b className="font-semibold">{de?.nome}</b> convidou você para <b className="font-semibold">{cv.clube.nome}</b>.
                  </p>
                  <div className="flex w-full gap-2 sm:w-auto">
                    <button type="button" onClick={() => responder(cv.id, "aceitar")} className={cn(btn.primario, "h-10 flex-1 sm:flex-none")}>
                      Aceitar
                    </button>
                    <button type="button" onClick={() => responder(cv.id, "recusar")} className={cn(btn.secundario, "h-10 flex-1 sm:flex-none")}>
                      Recusar
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <div className="flex flex-col gap-4">
        {clubes.length > 0 && (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-3">
            {clubes.map((c) => (
              <li key={c.id}>
                <CartaoClube clube={c} aoAbrir={() => ir({ clube: c.id })} />
              </li>
            ))}
          </ul>
        )}
        {termo && clubes.length === 0 && comunidade.length === 0 && painel.clubes.length > 0 && (
          <p role="status" className="t-legenda py-14 text-center text-[14px]">
            Nenhum clube com «{termo}». Tente outra palavra.
          </p>
        )}
        {painel.clubes.length === 0 && (
          <p className="t-legenda rounded-painel border border-dashed border-linha-sutil px-5 py-14 text-center text-[14px] text-balance">
            Você ainda não participa de um clube. Crie um clube ou aceite um convite.
          </p>
        )}
      </div>

      {comunidade.length > 0 && (
        <section aria-labelledby="h-comunidade" className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <h2 id="h-comunidade" className="t-subtitulo">
              Abertos à comunidade {/* proposta de texto */}
            </h2>
            <p className="t-legenda">Clubes públicos: dá para visitar e, se houver lugar, entrar. {/* proposta de texto */}</p>
          </div>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-3">
            {comunidade.map((c) => (
              <li key={c.id}>
                <CartaoClube clube={c} aoAbrir={() => ir({ clube: c.id })} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <RotuloExemplo>Clubes de exemplo, fictícios (dados de demonstração do Charlie). Tudo fica guardado neste navegador; “Restaurar exemplos”, nas Configurações, volta ao início.</RotuloExemplo>

      <DialogoCriarClube aberto={criando} aoFechar={() => setCriando(false)} />
    </div>
  );
}

/** "Criar clube de estudos" (zip), com "Quem pode entrar" (da página: privado ou público). Também o "+" da coluna dos
    clubes (formato Discord, pedido 122). */
export function DialogoCriarClube({ aberto, aoFechar }: { aberto: boolean; aoFechar: () => void }) {
  const { mudar, ir } = useClube();
  const [publico, setPublico] = useState(false);
  const criar = (v: Record<string, string>) => {
    const id = novoId("c");
    const nome = v.nome.trim() || "Novo clube";
    mudar((p) => {
      p.clubes.unshift({
        id,
        nome,
        descricao: (v.descricao ?? "").trim(),
        estado: "ativo",
        visibilidade: publico ? "publico" : "privado",
        meuPapel: "criador",
        membros: [{ id: EU, papel: "criador" }],
        convitesEnviados: [],
        salas: [],
      });
    });
    aoFechar();
    setPublico(false);
    toast(`Clube “${nome}” criado`); // proposta de texto
    ir({ clube: id });
  };
  return (
      <DialogoCampos
        aberto={aberto}
        titulo="Criar clube de estudos"
        campos={[
          { id: "nome", rotulo: "Nome" },
          { id: "descricao", rotulo: "Descrição", obrigatorio: false, multilinha: true },
        ]}
        extra={
          <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
            <legend className="mb-1.5 text-[13px] font-medium text-foreground">Quem pode entrar {/* proposta de texto */}</legend>
            {(
              [
                [false, Lock, "Privado", "Só entra quem você convidar."],
                [true, Globe, "Público", "Aberto à comunidade: qualquer pessoa visita e entra enquanto houver lugar."],
              ] as const
            ).map(([v, Icone, nome, texto]) => (
              <label
                key={nome}
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-controle border px-3 py-2.5 transition-colors",
                  publico === v ? "border-primary/50 bg-[color-mix(in_srgb,var(--primary)_7%,transparent)]" : "border-linha-sutil hover:bg-item-hover",
                )}
              >
                <input type="radio" name="visibilidade" checked={publico === v} onChange={() => setPublico(v)} className="sr-only" />
                <Icone size={16} className="mt-0.5 shrink-0 text-ink-body" aria-hidden />
                <span className="flex flex-col">
                  <span className="text-[14px] font-medium text-foreground">{nome}</span>
                  <span className="t-legenda">{texto} {/* proposta de texto */}</span>
                </span>
              </label>
            ))}
            <p className="t-legenda">Até {LUGARES} pessoas por clube, contando você. {/* proposta de texto; o número é da página */}</p>
          </fieldset>
        }
        aoFechar={() => {
          aoFechar();
          setPublico(false);
        }}
        aoEnviar={criar}
      />
  );
}

function CartaoClube({ clube: c, aoAbrir }: { clube: Clube; aoAbrir: () => void }) {
  const { painel } = useClube();
  return (
    <button
      type="button"
      onClick={aoAbrir}
      className={cn(
        "pressionar group flex h-full w-full flex-col gap-3 rounded-painel bg-card p-5 text-left shadow-suave transition-[box-shadow,background-color] hover:shadow-[0_6px_24px_-12px_rgb(0_0_0/0.25)]",
        c.estado === "arquivado" && "opacity-75",
      )}
    >
      <span className="flex items-start justify-between gap-3">
        <span className="font-display text-[1.25rem] leading-tight text-foreground text-balance">{c.nome}</span>
        <SeloVisibilidade clube={c} />
      </span>
      <span className="t-legenda num">
        {c.membros.length} participantes · {c.estado === "arquivado" ? "Arquivado" : "Ativo"}
        {c.visibilidade === "publico" && <> · {lotado(c) ? "Lotado" : `${LUGARES - ocupados(c)} lugares`}</>}
      </span>
      <span className="t-legenda line-clamp-3 text-[13.5px] leading-relaxed text-ink-body">{c.descricao || "Abrir clube"}</span>
      <EtapaDoCartao clube={c} />
      {c.aoVivo && c.aoVivo.pessoas.length > 0 && (
        <span className="flex items-center gap-1.5 text-[12.5px] font-medium text-[#c2402f]">
          <span className="pulso-gravando size-1.5 shrink-0 rounded-full bg-[#d4402f]" aria-hidden />
          Ao vivo agora · {c.aoVivo.pessoas.map((id) => painel.pessoas[id]?.nome.split(" ")[0]).join(" e ")} {/* proposta de texto */}
        </span>
      )}
      <span className="mt-auto pt-1">
        <PilhaAvatares pessoas={c.membros.map((m) => painel.pessoas[m.id])} cores={c.membros.map((m) => corDe(c, m.id))} />
      </span>
    </button>
  );
}

/** Da página (cronograma): a etapa de agora, ou a próxima, no cartão. */
function EtapaDoCartao({ clube: c }: { clube: Clube }) {
  const e = etapaAtual(c);
  if (!e || c.estado === "arquivado") return null;
  const agora = fase(e) === "agora";
  return (
    <span className="flex items-center gap-1.5 text-[12.5px] text-ink-body">
      <span className={cn("size-1.5 shrink-0 rounded-full", agora ? "bg-primary" : "bg-muted-foreground/50")} aria-hidden />
      <span className="truncate">
        {agora ? "Agora" : "Próxima"}: {e.obra} · {agora ? `até ${dataCurta(e.fim)}` : `de ${dataCurta(e.inicio)}`} {/* proposta de texto */}
      </span>
    </span>
  );
}
