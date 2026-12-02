import { abertura as c, LINK_APP } from "../copy";
import { IPhone, Logo, Mac } from "../Aparelho";
import { Troca, type Quadro } from "../Troca";
import { BotaoCompra } from "../vivo";

/* 01 · A porta acesa (§368, a marca em destaque, a frase, um botão, e a peça da
   direção no centro com o que é real em volta). O medalhão d'A Minha Casa grande no topo (o arquivo final da designer),
   a copy literal embaixo, e o app de verdade abrindo no MacBook e no iPhone: a abertura com o medalhão, o Início, o
   curso, a aula. Em volta, fotos reais da família (Instagram, inteiras), em polaroid, flutuando ±5 px.
   Entrada: o medalhão assenta, o nome entra, os aparelhos sobem. Reduced-motion: tudo parado no estado final. */

const T = "/site/telas";
const MAC: Quadro[] = [
  { src: `${T}/abertura-casa--desktop--escuro.webp`, alt: "A abertura do app d'A Minha Casa, com o medalhão", ms: 2200 },
  { src: `${T}/inicio--desktop--escuro.webp`, alt: "O Início do app, com o destaque da semana e o continue assistindo" },
  { src: `${T}/curso--desktop--escuro.webp`, alt: "A página de um curso, com a capa e a lista de aulas" },
  { src: `${T}/aula--desktop--escuro.webp`, alt: "Uma aula aberta, com o vídeo e a transcrição ao lado", ms: 3600 },
];
const CEL: Quadro[] = MAC.map((q) => ({ ...q, src: q.src.replace("--desktop--", "--celular--") }));

const R = "/site/fotos";
/* fotos reais do Instagram (§359): inteiras, na proporção de cada uma; nunca a parede de pedra nem a polaroid do casal */
const FOTOS = [
  { src: `${R}/foto-familia-carrossel-1-sofa.webp`, alt: "O Ícaro e a Ana no sofá da sala, com os filhos sentados no tapete", w: 1367, h: 1708, pos: "a" },
  { src: `${R}/polaroid-irmaos.webp`, alt: "Dois dos filhos abraçados", w: 720, h: 720, pos: "b" },
  { src: `${R}/foto-filha-no-pescoco.webp`, alt: "O Ícaro com a filha no pescoço", w: 1367, h: 1708, pos: "c" },
  { src: `${R}/polaroid-ana-escritorio.webp`, alt: "A Ana com as crianças no escritório", w: 720, h: 720, pos: "d" },
];

export function Abertura() {
  return (
    <section className="sa-dobra sa-noite sa-abertura" aria-labelledby="sa-abertura-titulo">
      <header className="sa-topo">
        <a className="sa-topo__marca" href="#sa-abertura-titulo" aria-label="A Minha Casa, início">
          <Logo id="casa-horizontal-claro-no-escuro" altura="clamp(22px, 2.4vw, 28px)" prioridade />
        </a>
        <a className="sa-botao sa-botao--contorno" href={LINK_APP}>
          {c.entrar}
        </a>
      </header>

      <div className="sa-abertura__centro">
        <div className="sa-abertura__marca">
          <Logo id="casa-medalhao-empilhada" altura="clamp(112px, 14vw, 196px)" alt="A Minha Casa" prioridade />
        </div>
        <h1 id="sa-abertura-titulo" className="sa-titulo sa-titulo--hero">
          Seja <span className="sa-junto">bem-vindo à</span> <em className="sa-junto">{c.tituloEnfase}</em>
        </h1>
        <p className="sa-abertura__sub">{c.sub}</p>
        <p className="sa-corpo sa-abertura__corpo">
          {c.apoioA} {c.apoioB}
        </p>
        <BotaoCompra>{c.botao}</BotaoCompra>
      </div>

      <div className="sa-abertura__palco">
        {FOTOS.map((f, i) => (
          <figure key={f.src} className={`sa-polaroid sa-polaroid--${f.pos}`} style={{ "--i": i } as React.CSSProperties}>
            <img src={f.src} alt={f.alt} width={f.w} height={f.h} loading={i < 2 ? "eager" : "lazy"} decoding="async" />
          </figure>
        ))}
        <div className="sa-abertura__mac">
          <Mac>
            <Troca quadros={MAC} w={1440} h={900} ms={3000} parado={1} prioridade />
          </Mac>
        </div>
        <div className="sa-abertura__iphone">
          <IPhone topo="#0d0c0f">
            <Troca quadros={CEL} w={585} h={1266} ms={3000} atraso={900} parado={1} prioridade />
          </IPhone>
        </div>
      </div>
    </section>
  );
}
