import { ClasseNoHtml } from "@/components/casa/ClasseNoHtml";
import { fontesCharlie } from "./_ui/fontes";
import { AvisoArmazenamento } from "./_ui/AvisoArmazenamento";
import "./_ui/charlie.css";

/* Charlie (proposta T-011, T-015): as telas moram dentro da casca de /proposta (layout acima).
   Aqui entram o CSS próprio do Charlie (serifa de leitura em variável, documento do editor, temas
   papel/sépia/escuro, prévia em Ken Burns, onda do gravador) e as fontes próprias (log §25):
   Newsreader na leitura e a caneta provisória da assinatura. A classe também vai ao <html>, para o
   que o Radix leva por portal ao <body> enxergar as variáveis. */
export default function CharlieLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`fontes-charlie ${fontesCharlie}`}>
      <ClasseNoHtml classe={`fontes-charlie ${fontesCharlie}`} />
      <AvisoArmazenamento />
      {children}
    </div>
  );
}
