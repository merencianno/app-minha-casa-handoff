import { Abertura } from "./dobras/Abertura";
import { Areas } from "./dobras/Areas";
import { Casa } from "./dobras/Casa";
import { Charlie } from "./dobras/Charlie";
import { Editor } from "./dobras/Editor";
import { Apostila } from "./dobras/Apostila";
import { Grupos } from "./dobras/Grupos";
import { Conectar } from "./dobras/Conectar";
import { Revisar } from "./dobras/Revisar";
import { Virada } from "./dobras/Virada";
import { Forum } from "./dobras/Forum";
import { Depoimentos } from "./dobras/Depoimentos";
import { Conteudo } from "./dobras/Conteudo";
import { Oferta } from "./dobras/Oferta";
import { Rodape } from "./dobras/Rodape";
import { Apresentacao } from "./Apresentacao";

/* Site A Minha Casa (T-043, #42): "A casa com três cômodos acesos". §368: a mescla do site atual com a landing do
   Charlie (Marcar, Fichar, Conectar, Discutir, Revisar) e o Fórum junto, sobre a direção visual aprovada (v4).
   Antes eram doze dobras, a ideia recomendada de cada uma
   (§324): noite (01–03) → papel do Charlie (04–06, 08) → azul-claro do Fórum (10) →
   noite (11–14). Peça da apresentação de direção visual, não o site definitivo. */
export function Site() {
  return (
    <main className="sa">
      <Abertura />
      <Areas />
      <Casa />
      <Virada de="#0d0d10" para="#f6f2ea" simbolo="charlie-leitor-boas-vindas-verde" tinta="#1f1828" />
      <Charlie />
      <Editor />
      <Apostila />
      <Conectar />
      <Grupos />
      <Revisar />
      <Virada de="#f6f2ea" para="#f0f4fa" circulo="#2456c9" simbolo="forum-simbolo-gelo" tinta="#2456c9" />
      <Forum />
      <Depoimentos />
      <Conteudo />
      <Oferta />
      <Rodape />
      <Apresentacao />
    </main>
  );
}
