"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { CampoDeResposta } from "@/components/casa/CampoDeResposta";
import { GIFS } from "../../../forum/_dados/forum";
import { acharMaterial, EU, novoId, type Clube, type Comentario, type Painel } from "../../_dados/clube";
import { btn } from "../ui";
import { useClube } from "./Clube";
import { Avatar, corDe, DESCARTAR } from "./pecas";

/* Comentários do material, em árvore, como no zip: avatar, nome e @, o texto; "Responder" (abre "Enviar resposta"
   e "Cancelar") e "Remover" nos seus; no pé, "Escreva um comentário" e "Enviar". Arquivado: só leitura. */

/** Muda a lista de comentários do material dentro do painel (mock); vale também para um clube público visitado. */
export function noMaterial(p: Painel, clubeId: string, materialId: string, f: (lista: Comentario[]) => void) {
  const c = p.clubes.find((x) => x.id === clubeId) ?? p.comunidade.find((x) => x.id === clubeId);
  const achado = acharMaterial(c, materialId);
  if (achado) f(achado.material.comentarios);
}
export function achar(lista: Comentario[], id: string): Comentario | null {
  for (const c of lista) {
    if (c.id === id) return c;
    const f = achar(c.respostas, id);
    if (f) return f;
  }
  return null;
}
export function tirar(lista: Comentario[], id: string): boolean {
  const i = lista.findIndex((c) => c.id === id);
  if (i >= 0) {
    lista.splice(i, 1);
    return true;
  }
  return lista.some((c) => tirar(c.respostas, id));
}

export function Comentarios({
  clube,
  materialId,
  comentarios,
  bloqueado,
  aoMudarRascunho,
}: {
  clube: Clube;
  materialId: string;
  comentarios: Comentario[];
  bloqueado: boolean;
  aoMudarRascunho?: (tem: boolean) => void;
}) {
  const { mudar } = useClube();
  const [texto, setTexto] = useState("");
  const trocar = (v: string) => {
    setTexto(v);
    aoMudarRascunho?.(!!v.trim());
  };

  const comentar = (corpo: string, parentId: string | null = null, gifId?: string) => {
    const novo: Comentario = { id: novoId("e"), parentId, autor: EU, corpo: corpo.trim(), gifId, minutos: 0, respostas: [] };
    mudar((p) =>
      noMaterial(p, clube.id, materialId, (lista) => {
        const pai = parentId ? achar(lista, parentId) : null;
        (pai ? pai.respostas : lista).push(novo);
      }),
    );
  };
  const remover = (id: string) => mudar((p) => noMaterial(p, clube.id, materialId, (lista) => void tirar(lista, id)));

  return (
    <section aria-labelledby="h-comentarios" className="flex flex-col gap-4">
      <h2 id="h-comentarios" className="t-subtitulo">
        Comentários
      </h2>
      {comentarios.length === 0 && <p className="t-legenda">Nenhum comentário ainda. {/* proposta de texto */}</p>}
      <ol className="flex flex-col gap-3">
        {comentarios.map((c) => (
          <ItemComentario key={c.id} clube={clube} c={c} bloqueado={bloqueado} moderar={clube.meuPapel !== "participante"} aoResponder={comentar} aoRemover={remover} />
        ))}
      </ol>
      {!bloqueado && (
        <CampoCharlie
          clube={clube}
          texto={texto}
          aoMudar={trocar}
          placeholder="Escreva um comentário"
          aoEnviar={(corpo, gifId) => {
            comentar(corpo, null, gifId);
            trocar("");
          }}
        />
      )}
    </section>
  );
}

function ItemComentario({
  clube,
  c,
  bloqueado,
  moderar,
  aoResponder,
  aoRemover,
}: {
  clube: Clube;
  c: Comentario;
  bloqueado: boolean;
  /** criador e moderador removem qualquer comentário ("modere o conteúdo", da página) */
  moderar: boolean;
  aoResponder: (corpo: string, parentId: string, gifId?: string) => void;
  aoRemover: (id: string) => void;
}) {
  const { painel } = useClube();
  const [respondendo, setRespondendo] = useState(false);
  const [resposta, setResposta] = useState("");
  const autor = painel.pessoas[c.autor];
  const meu = c.autor === EU;

  return (
    <li className={cn("flex flex-col border-l-2 border-linha-sutil py-3 pl-4", c.parentId && "ml-3 sm:ml-5")} data-comentario={c.id}>
      <div className="flex min-w-0 items-center gap-2">
        <Avatar pessoa={autor} tamanho={24} cor={corDe(clube, c.autor)} />
        <span className="text-[13px] font-semibold whitespace-nowrap text-foreground">{autor?.nome}</span>
        <span className="t-legenda min-w-0 truncate text-[12px]">{autor?.arroba}</span>
      </div>
      {c.corpo && <p className="leitura-charlie mt-1.5 text-[15px] leading-relaxed whitespace-pre-wrap text-foreground">{c.corpo}</p>}
      {c.gifId && <GifCharlie id={c.gifId} />}
      {!bloqueado && (
        <div className="mt-1 flex gap-1">
          <button type="button" onClick={() => setRespondendo((r) => !r)} className={cn(btn.fantasma, "-ml-2 h-8 px-2 text-[12.5px]")}>
            Responder
          </button>
          {(meu || moderar) && (
            <button type="button" onClick={() => aoRemover(c.id)} className={cn(btn.fantasma, "h-8 px-2 text-[12.5px]")}>
              Remover
            </button>
          )}
        </div>
      )}
      {c.respostas.length > 0 && (
        <ol className="mt-1 flex flex-col gap-1">
          {c.respostas.map((r) => (
            <ItemComentario key={r.id} clube={clube} c={r} bloqueado={bloqueado} moderar={moderar} aoResponder={aoResponder} aoRemover={aoRemover} />
          ))}
        </ol>
      )}
      {/* §379: o campo da resposta no pé do fio deste comentário: a resposta publicada entra logo acima dele */}
      {respondendo && !bloqueado && (
        <div className="entra mt-1.5">
          <CampoCharlie
            clube={clube}
            pequeno
            focar
            texto={resposta}
            aoMudar={setResposta}
            placeholder={`Responda a ${autor?.nome?.split(" ")[0] ?? "quem escreveu"}…`}
            aoEscape={() => {
              if (resposta.trim() && !window.confirm(DESCARTAR)) return;
              setResposta("");
              setRespondendo(false);
            }}
            aoEnviar={(corpo, gifId) => {
              aoResponder(corpo, c.id, gifId);
              setResposta("");
            }}
          />
        </div>
      )}
    </li>
  );
}

function GifCharlie({ id }: { id: string }) {
  const g = GIFS.find((x) => x.id === id);
  if (!g) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={g.src} alt={g.alt} className="mt-1.5 block max-h-48 w-auto max-w-[min(100%,260px)] rounded-[12px] object-cover" />;
}

/** O campo de comentário do Charlie no desenho do Figma (§379, CampoDeResposta): clipe, .GIF e o enviar com texto. */
function CampoCharlie({
  clube,
  texto,
  aoMudar,
  aoEnviar,
  aoEscape,
  placeholder,
  pequeno = false,
  focar = false,
}: {
  clube: Clube;
  texto: string;
  aoMudar: (v: string) => void;
  aoEnviar: (corpo: string, gifId?: string) => void;
  aoEscape?: () => void;
  placeholder: string;
  pequeno?: boolean;
  focar?: boolean;
}) {
  const { painel } = useClube();
  const [gifs, setGifs] = useState(false);
  const enviar = (gifId?: string, anexo?: string) => {
    const t = [texto.trim(), anexo ? `📎 ${anexo}` : ""].filter(Boolean).join("\n");
    if (!t && !gifId) return;
    aoEnviar(t, gifId);
    setGifs(false);
  };
  return (
    <CampoDeResposta
      texto={texto}
      pequeno={pequeno}
      placeholder={placeholder}
      avatar={<Avatar pessoa={painel.pessoas[EU]} tamanho={pequeno ? 26 : 32} cor={corDe(clube, EU)} />}
      aoMudar={(v) => aoMudar(v)}
      aoEnviar={(anexo) => enviar(undefined, anexo)}
      aoEscape={aoEscape ? (e) => { e.preventDefault(); aoEscape(); } : undefined}
      gif={{ aberto: gifs, alternar: () => setGifs((g) => !g) }}
      focarAoMontar={focar}
    >
      {gifs && (
        <div role="listbox" aria-label="GIFs" className="mt-2 grid grid-cols-4 gap-1.5 rounded-[14px] bg-controle-sec p-1.5">
          {GIFS.map((g) => (
            <button
              key={g.id}
              type="button"
              role="option"
              aria-selected={false}
              aria-label={`Enviar o GIF: ${g.alt}`}
              onClick={() => enviar(g.id)}
              className="relative aspect-square overflow-hidden rounded-[10px] bg-black/10 transition-transform hover:scale-[1.03]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={g.src} alt="" loading="lazy" className="size-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </CampoDeResposta>
  );
}
