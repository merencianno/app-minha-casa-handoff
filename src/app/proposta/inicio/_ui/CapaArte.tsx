/* eslint-disable @next/next/no-img-element */
import { cn } from "@/lib/utils";
import "./capa-arte.css";

/* A capa composta em CSS (§140, T-024): a arte SEM texto por baixo e o título por cima, na tipografia da casa. Título
   embaixo à esquerda em Sentient branca, sobretítulo opcional pequeno em Instrument Sans caixa-alta acima, degradê
   escuro suave que sobe de baixo e da esquerda. Ocupa o pai inteiro (absolute, inset 0): o pai dá a proporção (16:9) e o
   raio. Os tamanhos saem da largura da própria capa (container query), então a mesma peça serve no card de ~300 px e
   no destaque de 1280 px; título longo encolhe e nunca passa de três linhas. Abaixo de 180 px (miniaturas de lista) só
   a arte: o título já está ao lado, em texto. */

/** Encolhe o título longo: até 34 caracteres no tamanho cheio; depois, 86 % e, acima de 52, 74 %. */
function longo(t: string) {
  return t.length > 52 ? "2" : t.length > 34 ? "1" : undefined;
}

/** Palavra com hífen ("Aposente-se") não quebra no hífen: fica inteira numa linha. */
function semQuebraNoHifen(t: string) {
  return t.split(/(\s+)/).map((p, i) =>
    /\S-\S/.test(p) ? (
      <span key={i} style={{ whiteSpace: "nowrap" }}>
        {p}
      </span>
    ) : (
      p
    ),
  );
}

export function CapaArte({
  arte,
  titulo,
  sobre,
  decorativo = true,
  className,
  imgClassName,
  children,
}: {
  arte: string;
  titulo: string;
  sobre?: string | null;
  /** true (padrão) quando o título também está em texto ao lado ou embaixo (o card): o da capa fica fora da leitura */
  decorativo?: boolean;
  className?: string;
  imgClassName?: string;
  /** uma linha a mais embaixo do título (a meta do card do curso no Explorar) */
  children?: React.ReactNode;
}) {
  return (
    <span className={cn("capa-arte", className)} data-longo={longo(titulo)}>
      <img src={arte} alt="" loading="lazy" decoding="async" className={cn("capa-arte-img", imgClassName)} />
      <span aria-hidden className="capa-arte-veu" />
      <span className="capa-arte-texto" aria-hidden={decorativo || undefined}>
        {sobre && <span className="capa-arte-sobre">{sobre}</span>}
        <span className="capa-arte-titulo">{semQuebraNoHifen(titulo)}</span>
        {children}
      </span>
    </span>
  );
}
