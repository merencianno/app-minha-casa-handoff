"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { AREAS, LIMITES, type AreaSlug, type EstudoNoPerfil } from "../../forum/_dados/forum";
import { PontoArea } from "../../forum/_ui/Colunas";
import { btnPrimario } from "../../forum/_ui/Post";
import { PONTES } from "../../_casca/rotas";
import { CADERNO, NAO_PUBLICAVEL, ROTULO_DO_STATUS, type TextoDoCaderno } from "../_dados/caderno";

/* "Publicar um estudo": escolher o texto do caderno do Charlie e decidir o que o outro vê (Apenas o
   texto · Na íntegra) e onde aparece. Chamado do Perfil e do Charlie (ponte ?publicar=<texto>). */

const textoPorId = (id?: string | null) => CADERNO.flatMap((c) => c.textos).find((t) => t.id === id);

export function PublicarEstudo({
  aberto,
  aoFechar,
  inicial,
  aoPublicar,
}: {
  aberto: boolean;
  aoFechar: () => void;
  /** texto já escolhido (vindo do Charlie) */
  inicial?: string | null;
  aoPublicar: (e: EstudoNoPerfil, areaSlug: AreaSlug | null) => void;
}) {
  const [texto, setTexto] = useState<TextoDoCaderno | undefined>(() => textoPorId(inicial));
  const [escopo, setEscopo] = useState<"texto" | "completo">("texto");
  const [onde, setOnde] = useState<"perfil" | "area">("perfil");
  const [area, setArea] = useState<AreaSlug | "">("");
  const [titulo, setTitulo] = useState("");
  const [chamada, setChamada] = useState("");

  useEffect(() => {
    if (aberto) {
      const t = textoPorId(inicial);
      setTexto(t && t.status !== "publico" && t.status !== "nao-publicavel" ? t : undefined);
    }
  }, [aberto, inicial]);

  useEffect(() => {
    if (!texto) return;
    setTitulo(texto.titulo.slice(0, LIMITES.tituloDaPublicacao));
    setChamada((texto.desc ?? "").slice(0, LIMITES.chamadaDaPublicacao));
    setArea(texto.areaSlug as AreaSlug);
  }, [texto]);

  const pronto = !!texto && titulo.trim().length > 0 && (onde === "perfil" || !!area);

  const publicar = () => {
    if (!texto || !pronto) return;
    aoPublicar(
      {
        id: texto.id,
        areaSlug: (area || texto.areaSlug) as AreaSlug,
        titulo: titulo.trim(),
        chamada: chamada.trim(),
        escopo,
        tempoLeituraMin: Math.max(1, texto.tempoLeituraMin),
        atualizadoMin: 0,
        capa: null,
      },
      onde === "area" && area ? area : null,
    );
  };

  const radio = (on: boolean) =>
    cn(
      "flex w-full items-start gap-3 rounded-controle-lg px-3.5 py-3 text-left transition-[background-color,box-shadow]",
      on ? "bg-card shadow-[0_0_0_1.5px_var(--destaque),var(--sombra-1)]" : "bg-controle-sec hover:bg-controle-sec-hover",
    );
  const marca = (on: boolean) => (
    <span
      aria-hidden
      className={cn(
        "mt-0.5 inline-flex size-[18px] shrink-0 items-center justify-center rounded-full border",
        on ? "border-destaque bg-destaque text-primary-foreground" : "border-foreground/25",
      )}
    >
      {on && <Check size={11} strokeWidth={3} />}
    </span>
  );

  return (
    <Dialog open={aberto} onOpenChange={(v) => !v && aoFechar()}>
      <DialogContent
        showCloseButton={false}
        className="vidro-casa-espesso flex max-h-[min(88dvh,820px)] flex-col gap-0 overflow-hidden rounded-painel-lg p-0 max-sm:inset-0 max-sm:h-dvh max-sm:max-h-none max-sm:max-w-none max-sm:translate-0 max-sm:rounded-none sm:max-w-[600px] [&_h3]:m-0 [&_h4]:m-0 [&_p]:m-0 [&_ol]:m-0 [&_ol]:list-none [&_ol]:p-0 [&_ul]:m-0 [&_ul]:list-none [&_ul]:p-0 [&_input]:font-[inherit] [&_select]:font-[inherit] [&_textarea]:font-[inherit]"
      >
        <div className="flex shrink-0 items-center gap-2 border-b border-linha-sutil px-5 py-4">
          {texto && (
            <button
              type="button"
              onClick={() => setTexto(undefined)}
              aria-label="Qual texto você quer publicar?"
              className="-ml-2 inline-flex size-8 items-center justify-center rounded-full text-ink-body hover:bg-item-hover"
            >
              <ArrowLeft size={17} aria-hidden />
            </button>
          )}
          <DialogTitle className="t-subtitulo flex-1">Publicar um estudo</DialogTitle>
          <DialogDescription className="sr-only">Ele continua no seu caderno. A estante mostra o que estiver escrito nele.</DialogDescription>
          <button
            type="button"
            onClick={aoFechar}
            aria-label="Fechar"
            className="inline-flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-item-hover hover:text-foreground"
          >
            <X size={17} aria-hidden />
          </button>
        </div>

        {!texto ? (
          <>
            <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-5 py-5">
              <div className="flex flex-col gap-1">
                <h3 className="font-display text-[22px] leading-tight font-medium tracking-[-0.01em]">Qual texto você quer publicar?</h3>
                <p className="t-legenda">Ele continua no seu caderno. A estante mostra o que estiver escrito nele.</p>
              </div>
              {CADERNO.map((c) => (
                <section key={c.colecao} className="flex flex-col gap-1">
                  <h4 className="t-rotulo">{c.colecao}</h4>
                  <ul className="flex flex-col">
                    {c.textos.map((t) => {
                      const livre = t.status === "publicavel" || t.status === "privado";
                      return (
                        <li key={t.id}>
                          <button
                            type="button"
                            disabled={!livre}
                            onClick={() => setTexto(t)}
                            className="-mx-2 flex w-[calc(100%+1rem)] items-start gap-3 rounded-controle-lg bg-transparent px-2 py-2.5 text-left transition-colors enabled:hover:bg-item-hover disabled:cursor-default"
                          >
                            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                              <span className={cn("t-card", !livre && "text-muted-foreground")}>{t.titulo}</span>
                              {t.status === "nao-publicavel" ? (
                                <span className="t-legenda">{NAO_PUBLICAVEL}</span>
                              ) : (
                                t.desc && <span className="line-clamp-1 t-legenda">{t.desc}</span>
                              )}
                            </span>
                            <span
                              className={cn(
                                "mt-0.5 inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-[11.5px] font-medium",
                                t.status === "publicavel" && "bg-[#e3efe7] text-[#2f6a4a]",
                                t.status === "privado" && "bg-controle-sec text-ink-body",
                                t.status === "publico" && "bg-destaque-suave text-destaque",
                                t.status === "nao-publicavel" && "border border-dashed border-foreground/20 text-muted-foreground",
                              )}
                            >
                              {ROTULO_DO_STATUS[t.status]}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
            <div className="flex shrink-0 items-center justify-end border-t border-linha-sutil px-5 py-3.5">
              <Link href={PONTES.caderno} className="text-[13.5px] font-medium text-destaque underline-offset-4 hover:underline">
                Abrir o caderno
              </Link>
            </div>
          </>
        ) : (
          <>
            <div className="flex min-h-0 flex-1 flex-col gap-7 overflow-y-auto px-5 py-5">
              <p className="t-legenda">
                <span className="font-medium text-foreground">{texto.titulo}</span> · {ROTULO_DO_STATUS[texto.status]}
              </p>

              <section className="flex flex-col gap-2.5">
                <h3 className="t-rotulo text-foreground">O que o outro vê</h3>
                <div role="radiogroup" aria-label="O que o outro vê" className="flex flex-col gap-2">
                  {(
                    [
                      ["texto", "Apenas o texto", "O texto e os seus grifos."],
                      ["completo", "Na íntegra", "É como emprestar o caderno aberto: o texto, os grifos, as notas de margem e os comentários."],
                    ] as const
                  ).map(([id, nome, desc]) => (
                    <button key={id} type="button" role="radio" aria-checked={escopo === id} onClick={() => setEscopo(id)} className={radio(escopo === id)}>
                      {marca(escopo === id)}
                      <span className="flex flex-col gap-0.5">
                        <span className="text-[14.5px] font-medium">{nome}</span>
                        <span className="text-[13px] leading-snug text-muted-foreground">{desc}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </section>

              <section className="flex flex-col gap-2.5">
                <h3 className="t-rotulo text-foreground">Onde ela aparece</h3>
                <div role="radiogroup" aria-label="Onde ela aparece" className="grid gap-2 sm:grid-cols-2">
                  {(
                    [
                      ["perfil", "Só no meu perfil"],
                      ["area", "No meu perfil e em…"],
                    ] as const
                  ).map(([id, nome]) => (
                    <button key={id} type="button" role="radio" aria-checked={onde === id} onClick={() => setOnde(id)} className={radio(onde === id)}>
                      {marca(onde === id)}
                      <span className="text-[14.5px] font-medium">{nome}</span>
                    </button>
                  ))}
                </div>
                {onde === "area" && (
                  <label className="flex h-11 items-center gap-2 rounded-controle-lg bg-card px-3 shadow-suave focus-within:shadow-[0_0_0_1px_var(--ring)]">
                    <PontoArea slug={area || undefined} />
                    <select
                      value={area}
                      data-sem-anel
                      onChange={(e) => setArea(e.target.value as AreaSlug)}
                      aria-label="Escolha a área"
                      className="h-full min-w-0 flex-1 bg-transparent text-[14px] outline-none"
                    >
                      <option value="">Escolha a área</option>
                      {AREAS.map((a) => (
                        <option key={a.slug} value={a.slug}>
                          {a.nome}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </section>

              <section className="flex flex-col gap-3">
                <label className="flex flex-col gap-1.5">
                  <span className="flex items-baseline justify-between text-[13px] font-medium">
                    Título
                    <span className="num font-normal text-muted-foreground">
                      {titulo.length} / {LIMITES.tituloDaPublicacao}
                    </span>
                  </span>
                  <input
                    value={titulo}
                    maxLength={LIMITES.tituloDaPublicacao}
                    onChange={(e) => setTitulo(e.target.value)}
                    className="h-11 rounded-controle-lg bg-card px-3 font-display text-[16px] shadow-suave outline-none focus:shadow-[0_0_0_1px_var(--ring)]"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="flex items-baseline justify-between text-[13px] font-medium">
                    Chamada
                    <span className="num font-normal text-muted-foreground">
                      {chamada.length} / {LIMITES.chamadaDaPublicacao}
                    </span>
                  </span>
                  <textarea
                    value={chamada}
                    rows={3}
                    maxLength={LIMITES.chamadaDaPublicacao}
                    onChange={(e) => setChamada(e.target.value)}
                    className="resize-none rounded-controle-lg bg-card px-3 py-2.5 text-[14.5px] leading-[1.5] shadow-suave outline-none focus:shadow-[0_0_0_1px_var(--ring)]"
                  />
                </label>
              </section>
            </div>
            <div className="flex shrink-0 items-center justify-between gap-3 border-t border-linha-sutil px-5 py-3.5">
              <Link href={PONTES.estudo(texto.id)} className="text-[13.5px] font-medium text-destaque underline-offset-4 hover:underline">
                No Charlie
              </Link>
              <button type="button" disabled={!pronto} onClick={publicar} className={btnPrimario}>
                Publicar este estudo
              </button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
