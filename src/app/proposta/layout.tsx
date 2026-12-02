import type { Metadata, Viewport } from "next";
import { ClasseNoHtml } from "@/components/casa/ClasseNoHtml";
import { TooltipProvider } from "@/components/ui/tooltip";
import { fraunces, newsreader } from "@/styles/fontes";
import { CascaProposta } from "./_casca/CascaProposta";
import { ModoApresentacao } from "./_casca/ModoApresentacao";
import { PlayerGlobal } from "./_player/PlayerGlobal";
import "@/styles/ui-casa.css";

export const metadata: Metadata = {
  title: { absolute: "Proposta de interface · A Minha Casa" },
  robots: { index: false, follow: false },
  /* T-025 (tarefa 17): no Safari do iPhone, o convite para o app é o banner nativo da Apple, como no original
     (`apple-itunes-app`); a faixa da casa fica para os outros celulares (_casca/FaixaApp.tsx). */
  itunes: { appId: "6467447625" },
};

/* T-040 (auditoria § casca; performance.md item 11): `viewport-fit=cover` faz os `env(safe-area-inset-*)` que a pílula,
   o compositor e os sheets já usam valerem no iPhone; `interactive-widget=resizes-content` faz o teclado do Chrome
   Android encolher a página (como o iOS faz com o visualViewport), para a barra do editor e a composição de
   mensagens ficarem sobre o teclado, não por baixo. Nada muda no computador. */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

/* Tailwind + shadcn (ui-casa) entram só aqui e nas rotas que importarem o ui-casa.css.
   A casca do app mora aqui (comum às quatro frentes): a troca de frente faz o crossfade do tema. O player global (T-025:
   um <audio> e um <video> únicos, com a Media Session) mora em volta dela: o som atravessa as telas da proposta. */
export default function PropostaLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${fraunces.variable} ${newsreader.variable}`}>
      <ClasseNoHtml classe={`${fraunces.variable} ${newsreader.variable}`} />
      <ModoApresentacao />
      <TooltipProvider delayDuration={300}>
        <PlayerGlobal>
          <CascaProposta>{children}</CascaProposta>
        </PlayerGlobal>
      </TooltipProvider>
    </div>
  );
}
