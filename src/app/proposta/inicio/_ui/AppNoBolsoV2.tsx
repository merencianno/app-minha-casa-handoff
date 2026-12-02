"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from "react";
import { BatteryFull, Camera, Flashlight, Lock, Signal, Wifi, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { achar, capa, replays, semNumero, titulo } from "../_dados/catalogo";
import "./app-no-bolso-v2.css";

/* Aulas v2, unidade 02, "Os avisos que chegam" (T-024, #23, pedido 117; pecas/aulas/secoes/02-app-no-bolso/prompt-v1.md
   e camadas.md). O mesmo texto à esquerda; à direita, um celular sem marca na tela de bloqueio que recebe três
   notificações, uma de cada vez, na ordem da frase: a aula, a live, o aviso. A cena roda uma vez, quando o bloco entra
   na tela (IntersectionObserver), e termina com as três pousadas. No celular, sem moldura: as notificações descem
   dentro do cartão, as lojas viram dois botões largos e o QR sai. Nasce ao lado do atual (`?versao=2`).
   Texto do bloco: literal (texto proposto §72, já no ar). Texto proposto novo, a aprovar: "Aula nova", "Ao vivo",
   "Aviso" e o nome do app na notificação. Mock data (não é copy, não é prova): a hora, a data e o "há N min". */

const CHAVE = "casa:app-no-bolso-v2:fechado";

/** As três notificações. A aula é a mais nova do catálogo (a última das Sequências Proibidas); a live, a transmissão
    mais recente; o aviso é slot até haver um aviso real. */
function notificacoes() {
  const seq = achar("71")?.item;
  const aula = seq?.filhos?.at(-1) ?? null;
  const live = replays()[0] ?? null;
  return [
    {
      id: "aula",
      titulo: "Aula nova" /* texto proposto (§72), a aprovar */,
      corpo: aula && seq ? `${seq.nome}: ${semNumero(aula.nome)}` : null,
      quando: "há 5 min" /* mock */,
      thumb: aula ? capa(aula) : null,
      aoVivo: false,
    },
    {
      id: "live",
      titulo: "Ao vivo" /* texto proposto (§72), a aprovar */,
      corpo: live ? titulo(live) : null,
      quando: "há 2 min" /* mock */,
      thumb: null,
      aoVivo: true,
    },
    {
      id: "aviso",
      titulo: "Aviso" /* texto proposto (§72), a aprovar */,
      corpo: null /* slot: o aviso real */,
      quando: "agora" /* mock */,
      thumb: null,
      aoVivo: false,
    },
  ];
}
type Notif = ReturnType<typeof notificacoes>[number];

export function AppNoBolsoV2({ estilo }: { estilo?: React.CSSProperties }) {
  const [fechado, setFechado] = useState(false);
  const cena = useRef<HTMLElement>(null);
  const lista = notificacoes();

  /* O X lembra a escolha (no navegador; sem armazenamento, só nesta visita). */
  useEffect(() => {
    try {
      if (window.localStorage.getItem(CHAVE) === "1") setFechado(true);
    } catch {}
  }, []);

  /* Padrão E: a cena dispara uma vez quando metade do bloco está à vista. Sem JS ou com movimento reduzido, o HTML
     já é o quadro final (as notificações só se escondem quando o JS marca a cena como "espera"). */
  useEffect(() => {
    const el = cena.current;
    if (!el || fechado) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.dataset.cena = "espera";
    const olho = new IntersectionObserver(
      (entradas) => {
        if (entradas.some((e) => e.isIntersecting)) {
          el.dataset.cena = "toca";
          olho.disconnect();
        }
      },
      { threshold: 0.5 },
    );
    olho.observe(el);
    return () => olho.disconnect();
  }, [fechado]);

  if (fechado) return null;
  return (
    <section ref={cena} className="anb entra conteudo-casa" style={estilo} aria-labelledby="app-t">
      <div className="relative grid gap-6 rounded-painel-lg bg-card/70 p-5 pt-6 sm:p-8 md:grid-cols-2 md:items-center md:gap-10 md:p-12">
        <div className="flex min-w-0 flex-col items-start gap-2">
          <p className="t-rotulo text-destaque">Novo app</p>
          <h2 id="app-t" className="t-titulo pr-8 text-balance text-foreground md:pr-0">
            Leve A Minha Casa no bolso
          </h2>
          <p className="t-corpo max-w-[34rem] text-pretty">
            <span className="max-md:hidden">Aponte a câmera do celular para o código e baixe o app. </span>
            {/* slot: no celular não há código para apontar; o texto desta frase é da direção (prompt-v1, pendências) */}
            <span className="md:hidden">
              <span className="anb-slot">texto do celular (slot, a decidir)</span>
            </span>
            <span className="max-md:block max-md:mt-1.5">As aulas, as lives e os avisos vão com você.</span>
          </p>

          {/* celular: as notificações direto no cartão, sem moldura de aparelho */}
          <ol className="mt-4 flex w-full flex-col gap-2 md:hidden" aria-label="Notificações do app (exemplo)">
            {lista.map((n, i) => (
              <Notificacao key={n.id} n={n} i={i} />
            ))}
          </ol>

          <div className="mt-5 flex w-full flex-col gap-2 sm:w-auto md:mt-6 md:flex-row md:flex-wrap">
            {[
              ["Baixar na", "App Store"],
              ["Disponível no", "Google Play"],
            ].map(([pre, loja]) => (
              <a
                key={loja}
                href="#"
                onClick={(e) => e.preventDefault()}
                className="alvo pressionar inline-flex h-[52px] flex-col justify-center rounded-controle-lg bg-black px-4 leading-tight text-white shadow-[inset_0_0_0_1px_rgb(255_255_255/0.18)] transition-colors hover:bg-[#0b0810] max-md:items-center md:h-12"
              >
                <small className="text-[10.5px] text-white/70">{pre}</small>
                <span className="text-[15px] font-semibold">{loja}</span>
              </a>
            ))}
          </div>

          {/* QR: só no computador, menor, sob as lojas, com a legenda ao lado */}
          <figure className="mt-8 hidden items-center gap-4 md:flex">
            <span className="grid size-[120px] shrink-0 place-items-center rounded-[10px] bg-white text-center text-[11px] leading-tight text-[#675f72]">
              código QR
              <br />
              (slot)
            </span>
            <figcaption className="t-legenda">Aponte a câmera</figcaption>
          </figure>
        </div>

        {/* computador: o celular na tela de bloqueio */}
        <div className="hidden justify-center md:flex">
          <Celular lista={lista} />
        </div>

        <button
          type="button"
          onClick={() => {
            setFechado(true);
            try {
              window.localStorage.setItem(CHAVE, "1");
            } catch {}
          }}
          aria-label="Fechar"
          className="alvo absolute top-3 right-3 grid size-8 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-item-hover hover:text-foreground"
        >
          <X size={16} strokeWidth={1.75} aria-hidden />
        </button>
      </div>
    </section>
  );
}

/* ---------- O celular ---------- */

function useRelogio() {
  const [agora, setAgora] = useState<Date | null>(null);
  useEffect(() => {
    setAgora(new Date());
    const t = window.setInterval(() => setAgora(new Date()), 30_000);
    return () => window.clearInterval(t);
  }, []);
  return agora;
}

function Celular({ lista }: { lista: Notif[] }) {
  const agora = useRelogio();
  const hora = agora ? new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" }).format(agora) : " ";
  const data = agora ? new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long" }).format(agora) : " ";
  return (
    <div data-celular className="anb-celular" role="img" aria-label="Um celular na tela de bloqueio, com três notificações do app: uma aula, uma live e um aviso (exemplo)">
      <div className="anb-tela" aria-hidden>
        <div className="anb-nativa">
          <span className="anb-ilha" />
          <div className="anb-status">
            <Signal size={15} strokeWidth={2.4} />
            <Wifi size={15} strokeWidth={2.4} />
            <BatteryFull size={22} strokeWidth={1.8} />
          </div>
          <Lock size={15} strokeWidth={2.2} className="anb-cadeado" />
          <p className="anb-data">{data}</p>
          <p className="anb-hora num">{hora}</p>
          <ol className="anb-pilha">
            {lista.map((n, i) => (
              <Notificacao key={n.id} n={n} i={i} />
            ))}
          </ol>
          <div className="anb-pe">
            <span className="anb-redondo">
              <Flashlight size={20} strokeWidth={1.9} />
            </span>
            <span className="anb-redondo">
              <Camera size={20} strokeWidth={1.9} />
            </span>
          </div>
          <span className="anb-barra-home" />
        </div>
      </div>
    </div>
  );
}

function Notificacao({ n, i }: { n: Notif; i: number }) {
  return (
    <li className="anb-notif" style={{ "--d": `${i * 700}ms` } as React.CSSProperties}>
      <span className="anb-icone">
        <img src="/id/refinada/arco-branco.webp" alt="" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex items-baseline justify-between gap-2">
          {/* texto proposto (§72), a aprovar: o nome do app na notificação */}
          <span className="anb-app">A Minha Casa</span>
          <span className="anb-quando">{n.quando}</span>
        </span>
        <span className="anb-titulo">
          {n.aoVivo && <span aria-hidden className="anb-live" />}
          {n.titulo}
        </span>
        <span className={cn("anb-corpo", !n.corpo && "anb-slot")}>{n.corpo ?? "aviso real a definir (slot)"}</span>
      </span>
      {n.thumb && <img src={n.thumb} alt="" className="anb-thumb" />}
    </li>
  );
}
