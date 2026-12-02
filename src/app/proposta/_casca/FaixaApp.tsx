"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { aparelhoAtual, DISPENSA_FAIXA, dispensar, estaDispensado, mostraFaixa, URL_APP } from "./appNativo";
import "./faixa-app.css";

/* A faixa "A Minha Casa é melhor no app" (T-025, #24, tarefa 17), a partir de components/FaixaApp.jsx e
   theme/app-nativo.css do original: no topo do app, acima do cabeçalho e no fluxo (sai ao rolar, e o cabeçalho, que
   começa logo abaixo dela, sobe até o topo junto); da esquerda para a direita, Fechar, o ícone de 40, o texto e
   "Baixar" (nova aba, no swiy.co/amc-app, que manda cada aparelho à loja dele). 60 px de altura, escondida a partir de
   901 px. Fechar lembra por 7 dias e leva o foco ao conteúdo. O ícone é o símbolo da casa no lugar do ícone antigo. */

export function FaixaApp() {
  const [visivel, setVisivel] = useState(false);
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    setVisivel(mostraFaixa(aparelhoAtual()) && !estaDispensado(DISPENSA_FAIXA));
  }, []);

  /* O cabeçalho é fixo: enquanto a faixa está à vista, ele fica logo abaixo dela (--faixa-desloc, lido no topo da casca). */
  useLayoutEffect(() => {
    const raiz = document.documentElement;
    if (!visivel || !ref.current) {
      raiz.style.removeProperty("--faixa-desloc");
      return;
    }
    const el = ref.current;
    const medir = () => raiz.style.setProperty("--faixa-desloc", `${Math.max(0, el.offsetHeight - window.scrollY)}px`);
    medir();
    window.addEventListener("scroll", medir, { passive: true });
    window.addEventListener("resize", medir);
    return () => {
      window.removeEventListener("scroll", medir);
      window.removeEventListener("resize", medir);
      raiz.style.removeProperty("--faixa-desloc");
    };
  }, [visivel]);

  if (!visivel) return null;
  const fechar = () => {
    dispensar(DISPENSA_FAIXA);
    setVisivel(false);
    document.getElementById("conteudo")?.focus({ preventScroll: true });
  };
  return (
    <aside ref={ref} className="faixa-app" aria-label="App A Minha Casa">
      <button type="button" className="faixa-app-fechar" aria-label="Fechar" onClick={fechar}>
        <X size={18} strokeWidth={1.75} aria-hidden />
      </button>
      <span className="faixa-app-icone" aria-hidden>
        <span />
      </span>
      <p className="faixa-app-texto">A Minha Casa é melhor no app</p>
      <a className="faixa-app-baixar" href={URL_APP} target="_blank" rel="noopener noreferrer">
        Baixar
        <span className="sr-only"> o app A Minha Casa (abre a loja em outra aba)</span>
      </a>
    </aside>
  );
}
