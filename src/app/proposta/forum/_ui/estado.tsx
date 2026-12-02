"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  AVISOS,
  CONVERSAS,
  DISCUSSOES,
  EU_ID,
  POSTS,
  RESPOSTAS,
  type ConversaDoForum,
  type MidiaDoPost,
  type PostDoForum,
  type RespostaDoForum,
} from "../_dados/forum";
import { autor } from "./formato";
import { useRastroDeRotas } from "./voltar";

/* Estado do Fórum na proposta: o motor fake do código (apoiar, salvar, votar, favoritar, publicar,
   responder, mensagens, pedidos de conversa) em memória, compartilhado pelas telas do Fórum e pelo
   Perfil (mora no layout de /proposta). Textos de toast literais do código. */

export type DestinoDoCompositor =
  | { tipo: "forum" }
  | { tipo: "discussao"; discussaoId: string }
  /** dentro da macro-área: publica nela ("Na macro-área, só posta dentro de cada macro-área", o Ícaro) */
  | { tipo: "area"; areaSlug: string }
  | { tipo: "nova-discussao"; areaSlug: string };

/** Camada com que a caixa abre (os atalhos do original: Fotos e vídeos, Link, Enquete). */
export type CamadaInicial = "arquivo" | "link" | "enquete";
/** Pedido de escrever (palco.escrever do original): o destino, a camada e um contador, para repetir o gesto. */
export type PedidoDeEscrita = DestinoDoCompositor & { camada?: CamadaInicial; n: number };

type Painel = "fechado" | "aberto" | "dispensado";

type Ctx = {
  posts: PostDoForum[];
  respostas: RespostaDoForum[];
  apoiado: (p: PostDoForum) => boolean;
  salvo: (p: PostDoForum) => boolean;
  apoiosDe: (p: PostDoForum) => number;
  alternarApoio: (p: PostDoForum) => void;
  alternarSalvo: (p: PostDoForum) => void;
  votoEm: (postId: string) => string | null;
  votar: (postId: string, opcaoId: string) => void;
  favorita: (discussaoId: string) => boolean;
  alternarFavorita: (discussaoId: string) => void;
  apoioResposta: (r: RespostaDoForum) => boolean;
  alternarApoioResposta: (r: RespostaDoForum) => void;
  responder: (postId: string, paiId: string | null, corpo: string, gifId?: string) => void;
  publicar: (p: { discussaoId: string; titulo: string | null; corpo: string; midia?: MidiaDoPost | null }) => void;
  editarPost: (id: string, corpo: string) => void;
  apagarPost: (id: string) => void;
  avisosLidos: boolean;
  naoLidosAvisos: number;
  marcarAvisosLidos: () => void;
  visivel: boolean;
  alternarVisivel: () => void;
  conversas: ConversaDoForum[];
  naoLidasMensagens: number;
  enviar: (conversaId: string, corpo: string) => void;
  lerConversa: (conversaId: string) => void;
  reenviar: (conversaId: string, msgId: string) => void;
  coracao: (msgId: string) => boolean;
  alternarCoracao: (msgId: string) => void;
  aceitar: (conversaId: string) => void;
  recusar: (conversaId: string) => void;
  bloquear: (conversaId: string) => void;
  apagarPendentes: () => void;
  compositor: PedidoDeEscrita | null;
  abrirCompositor: (d?: DestinoDoCompositor, camada?: CamadaInicial) => void;
  fecharCompositor: () => void;
  painel: Painel;
  setPainel: (p: Painel) => void;
};

const ForumCtx = createContext<Ctx | null>(null);

export function useForum() {
  const c = useContext(ForumCtx);
  if (!c) throw new Error("useForum fora do <ForumEstado>");
  return c;
}

const alterna = (r: Record<string, boolean>, id: string, base: boolean) => ({ ...r, [id]: !(r[id] ?? base) });

export function ForumEstado({ children }: { children: React.ReactNode }) {
  useRastroDeRotas(); // a rota anterior, para a seta do post aberto (pedido 143)
  const [posts, setPosts] = useState<PostDoForum[]>(POSTS);
  const [respostas, setRespostas] = useState<RespostaDoForum[]>(RESPOSTAS);
  const [apoios, setApoios] = useState<Record<string, boolean>>({});
  const [salvos, setSalvos] = useState<Record<string, boolean>>({});
  const [votos, setVotos] = useState<Record<string, string>>({});
  const [favoritas, setFavoritas] = useState<Record<string, boolean>>({});
  const [apoiosR, setApoiosR] = useState<Record<string, boolean>>({});
  const [avisosLidos, setAvisosLidos] = useState(false);
  const [visivel, setVisivel] = useState(true);
  const [conversas, setConversas] = useState<ConversaDoForum[]>(CONVERSAS);
  const [coracoes, setCoracoes] = useState<Record<string, boolean>>({});
  const [compositor, setCompositor] = useState<PedidoDeEscrita | null>(null);
  const [painel, setPainel] = useState<Painel>("fechado");

  const apoiado = useCallback((p: PostDoForum) => apoios[p.id] ?? p.apoiado, [apoios]);
  const salvo = useCallback((p: PostDoForum) => salvos[p.id] ?? p.salvo, [salvos]);
  const apoiosDe = useCallback(
    (p: PostDoForum) => p.apoios + (apoiado(p) === p.apoiado ? 0 : apoiado(p) ? 1 : -1),
    [apoiado],
  );

  const mudarConversa = (id: string, f: (c: ConversaDoForum) => ConversaDoForum | null) =>
    setConversas((cs) => cs.flatMap((c) => (c.id === id ? (f(c) ?? []) : [c])));

  const valor = useMemo<Ctx>(
    () => ({
      posts,
      respostas,
      apoiado,
      salvo,
      apoiosDe,
      alternarApoio: (p) => setApoios((r) => alterna(r, p.id, p.apoiado)),
      alternarSalvo: (p) => {
        const agora = !(salvos[p.id] ?? p.salvo);
        setSalvos((r) => ({ ...r, [p.id]: agora }));
        toast(agora ? "Guardado nos seus salvos." : "Tirado dos salvos.");
      },
      votoEm: (id) => {
        if (votos[id]) return votos[id];
        const m = posts.find((p) => p.id === id)?.midia;
        return m?.tipo === "enquete" ? m.meuVotoId : null;
      },
      votar: (postId, opcaoId) => setVotos((v) => ({ ...v, [postId]: opcaoId })),
      favorita: (id) => favoritas[id] ?? DISCUSSOES.find((d) => d.id === id)?.favorita ?? false,
      alternarFavorita: (id) =>
        setFavoritas((r) => alterna(r, id, DISCUSSOES.find((d) => d.id === id)?.favorita ?? false)),
      apoioResposta: (r) => apoiosR[r.id] ?? false,
      alternarApoioResposta: (r) => setApoiosR((x) => alterna(x, r.id, false)),
      responder: (postId, paiId, corpo, gifId) => {
        setRespostas((rs) => [...rs, { id: `r-nova-${rs.length}`, postId, paiId, autorId: EU_ID, minutos: 0, apoios: 0, corpo, ...(gifId ? { gifId } : {}) }]);
        setPosts((ps) => ps.map((p) => (p.id === postId ? { ...p, respostas: p.respostas + 1 } : p)));
        /* sem aviso: a resposta aparece na hora no fio, como num chat (§330) */
      },
      publicar: ({ discussaoId, titulo, corpo, midia = null }) => {
        const novo: PostDoForum = {
          id: `p-novo-${Date.now()}`,
          discussaoId,
          autorId: EU_ID,
          fixado: false,
          titulo,
          corpo,
          midia,
          publicacao: null,
          respostasFechadas: false,
          apoios: 0,
          respostas: 0,
          apoiado: false,
          salvo: false,
          criadoMin: 0,
        };
        const id = toast.loading("Publicando no Fórum…");
        setTimeout(() => {
          setPosts((ps) => [novo, ...ps]);
          toast.success("Publicado no Fórum.", { id });
        }, 700);
      },
      editarPost: (id, corpo) => {
        setPosts((ps) => ps.map((p) => (p.id === id ? { ...p, corpo, editado: true } : p)));
        toast("Post editado.");
      },
      apagarPost: (id) => {
        setPosts((ps) => ps.filter((p) => p.id !== id));
        toast("Post apagado.");
      },
      avisosLidos,
      naoLidosAvisos: avisosLidos ? 0 : AVISOS.filter((a) => !a.lido).length,
      marcarAvisosLidos: () => setAvisosLidos(true),
      visivel,
      alternarVisivel: () => {
        setVisivel((v) => !v);
        toast(visivel ? "Você ficou invisível no Fórum." : "Agora você aparece no Fórum. Ninguém vê o que você lê.");
      },
      conversas,
      naoLidasMensagens: conversas.filter((c) => !c.pendente && c.mensagens.some((m) => !m.minha && !m.lida)).length,
      enviar: (cid, corpo) =>
        mudarConversa(cid, (c) => ({
          ...c,
          mensagens: [...c.mensagens, { id: `m-nova-${c.mensagens.length}`, minutos: 0, minha: true, lida: false, corpo }],
        })),
      lerConversa: (cid) =>
        setConversas((cs) =>
          cs.some((c) => c.id === cid && c.mensagens.some((m) => !m.minha && !m.lida))
            ? cs.map((c) => (c.id === cid ? { ...c, mensagens: c.mensagens.map((m) => (m.minha ? m : { ...m, lida: true })) } : c))
            : cs,
        ),
      reenviar: (cid, mid) =>
        mudarConversa(cid, (c) => ({ ...c, mensagens: c.mensagens.map((m) => (m.id === mid ? { ...m, falhou: false, minutos: 0 } : m)) })),
      coracao: (mid) => coracoes[mid] ?? false,
      alternarCoracao: (mid) => setCoracoes((r) => alterna(r, mid, false)),
      aceitar: (cid) =>
        mudarConversa(cid, (c) => ({ ...c, pendente: false, mensagens: c.mensagens.map((m) => ({ ...m, lida: true })) })),
      recusar: (cid) => {
        mudarConversa(cid, () => null);
        toast("Solicitação recusada.");
      },
      bloquear: (cid) => {
        const c = conversas.find((x) => x.id === cid);
        mudarConversa(cid, () => null);
        if (c) toast(`Você bloqueou ${autor(c.outroId).nome}`);
      },
      apagarPendentes: () => {
        const n = conversas.filter((c) => c.pendente).length;
        setConversas((cs) => cs.filter((c) => !c.pendente));
        toast(n === 1 ? "Solicitação apagada." : `${n} solicitações apagadas.`);
      },
      compositor,
      abrirCompositor: (d = { tipo: "forum" }, camada) => setCompositor((c) => ({ ...d, camada, n: (c?.n ?? 0) + 1 })),
      fecharCompositor: () => setCompositor(null),
      painel,
      setPainel,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [posts, respostas, apoiado, salvo, apoiosDe, salvos, votos, favoritas, apoiosR, avisosLidos, visivel, conversas, coracoes, compositor, painel],
  );

  return <ForumCtx.Provider value={valor}>{children}</ForumCtx.Provider>;
}
