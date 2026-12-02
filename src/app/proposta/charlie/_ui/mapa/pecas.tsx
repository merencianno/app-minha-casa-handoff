"use client";

import { useRef } from "react";
import { toast } from "sonner";
import { Link2, ListTree, MessageSquareText, MoveHorizontal, Network, StickyNote, X } from "lucide-react";
import { imagemDoNo, limparTextoDoNo, travessaoNoCampo, travessaoNoTexto } from "./modelo";

/* Peças comuns do mapa mental e da linha do tempo (T-024, lote G, item 7): o balão do "Texto do nó" e o de link,
   imagem e vídeo, com os textos literais do zip (`mmnotepop`). */

export type Posicao = { left: number; top: number };

/** Ícones coloridos do zip para imagem e vídeo no nó. */
export function IconeImagem() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden>
      <defs>
        <clipPath id="mmimgclip">
          <rect x="3" y="4.5" width="18" height="15" rx="3.2" />
        </clipPath>
      </defs>
      <rect x="3" y="4.5" width="18" height="15" rx="3.2" fill="#82b6e4" />
      <g clipPath="url(#mmimgclip)">
        <path d="M1.5 20.5l6.6-7.4 4.5 5.1 2.9-3.3 6.5 5.6v1H1.5Z" fill="#5ea36c" />
      </g>
      <circle cx="16.2" cy="9.3" r="2.2" fill="#f2c14e" />
    </svg>
  );
}
export function IconeVideo() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden>
      <rect x="2.5" y="5" width="19" height="14" rx="4" fill="#e1463c" />
      <path d="M10.2 8.7l5.8 3.3-5.8 3.3Z" fill="var(--doc-fundo, #fff)" />
    </svg>
  );
}

/** Selo das gerações de exemplo (a I.A desta proposta não chama modelo nenhum). */
export function SeloExemplo({ titulo }: { titulo?: string }) {
  return (
    <span className="mmselo" title={titulo}>
      I.A de exemplo {/* proposta de texto */}
    </span>
  );
}

/** Explica, depois de gerar, o que a I.A de exemplo fez de verdade (como o "Texto inteligente" do PDF). */
export function avisarGeracaoDeExemplo(oque: "mapa" | "linha") {
  // proposta de texto: a I.A é de exemplo (no zip, a do mapa estava desligada; a da linha do tempo nem existia)
  toast(oque === "mapa" ? "Mapa de exemplo" : "Linha do tempo de exemplo", {
    description:
      oque === "mapa"
        ? "Montado no navegador com os títulos (H1–H3), as listas e os trechos marcados do texto. A leitura por I.A é simulada nesta proposta."
        : "Montada no navegador com as datas escritas no texto (anos, meses, dias, a.C. e períodos). A leitura por I.A é simulada nesta proposta.",
    duration: 9000,
  });
}

export const DICA_SELO = "Nesta proposta, a geração não chama I.A: monta o resultado a partir do próprio texto."; // proposta de texto

/** "Texto do nó": título, negrito/itálico/sublinhado e o corpo. Em leitura, só mostra. */
export function BalaoTexto({
  pos,
  titulo,
  html,
  rotulo = "Texto do nó",
  soLeitura,
  aoSalvar,
  salvarRef,
}: {
  pos: Posicao;
  titulo: string;
  html: string;
  rotulo?: string;
  soLeitura?: boolean;
  aoSalvar: (r: { titulo: string; html: string } | null) => void;
  /** O pai fecha o balão salvando (clique fora, outro nó), como o zip. */
  salvarRef?: React.RefObject<(() => void) | null>;
}) {
  const corpo = useRef<HTMLDivElement>(null);
  const tit = useRef<HTMLInputElement>(null);
  const salvar = () => {
    if (soLeitura) return aoSalvar(null);
    const h = limparTextoDoNo(corpo.current?.innerHTML ?? "").replace(/<br>\s*$/i, "").trim();
    aoSalvar({ titulo: (tit.current?.value ?? "").trim(), html: h });
  };
  if (salvarRef) salvarRef.current = salvar;
  return (
    <div className="mmhud mmnotepop" style={{ left: pos.left, top: pos.top }} onPointerDown={(e) => e.stopPropagation()} role="dialog" aria-label={rotulo}>
      <div className="mmnotehead">
        <MessageSquareText size={12} aria-hidden />
        <strong className="mmnoterotulo">{rotulo}</strong>
        {!soLeitura && (
          <span className="flex gap-px" onMouseDown={(e) => e.preventDefault()}>
            {(
              [
                ["bold", "B", "Negrito"],
                ["italic", "I", "Itálico"],
                ["underline", "U", "Sublinhado"],
              ] as const
            ).map(([c, l, t]) => (
              <button key={c} type="button" className={`mbtn mmbiu mmbiu-${l}`} title={t} aria-label={t} onClick={() => document.execCommand(c)}>
                {l}
              </button>
            ))}
          </span>
        )}
        <button type="button" className="mbtn" title={soLeitura ? "Fechar" : "Salvar e fechar"} aria-label={soLeitura ? "Fechar" : "Salvar e fechar"} onClick={salvar}>
          <X size={12} aria-hidden />
        </button>
      </div>
      {soLeitura ? (
        <>
          {titulo && <p className="mmnotetitle">{titulo}</p>}
          <div className="mmnotesep" />
          <div className="mmnotebody" dangerouslySetInnerHTML={{ __html: limparTextoDoNo(html) }} />
        </>
      ) : (
        <>
          <input
            ref={tit}
            className="mmnotetitle"
            placeholder="Título do texto"
            defaultValue={titulo}
            data-sem-anel
            onKeyDown={(e) => {
              e.stopPropagation();
              if (travessaoNoCampo(e)) return;
              if (e.key === "Enter") corpo.current?.focus();
              if (e.key === "Escape") salvar();
            }}
          />
          <div className="mmnotesep" />
          <div
            ref={(el) => {
              corpo.current = el;
              if (el && el.dataset.init !== "1") {
                el.innerHTML = limparTextoDoNo(html);
                el.dataset.init = "1";
                setTimeout(() => el.focus(), 0);
              }
            }}
            className="mmnotebody"
            contentEditable
            suppressContentEditableWarning
            data-sem-anel
            data-vazio="Escreva o texto…"
            onKeyDown={(e) => {
              e.stopPropagation();
              if (!travessaoNoTexto(e) && e.key === "Escape") salvar();
            }}
          />
          <div className="mmnotefoot">
            <button type="button" className="mmok" onClick={salvar}>
              OK
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export type TipoMidia = "link" | "image" | "video";

/** "Link do nó", "Imagem do nó" e "Vídeo do nó": a URL e, na imagem, arquivo ou Ctrl+V. */
export function BalaoMidia({
  pos,
  tipo,
  valor,
  rotulos = { link: "Link do nó", image: "Imagem do nó", video: "Vídeo do nó" },
  aoAplicar,
  aoFechar,
  aoAviso,
}: {
  pos: Posicao;
  tipo: TipoMidia;
  valor: string;
  rotulos?: Record<TipoMidia, string>;
  /** null = remover */
  aoAplicar: (v: string | null) => void;
  aoFechar: () => void;
  aoAviso: (m: string) => void;
}) {
  const campo = useRef<HTMLInputElement>(null);
  const arquivo = useRef<HTMLInputElement>(null);
  const aplicar = (remover: boolean) => {
    const v = remover ? "" : (campo.current?.value ?? "").trim();
    aoAplicar(v && v !== "https://" ? v : null);
  };
  const usarArquivo = async (f: File | null | undefined) => {
    if (!f || tipo !== "image") return;
    const d = await imagemDoNo(f);
    if (d === "grande") return aoAviso("Essa imagem é grande demais para guardar no mapa. Escolha uma menor.");
    if (d) aoAplicar(d);
  };
  return (
    <div
      className="mmhud mmnotepop"
      style={{ left: pos.left, top: pos.top, width: 330 }}
      onPointerDown={(e) => e.stopPropagation()}
      onPaste={(e) => {
        if (tipo !== "image") return;
        const it = [...(e.clipboardData?.items ?? [])].find((i) => i.type.startsWith("image/"));
        if (it) {
          e.preventDefault();
          void usarArquivo(it.getAsFile());
        }
      }}
      role="dialog"
      aria-label={rotulos[tipo]}
    >
      <div className="mmnotehead">
        {tipo === "link" ? <Link2 size={12} aria-hidden /> : tipo === "video" ? <IconeVideo /> : <IconeImagem />}
        <strong className="mmnoterotulo">{rotulos[tipo]}</strong>
        <button type="button" className="mbtn" title="Fechar sem aplicar" aria-label="Fechar sem aplicar" onClick={aoFechar}>
          <X size={12} aria-hidden />
        </button>
      </div>
      <div className="px-[18px] pt-2 pb-1">
        <input
          ref={campo}
          className="mmurlinput"
          autoFocus
          placeholder={tipo === "video" ? "https:// — YouTube ou Vimeo" : "https://"}
          defaultValue={valor.startsWith("data:") ? "" : valor}
          onFocus={(e) => e.target.select()}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === "Enter") aplicar(false);
            if (e.key === "Escape") aoFechar();
          }}
          data-sem-anel
        />
        {tipo === "image" && (
          <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
            <button type="button" className="mmacao" onClick={() => arquivo.current?.click()}>
              Buscar arquivo…
            </button>
            <span className="mmfraco">ou cole uma imagem com Ctrl+V</span>
            <input
              ref={arquivo}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                void usarArquivo(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </div>
        )}
      </div>
      <div className="mmnotefoot gap-2">
        {valor && (
          <button type="button" className="mmacao mmremover" onClick={() => aplicar(true)}>
            Remover
          </button>
        )}
        <button type="button" className="mmok" onClick={() => aplicar(false)}>
          OK
        </button>
      </div>
    </div>
  );
}

export type VistaEstudo = "mapa" | "topicos" | "linha";
export const ehVista = (v: string | null | undefined): v is VistaEstudo => v === "mapa" || v === "topicos" || v === "linha";

/** As três leituras do mesmo mapa (§146, o "Map view ▾" do MindMeister): Mapa, Tópicos (lista) e Linha do tempo.
    Mora na ilha de baixo à direita, junto do zoom. */
export function SeletorVista({ vista, aoMudar }: { vista: VistaEstudo; aoMudar: (v: VistaEstudo) => void }) {
  const itens: [VistaEstudo, string, React.ReactNode][] = [
    ["mapa", "Mapa", <Network key="m" size={16} strokeWidth={1.7} aria-hidden />],
    ["topicos", "Tópicos" /* texto proposto (especificação §7) */, <ListTree key="t" size={16} strokeWidth={1.7} aria-hidden />],
    ["linha", "Linha do tempo", <MoveHorizontal key="l" size={16} strokeWidth={1.7} aria-hidden />],
  ];
  return (
    <div className="mmvistas" role="radiogroup" aria-label="Vista">
      {itens.map(([v, nome, icone]) => (
        <button key={v} type="button" role="radio" aria-checked={vista === v} title={nome} onClick={() => aoMudar(v)}>
          {icone}
          <span className="mmvista-nome">{nome}</span>
        </button>
      ))}
    </div>
  );
}

/** A nota do tópico (uma só, §146): negrito, itálico e sublinhado; o trecho de origem do texto, quando o tópico veio
    do estudo, aparece em cima. Em leitura, só mostra. */
export function BalaoNota({
  pos,
  html,
  origem,
  soLeitura,
  aoSalvar,
  salvarRef,
}: {
  pos: Posicao;
  html: string;
  origem?: string | null;
  soLeitura?: boolean;
  aoSalvar: (html: string | null) => void;
  salvarRef?: React.RefObject<(() => void) | null>;
}) {
  const corpo = useRef<HTMLDivElement>(null);
  const salvar = () => {
    if (soLeitura) return aoSalvar(null);
    const h = limparTextoDoNo(corpo.current?.innerHTML ?? "").replace(/<br>\s*$/i, "").trim();
    aoSalvar(h.replace(/<[^>]+>/g, "").trim() ? h : "");
  };
  if (salvarRef) salvarRef.current = salvar;
  return (
    <div className="mmhud mmnotepop" style={{ left: pos.left, top: pos.top }} onPointerDown={(e) => e.stopPropagation()} role="dialog" aria-label="Nota do tópico">
      <div className="mmnotehead">
        <StickyNote size={13} aria-hidden />
        <strong className="mmnoterotulo">Nota{/* texto proposto */}</strong>
        {!soLeitura && (
          <span className="flex gap-px" onMouseDown={(e) => e.preventDefault()}>
            {(
              [
                ["bold", "B", "Negrito (Ctrl+B)"],
                ["italic", "I", "Itálico (Ctrl+I)"],
                ["underline", "U", "Sublinhado (Ctrl+U)"],
              ] as const
            ).map(([c, l, t]) => (
              <button key={c} type="button" className={`mbtn mmbiu mmbiu-${l}`} title={t} aria-label={t} onClick={() => document.execCommand(c)}>
                {l}
              </button>
            ))}
          </span>
        )}
        <button type="button" className="mbtn" title={soLeitura ? "Fechar" : "Salvar e fechar (Esc)"} aria-label={soLeitura ? "Fechar" : "Salvar e fechar"} onClick={salvar}>
          <X size={14} aria-hidden />
        </button>
      </div>
      {origem && (
        <blockquote className="mmorigem">
          <span className="mmorigem-rotulo">Trecho de origem</span>“{origem}”
        </blockquote>
      )}
      {soLeitura ? (
        <div className="mmnotebody" dangerouslySetInnerHTML={{ __html: limparTextoDoNo(html) || "<p></p>" }} />
      ) : (
        <div
          ref={(el) => {
            corpo.current = el;
            if (el && el.dataset.init !== "1") {
              el.innerHTML = limparTextoDoNo(html);
              el.dataset.init = "1";
              setTimeout(() => el.focus(), 0);
            }
          }}
          className="mmnotebody"
          contentEditable
          suppressContentEditableWarning
          data-sem-anel
          role="textbox"
          aria-multiline="true"
          aria-label="Texto da nota"
          data-vazio="Escreva a nota…"
          onKeyDown={(e) => {
            e.stopPropagation();
            if (!travessaoNoTexto(e) && e.key === "Escape") salvar();
          }}
        />
      )}
    </div>
  );
}
