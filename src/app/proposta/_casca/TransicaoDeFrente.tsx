"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import type { Frente } from "@/components/casa";
import { lerCaminho } from "./rotas";
import "./transicao-frente.css";

/* A abertura de cada app (T-025, #24, tarefa 3 da call de 14/10; refeita no T-040 pelo §329/§330). CTO: "quando você
   clicava em Charlie, ele ficava verde, aí é uma animação de um texto"; Direção: "Da minha casa pode ser roxo, do Charlie
   pode ser verde e do fórum pode ser azulzinho." e, no §329, "mostra abrindo o app, a tela de loading transitando entre
   eles".

   Três apps: a Minha Casa (Minha Casa e Explorar), o Charlie e o Fórum. O Perfil e os Salvos são da conta, de todos:
   não tocam a abertura (e não contam como troca: Fórum → Perfil → Fórum não repete).

   Regras (T-040): curta (≤ 900 ms do toque até o app aberto), só na PRIMEIRA entrada da sessão em cada app (a sessão do
   navegador guarda quem já abriu em `casa:aberturas`), nunca segura a navegação repetida.
   · Ao abrir o app (o primeiro carregamento), a capa já vem no HTML (AberturaInicial) e some sozinha pelo CSS: nenhum
     quadro da tela aparece antes da cor. Um script curto no <head> a esconde se o app já abriu nesta sessão.
   · Pelo menu: um círculo na cor do app nasce do ponto do toque (300 ms), a logo da frente sobe no meio, a navegação
     acontece por baixo e a cor se dissolve (300 ms).
   · Voltar/avançar e a busca chegam sem toque: a cor já entra cobrindo, antes do primeiro quadro da tela nova.
   A logo é a horizontal final de cada app na versão clara sobre o escuro (public/id/abertura/, as logos do Figma
   exportadas do Figma na apresentacao-charlie: a Casa com o medalhão, o Charlie com o leitor preso ao nome, o Fórum
   com o nome novo; mesma proporção). Um toque ou uma tecla pula. Reduzir movimento (o do sistema ou o das
   Configurações): sem cor nem logo, a tela nova entra num fade de 200 ms. */

export type AppDaCasa = "casa" | "charlie" | "forum";

export function appDaFrente(f: Frente): AppDaCasa | null {
  if (f === "inicio" || f === "explorar") return "casa";
  if (f === "charlie" || f === "forum") return f;
  return null;
}

/** Instantes (ms). Pelo clique, a tela cobre antes da navegação; pelo voltar, tudo começa coberto. */
const T = {
  cobrir: 300,
  abrirClique: 560,
  abrirDireto: 480,
  pular: 160,
  reduzido: 200,
  seguranca: 2500,
} as const;

/** As logos da abertura (horizontal, clara sobre o escuro), com a proporção do arquivo. */
export const LOGO_DA_ABERTURA: Record<AppDaCasa, { src: string; nome: string; ar: number }> = {
  casa: { src: "/id/abertura/casa-medalhao-horizontal.svg", nome: "A Minha Casa", ar: 1218.98 / 296 },
  charlie: { src: "/id/abertura/charlie-horizontal-claro-no-escuro.svg", nome: "Charlie", ar: 974.771 / 232.245 },
  forum: { src: "/id/abertura/forum-horizontal-gelo-no-escuro.svg", nome: "Fórum", ar: 244.57 / 47.355 },
};

const CHAVE = "casa:aberturas";
function jaAbriu(app: AppDaCasa) {
  try {
    return (JSON.parse(sessionStorage.getItem(CHAVE) ?? "[]") as string[]).includes(app);
  } catch {
    return false;
  }
}
function marcarAberto(app: AppDaCasa) {
  try {
    const vistos = JSON.parse(sessionStorage.getItem(CHAVE) ?? "[]") as string[];
    if (!vistos.includes(app)) sessionStorage.setItem(CHAVE, JSON.stringify([...vistos, app]));
  } catch {}
}
/** ?abertura=parada (ou `casa:abertura-parada` na sessão) segura a capa na tela, para o print da apresentação; um
    toque ou uma tecla a solta. */
function aberturaParada() {
  try {
    return new URLSearchParams(window.location.search).get("abertura") === "parada" || sessionStorage.getItem("casa:abertura-parada") === "1";
  } catch {
    return false;
  }
}

/** A logo no meio da cor. */
function LogoDaAbertura({ app }: { app: AppDaCasa }) {
  const l = LOGO_DA_ABERTURA[app];
  return (
    <div className="tf-logo" data-app-logo={app} style={{ "--tf-ar": l.ar } as React.CSSProperties}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={l.src} alt={l.nome} className="tf-logo-img" decoding="async" />
    </div>
  );
}

/* A capa do primeiro carregamento: vem no HTML do servidor, cobre a tela antes do primeiro quadro e some pelo CSS
   (tf-inicial). O script anterior a ela esconde a capa quando o app já abriu nesta sessão (antes de pintar). */
function AberturaInicial({ app }: { app: AppDaCasa }) {
  const [viva, setViva] = useState(true);
  const [parada, setParada] = useState(false);
  useEffect(() => {
    if (aberturaParada()) {
      setParada(true);
      return;
    }
    const reduzido = movimentoReduzido();
    if (jaAbriu(app) || reduzido) {
      marcarAberto(app);
      setViva(false);
      return;
    }
    marcarAberto(app);
    const t = window.setTimeout(() => setViva(false), 900);
    return () => window.clearTimeout(t);
    // só no primeiro carregamento
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!viva) return null;
  const script = `try{var v=JSON.parse(sessionStorage.getItem(${JSON.stringify(CHAVE)})||"[]");var q=new URLSearchParams(location.search).get("abertura")==="parada"||sessionStorage.getItem("casa:abertura-parada")==="1";if(!q&&(v.indexOf(${JSON.stringify(app)})>=0||matchMedia("(prefers-reduced-motion: reduce)").matches)){var s=document.createElement("style");s.textContent=".tf-inicial{display:none!important}";document.head.appendChild(s)}}catch(e){}`;
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: script }} />
      <div aria-hidden className="transicao-frente tf-inicial" data-app={app} data-parada={parada || undefined} onPointerDown={() => setViva(false)}>
        <div className="tf-cor">
          <LogoDaAbertura app={app} />
        </div>
      </div>
    </>
  );
}



type Entrada = "clique" | "direta" | "reduzida";
type Fase = "montando" | "abrindo" | "pulando";
type Transicao = {
  id: number;
  app: AppDaCasa;
  entrada: Entrada;
  /** de onde o círculo nasce (px da janela) */
  x: number;
  y: number;
  /** para onde ir quando a tela estiver coberta (só pela entrada de clique) */
  href?: string;
  fase: Fase;
};

function movimentoReduzido() {
  return (
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    document.documentElement.dataset.movimento === "reduzido"
  );
}

export function TransicaoDeFrente({ frente, atomos }: { frente: Frente; atomos: boolean }) {
  const router = useRouter();
  const app = atomos ? null : appDaFrente(frente);
  /** o app do primeiro carregamento (a capa que vem no HTML) */
  const [appInicial] = useState(app);
  /** O último app à vista (o Perfil e os Salvos não mudam). */
  const ultimoApp = useRef<AppDaCasa | null>(app);
  const [tr, setTr] = useState<Transicao | null>(null);
  const trRef = useRef<Transicao | null>(null);
  trRef.current = tr;
  /** a navegação já saiu (clique) e a tela nova já montou por baixo */
  const navegou = useRef(false);
  const chegou = useRef(false);
  /** o instante mínimo da abertura já venceu */
  const podeAbrir = useRef(false);
  const timers = useRef<number[]>([]);
  const [montado, setMontado] = useState(false);
  useEffect(() => setMontado(true), []);

  const limparTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  const depois = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));

  const fim = useCallback(() => {
    limparTimers();
    setTr(null);
  }, []);

  /** Abre quando as duas coisas valem: o tempo mínimo da logo e a tela nova montada. */
  const tentarAbrir = useCallback(() => {
    const atual = trRef.current;
    if (!atual || atual.fase !== "montando" || !podeAbrir.current || !chegou.current) return;
    setTr({ ...atual, fase: "abrindo" });
  }, []);

  const navegar = useCallback(() => {
    const atual = trRef.current;
    if (!atual?.href || navegou.current) return;
    navegou.current = true;
    router.push(atual.href);
  }, [router]);

  const comecar = useCallback(
    (nova: Omit<Transicao, "id" | "fase">) => {
      limparTimers();
      navegou.current = nova.entrada !== "clique";
      chegou.current = nova.entrada !== "clique";
      podeAbrir.current = false;
      ultimoApp.current = nova.app;
      marcarAberto(nova.app);
      setTr({ ...nova, id: Date.now(), fase: nova.entrada === "reduzida" ? "abrindo" : "montando" });
      if (nova.entrada === "reduzida") {
        depois(T.reduzido + 40, fim);
        return;
      }
      if (nova.entrada === "clique") depois(T.cobrir, navegar);
      if (aberturaParada()) return; // segura a cor e a logo até um toque ou uma tecla (o print da apresentação)
      depois(nova.entrada === "clique" ? T.abrirClique : T.abrirDireto, () => {
        podeAbrir.current = true;
        tentarAbrir();
      });
      depois(T.seguranca, fim);
    },
    [fim, navegar, tentarAbrir],
  );

  /* Pular: um toque, um clique ou uma tecla durante a animação. Se a navegação ainda não saiu, sai agora; a cor some
     num fade curto assim que a tela nova estiver montada. */
  const pular = useCallback(() => {
    const atual = trRef.current;
    if (!atual || atual.fase === "pulando" || atual.entrada === "reduzida") return;
    navegar();
    limparTimers();
    depois(T.seguranca, fim);
    const sumir = () => {
      const a = trRef.current;
      if (!a) return;
      if (!chegou.current) return depois(30, sumir);
      setTr({ ...a, fase: "pulando" });
      depois(T.pular + 40, fim);
    };
    sumir();
  }, [fim, navegar]);

  /* Cliques nos links que trocam de app (menu do topo, seletor do celular, logo do canto, pontes entre as frentes):
     segura a navegação do <Link> (preventDefault antes dele, na captura; o onClick do próprio link ainda roda, e o
     seletor do celular fecha) e navega quando a cor cobre a tela. */
  useEffect(() => {
    const aoClicar = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin || !url.pathname.startsWith("/proposta")) return;
      const destino = lerCaminho(url.pathname);
      if (destino.atomos || lerCaminho(window.location.pathname).atomos) return;
      const appDestino = appDaFrente(destino.frente);
      if (!appDestino || appDestino === ultimoApp.current || trRef.current) return;
      if (jaAbriu(appDestino)) return; // só a primeira entrada da sessão; a navegação repetida segue direto
      if (movimentoReduzido()) return; // a troca segue normal; o fade entra no layout effect abaixo
      e.preventDefault();
      let x = e.clientX;
      let y = e.clientY;
      if (e.detail === 0) {
        // pelo teclado: do centro do link
        const r = a.getBoundingClientRect();
        x = r.left + r.width / 2;
        y = r.top + r.height / 2;
      }
      comecar({ app: appDestino, entrada: "clique", x, y, href: url.pathname + url.search + url.hash });
    };
    document.addEventListener("click", aoClicar, true);
    return () => document.removeEventListener("click", aoClicar, true);
  }, [comecar]);

  /* A frente mudou. Se foi o nosso clique, a tela nova chegou por baixo da cor. Se não (voltar/avançar, busca, um
     router.push de alguma tela), a cor entra já cobrindo, antes de pintar a tela nova. */
  useLayoutEffect(() => {
    if (!app) return;
    const atual = trRef.current;
    if (atual && atual.app === app && atual.entrada === "clique") {
      chegou.current = true;
      if (atual.fase === "pulando") return;
      tentarAbrir();
      return;
    }
    if (app === ultimoApp.current) return;
    if (jaAbriu(app)) {
      ultimoApp.current = app;
      return;
    }
    comecar({ app, entrada: movimentoReduzido() ? "reduzida" : "direta", x: window.innerWidth / 2, y: window.innerHeight / 2 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [app]);

  useEffect(() => () => limparTimers(), []);

  /* Esc, Enter, espaço ou qualquer tecla pulam. */
  useEffect(() => {
    if (!tr) return;
    const tecla = () => pular();
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [tr, pular]);

  const inicial = appInicial ? <AberturaInicial app={appInicial} /> : null;
  if (!montado || !tr) return inicial;
  return (<>{inicial}{createPortal(
    <div
      key={tr.id}
      aria-hidden
      className="transicao-frente"
      data-app={tr.app}
      data-entrada={tr.entrada}
      data-fase={tr.fase}
      style={
        {
          "--tf-x": `${tr.x}px`,
          "--tf-y": `${tr.y}px`,
          /* o raio que cobre a tela a partir do ponto: a distância ao canto mais longe */
          "--tf-r": `${Math.ceil(Math.hypot(Math.max(tr.x, window.innerWidth - tr.x), Math.max(tr.y, window.innerHeight - tr.y))) + 24}px`,
        } as React.CSSProperties
      }
      onPointerDown={pular}
      onAnimationEnd={(e) => {
        if (e.animationName === "tf-saida") fim();
      }}
    >
      {/* A camada de cor (recortada pelo círculo na entrada) mora dentro: a de fora pega o toque na tela inteira, também
          onde a cor ainda não chegou, para nenhum clique cair na tela antiga. */}
      <div className="tf-cor">
        <LogoDaAbertura app={tr.app} />
      </div>
    </div>,
    document.body,
  )}</>);
}
