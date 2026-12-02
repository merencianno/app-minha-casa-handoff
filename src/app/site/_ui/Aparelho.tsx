import type { CSSProperties, ReactNode } from "react";

/* Molduras em CSS (T-043), do molde da apresentação de direção (branch apresentacao-charlie, _ui/Aparelho.tsx):
   MacBook 16:10 e iPhone com a ilha. O print real da proposta entra inteiro, sem esticar. Nenhuma imagem gerada. */

export function Mac({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <figure className={`sa-mac ${className}`}>
      <span className="sa-mac__tampa">
        <span className="sa-mac__tela">{children}</span>
      </span>
      <span className="sa-mac__base" aria-hidden="true" />
    </figure>
  );
}

/** o topo do print é claro? (decide a cor do relógio e da bateria na barra de status) */
function claro(hex: string) {
  const [r, g, b] = [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16));
  return (r * 299 + g * 587 + b * 114) / 1000 > 140;
}

export function IPhone({
  children,
  topo = "#e9efe9",
  className = "",
}: {
  children: ReactNode;
  /** cor da barra de status: a do topo do print */
  topo?: string;
  className?: string;
}) {
  return (
    <figure className={`sa-iphone ${className}`}>
      <span className="sa-iphone__tela">
        <span className="sa-iphone__status" style={{ background: topo, color: claro(topo) ? "#111" : "#f5f2ec" }} aria-hidden="true">
          <b>9:41</b>
          <i className="sa-iphone__bateria" />
        </span>
        <span className="sa-iphone__print">{children}</span>
      </span>
      <i className="sa-iphone__ilha" aria-hidden="true" />
    </figure>
  );
}

/* As logos finais da designer (o arquivo final da apresentação v4; em public/site/marca só as que a página usa). Sempre o SVG exato, na proporção do viewBox; nunca redesenhadas. */
const LOGOS = {
  "casa-horizontal-claro-no-escuro": 882.979 / 135.294,
  "casa-medalhao-horizontal": 1218.98 / 296,
  "casa-medalhao-horizontal-marrom-no-claro": 1218.98 / 296,
  "casa-medalhao-empilhada": 734.299 / 338.498,
  "casa-simbolo-medalhao": 300 / 296,
  "charlie-horizontal-preto-no-claro": 974.772 / 232.245,
  "charlie-empilhada-preto-no-claro": 746.056 / 458.217,
  "charlie-simbolo-preto": 242.221 / 232.245,
  /* o Charlie das telas de boas-vindas dela (o onboarding do Charlie, q25–q29 do Figma, nó 1:869; o leitor sozinho é o
     1:873): o nome Charlie© no verde dela (#136539) e o mesmo leitor em gravura, a imagem dela pixel a pixel na forma
     e na textura, só que tingida nesse verde: a tinta da gravura vira #136539 e o claro vira o papel (#f6f2ea), com
     gama 0,75 para a hachura ler no tamanho de logo. Sai o soft-light de #26CB73 do arquivo (o verde da voz), que
     deixava o leitor cinzento. Da composição dela só sai "A Minha Casa" à direita. */
  "charlie-boas-vindas-verde": 225 / 82,
  "charlie-leitor-boas-vindas-verde": 89 / 82,
  "forum-horizontal-azul-no-claro": 244.57 / 47.355,
  "forum-simbolo-gelo": 46.012 / 47.355,
  bandeiras: 340 / 51,
} as const;
export type LogoId = keyof typeof LOGOS;

/** Uma logo do arquivo final, pela altura. Sem `alt`, é decorativa. */
export function Logo({
  id,
  altura,
  alt = "",
  className = "",
  prioridade = false,
}: {
  id: LogoId;
  altura: string;
  alt?: string;
  className?: string;
  prioridade?: boolean;
}) {
  const r = LOGOS[id];
  return (
    <img
      className={`sa-logo ${className}`}
      src={`/site/marca/${id}.svg`}
      alt={alt}
      aria-hidden={alt ? undefined : true}
      width={Math.round(r * 100)}
      height={100}
      style={{ height: altura, width: "auto", aspectRatio: String(r) } as CSSProperties}
      decoding="async"
      loading={prioridade ? "eager" : "lazy"}
      fetchPriority={prioridade ? "high" : undefined}
    />
  );
}

/** A Minha Casa no cabeçalho e no pé: o medalhão e o nome, numa linha que nunca quebra. */
export function MarcaCasa({ altura = "28px", className = "", papel = false }: { altura?: string; className?: string; papel?: boolean }) {
  return (
    <Logo
      id={papel ? "casa-medalhao-horizontal-marrom-no-claro" : "casa-medalhao-horizontal"}
      altura={altura}
      alt="A Minha Casa"
      className={className}
      prioridade={!papel}
    />
  );
}

/** Slot técnico de copy que ainda não existe: rotulado, não publicável. */
export function Todo({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p className="sa-todo" data-todo={id}>
      <b>{id}</b> {children}
    </p>
  );
}
