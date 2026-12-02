"use client";

import { useEffect } from "react";

/* Liga a página viva e o modo ?apresentacao=1 (§368).
   - Sempre: marca main.sa com data-vivo="1" depois de montar. Só então as entradas (.sa-revela) começam escondidas;
     antes disso, sem JavaScript ou num print, tudo aparece.
   - ?apresentacao=1: a apresentação de direção mostra a landing viva num iframe. A página rola sozinha como um dedo
     dando swipes: cada swipe é um impulso que desacelera (a inércia do celular, ~1,6 s, quadro a quadro), com uma pausa
     curta entre um e outro; no fim, volta ao topo de uma vez. Um toque segura (para a inércia na hora, como o dedo na
     tela) e outro retoma. Com movimento reduzido, parada. Os slots técnicos (TODO) somem nesse modo: é vitrine.
   T-043: antes era uma rolagem de 1,5 s com pausa de 2 s (7d1cd5a5, a régua de velocidade); agora é o swipe contínuo
   pedido na revisão ("aquele toquezinho na tela, e shu, shu, swipe"), na mesma velocidade média (~0,2 tela/s); depois, a pedido da revisão ("muito lento agora"), passos de ~0,7–0,9 tela e pausa de 0,55 s (~0,4 tela/s). Cada
   quadro é um scrollTo instantâneo de poucos pixels, sem mexer no scroll-behavior da página: as viradas e as dobras
   presas veem o mesmo scroll que veriam de um usuário. */
const RITMO = {
  olhar: 1200 /* antes do primeiro swipe */,
  swipe: 1600 /* a inércia de um swipe */,
  entre: 550 /* a pausa curta entre os swipes */,
  fim: 2600 /* no fim da página, antes de voltar ao topo */,
};
/* a inércia: rápida no toque e decaindo exponencialmente, como o momentum do iOS (normalizada para chegar a 1) */
const K = 4.2;
const inercia = (x: number) => (1 - Math.exp(-K * x)) / (1 - Math.exp(-K));

export function Apresentacao() {
  useEffect(() => {
    const main = document.querySelector<HTMLElement>("main.sa");
    if (!main) return;
    main.dataset.vivo = "1";
    const modo = new URLSearchParams(window.location.search).get("apresentacao") === "1";
    if (!modo) return;
    main.dataset.apresentacao = "1";
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let pausada = false;
    let vivo = true;
    let t = 0;
    let aviso = 0;
    let raf = 0;
    let k = 0;
    const ir = (y: number) => window.scrollTo({ top: y, behavior: "instant" as ScrollBehavior });

    const swipe = (de: number, para: number, ms: number, fim: () => void) => {
      const t0 = performance.now();
      const passo = (agora: number) => {
        if (!vivo) return;
        if (pausada) return fim(); /* o toque segurou: a inércia para onde está */
        const x = Math.min(1, (agora - t0) / ms);
        ir(de + (para - de) * inercia(x));
        if (x < 1) raf = requestAnimationFrame(passo);
        else fim();
      };
      raf = requestAnimationFrame(passo);
    };

    const proximo = () => {
      if (!vivo) return;
      if (pausada) {
        t = window.setTimeout(proximo, 400);
        return;
      }
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const y = window.scrollY;
      if (y >= max - 2) {
        ir(0);
        t = window.setTimeout(proximo, RITMO.olhar);
        return;
      }
      k += 1;
      /* cada swipe um pouco diferente: de 40% a 60% da tela */
      const alvo = Math.min(max, y + window.innerHeight * (0.7 + ((k * 37) % 7) / 30));
      swipe(y, alvo, RITMO.swipe, () => {
        const noFim = alvo >= max - 2;
        const pausa = noFim ? RITMO.fim : RITMO.entre + ((k * 53) % 5) * 40;
        /* T-043: chegou ao fim da página: avisa a apresentação que a envolve (o modo assistir da v4 só passa o slide
           depois de uma volta inteira), na metade da pausa do fim, com o rodapé ainda na tela. Não muda o ritmo. */
        if (noFim && window.parent !== window) {
          aviso = window.setTimeout(() => window.parent.postMessage({ tipo: "dv:sequencia-fim", id: "fech-landing" }, "*"), RITMO.fim / 2);
        }
        t = window.setTimeout(proximo, pausa);
      });
    };

    const alterna = () => {
      pausada = !pausada;
      main.dataset.pausada = pausada ? "1" : "0";
    };
    /* vitrine: o clique só pausa, não abre link nem troca aba */
    const segura = (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener("pointerdown", alterna);
    window.addEventListener("click", segura, true);
    t = window.setTimeout(proximo, RITMO.olhar);
    return () => {
      vivo = false;
      clearTimeout(t);
      clearTimeout(aviso);
      cancelAnimationFrame(raf);
      window.removeEventListener("pointerdown", alterna);
      window.removeEventListener("click", segura, true);
    };
  }, []);
  return null;
}
