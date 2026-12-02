"use client";

import { useEffect, useState } from "react";
import {
  BadgeCheck,
  Briefcase,
  CircleHelp,
  Code,
  Cookie,
  FileText,
  Inbox,
  ListFilter,
  Mail,
  Monitor,
  Phone,
  SlidersHorizontal,
  Smartphone,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useGuardado } from "@/components/casa";
import { EU_ID } from "../../../forum/_dados/forum";
import { autor } from "../../../forum/_ui/formato";
import { useForum } from "../../../forum/_ui/estado";
import { Avatar } from "../../../forum/_ui/Pessoa";
import { btnSecundario } from "../../../forum/_ui/Post";
import { EMAIL_SUPORTE, CENTRAL_DE_AJUDA } from "./indice";
import { Cabecalho, Grupo, Interruptor, LinhaControle, LinhaInfo, LinhaInterruptor, LinhaLink, LinhaRota, Segmentos } from "./partes";

/* Notificações, Acessibilidade/exibição/idiomas, Recursos adicionais e as duas seções ocultas.
   Literais do app original, com o print de origem ao lado; o resto é "texto proposto (§72)". */

/* ================================================================ notificações */

export function NotificacoesInicio() {
  return (
    <>
      {/* texto proposto (§72) */}
      <Cabecalho titulo="Notificações" texto="Escolha o que a casa te avisa: respostas, citações, apoios, mensagens e novidades." voltar="" />
      <div className="flex flex-col">
        {/* texto proposto (§72), adaptado do X */}
        <LinhaRota rota="notificacoes/filtros" icone={ListFilter} titulo="Filtros" texto="Escolha os avisos que você quer ver e os que não quer." />
        <LinhaRota rota="notificacoes/preferencias" icone={SlidersHorizontal} titulo="Preferências" texto="Selecione suas preferências por tipo de notificação." />
        {/* literal do app original (ios/54-perfil: "Avisos recebidos", "Aulas novas e recados do suporte") */}
        <LinhaLink href="/proposta/forum/avisos" icone={Inbox} titulo="Notificações recebidas" texto="Aulas novas e recados do suporte" />
      </div>
    </>
  );
}

type Canal = { app: boolean; email: boolean };
type TipoAviso = { id: string; titulo: string; texto: string; padrao: Canal };

/* Títulos: o pedido da direção (respostas, citações, apoios, mensagens, novidades) e o app original
   (ios/54-perfil: "Aulas novas, ao vivo e recados"). Legendas: texto proposto (§72). */
const DO_FORUM: TipoAviso[] = [
  { id: "respostas", titulo: "Respostas", texto: "Quando alguém responde a um post ou a uma resposta sua.", padrao: { app: true, email: false } },
  { id: "citacoes", titulo: "Citações", texto: "Quando alguém cita um texto seu.", padrao: { app: true, email: false } },
  { id: "apoios", titulo: "Apoios", texto: "Quando alguém apoia o que você escreveu.", padrao: { app: true, email: false } },
  { id: "mensagens", titulo: "Mensagens", texto: "Mensagens novas e pedidos de conversa.", padrao: { app: true, email: true } },
];
const DA_CASA: TipoAviso[] = [
  { id: "aulas", titulo: "Aulas novas", texto: "Quando sai uma aula nova.", padrao: { app: true, email: true } },
  { id: "aovivo", titulo: "Ao vivo", texto: "Quando uma transmissão começa.", padrao: { app: true, email: true } },
  { id: "recados", titulo: "Recados do suporte", texto: "Mensagens da equipe da casa.", padrao: { app: true, email: true } },
  { id: "novidades", titulo: "Novidades da casa", texto: "Versões novas do app e o que mudou.", padrao: { app: true, email: false } },
];

export function Preferencias() {
  const [canais, setCanais] = useState<Record<string, Canal>>(() =>
    Object.fromEntries([...DO_FORUM, ...DA_CASA].map((t) => [t.id, t.padrao])),
  );
  const mudar = (id: string, k: keyof Canal, v: boolean) => setCanais((c) => ({ ...c, [id]: { ...c[id]!, [k]: v } }));

  const lista = (titulo: string, tipos: TipoAviso[]) => (
    <Grupo titulo={titulo}>
      <div role="list">
        {tipos.map((t) => (
          <div key={t.id} role="listitem" className="flex items-center gap-4 px-4 py-3 transition-colors hover:bg-item-hover sm:px-6">
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span id={`cfg-n-${t.id}`} className="t-card">
                {t.titulo}
              </span>
              <span className="t-legenda text-pretty">{t.texto}</span>
            </div>
            <div className="grid grid-cols-[56px_56px] justify-items-center">
              <Interruptor ligado={canais[t.id]!.app} aoMudar={(v) => mudar(t.id, "app", v)} rotulo={`${t.titulo} no app`} />
              <Interruptor ligado={canais[t.id]!.email} aoMudar={(v) => mudar(t.id, "email", v)} rotulo={`${t.titulo} por e-mail`} />
            </div>
          </div>
        ))}
      </div>
    </Grupo>
  );

  return (
    <>
      {/* texto proposto (§72) */}
      <Cabecalho titulo="Preferências" texto="Escolha onde cada aviso chega: no app ou por e-mail." voltar="notificacoes" />
      <div aria-hidden className="sticky top-[var(--topo-h)] z-10 flex justify-end bg-background/90 px-4 py-2 backdrop-blur sm:px-6">
        <div className="grid grid-cols-[56px_56px] justify-items-center t-rotulo">
          <span>No app</span>
          <span>E-mail</span>
        </div>
      </div>
      {lista("No Fórum", DO_FORUM)}
      {lista("Da casa", DA_CASA)}
    </>
  );
}

export function Filtros() {
  const [qualidade, setQualidade] = useState(true);
  const [silenciar, setSilenciar] = useState({ novas: false, semFoto: false, desconhecidas: false });
  return (
    <>
      {/* texto proposto (§72), adaptado do X: a tela inteira */}
      <Cabecalho titulo="Filtros" texto="Escolha os avisos que você quer ver e os que não quer." voltar="notificacoes" />
      <LinhaInterruptor
        titulo="Filtro de qualidade"
        texto="Esconde avisos repetidos ou automáticos. Não vale para quem você já conversou ou respondeu há pouco."
        ligado={qualidade}
        aoMudar={setQualidade}
      />
      <Grupo titulo="Avisos silenciados" texto="Silenciar avisos de pessoas:">
        <LinhaInterruptor titulo="Que chegaram ao Fórum há pouco" ligado={silenciar.novas} aoMudar={(v) => setSilenciar((s) => ({ ...s, novas: v }))} />
        <LinhaInterruptor titulo="Sem foto de perfil" ligado={silenciar.semFoto} aoMudar={(v) => setSilenciar((s) => ({ ...s, semFoto: v }))} />
        <LinhaInterruptor
          titulo="Com quem você nunca conversou"
          ligado={silenciar.desconhecidas}
          aoMudar={(v) => setSilenciar((s) => ({ ...s, desconhecidas: v }))}
        />
      </Grupo>
    </>
  );
}

/* ================================================================ acessibilidade */

/* Tema: a mesma chave do botão de modo escuro do Fórum (CascaApp, "casa:tema-forum"). Por enquanto o Fórum e o
   Perfil têm os dois temas (o Perfil desde o item 49 da T-024); as outras frentes seguem TEMA_DA_FRENTE. O evento "storage" avisa a casca na mesma aba,
   se ela passar a ouvir (hoje ela lê a chave quando monta: a troca aparece no Fórum ao recarregar). */
const TEMAS = ["claro", "escuro"] as const;
const FONTES = ["serifa", "sem-serifa"] as const;
const TAMANHOS = ["menor", "padrao", "maior"] as const;
const MOVIMENTO = ["normal", "reduzido"] as const;
const IDIOMAS = ["pt-BR", "en"] as const;

function guardarComAviso<T extends string>(chave: string, guardar: (v: T) => void) {
  return (v: T) => {
    guardar(v);
    try {
      window.dispatchEvent(new StorageEvent("storage", { key: chave, newValue: v }));
    } catch {}
  };
}

/** Reduzir movimento: <html data-movimento="reduzido">, lido pelo movimento.css desta pasta. */
export function useMovimento() {
  const [movimento, setMovimento] = useGuardado<(typeof MOVIMENTO)[number]>("casa:movimento", "normal", MOVIMENTO);
  useEffect(() => {
    document.documentElement.dataset.movimento = movimento;
  }, [movimento]);
  return [movimento, setMovimento] as const;
}

export function Acessibilidade() {
  const f = useForum();
  const [tema, setTema] = useGuardado<(typeof TEMAS)[number]>("casa:tema-forum", "claro", TEMAS);
  const [fonte, setFonte] = useGuardado<(typeof FONTES)[number]>("casa:fonte", "serifa", FONTES);
  const [tamanho, setTamanho] = useGuardado<(typeof TAMANHOS)[number]>("casa:tamanho-texto", "padrao", TAMANHOS);
  const [idioma, setIdioma] = useGuardado<(typeof IDIOMAS)[number]>("casa:idioma", "pt-BR", IDIOMAS);
  const [movimento, setMovimento] = useMovimento();
  const eu = autor(EU_ID);
  const exemplo = f.posts.find((p) => p.autorId === EU_ID) ?? f.posts[0];

  return (
    <>
      {/* texto proposto (§72) */}
      <Cabecalho titulo="Acessibilidade, exibição e idiomas" texto="Ajuste como a casa aparece para você: tema, letra, movimento e idioma." voltar="" />

      <Grupo titulo="Exibição">
        {/* Prévia, como no X: um post do mock do Fórum com a fonte e o tamanho escolhidos */}
        <div aria-hidden className="mx-4 mb-2 flex gap-3 rounded-painel bg-card p-4 shadow-suave sm:mx-6">
          <Avatar id={EU_ID} tamanho={40} className="rounded-full" />
          <div className="flex min-w-0 flex-col gap-1">
            <p className="text-[14px]">
              <span className="font-semibold text-foreground">{eu.nome}</span> <span className="text-muted-foreground">@{eu.arroba}</span>
            </p>
            {exemplo && (
              <p
                className="line-clamp-3 leading-[1.55] text-ink-body transition-[font-size] duration-(--dur-base)"
                style={{
                  fontFamily: fonte === "serifa" ? "var(--display)" : "var(--sf)",
                  fontSize: tamanho === "menor" ? 14 : tamanho === "maior" ? 18 : 16,
                }}
              >
                {exemplo.corpo}
              </p>
            )}
          </div>
        </div>
        {/* "Tema": texto proposto (§72); Claro/Escuro = o botão de modo escuro do Fórum (pedido 68) */}
        {/* texto proposto (§84): o Perfil passou a seguir o tema (T-024, item 49) */}
        <LinhaControle id="cfg-tema" titulo="Tema" texto="Por enquanto, o tema escolhido vale no Fórum e no Perfil.">
          <Segmentos
            rotulo="Tema"
            valor={tema}
            aoMudar={guardarComAviso("casa:tema-forum", setTema)}
            opcoes={[
              ["claro", "Claro"],
              ["escuro", "Escuro"],
            ]}
          />
        </LinhaControle>
        {/* "Com serifa" / "Sem serifa": literais do menu da conta do código original (modelo-do-codigo.md §2, "FONTE") */}
        <LinhaControle id="cfg-fonte" titulo="Fonte">
          <Segmentos
            rotulo="Fonte"
            valor={fonte}
            aoMudar={setFonte}
            opcoes={[
              ["serifa", "Com serifa"],
              ["sem-serifa", "Sem serifa"],
            ]}
          />
        </LinhaControle>
        {/* texto proposto (§72) */}
        <LinhaControle id="cfg-tamanho" titulo="Tamanho do texto">
          <Segmentos
            rotulo="Tamanho do texto"
            valor={tamanho}
            aoMudar={setTamanho}
            opcoes={[
              ["menor", "Menor"],
              ["padrao", "Padrão"],
              ["maior", "Maior"],
            ]}
          />
        </LinhaControle>
      </Grupo>

      <Grupo titulo="Acessibilidade">
        {/* texto proposto (§72) */}
        <LinhaInterruptor
          id="cfg-movimento"
          titulo="Reduzir movimento"
          texto="Diminui as animações da casa, como a entrada dos blocos e o movimento dos ícones."
          ligado={movimento === "reduzido"}
          aoMudar={(v) => setMovimento(v ? "reduzido" : "normal")}
        />
        {/* "Aparecer online" e as legendas: literais do Fórum (menu da conta e "Quem está online", modelo §2) */}
        <LinhaInterruptor
          id="cfg-online"
          titulo="Aparecer online"
          texto={f.visivel ? "Você está visível no Fórum." : "Agora você está invisível."}
          ligado={f.visivel}
          aoMudar={() => f.alternarVisivel()}
        />
      </Grupo>

      <Grupo titulo="Idiomas" id="cfg-idioma">
        <div role="radiogroup" aria-label="Idioma do app" className="flex flex-col">
          {(
            [
              ["pt-BR", "Português (Brasil)", "pt-BR"],
              ["en", "English", "en"],
            ] as const
          ).map(([id, nome, lang]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={idioma === id}
              onClick={() => setIdioma(id)}
              className="flex items-center gap-4 px-4 py-3.5 text-left transition-colors hover:bg-item-hover focus-visible:outline-offset-[-2px] sm:px-6"
            >
              <span lang={lang} className="t-card flex-1">
                {nome}
              </span>
              <span
                aria-hidden
                className={cn(
                  "flex size-5 items-center justify-center rounded-full border-2 transition-colors",
                  idioma === id ? "border-primary" : "border-foreground/25",
                )}
              >
                {idioma === id && <span className="size-2.5 rounded-full bg-primary" />}
              </span>
            </button>
          ))}
        </div>
        {idioma === "en" && (
          /* texto proposto (§72) */
          <p role="status" className="px-4 pt-1 t-legenda sm:px-6">
            A versão em inglês ainda não existe: por enquanto, o app segue em português.
          </p>
        )}
      </Grupo>
    </>
  );
}

/* ================================================================ recursos adicionais */

export function Recursos() {
  return (
    <>
      {/* texto proposto (§72), adaptado do X */}
      <Cabecalho titulo="Recursos adicionais" texto="Outros lugares com informações úteis sobre a casa e o app." voltar="" />

      {/* "Ajuda e suporte", "WhatsApp", "E-mail", os endereços e a nota: literais de ios/56-suporte e 05-suporte */}
      <Grupo titulo="Ajuda e suporte" id="cfg-suporte" texto="Contato direto com a equipe do A Minha Casa.">
        <LinhaLink externo href={CENTRAL_DE_AJUDA} icone={Phone} titulo="WhatsApp" texto="fale.appaminhacasa.com.br" />
        <LinhaLink externo href={`mailto:${EMAIL_SUPORTE}`} icone={Mail} titulo="E-mail" texto={EMAIL_SUPORTE} />
        {/* "Perguntas frequentes": rótulo de 05-suporte; slot, sem endereço ainda */}
        <LinhaLink externo href="#" icone={CircleHelp} titulo="Perguntas frequentes" />
      </Grupo>

      {/* "Sobre o app", "Termos de Uso", "Política de Privacidade", "Versão": literais de ios/56-suporte e 05-suporte
          ("web · 09/10"). "Política de cookies": texto proposto (§72). Endereços: slot. */}
      <Grupo titulo="Sobre o app" id="cfg-sobre">
        <LinhaLink externo href="#" icone={FileText} titulo="Termos de Uso" />
        <LinhaLink externo href="#" icone={FileText} titulo="Política de Privacidade" />
        <LinhaLink externo href="#" icone={Cookie} titulo="Política de cookies" />
        <LinhaInfo icone={BadgeCheck} titulo="Versão" valor="web · 09/10" />
      </Grupo>

      {/* texto proposto (§72): "Diversos" vem do X; endereços: slot */}
      <Grupo titulo="Diversos" id="cfg-diversos">
        <LinhaLink externo href="#" icone={Briefcase} titulo="Carreiras" />
        <LinhaLink externo href="#" icone={Code} titulo="Desenvolvedores" />
      </Grupo>
    </>
  );
}

/* ================================================================ ocultas (prontas, desligadas em SECOES) */

/* texto proposto (§72): a seção inteira. Aparelhos: mock evidente (a versão é a do print ios/56-suporte). */
export function Seguranca() {
  const [saiu, setSaiu] = useState(false);
  return (
    <>
      <Cabecalho titulo="Segurança e acesso à conta" texto="Veja onde a sua conta está aberta e saia dos aparelhos que não reconhece." voltar="" />
      <Grupo titulo="Aparelhos conectados">
        <LinhaInfo icone={Monitor} titulo="Este navegador" valor="agora" />
        {!saiu && <LinhaInfo icone={Smartphone} titulo="iPhone · app 4.0.1" valor="há 2 dias" />}
        <div className="px-4 pt-2 sm:px-6">
          <button type="button" className={btnSecundario} disabled={saiu} onClick={() => setSaiu(true)}>
            Sair de todos os outros aparelhos
          </button>
        </div>
      </Grupo>
    </>
  );
}

/* texto proposto (§72): a seção inteira. "Pendentes" é a aba das Mensagens do Fórum. */
export function Privacidade() {
  const [quem, setQuem] = useState<"todos" | "conhecidos">("todos");
  return (
    <>
      <Cabecalho titulo="Privacidade e segurança" texto="Decida quem pode falar com você no Fórum." voltar="" />
      <Grupo titulo="Mensagens diretas" texto="Quem pode te mandar mensagem. Os outros pedidos ficam em Pendentes.">
        <LinhaControle id="cfg-quem" titulo="Quem pode mandar">
          <Segmentos
            rotulo="Quem pode mandar mensagem"
            valor={quem}
            aoMudar={setQuem}
            opcoes={[
              ["todos", "Todos do Fórum"],
              ["conhecidos", "Só quem conversou"],
            ]}
          />
        </LinhaControle>
      </Grupo>
    </>
  );
}
