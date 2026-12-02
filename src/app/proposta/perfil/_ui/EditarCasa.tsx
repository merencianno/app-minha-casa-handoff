"use client";

import { useId, useRef, useState } from "react";
import { Camera, Check, Move, Shuffle, X } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";
import { IconeVivo } from "@/components/casa";
import { Dialog, DialogClose, DialogDescription, DialogOverlay, DialogPortal, DialogTitle } from "@/components/ui/dialog";
import { AUTORES, EU_ID } from "../../forum/_dados/forum";
import { ADecidir } from "../../forum/_ui/ADecidir";
import { btnFantasma } from "../../forum/_ui/Post";
import { CASA_PADRAO, COMBINACOES, RESERVADOS, tresCores, type Casa } from "./casa";
import { CapaDaCasa, FotoDaPessoa } from "./CapaDaCasa";
import { BIO_MAX, lerImagem, mudarIdentidade, useIdentidade } from "./identidade";
import "./perfil.css";

/* "Editar minha casa" na linha do X (T-024, item 49, ideia 01 "Capa e coluna", §84): um modal de vidro no centro,
   com a capa e a foto editáveis no topo, a identidade (nome, @ e bio) e as quatro linhas de aparência, rótulo à
   esquerda e controle à direita. A aparência, a capa e a foto mudam o perfil ao vivo (o fundo não desfoca); nome, @ e
   bio entram no "Concluir", o único botão de salvar (no lugar de "Salvar identidade" + "Concluir"). No celular, tela
   cheia. Textos literais do código; os novos levam "texto proposto (§84)". */

function Segmentos<T extends string>({ valor, opcoes, aoMudar, rotulo }: { valor: T; opcoes: [T, string][]; aoMudar: (v: T) => void; rotulo: string }) {
  return (
    <div role="radiogroup" aria-label={rotulo} className="inline-grid w-full auto-cols-fr grid-flow-col gap-0.5 rounded-full bg-controle-sec p-0.5 sm:w-auto">
      {opcoes.map(([id, nome]) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={valor === id}
          onClick={() => aoMudar(id)}
          className={cn(
            "h-8 rounded-full px-3 text-[13px] whitespace-nowrap transition-[background-color,color,box-shadow] duration-(--dur-base)",
            valor === id ? "bg-card font-medium text-foreground shadow-suave" : "bg-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          {nome}
        </button>
      ))}
    </div>
  );
}

/** Uma linha de aparência: rótulo (e a legenda) à esquerda, controle à direita; no celular, um embaixo do outro. */
function Linha({ titulo, texto, children, embaixo }: { titulo: string; texto?: string; children: React.ReactNode; embaixo?: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 border-t border-linha-sutil py-4">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <div className="flex flex-col gap-0.5">
          <h3 className="text-[14.5px] font-medium text-foreground">{titulo}</h3>
          {texto && <p className="t-legenda">{texto}</p>}
        </div>
        {children}
      </div>
      {embaixo}
    </section>
  );
}

/** Campo no jeito do X: o rótulo dentro da caixa, em cima do valor. */
function Campo({
  id,
  rotulo,
  ajuda,
  contador,
  prefixo,
  children,
}: {
  id: string;
  rotulo: string;
  ajuda?: React.ReactNode;
  contador?: string;
  prefixo?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className="group flex cursor-text flex-col gap-0.5 rounded-controle-lg border border-input px-3 pt-2 pb-2 transition-[border-color,box-shadow] focus-within:border-ring focus-within:shadow-[0_0_0_1px_var(--ring)]"
      >
        <span className="flex items-center justify-between gap-3 text-[12.5px] text-muted-foreground group-focus-within:text-destaque">
          {rotulo}
          {contador && (
            <span className="num" aria-hidden>
              {contador}
            </span>
          )}
        </span>
        <span className="flex items-baseline">
          {prefixo && <span className="text-[15px] text-muted-foreground">{prefixo}</span>}
          {children}
        </span>
      </label>
      {ajuda}
    </div>
  );
}

function situacaoDoArroba(a: string, atual: string): { ok: boolean; texto: string | null } {
  if (a === atual) return { ok: false, texto: null };
  if (!/^[a-z0-9._]{3,20}$/.test(a)) return { ok: false, texto: null };
  if (RESERVADOS.includes(a.replace(/[._]/g, ""))) return { ok: false, texto: "Esse nome é da casa e não pode ser de ninguém." };
  if (AUTORES.some((x) => x.id !== EU_ID && x.arroba === a)) return { ok: false, texto: "Esse @ já pertence a outra pessoa." };
  return { ok: true, texto: "Este @ está disponível." };
}

const botaoNaCapa =
  "pressionar inline-flex size-11 items-center justify-center rounded-full bg-black/45 text-white ring-1 ring-white/25 backdrop-blur-md transition-colors hover:bg-black/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

type Props = {
  aberto: boolean;
  aoFechar: () => void;
  casa: Casa;
  aoMudar: (c: Casa) => void;
  posicao: number;
  aoMoverCapa: (y: number) => void;
  aoEscolherCapa: (arquivo: File) => void;
  /** para onde o foco volta ao fechar (o botão que abriu) */
  retorno?: React.RefObject<HTMLElement | null>;
};

export function EditarCasa(props: Props) {
  return (
    <Dialog open={props.aberto} onOpenChange={(v) => !v && props.aoFechar()}>
      <DialogPortal>
        {/* sem desfoque: o perfil atrás continua nítido e mostra a mudança ao vivo */}
        <DialogOverlay className="bg-black/35 supports-backdrop-filter:backdrop-blur-none" />
        <DialogPrimitive.Content
          data-slot="dialog-content"
          data-editar-casa
          onCloseAutoFocus={(e) => {
            if (!props.retorno?.current) return;
            e.preventDefault();
            props.retorno.current.focus();
          }}
          className={cn(
            "vidro-casa-espesso fixed inset-0 z-50 flex flex-col overflow-hidden text-foreground outline-none",
            "sm:inset-auto sm:top-1/2 sm:left-1/2 sm:max-h-[min(860px,calc(100dvh-3rem))] sm:w-[min(640px,calc(100vw-2rem))] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-[24px]",
            "data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-[0.97] data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-[0.97]",
            "[&_h3]:m-0 [&_p]:m-0 [&_input]:font-[inherit] [&_textarea]:font-[inherit]",
          )}
        >
          <Conteudo {...props} />
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
}

/* Montado só com o modal aberto: o rascunho de nome, @ e bio recomeça a cada abertura (fechar sem "Concluir" descarta). */
function Conteudo({ aoFechar, casa, aoMudar, posicao, aoMoverCapa, aoEscolherCapa }: Props) {
  const eu = useIdentidade();
  const [nome, setNome] = useState(eu.nome);
  const [arroba, setArroba] = useState(eu.arroba);
  const [bio, setBio] = useState(eu.bio);
  const [enquadrando, setEnquadrando] = useState(false);
  const capaInput = useRef<HTMLInputElement>(null);
  const uid = useId();
  const sit = situacaoDoArroba(arroba, eu.arroba);
  const bloqueado = !nome.trim() || (arroba !== eu.arroba && !sit.ok);
  const cores = tresCores(casa.fundo.cores);
  const quantas = casa.fundo.tipo === "halo" ? 2 : 3;
  const mudar = (p: Partial<Casa>) => aoMudar({ ...casa, ...p });
  const mudarCor = (i: number, v: string) => {
    const c = [...cores];
    c[i] = v;
    mudar({ fundo: { ...casa.fundo, cores: c } });
  };
  const concluir = () => {
    if (bloqueado) return;
    mudarIdentidade({ nome: nome.trim(), arroba: sit.ok ? arroba : eu.arroba, bio: bio.trim() });
    aoFechar();
  };

  return (
    <form
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(e) => {
        e.preventDefault();
        concluir();
      }}
    >
      <header className="flex h-16 shrink-0 items-center gap-3 px-3 sm:px-4">
        <DialogClose asChild>
          {/* "Fechar": o mesmo rótulo do fechar do modal do shadcn */}
          <button type="button" aria-label="Fechar" className="inline-flex size-10 items-center justify-center rounded-full bg-transparent text-foreground transition-colors hover:bg-item-hover">
            <X size={20} strokeWidth={1.75} aria-hidden />
          </button>
        </DialogClose>
        <DialogTitle className="m-0 flex-1 font-display text-[20px] leading-tight font-medium tracking-[-0.01em]">Editar minha casa</DialogTitle>
        <DialogDescription className="sr-only">Identidade, capa, cores do fundo e layout dos estudos</DialogDescription>
        <button
          type="submit"
          disabled={bloqueado}
          className="pressionar inline-flex h-9 items-center rounded-full bg-primary px-4 text-[14px] font-semibold text-primary-foreground shadow-botao transition-colors hover:bg-primary-hover disabled:opacity-40"
        >
          Concluir
        </button>
      </header>

      <div data-editar-corpo className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-6 sm:px-6">
        {/* capa + foto, como no topo do perfil */}
        <div className="relative">
          <CapaDaCasa
            img={casa.capa}
            fundo={casa.fundo}
            elementos={casa.elementos}
            enquadrando={enquadrando}
            posicao={posicao}
            aoMover={aoMoverCapa}
            rotulada={false}
            className="aspect-[3/1] rounded-painel"
          >
            {enquadrando ? (
              <button
                type="button"
                aria-label="Editar capa"
                aria-pressed
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => setEnquadrando(false)}
                className={cn(botaoNaCapa, "absolute top-3 right-3")}
              >
                <Check size={19} strokeWidth={2} aria-hidden />
              </button>
            ) : (
              <span className="absolute inset-0 flex items-center justify-center gap-3">
                {casa.capa ? (
                  <>
                    {/* "Trocar a capa": texto proposto (§84) */}
                    <button type="button" aria-label="Trocar a capa" className={botaoNaCapa} onClick={() => capaInput.current?.click()}>
                      <Camera size={19} strokeWidth={1.75} aria-hidden />
                    </button>
                    <button type="button" aria-label="Editar capa" aria-pressed={false} className={botaoNaCapa} onClick={() => setEnquadrando(true)}>
                      <Move size={19} strokeWidth={1.75} aria-hidden />
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => capaInput.current?.click()}
                    className="pressionar inline-flex h-10 items-center gap-2 rounded-full bg-black/45 px-4 text-[13.5px] font-medium text-white ring-1 ring-white/25 backdrop-blur-md hover:bg-black/60"
                  >
                    <Camera size={16} strokeWidth={1.75} aria-hidden /> Adicionar uma capa
                  </button>
                )}
              </span>
            )}
          </CapaDaCasa>
          <input
            ref={capaInput}
            type="file"
            accept="image/*"
            tabIndex={-1}
            aria-hidden
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) aoEscolherCapa(f);
              e.target.value = "";
            }}
          />
        </div>

        <div className="-mt-10 flex items-end gap-3 pl-3 sm:-mt-11 sm:pl-4">
          <span className="relative rounded-full ring-4 ring-[var(--glass-fallback)]">
            <FotoDaPessoa id={EU_ID} foto={eu.foto} tamanho={88} />
          </span>
          {/* "Alterar foto": literal do app original (ios/55-editar-perfil) */}
          <label className="mb-1 inline-flex h-9 cursor-pointer items-center gap-2 rounded-full px-3 text-[14px] font-medium text-destaque transition-colors focus-within:outline-2 focus-within:outline-(--ring) hover:bg-item-hover">
            <Camera size={16} strokeWidth={1.75} aria-hidden />
            Alterar foto
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) mudarIdentidade({ foto: await lerImagem(f) });
              }}
            />
          </label>
        </div>

        {/* Identidade */}
        <section className="mt-6 flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h3 className="text-[14.5px] font-medium text-foreground">Identidade</h3>
            <p className="t-legenda">
              Seu nome e seu @ aparecem em todo o Charlie.
              <ADecidir nota="Diz “em todo o Charlie”; no app novo o nome e o @ valem para a casa inteira (Início, Charlie, Fórum e Perfil)." />
            </p>
          </div>
          <Campo id={`${uid}-nome`} rotulo="Nome de exibição" ajuda={<p id={`${uid}-nome-ajuda`} className="t-legenda px-1">Como você quer ser chamado.</p>}>
            <input
              id={`${uid}-nome`}
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              autoComplete="name"
              aria-describedby={`${uid}-nome-ajuda`}
              aria-invalid={!nome.trim()}
              data-sem-anel
              className="h-7 w-full min-w-0 bg-transparent text-[15px] text-foreground outline-none"
            />
          </Campo>
          <Campo
            id={`${uid}-arroba`}
            rotulo="Seu @ global"
            prefixo="@"
            ajuda={
              sit.texto && (
                <p id={`${uid}-arroba-sit`} role="status" className={cn("px-1 text-[12.5px]", sit.ok ? "text-[#2f9e6a]" : "text-destructive")}>
                  {sit.texto}
                </p>
              )
            }
          >
            <input
              id={`${uid}-arroba`}
              value={arroba}
              maxLength={20}
              onChange={(e) => setArroba(e.target.value.toLowerCase())}
              autoCapitalize="none"
              spellCheck={false}
              aria-describedby={sit.texto ? `${uid}-arroba-sit` : undefined}
              aria-invalid={arroba !== eu.arroba && !sit.ok}
              data-sem-anel
              className="h-7 w-full min-w-0 bg-transparent pl-0.5 text-[15px] text-foreground outline-none"
            />
          </Campo>
          {/* "Bio": texto proposto (§84); a bio de 140 é do modelo do código (§13–14) */}
          <Campo
            id={`${uid}-bio`}
            rotulo="Bio"
            contador={`${bio.length}/${BIO_MAX}`}
            ajuda={
              <p id={`${uid}-bio-conta`} className="sr-only" aria-live="polite">
                {bio.length >= BIO_MAX - 10 ? `${BIO_MAX - bio.length} caracteres restantes` /* texto proposto (§84) */ : ""}
              </p>
            }
          >
            <textarea
              id={`${uid}-bio`}
              value={bio}
              maxLength={BIO_MAX}
              rows={3}
              onChange={(e) => setBio(e.target.value)}
              aria-describedby={`${uid}-bio-conta`}
              data-sem-anel
              className="w-full min-w-0 resize-none bg-transparent py-0.5 text-[15px] leading-[1.5] text-foreground outline-none"
            />
          </Campo>
        </section>

        {/* Aparência: as quatro linhas */}
        <div className="mt-7 flex flex-col">
          <Linha titulo="Capa" texto="Tamanho e formato">
            <Segmentos
              rotulo="Tamanho e formato"
              valor={casa.capaTamanho}
              aoMudar={(v) => mudar({ capaTamanho: v })}
              opcoes={[
                ["caixa", "Na caixa"],
                ["media", "Média"],
                ["faixa", "Faixa inteira"],
              ]}
            />
          </Linha>
          <Linha titulo="Cor dos elementos">
            <Segmentos
              rotulo="Cor dos elementos"
              valor={casa.elementos}
              aoMudar={(v) => mudar({ elementos: v })}
              opcoes={[
                ["claro", "Claro"],
                ["escuro", "Escuro"],
              ]}
            />
          </Linha>
          <Linha
            titulo="Cores do fundo"
            texto="Tipo de degradê"
            embaixo={
              <div className="flex flex-wrap items-center gap-2">
                {(["Principal", "Secundária", "Terciária"] as const).slice(0, quantas).map((rotulo, i) => (
                  <label
                    key={rotulo}
                    className="flex cursor-pointer items-center gap-2 rounded-full bg-controle-sec py-1 pr-3 pl-1 transition-colors focus-within:outline-2 focus-within:outline-(--ring) hover:bg-controle-sec-hover"
                  >
                    <span className="relative size-7 overflow-hidden rounded-full ring-1 ring-foreground/15" style={{ background: cores[i] }}>
                      <input
                        type="color"
                        value={/^#[0-9a-f]{6}$/i.test(cores[i]) ? cores[i] : "#888888"}
                        onChange={(e) => mudarCor(i, e.target.value)}
                        aria-label={rotulo}
                        className="absolute inset-0 size-full cursor-pointer opacity-0"
                      />
                    </span>
                    <span className="text-[13px]">{rotulo}</span>
                  </label>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    const opcoes = COMBINACOES.filter((c) => c[0] !== cores[0]);
                    mudar({ fundo: { ...casa.fundo, cores: opcoes[Math.floor(Math.random() * opcoes.length)] } });
                  }}
                  className={cn(btnFantasma, "rounded-full bg-transparent")}
                >
                  <IconeVivo icone={Shuffle} tamanho={16} anim="girar" />
                  Sortear combinação
                </button>
              </div>
            }
          >
            <Segmentos
              rotulo="Tipo de degradê"
              valor={casa.fundo.tipo}
              aoMudar={(v) => mudar({ fundo: { tipo: v, cores } })}
              opcoes={[
                ["malha", "Malha"],
                ["diagonal", "Diagonal"],
                ["halo", "Halo"],
              ]}
            />
          </Linha>
          <Linha titulo="Layout dos estudos">
            <Segmentos
              rotulo="Layout dos estudos"
              valor={casa.layoutDosEstudos}
              aoMudar={(v) => mudar({ layoutDosEstudos: v })}
              opcoes={[
                ["timeline", "Timeline"],
                ["revista", "Revista"],
                ["colunas", "Três colunas"],
              ]}
            />
          </Linha>
          <div className="border-t border-linha-sutil pt-4">
            <button type="button" onClick={() => aoMudar({ ...CASA_PADRAO, capa: casa.capa })} className={cn(btnFantasma, "-ml-3 rounded-full bg-transparent")}>
              Voltar ao padrão
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
