"use client";

import { ArrowLeft, Check, ExternalLink, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { IconeVivo } from "@/components/casa";
import { EU, idDoYoutube, PDF_DO_ZIP, type Clube, type Material, type Sala } from "../../_dados/clube";
import { ImgVideo } from "../CadernoVideo";
import { btn } from "../ui";
import { useClube } from "./Clube";
import { Comentarios } from "./Comentarios";
import { BotaoChamada, TipoMaterial } from "./acoes";
import { AvisosDoClube } from "./casca/Canal";
import { OndeCadaUm } from "./Acompanhar";
import { LeitorGrupo, useGuardarProgresso } from "./LeitorGrupo";

/* O material aberto. No zip o material abre embutido na sala (um <details> com "Abrir material" e os
   comentários); aqui ele ganha o centro do clube, para caber o texto e funcionar no celular: o PDF de teste do zip lido
   página a página no Charlie, o vídeo com a capa, "Abrir material" (o arquivo ou o link, numa aba nova) e, ao lado
   onde cada um está e os comentários em árvore. Com pouca largura, os comentários descem para baixo da leitura. No
   bento (pedido 126), tudo isso fica num bloco de papel no centro. */
export function MaterialAberto({ clube: c, sala, material: m, aoVivo = false }: { clube: Clube; sala: Sala; material: Material; aoVivo?: boolean }) {
  const { ir, painel, rascunho } = useClube();
  const arquivado = c.estado === "arquivado";
  const visitante = !painel.clubes.some((x) => x.id === c.id);
  const voltar = () => ir({ clube: c.id, sala: sala.id });
  const ehTextoDoZip = m.tipo === "pdf" && m.url === PDF_DO_ZIP;
  const medido = !!m.progresso && !!(m.paginas || m.duracao);
  const membro = !visitante;

  return (
    <div className="flex min-h-0 flex-1 flex-col" data-material-aberto={m.id}>
      <header className="flex min-h-14 shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-linha-sutil px-4 py-2 lg:px-5">
        <button type="button" onClick={voltar} className={cn(btn.fantasma, "-ml-2 h-9 px-2 text-[13.5px]")} aria-label={`Voltar a ${sala.nome}`}>
          <IconeVivo icone={ArrowLeft} tamanho={16} anim="voltar" /> <span className="max-w-48 truncate">{sala.nome}</span>
        </button>
        <span className="flex-1" />
        {ehTextoDoZip && <BotaoChamada clube={c} salaId={sala.id} materialId={m.id} />}
        {m.url && (
          <a href={m.url} target="_blank" rel="noreferrer" className={cn(btn.secundario, "h-9 px-3 text-[13px]")}>
            <ExternalLink size={15} aria-hidden /> Abrir material
          </a>
        )}
      </header>
      <div className="@container/material flex min-h-0 flex-1 flex-col overflow-y-auto">
        <AvisosDoClube clube={c} className="mx-4 mt-4 lg:mx-5" />
        <div className="material-mesa grid grid-cols-[minmax(0,1fr)] gap-8 px-4 py-5 lg:px-5 @min-[46rem]/material:grid-cols-[minmax(0,1fr)_18rem] @min-[46rem]/material:gap-7">
          <div className="flex min-w-0 flex-col gap-5">
            <div className="flex min-w-0 items-start gap-3">
              <TipoMaterial tipo={m.tipo} />
              <div className="flex min-w-0 flex-col gap-1">
                <p className="t-legenda">
                  {m.tipo === "pdf" ? "PDF" : "YouTube"} · {sala.nome}
                </p>
                <h1 className="t-titulo">{m.titulo}</h1>
              </div>
            </div>
            {ehTextoDoZip ? (
              <LeitorGrupo clube={c} material={m} membro={membro} podeMarcar={membro && !arquivado} aoVivoInicial={aoVivo} />
            ) : m.tipo === "youtube" ? (
              <PreviaVideo clubeId={c.id} material={m} guardar={membro && !arquivado} />
            ) : (
              <PdfAvulso />
            )}
          </div>
          <aside className="flex min-w-0 flex-col gap-8 @min-[46rem]/material:border-l @min-[46rem]/material:border-linha-sutil @min-[46rem]/material:pl-6" data-conversa-material>
            {medido && membro && <OndeCadaUm clube={c} material={m} visitante={visitante} />}
            <Comentarios
              clube={c}
              materialId={m.id}
              comentarios={m.comentarios}
              bloqueado={arquivado || visitante}
              aoMudarRascunho={(t) => {
                rascunho.current = t;
              }}
            />
          </aside>
        </div>
      </div>
    </div>
  );
}

function PreviaVideo({ clubeId, material: m, guardar }: { clubeId: string; material: Material; guardar: boolean }) {
  const guardarProgresso = useGuardarProgresso(clubeId, m.id);
  const visto = !!m.duracao && (m.progresso?.[EU] ?? 0) >= m.duracao;
  const id = idDoYoutube(m.url);
  const fontes = id && !id.startsWith("demo") ? [`https://i.ytimg.com/vi/${id}/hqdefault.jpg`] : []; // o link do zip é de demonstração
  return (
    <div className="flex flex-col gap-3">
      <a
        href={m.url ?? undefined}
        target="_blank"
        rel="noreferrer"
        aria-label={`Abrir material: ${m.titulo}`}
        className="group relative block aspect-video overflow-hidden rounded-painel bg-[#141018] shadow-suave"
      >
        <ImgVideo fontes={fontes} titulo={m.titulo} />
        <span className="absolute inset-0 flex items-end justify-end p-4 transition-colors group-hover:bg-black/10">
          <span className="inline-flex size-14 items-center justify-center rounded-full bg-white/92 text-[#141018] shadow-lg transition-transform group-hover:scale-105">
            <Play size={22} fill="currentColor" aria-hidden />
          </span>
        </span>
        <span className="absolute top-3 left-3 rounded-full bg-black/55 px-2.5 py-1 text-[11.5px] font-medium text-white">Abre no YouTube {/* proposta de texto */}</span>
      </a>
      {guardar && m.duracao && m.progresso && (
        <button
          type="button"
          aria-pressed={visto}
          onClick={() => guardarProgresso(visto ? 0 : m.duracao!, "definir")}
          className={cn(btn.secundario, "h-10 self-start text-[13px]", visto && "text-primary")}
        >
          <Check size={15} aria-hidden /> {visto ? "Assistido" : "Marcar como assistido"} {/* proposta de texto */}
        </button>
      )}
    </div>
  );
}

function PdfAvulso() {
  return (
    <p className="t-legenda rounded-painel border border-dashed border-linha-sutil px-5 py-10 text-center text-[14px] text-balance">
      PDF enviado nesta aba. Ele abre em “Abrir material”. {/* proposta de texto */}
    </p>
  );
}
