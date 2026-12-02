"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, Paperclip, X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * O campo de resposta do Figma (§379; Figma q49/q50, "Frame 142", nós 1:1950 e 1:1983): o avatar de 68 com o anel de
 * 4,3 a 12%, 19 até a pílula de 68 (raio 36, fio de 1 a 12%, sem fundo), o texto recuado 26, o placeholder 600 a 32%;
 * à direita o clipe de 26 a 42% e, 12 depois, o selo ".GIF" (62,5 × 30, raio 25,6, fundo e fio a 8%, 500 de 15,3 a
 * 42%), 23,5 da borda. Tudo × --k (0,625 por padrão; o card do Fórum herda o dele). O botão de enviar só aparece quando
 * há texto ou anexo (o pedido da direção no §379); Enter envia, Shift+Enter quebra a linha.
 * O campo é só a forma: quem usa guarda o texto e decide o que enviar.
 */
export function CampoDeResposta({
  texto,
  aoMudar,
  aoEnviar,
  placeholder,
  rotulo,
  avatar,
  pequeno = false,
  campoRef,
  aoEscape,
  gif,
  maxLinhasPx = 168,
  focarAoMontar = false,
  children,
}: {
  texto: string;
  aoMudar: (texto: string, el: HTMLTextAreaElement) => void;
  /** recebe o nome do arquivo anexado, se houver */
  aoEnviar: (anexo?: string) => void;
  placeholder: string;
  rotulo?: string;
  avatar?: React.ReactNode;
  pequeno?: boolean;
  campoRef?: React.RefObject<HTMLTextAreaElement | null>;
  aoEscape?: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  /** o selo .GIF: aberto e o que fazer ao tocar (sem isso, o selo não aparece) */
  gif?: { aberto: boolean; alternar: () => void };
  maxLinhasPx?: number;
  focarAoMontar?: boolean;
  /** o que vem embaixo da pílula (o seletor de GIFs, o contador) */
  children?: React.ReactNode;
}) {
  const proprio = useRef<HTMLTextAreaElement>(null);
  const ref = campoRef ?? proprio;
  const arquivo = useRef<HTMLInputElement>(null);
  const [anexo, setAnexo] = useState<string | null>(null);
  useEffect(() => {
    const ta = ref.current;
    if (!ta) return;
    ta.style.height = "auto";
    /* vazio, o campo fica numa linha (o placeholder longo não abre duas) */
    if (!texto) return;
    ta.style.height = `${Math.min(ta.scrollHeight, maxLinhasPx)}px`;
  }, [texto, ref, maxLinhasPx]);
  useEffect(() => {
    if (focarAoMontar) ref.current?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const pode = !!texto.trim() || !!anexo;
  const enviar = () => {
    if (!pode) return;
    aoEnviar(anexo ?? undefined);
    setAnexo(null);
  };
  return (
    <div className={cn("campo-j", pequeno && "campo-j-pequeno")}>
      {avatar && <span className="campo-j-avatar">{avatar}</span>}
      <div className="flex min-w-0 flex-1 flex-col">
        {anexo && (
          <p className="campo-j-anexo">
            <Paperclip aria-hidden />
            <span className="min-w-0 truncate">{anexo}</span>
            <button type="button" onClick={() => setAnexo(null)} aria-label="Tirar o anexo" className="campo-j-anexo-x">
              <X aria-hidden />
            </button>
          </p>
        )}
        <label className="campo-j-pilula">
          <span className="sr-only">{rotulo ?? placeholder}</span>
          <textarea
            ref={ref}
            data-sem-anel
            rows={1}
            value={texto}
            onChange={(e) => aoMudar(e.target.value, e.target)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                enviar();
              } else if (e.key === "Escape") aoEscape?.(e);
            }}
            placeholder={placeholder}
            data-vazio={texto ? undefined : ""}
            className="campo-j-texto"
          />
          <span className="campo-j-acoes">
            <button type="button" onClick={() => arquivo.current?.click()} aria-label="Anexar um arquivo" className="campo-j-clipe">
              <Paperclip aria-hidden />
            </button>
            <input
              ref={arquivo}
              type="file"
              tabIndex={-1}
              aria-hidden
              className="hidden"
              onChange={(e) => {
                const nome = e.target.files?.[0]?.name;
                if (nome) setAnexo(nome);
                e.target.value = "";
                ref.current?.focus();
              }}
            />
            {gif && (
              <button type="button" onClick={gif.alternar} aria-expanded={gif.aberto} aria-label="Escolher um GIF" className={cn("campo-j-gif", gif.aberto && "campo-j-gif-on")}>
                .GIF
              </button>
            )}
            {pode && (
              <button type="button" onClick={enviar} aria-label="Enviar" className="campo-j-enviar">
                <ArrowUp aria-hidden />
              </button>
            )}
          </span>
        </label>
        {children}
      </div>
    </div>
  );
}
