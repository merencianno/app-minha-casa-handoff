/* O player global da proposta (T-025, #24, tarefas 15 e 16 da call de 14/10 e o pedido da direção de 15/10: "o áudio ser
   reproduzível com o celular bloqueado precisa estar"). Porte de criarControleAudio, de
   platform/web/src/context/PlayerAudioContext.jsx do original (spec-aula.md §4 e §5), com uma diferença: além do
   `<audio>` único, ele é dono de um `<video>` único, que a tela da aula pega emprestado e devolve, para o vídeo seguir no
   mini player quando a pessoa sai da tela (o que o app nativo faz com o VideoGlobalHost; "o comportamento tem que ser o
   mesmo pra todas as mídias de áudio e vídeo", Hericlis).

   Do original, sem mudar a regra:
   · os elementos nunca são recriados (no iOS o primeiro play() precisa nascer do gesto, e um elemento novo perde a
     licença); `carregar({ tocar: true })` chama play() no mesmo tique do clique;
   · o estado ("o que toca, se toca, quanto dura") separado da POSIÇÃO, que muda ~4×/s;
   · Media Session só depois do primeiro play, solta no limpar: metadados (título, artista "Ícaro de Carvalho" por
     padrão, série, capa), play/pause, ±15 s (ou o que o sistema pedir), seekto, setPositionState e playbackState;
   · não pausa no visibilitychange (o som segue com a aba escondida e a tela bloqueada);
   · fim = limpar, sem autoplay da próxima e sem fila ("como no Podcasts");
   · uma posição por conteúdo (#179): a troca Áudio ↔ Vídeo continua do mesmo minuto. Diferença deliberada: no web do
     original a troca pausa (o embed do Gumlet não toca sozinho); aqui, com os dois elementos nossos, quem tocava segue
     tocando, como no app nativo ("como no Spotify").
   Protótipo: sem back-end. O "PUT /api/progresso" vira um dublê no navegador (localStorage `casa:posicoes:v1`). */

import { ARTISTA_PADRAO, EVENTO_TOCOU, PASSO_SALTO_S, posicaoParaAbrir, type Modo } from "./regras";

export type ItemTocando = {
  id: string;
  nome: string;
  serie: string | null;
  artista: string | null;
  capa: string | null;
  /** a rota da tela do item: o mini player some nela e leva a ela */
  rota: string;
  modo: Modo;
  src: string;
};
export type EstadoPlayer = { item: ItemTocando | null; tocando: boolean; erro: boolean; duracao: number; velocidade: number };

export const ESTADO_VAZIO: EstadoPlayer = Object.freeze({ item: null, tocando: false, erro: false, duracao: 0, velocidade: 1 });
const CHAVE_POSICOES = "casa:posicoes:v1";
const INTERVALO_GRAVAR_MS = 10000;
const ACOES = ["play", "pause", "seekbackward", "seekforward", "seekto"] as const;

const num = (v: unknown, reserva = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : reserva;
};
const absoluta = (url: string) => {
  try {
    return new URL(url, window.location.href).href;
  } catch {
    return url;
  }
};

export function criarControle() {
  let audio: HTMLAudioElement | null = null;
  let video: HTMLVideoElement | null = null;
  let estado: EstadoPlayer = ESTADO_VAZIO;
  let posicao = 0;
  let seekPendente: number | null = null;
  let seekDeAbertura = false;
  let sessaoLigada = false;
  let ultimaGravacao = 0;
  const memoria = new Map<string, number>(lerPosicoes());
  const ouvintesEstado = new Set<() => void>();
  const ouvintesTempo = new Set<() => void>();
  const ouvintesFim = new Set<(id: string) => void>();

  const el = (): HTMLMediaElement | null => (estado.item?.modo === "video" ? video : audio);
  const avisar = <A extends unknown[]>(ouvintes: Set<(...a: A) => void>, ...args: A) => {
    for (const o of ouvintes) {
      try {
        o(...args);
      } catch {
        /* ouvinte quebrado não derruba os outros */
      }
    }
  };
  function mudarEstado(parcial: Partial<EstadoPlayer>) {
    const novo = { ...estado, ...parcial };
    if (!(Object.keys(novo) as (keyof EstadoPlayer)[]).some((k) => novo[k] !== estado[k])) return;
    estado = novo;
    avisar(ouvintesEstado);
  }
  function mudarPosicao(s: number) {
    if (!Number.isFinite(s) || s === posicao) return;
    posicao = s;
    if (estado.item) memoria.set(estado.item.id, s);
    avisar(ouvintesTempo);
  }

  /* ---------- o dublê do progresso (no original, PUT /api/progresso/:id) ---------- */
  function lerPosicoes(): [string, number][] {
    try {
      const bruto = JSON.parse(window.localStorage.getItem(CHAVE_POSICOES) ?? "{}") as Record<string, number>;
      return Object.entries(bruto).filter(([, v]) => Number.isFinite(v) && v > 0);
    } catch {
      return [];
    }
  }
  function gravar() {
    ultimaGravacao = Date.now();
    try {
      window.localStorage.setItem(CHAVE_POSICOES, JSON.stringify(Object.fromEntries(memoria)));
    } catch {
      /* armazenamento bloqueado: a posição vale enquanto a página estiver aberta */
    }
  }

  /* ---------- Media Session (a tela bloqueada, os fones, as teclas de mídia) ---------- */
  const sessao = () => (typeof navigator !== "undefined" && "mediaSession" in navigator ? navigator.mediaSession : null);
  function metadados() {
    if (!sessaoLigada) return;
    const ms = sessao();
    if (!ms) return;
    const item = estado.item;
    try {
      ms.metadata =
        item && typeof MediaMetadata === "function"
          ? new MediaMetadata({
              title: item.nome || "",
              artist: item.artista || ARTISTA_PADRAO,
              album: item.serie || "",
              /* com tamanho e tipo, o Android desenha a capa (recomendação da spec, §11 passo 3) */
              artwork: item.capa ? [{ src: absoluta(item.capa), sizes: "640x360", type: item.capa.endsWith(".webp") ? "image/webp" : "image/jpeg" }] : [],
            })
          : null;
    } catch {
      /* sem suporte: tocar vale mais que o controle */
    }
  }
  function posicaoNaSessao() {
    if (!sessaoLigada) return;
    const ms = sessao();
    const d = estado.duracao;
    if (!ms || typeof ms.setPositionState !== "function" || !estado.item || !(d > 0) || !Number.isFinite(d)) return;
    try {
      const e = el();
      ms.setPositionState({ duration: d, playbackRate: (e && e.playbackRate > 0 ? e.playbackRate : estado.velocidade) || 1, position: Math.min(Math.max(posicao, 0), d) });
    } catch {
      /* posição fora da duração num evento atrasado: o próximo corrige */
    }
  }
  function estadoDaSessao(v: MediaSessionPlaybackState) {
    if (!sessaoLigada) return;
    try {
      const ms = sessao();
      if (ms) ms.playbackState = v;
    } catch {
      /* idem */
    }
  }
  const tratadores: Record<(typeof ACOES)[number], MediaSessionActionHandler> = {
    play: () => tocar(),
    pause: () => pausar(),
    seekbackward: (d) => saltar(-(num(d?.seekOffset) || PASSO_SALTO_S)),
    seekforward: (d) => saltar(num(d?.seekOffset) || PASSO_SALTO_S),
    seekto: (d) => {
      if (Number.isFinite(d?.seekTime)) irPara(d.seekTime!);
    },
  };
  /** O PiP automático do Chrome ao trocar de aba com o vídeo tocando (acréscimo: no original ele nunca entra sozinho). */
  const pipAutomatico: MediaSessionActionHandler = () => {
    if (estado.item?.modo === "video" && video && document.pictureInPictureEnabled) video.requestPictureInPicture().catch(() => {});
  };
  function ligarSessao(ligada: boolean) {
    if (ligada === sessaoLigada) return;
    const ms = sessao();
    if (ligada && (!ms || typeof ms.setActionHandler !== "function")) return;
    if (ms && typeof ms.setActionHandler === "function") {
      for (const a of ACOES) {
        try {
          ms.setActionHandler(a, ligada ? tratadores[a] : null);
        } catch {
          /* ação que o navegador não conhece */
        }
      }
      try {
        ms.setActionHandler("enterpictureinpicture" as MediaSessionAction, ligada ? pipAutomatico : null);
      } catch {
        /* só o Chrome conhece */
      }
    }
    if (!ligada && ms) {
      try {
        ms.metadata = null;
        ms.playbackState = "none";
      } catch {
        /* idem */
      }
    }
    sessaoLigada = ligada;
  }

  /* ---------- eventos dos elementos (só os do elemento da vez contam) ---------- */
  const daVez = (e: Event) => !!estado.item && e.currentTarget === el();
  function lerTempo() {
    const e = el();
    if (!e || seekPendente != null) return;
    mudarPosicao(e.currentTime || 0);
  }
  function aoCarregarMetadata(ev: Event) {
    if (!daVez(ev)) return;
    const e = el()!;
    const d = num(e.duration);
    if (d > 0 && Number.isFinite(d)) mudarEstado({ duracao: d });
    if (seekPendente != null) {
      let alvo = seekPendente;
      seekPendente = null;
      if (seekDeAbertura && d > 0) {
        alvo = posicaoParaAbrir(alvo, d);
        mudarPosicao(alvo);
      }
      seekDeAbertura = false;
      if (alvo > 0) {
        try {
          e.currentTime = alvo;
        } catch {
          /* seek recusado antes do buffer */
        }
      }
    }
    posicaoNaSessao();
  }
  function aoMudarDuracao(ev: Event) {
    if (!daVez(ev)) return;
    const d = num(el()!.duration);
    if (d > 0 && Number.isFinite(d)) mudarEstado({ duracao: d });
  }
  function aoAndar(ev: Event) {
    if (!daVez(ev)) return;
    lerTempo();
    if (seekPendente == null && Date.now() - ultimaGravacao >= INTERVALO_GRAVAR_MS) gravar();
  }
  function aoTocar(ev: Event) {
    if (!daVez(ev)) return;
    mudarEstado({ tocando: true, erro: false });
    if (!sessaoLigada) {
      ligarSessao(true);
      metadados();
    }
    estadoDaSessao("playing");
    posicaoNaSessao();
    try {
      window.dispatchEvent(new CustomEvent(EVENTO_TOCOU));
    } catch {
      /* sem window */
    }
  }
  function aoPausar(ev: Event) {
    if (!daVez(ev)) return;
    lerTempo();
    mudarEstado({ tocando: false });
    estadoDaSessao("paused");
    posicaoNaSessao();
    gravar();
  }
  function aoBuscar(ev: Event) {
    if (!daVez(ev)) return;
    lerTempo();
    posicaoNaSessao();
  }
  function aoTerminar(ev: Event) {
    if (!daVez(ev)) return;
    const id = estado.item!.id;
    memoria.set(id, 0);
    gravar();
    limpar();
    avisar(ouvintesFim, id);
  }
  function aoDarErro(ev: Event) {
    if (!daVez(ev) || !el()?.getAttribute("src")) return;
    mudarEstado({ erro: true, tocando: false });
    estadoDaSessao("paused");
  }
  const aoEsconder = () => document.visibilityState === "hidden" && gravar();
  const EVENTOS: [string, (e: Event) => void][] = [
    ["loadedmetadata", aoCarregarMetadata],
    ["durationchange", aoMudarDuracao],
    ["timeupdate", aoAndar],
    ["play", aoTocar],
    ["pause", aoPausar],
    ["seeked", aoBuscar],
    ["ratechange", (e) => daVez(e) && posicaoNaSessao()],
    ["ended", aoTerminar],
    ["error", aoDarErro],
  ];

  function ligar(a: HTMLAudioElement, v: HTMLVideoElement) {
    if (audio === a && video === v) return;
    desligar();
    audio = a;
    video = v;
    for (const m of [a, v]) for (const [n, fn] of EVENTOS) m.addEventListener(n, fn);
    window.addEventListener("pagehide", gravar);
    document.addEventListener("visibilitychange", aoEsconder);
  }
  function desligar() {
    gravar();
    for (const m of [audio, video]) {
      if (!m) continue;
      try {
        m.pause();
      } catch {
        /* já parado */
      }
      for (const [n, fn] of EVENTOS) m.removeEventListener(n, fn);
    }
    window.removeEventListener("pagehide", gravar);
    document.removeEventListener("visibilitychange", aoEsconder);
    ligarSessao(false);
    audio = null;
    video = null;
  }

  function aplicarVelocidade(m: HTMLMediaElement | null) {
    if (!m) return;
    try {
      m.defaultPlaybackRate = estado.velocidade;
      m.playbackRate = estado.velocidade;
    } catch {
      /* taxa recusada: segue em 1× */
    }
  }
  function soltar(m: HTMLMediaElement | null) {
    if (!m) return;
    try {
      m.pause();
      m.removeAttribute("src");
      m.load();
    } catch {
      /* sem fonte */
    }
  }

  /** Carrega um conteúdo e, com `tocar`, toca no mesmo tique (o gesto do iOS). O mesmo conteúdo no mesmo modo só toca;
      no outro modo, troca mantendo o minuto; outro conteúdo grava o que sai antes de entrar. */
  function carregar({ item, posicao: pedido = 0, duracao = 0, tocar: tocarJa = false }: { item: ItemTocando; posicao?: number; duracao?: number; tocar?: boolean }) {
    if (!audio || !video || !item?.id || !item.src) return false;
    if (estado.item?.id === item.id) {
      if (estado.item.modo !== item.modo) trocarModo(item.modo, item.src, tocarJa);
      else {
        atualizarItem(item);
        if (tocarJa) tocar();
      }
      return true;
    }
    if (estado.item) {
      gravar();
      soltar(el());
    }
    const inicio = posicaoParaAbrir(pedido, duracao);
    estado = { ...ESTADO_VAZIO, velocidade: estado.velocidade, duracao: duracao > 0 ? duracao : 0, item: { ...item } };
    posicao = inicio;
    seekPendente = inicio;
    seekDeAbertura = true;
    memoria.set(item.id, inicio);
    const m = el()!;
    m.src = item.src;
    aplicarVelocidade(m);
    avisar(ouvintesEstado);
    avisar(ouvintesTempo);
    metadados();
    posicaoNaSessao();
    if (tocarJa) tocar();
    return true;
  }

  /** Áudio ↔ Vídeo no MESMO conteúdo (#179): o que sai para e solta; o que entra nasce no mesmo minuto e, se o outro
      tocava, segue tocando. A Media Session fica (é o mesmo conteúdo). */
  function trocarModo(modo: Modo, src: string, tocarDepois?: boolean) {
    const item = estado.item;
    if (!item || item.modo === modo || !audio || !video) return;
    const tocava = estado.tocando;
    const sai = el();
    const minuto = posicao;
    estado = { ...estado, tocando: false, erro: false, item: { ...item, modo, src } };
    soltar(sai);
    const entra = el()!;
    seekPendente = minuto;
    seekDeAbertura = false;
    entra.src = src;
    aplicarVelocidade(entra);
    avisar(ouvintesEstado);
    if (tocarDepois ?? tocava) tocar();
  }

  function tocar() {
    const m = el();
    if (!m || !estado.item) return false;
    if (estado.erro) {
      mudarEstado({ erro: false });
      seekPendente = posicao;
      seekDeAbertura = false;
      try {
        m.load();
      } catch {
        /* idem */
      }
    }
    let p: Promise<void> | undefined;
    try {
      p = m.play();
    } catch {
      return false;
    }
    Promise.resolve(p).catch(() => {
      if (m.paused) mudarEstado({ tocando: false });
    });
    return true;
  }
  function pausar() {
    const m = el();
    if (m && !m.paused) m.pause();
  }
  function alternar() {
    const m = el();
    if (!m || !estado.item) return;
    if (m.paused) tocar();
    else pausar();
  }
  function irPara(segundos: number) {
    const m = el();
    if (!m || !estado.item) return;
    const d = estado.duracao;
    const alvo = Math.max(0, d > 0 ? Math.min(num(segundos), d) : num(segundos));
    seekDeAbertura = false;
    if (seekPendente == null && m.readyState >= 1) {
      try {
        m.currentTime = alvo;
      } catch {
        seekPendente = alvo;
      }
    } else seekPendente = alvo;
    mudarPosicao(alvo);
    posicaoNaSessao();
  }
  const saltar = (delta: number) => irPara(posicao + num(delta));
  function definirVelocidade(v: number) {
    if (!Number.isFinite(v) || v <= 0) return;
    mudarEstado({ velocidade: v });
    aplicarVelocidade(audio);
    aplicarVelocidade(video);
  }
  function atualizarItem(parcial: Partial<ItemTocando> & { id: string }) {
    if (!estado.item || estado.item.id !== parcial.id) return;
    const novo = { ...estado.item };
    for (const k of ["nome", "serie", "artista", "capa", "rota"] as const) if (parcial[k] != null && parcial[k] !== novo[k]) (novo as Record<string, unknown>)[k] = parcial[k];
    if ((Object.keys(novo) as (keyof ItemTocando)[]).every((k) => novo[k] === estado.item![k])) return;
    mudarEstado({ item: novo });
    metadados();
  }
  /** Tira o conteúdo do player: grava, para, e some do mini player e da tela bloqueada. */
  function limpar() {
    if (!estado.item) return;
    gravar();
    soltar(el());
    estado = { ...ESTADO_VAZIO, velocidade: estado.velocidade };
    posicao = 0;
    seekPendente = null;
    seekDeAbertura = false;
    ligarSessao(false);
    avisar(ouvintesEstado);
    avisar(ouvintesTempo);
  }

  return {
    ligar,
    desligar,
    carregar,
    trocarModo,
    tocar,
    pausar,
    alternar,
    irPara,
    saltar,
    definirVelocidade,
    atualizarItem,
    limpar,
    lerEstado: () => estado,
    lerPosicao: () => posicao,
    /** A posição de um conteúdo que NÃO está carregado (a trilha mexida antes do play, a troca Vídeo → Áudio). */
    lembrarPosicao(id: string, s: number) {
      if (!Number.isFinite(s) || estado.item?.id === id) return;
      memoria.set(id, Math.max(0, s));
      avisar(ouvintesTempo);
    },
    /** A última posição que este navegador viu do conteúdo, ou null. */
    posicaoConhecida(id: string): number | null {
      if (estado.item?.id === id) return posicao;
      const s = memoria.get(id);
      return s != null && Number.isFinite(s) ? s : null;
    },
    assinarEstado(o: () => void) {
      ouvintesEstado.add(o);
      return () => void ouvintesEstado.delete(o);
    },
    assinarTempo(o: () => void) {
      ouvintesTempo.add(o);
      return () => void ouvintesTempo.delete(o);
    },
    assinarFim(o: (id: string) => void) {
      ouvintesFim.add(o);
      return () => void ouvintesFim.delete(o);
    },
  };
}

export type Controle = ReturnType<typeof criarControle>;
