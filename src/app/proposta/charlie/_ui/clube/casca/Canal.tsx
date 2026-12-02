"use client";

import { useEffect, useRef, useState } from "react";
import { BookOpenText, ChevronRight, CornerDownRight, DoorOpen, Globe, MessageSquare, Plus, SendHorizontal, Users, Video } from "lucide-react";
import { cn } from "@/lib/utils";
import { contarComentarios, dataCurta, EU, LUGARES, lotado, novoId, pode, posicao, type Clube, type Comentario, type Material, type Sala } from "../../../_dados/clube";
import { btn, relogio, RotuloExemplo } from "../../ui";
import { useClube } from "../Clube";
import { Avatar, corDe, DESCARTAR } from "../pecas";
import { achar, noMaterial, tirar } from "../Comentarios";
import { AdicionarMaterial, BotaoChamada, TipoMaterial, useAcoesDoClube, useMembro } from "../acoes";
import { Bloco, IconeDoBloco } from "./Bloco";

/* O centro do clube quando uma sala está aberta (pedido 126, em bento): dois blocos de papel, um sobre o outro. No alto,
   a sala: o nome, a descrição, a chamada e os materiais fixados (PDF e YouTube, com quem lê ao vivo) e as gravações.
   Embaixo, os comentários em árvore do material escolhido (os do zip, com "Responder" e "Remover") e, no pé, o campo de
   escrever. Abrir um material leva à leitura (a URL de antes, `&material=`). No computador, os comentários rolam
   sozinhos; no celular, os dois blocos rolam juntos e o campo fica preso no pé. */

export function Canal({ clube: c, sala, aoMembros, membrosAbertos, emTelaCheia = false }: { clube: Clube; sala: Sala; aoMembros?: () => void; membrosAbertos?: boolean; emTelaCheia?: boolean }) {
  const { ir } = useClube();
  const membro = useMembro(c);
  const arquivado = c.estado === "arquivado";
  const [foco, setFoco] = useState<string | null>(() => sala.materiais[0]?.id ?? null);
  const [adicionando, setAdicionando] = useState(false);
  const [comentariosVisiveis, setComentariosVisiveis] = useState(true);
  const material = sala.materiais.find((m) => m.id === foco) ?? sala.materiais[0] ?? null;
  const podeAdicionar = membro && !arquivado && pode(c, "adicionarArquivo");
  const fim = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!emTelaCheia) setComentariosVisiveis(true);
  }, [emTelaCheia]);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto lg:gap-4 lg:overflow-visible" data-canal={sala.id} data-rolagem-canal data-comentarios-visiveis={comentariosVisiveis}>
      {/* a sala e os materiais */}
      <section aria-label={sala.nome} className={cn("bloco-clube superficie-casa flex shrink-0 flex-col rounded-painel-lg", !material && "lg:flex-1")} data-bloco="sala">
        <header className="hidden min-h-16 items-center gap-3 px-5 pt-5 lg:flex lg:px-6">
          <IconeDoBloco icone={BookOpenText} tom="verde" tamanho={32} />
          <div className="flex min-w-0 flex-1 flex-col">
            <h1 className="min-w-0 truncate font-display text-[1.25rem] leading-tight text-foreground">{sala.nome}</h1>
            {sala.descricao && <p className="t-legenda min-w-0 truncate text-[13px]">{sala.descricao}</p>}
          </div>
          <BotaoChamada clube={c} salaId={sala.id} compacto />
          {emTelaCheia && !comentariosVisiveis && material && (
            <button type="button" onClick={() => setComentariosVisiveis(true)} className={cn(btn.fantasma, "min-h-11 px-3 text-[13px]")}>
              <MessageSquare size={16} aria-hidden /> Mostrar comentários
            </button>
          )}
          {aoMembros && (
            <button
              type="button"
              onClick={aoMembros}
              aria-pressed={membrosAbertos}
              aria-label={membrosAbertos ? "Esconder os membros" : "Mostrar os membros"}
              title={membrosAbertos ? "Esconder os membros" : "Mostrar os membros" /* proposta de texto */}
              className={cn(btn.icone, membrosAbertos && "bg-item-ativo text-foreground")}
            >
              <Users size={18} aria-hidden />
            </button>
          )}
        </header>

        <AvisosDoClube clube={c} className="mx-4 mt-4 lg:mx-5" />

        {/* os materiais e as gravações da sala */}
        <div className="flex flex-col gap-3 px-5 pt-4 pb-5 lg:px-6 lg:pb-6" data-fixados>
          <div className="flex min-h-8 items-center gap-2">
            <h2 className="t-rotulo flex-1">Materiais {/* proposta de texto */}</h2>
            {podeAdicionar && (
              <button type="button" onClick={() => setAdicionando(true)} className={cn(btn.fantasma, "-mr-2 h-9 px-2.5 text-[12.5px] text-destaque")} data-adicionar-material>
                <Plus size={14} aria-hidden /> Material {/* proposta de texto */}
              </button>
            )}
          </div>
          {sala.materiais.length || sala.gravacoes?.length ? (
            <ul className="-mx-5 flex snap-x scroll-px-5 gap-3 overflow-x-auto px-5 pt-0.5 pb-1 [scrollbar-width:thin] lg:-mx-6 lg:scroll-px-6 lg:px-6">
              {sala.materiais.map((m) => (
                <li key={m.id} className="snap-start">
                  <CartaoFixado
                    clube={c}
                    material={m}
                    ativo={material?.id === m.id}
                    aoVivo={c.aoVivo?.materialId === m.id ? c.aoVivo.pessoas.length : 0}
                    aoEscolher={() => setFoco(m.id)}
                    aoAbrir={() => ir({ clube: c.id, material: m.id })}
                  />
                </li>
              ))}
              {membro &&
                (sala.gravacoes ?? []).map((g) => (
                  <li key={g.id} className="snap-start">
                    <button
                      type="button"
                      onClick={() => ir({ clube: c.id, gravacao: g.id })}
                      className="pressionar flex h-full w-56 flex-col gap-2 rounded-painel bg-controle-sec p-3 text-left transition-colors hover:bg-controle-sec-hover"
                      data-gravacao-linha={g.id}
                    >
                      <span className="flex items-center gap-2">
                        <span aria-hidden className="inline-flex size-8 shrink-0 items-center justify-center rounded-[9px] bg-[rgb(212_64_47/0.1)] text-[#c2402f] dark:text-[#ff8a7a]">
                          <Video size={15} strokeWidth={1.75} />
                        </span>
                        <span className="t-legenda text-[12px]">Gravação {/* proposta de texto */}</span>
                      </span>
                      <span className="line-clamp-2 text-[13.5px] font-medium text-foreground">{g.titulo}</span>
                      <span className="t-legenda num mt-auto text-[12px]">
                        {dataCurta(g.data)} · {relogio(g.duracao)} · {g.marcas.length} {g.marcas.length === 1 ? "marcação" : "marcações"} {/* proposta de texto */}
                      </span>
                    </button>
                  </li>
                ))}
            </ul>
          ) : (
            <p className="t-legenda rounded-painel border border-dashed border-linha-sutil px-4 py-5 text-[13.5px] text-pretty">
              Esta sala ainda não tem material. {podeAdicionar ? "Adicione um PDF ou um vídeo para os comentários começarem." : "Quando alguém adicionar um PDF ou um vídeo, ele aparece aqui."} {/* proposta de texto */}
            </p>
          )}
        </div>
      </section>

      {/* os comentários do material escolhido */}
      {material ? (
        <Bloco
          superficie="papel"
          titulo="Comentários"
          icone={MessageSquare}
          tom="roxo"
          extra={
            <>
              em “{material.titulo}” · <span className="num">{contarComentarios(material.comentarios)}</span>
            </>
          }
          acao={emTelaCheia && <button type="button" onClick={() => setComentariosVisiveis(false)} className={cn(btn.fantasma, "hidden min-h-11 px-2.5 text-[12.5px] lg:inline-flex")}>Recolher</button>}
          className="lg:min-h-0 lg:flex-1"
          data="comentarios"
        >
          <div className="flex flex-col lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
            <ComentariosDaSala key={material.id} clube={c} material={material} />
            <div ref={fim} />
            <RotuloExemplo className="px-5 pb-4 text-[12px] lg:px-6">Clube de exemplo, fictício (dados de demonstração do Charlie).</RotuloExemplo>
          </div>
          <Compositor key={material.id} clube={c} material={material} aoEnviar={() => requestAnimationFrame(() => fim.current?.scrollIntoView({ block: "end" }))} />
        </Bloco>
      ) : (
        <RotuloExemplo className="px-2 pb-3 text-[12px]">Clube de exemplo, fictício (dados de demonstração do Charlie).</RotuloExemplo>
      )}
      {podeAdicionar && <AdicionarMaterial clubeId={c.id} salaId={sala.id} aberto={adicionando} aoFechar={() => setAdicionando(false)} />}
    </div>
  );
}

/** O aviso de clube visitado (com "Entrar no clube") e o de clube arquivado. */
export function AvisosDoClube({ clube: c, className }: { clube: Clube; className?: string }) {
  const membro = useMembro(c);
  const acoes = useAcoesDoClube(c);
  if (!membro)
    return (
      <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-2 rounded-painel bg-[color-mix(in_srgb,var(--primary)_8%,transparent)] px-4 py-2.5", className)} data-visitante>
        <Globe size={15} className="shrink-0 text-primary" aria-hidden />
        <p className="min-w-0 flex-1 text-[13px] text-pretty text-ink-body">
          Você está visitando um clube público. Para comentar e acompanhar a leitura, entre no clube. {/* proposta de texto */}
        </p>
        <button type="button" disabled={lotado(c)} onClick={acoes.entrar} className={cn(btn.primario, "h-9 px-3 text-[13px]")}>
          <DoorOpen size={15} aria-hidden /> {lotado(c) ? `Lotado · ${LUGARES} de ${LUGARES}` : "Entrar no clube"} {/* proposta de texto */}
        </button>
      </div>
    );
  if (c.estado === "arquivado")
    return <p className={cn("t-legenda rounded-painel bg-controle-sec px-4 py-2.5 text-[13px]", className)}>Este clube está arquivado e disponível somente para leitura.</p>;
  return null;
}

function CartaoFixado({
  clube: c,
  material: m,
  ativo,
  aoVivo,
  aoEscolher,
  aoAbrir,
}: {
  clube: Clube;
  material: Material;
  ativo: boolean;
  aoVivo: number;
  aoEscolher: () => void;
  aoAbrir: () => void;
}) {
  const n = contarComentarios(m.comentarios);
  const onde = posicao(m, EU);
  return (
    <div
      className={cn(
        "flex h-full w-52 flex-col gap-2 rounded-painel p-3 transition-[background-color,box-shadow] lg:w-60",
        ativo ? "bg-card shadow-[0_0_0_1.5px_var(--primary),0_8px_20px_-14px_rgb(0_0_0/0.4)]" : "bg-controle-sec hover:bg-controle-sec-hover",
      )}
      data-fixado={m.id}
      data-ativo={ativo ? "sim" : undefined}
    >
      <button type="button" onClick={aoEscolher} aria-pressed={ativo} className="flex flex-col gap-2 text-left" aria-label={`Comentários sobre ${m.titulo}`}>
        <span className="flex items-center gap-2">
          <TipoMaterial tipo={m.tipo} />
          <span className="t-legenda text-[12px]">{m.tipo === "pdf" ? "PDF" : "YouTube"}</span>
          {aoVivo > 0 && (
            <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-[rgb(212_64_47/0.1)] px-2 py-0.5 text-[11px] font-medium text-[#c2402f] dark:text-[#ff8a7a]">
              <span className="pulso-gravando size-1.5 rounded-full bg-[#d4402f]" aria-hidden /> Ao vivo · {aoVivo} {/* proposta de texto */}
            </span>
          )}
        </span>
        <span className="line-clamp-2 text-[13.5px] leading-snug font-medium text-foreground">{m.titulo}</span>
      </button>
      <span className="mt-auto flex items-center gap-2 text-[12px] text-muted-foreground">
        {n > 0 && (
          <span className="num inline-flex items-center gap-1" aria-label={`${n} comentários`}>
            <MessageSquare size={12} aria-hidden /> {n}
          </span>
        )}
        {onde && onde !== "não começou" && <span className="num truncate">Você: {onde}</span>}
        <button type="button" onClick={aoAbrir} className="ml-auto inline-flex h-8 shrink-0 items-center gap-0.5 rounded-full px-2.5 text-[12.5px] font-medium text-destaque transition-colors hover:bg-item-hover" data-abrir-material={m.id}>
          {m.tipo === "pdf" ? "Ler" : "Ver"} <ChevronRight size={14} aria-hidden /> {/* proposta de texto */}
        </button>
      </span>
    </div>
  );
}

/* ---------- Os comentários ---------- */

function ComentariosDaSala({ clube: c, material: m }: { clube: Clube; material: Material }) {
  const { mudar } = useClube();
  const membro = useMembro(c);
  const bloqueado = c.estado === "arquivado" || !membro;
  const responder = (corpo: string, parentId: string) => {
    const novo: Comentario = { id: novoId("e"), parentId, autor: EU, corpo: corpo.trim(), minutos: 0, respostas: [] };
    mudar((p) =>
      noMaterial(p, c.id, m.id, (lista) => {
        const pai = achar(lista, parentId);
        (pai ? pai.respostas : lista).push(novo);
      }),
    );
  };
  const remover = (id: string) => mudar((p) => noMaterial(p, c.id, m.id, (lista) => void tirar(lista, id)));

  return (
    <div className="flex flex-col gap-3 px-4 pt-4 pb-6 lg:px-5" data-conversa={m.id}>
      {m.comentarios.length === 0 && <p className="t-legenda px-2 py-6 text-[13.5px]">Nenhum comentário ainda. {/* proposta de texto */}</p>}
      <ol className="flex flex-col gap-2.5">
        {m.comentarios.map((x) => (
          <Mensagem key={x.id} clube={c} c={x} bloqueado={bloqueado} moderar={c.meuPapel !== "participante"} aoResponder={responder} aoRemover={remover} />
        ))}
      </ol>
    </div>
  );
}

/* Um comentário: o avatar na cor da pessoa, o nome na cor dela e o @, o texto; "Responder" e "Remover" (nos seus; criador
   e moderador removem qualquer um, "modere o conteúdo", da página). As respostas descem com o fio da árvore. */
function Mensagem({
  clube,
  c,
  bloqueado,
  moderar,
  aoResponder,
  aoRemover,
  nivel = 0,
}: {
  clube: Clube;
  c: Comentario;
  bloqueado: boolean;
  moderar: boolean;
  aoResponder: (corpo: string, parentId: string) => void;
  aoRemover: (id: string) => void;
  nivel?: number;
}) {
  const { painel, rascunho } = useClube();
  const [respondendo, setRespondendo] = useState(false);
  const [resposta, setResposta] = useState("");
  const autor = painel.pessoas[c.autor];
  const cor = corDe(clube, c.autor);
  const meu = c.autor === EU;
  useEffect(() => {
    if (respondendo) rascunho.current = !!resposta.trim();
  }, [resposta, respondendo, rascunho]);

  return (
    <li className={cn("relative flex flex-col", nivel > 0 && "ml-5 pl-4 sm:ml-[1.65rem]")} data-comentario={c.id}>
      {nivel > 0 && <span aria-hidden className="absolute top-0 left-0 h-6 w-3.5 rounded-bl-[10px] border-b-2 border-l-2 border-linha-sutil" />}
      <div className="group/msg relative flex gap-3 rounded-controle px-2 py-3 transition-colors hover:bg-item-hover">
        <Avatar pessoa={autor} tamanho={nivel ? 30 : 36} cor={cor} className="mt-0.5" />
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex min-w-0 items-baseline gap-2">
            <span className="nome-na-cor truncate text-[14px] font-semibold" style={{ "--np-tinta": cor.tinta, "--np-ponto": cor.ponto } as React.CSSProperties}>
              {autor?.nome}
            </span>
            <span className="t-legenda min-w-0 truncate text-[12px]">{autor?.arroba}</span>
          </div>
          <p className="leitura-charlie text-[15px] leading-relaxed whitespace-pre-wrap text-foreground">{c.corpo}</p>
          {!bloqueado && (
            <div className="-ml-2 flex gap-0.5 transition-opacity lg:absolute lg:-top-4 lg:right-3 lg:ml-0 lg:rounded-controle lg:bg-card lg:p-0.5 lg:opacity-0 lg:shadow-[0_0_0_1px_var(--linha-sutil),0_6px_16px_-10px_rgb(0_0_0/0.35)] lg:group-focus-within/msg:opacity-100 lg:group-hover/msg:opacity-100">
              <button type="button" onClick={() => setRespondendo((r) => !r)} className={cn(btn.fantasma, "h-8 px-2 text-[12.5px]")}>
                <CornerDownRight size={13} aria-hidden /> Responder
              </button>
              {(meu || moderar) && (
                <button type="button" onClick={() => aoRemover(c.id)} className={cn(btn.fantasma, "h-8 px-2 text-[12.5px]")}>
                  Remover
                </button>
              )}
            </div>
          )}
        </div>
      </div>
      {respondendo && !bloqueado && (
        <form
          className="entra mb-2 ml-12 flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!resposta.trim()) return;
            aoResponder(resposta, c.id);
            setResposta("");
            setRespondendo(false);
          }}
        >
          <textarea
            autoFocus
            rows={2}
            value={resposta}
            onChange={(e) => setResposta(e.target.value)}
            aria-label={`Responder a ${autor?.nome}`}
            className="h-auto w-full resize-none rounded-controle border border-transparent bg-controle-sec px-3 py-2 text-[14px] leading-relaxed text-foreground outline-none placeholder:text-muted-foreground focus:border-ring/50 focus:bg-card"
          />
          <div className="flex gap-2">
            <button type="submit" disabled={!resposta.trim()} className={cn(btn.primario, "h-9 px-3 text-[13px]")}>
              Enviar resposta
            </button>
            <button
              type="button"
              onClick={() => {
                if (resposta.trim() && !window.confirm(DESCARTAR)) return;
                setResposta("");
                setRespondendo(false);
              }}
              className={cn(btn.fantasma, "h-9 px-3 text-[13px]")}
            >
              Cancelar
            </button>
          </div>
        </form>
      )}
      {c.respostas.length > 0 && (
        <ol className="flex flex-col gap-1">
          {c.respostas.map((r) => (
            <Mensagem key={r.id} clube={clube} c={r} bloqueado={bloqueado} moderar={moderar} aoResponder={aoResponder} aoRemover={aoRemover} nivel={nivel + 1} />
          ))}
        </ol>
      )}
    </li>
  );
}

/** O campo de escrever, no pé dos comentários ("Escreva um comentário" e "Enviar", do zip), no material escolhido. No
    celular, preso no pé da tela enquanto os comentários estão à vista. */
function Compositor({ clube: c, material: m, aoEnviar }: { clube: Clube; material: Material; aoEnviar: () => void }) {
  const { mudar, rascunho } = useClube();
  const membro = useMembro(c);
  const [texto, setTexto] = useState("");
  useEffect(() => {
    rascunho.current = !!texto.trim();
  }, [texto, rascunho]);
  if (!membro || c.estado === "arquivado")
    return (
      <div className="compositor-clube sticky bottom-0 shrink-0 rounded-b-painel-lg border-t border-linha-sutil bg-card px-5 py-4 lg:static lg:bg-transparent lg:px-6">
        <p className="t-legenda rounded-controle bg-controle-sec px-3 py-2.5 text-[13px]">
          {c.estado === "arquivado" ? "Este clube está arquivado e disponível somente para leitura." : "Entre no clube para comentar." /* proposta de texto */}
        </p>
      </div>
    );
  return (
    <form
      className="compositor-clube sticky bottom-0 shrink-0 rounded-b-painel-lg border-t border-linha-sutil bg-card px-4 py-3.5 lg:static lg:bg-transparent lg:px-5 lg:py-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!texto.trim()) return;
        const novo: Comentario = { id: novoId("e"), parentId: null, autor: EU, corpo: texto.trim(), minutos: 0, respostas: [] };
        mudar((p) => noMaterial(p, c.id, m.id, (lista) => void lista.push(novo)));
        setTexto("");
        aoEnviar();
      }}
      data-compositor
    >
      <div className="flex items-end gap-2 rounded-[18px] bg-controle-sec p-1.5 pl-4 transition-colors focus-within:bg-card focus-within:shadow-[0_0_0_1.5px_color-mix(in_srgb,var(--ring)_45%,transparent)]">
        <textarea
          rows={1}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
          placeholder="Escreva um comentário"
          aria-label={`Escreva um comentário em “${m.titulo}”`}
          className="max-h-40 min-h-9 flex-1 resize-none bg-transparent py-2 text-[14.5px] leading-snug text-foreground outline-none [field-sizing:content] placeholder:text-muted-foreground"
          data-sem-anel
        />
        <button type="submit" disabled={!texto.trim()} aria-label="Enviar" className="pressionar alvo inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-opacity disabled:opacity-35">
          <SendHorizontal size={16} aria-hidden />
        </button>
      </div>
      <p className="t-legenda mt-1 truncate px-2 text-[11.5px]">em “{m.titulo}” · Enter envia, Shift + Enter quebra a linha {/* proposta de texto */}</p>
    </form>
  );
}
