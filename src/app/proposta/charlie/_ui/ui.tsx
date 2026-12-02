import Link from "next/link";
import { cn } from "@/lib/utils";

/* Peças comuns das telas do Charlie (proposta). Controles com o raio de controle (10 px) dos átomos;
   cápsula só em chip, selo e pílula de navegação. Uma ação primária por tela. */

const base = "pressionar alvo inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-controle text-[14px] transition-colors disabled:pointer-events-none disabled:opacity-40";
export const btn = {
  primario: cn(base, "h-10 bg-primary px-4 font-medium text-primary-foreground shadow-botao hover:bg-primary-hover"),
  secundario: cn(base, "h-10 bg-controle-sec px-4 text-foreground hover:bg-controle-sec-hover data-[state=open]:bg-controle-sec-hover"),
  fantasma: cn(base, "h-10 px-3 text-ink-body hover:bg-item-hover hover:text-foreground data-[state=open]:bg-item-ativo data-[state=open]:text-foreground"),
  icone: cn(base, "size-10 text-ink-body hover:bg-item-hover hover:text-foreground data-[state=open]:bg-item-ativo data-[state=open]:text-foreground"),
  iconeSm: cn(base, "size-8 text-ink-body hover:bg-item-hover hover:text-foreground data-[state=open]:bg-item-ativo data-[state=open]:text-foreground"),
  sm: "h-8 px-3 text-[13px]",
};

/* Vidro dos menus, popovers e diálogos (flutuam): o material vem do ui-casa. */
export const vidroMenu = "vidro-casa w-auto min-w-56 rounded-painel-lg p-1.5 shadow-none ring-0";
export const vidroDialogo = "vidro-casa-espesso gap-5 rounded-painel-lg p-6 shadow-none ring-0 sm:max-w-md";
export const itemMenu = "h-9 gap-2.5 rounded-controle px-2.5 text-[13.5px]";

/** Rótulo honesto de dado de exemplo. */
export function RotuloExemplo({ children = "Dados de exemplo, fictícios", className }: { children?: React.ReactNode; className?: string }) {
  return <p data-rotulo-exemplo="" className={cn("t-legenda", className)}>{children}</p>;
}

/** A ilustração do Charlie: só no estado vazio e nas boas-vindas, no máximo uma por tela.
    Gerada no Codex (T-004) e ainda não aprovada: vai rotulada. Fundo branco some no papel (multiply). */
export function IlustracaoCharlie({ tamanho = 168, className }: { tamanho?: number; className?: string }) {
  return (
    <figure className={cn("flex flex-col items-center gap-2", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <span className="block bg-[var(--fundo-ilustracao,var(--background))]">
        <img
          src="/charlie/proposta/ilustracoes/01-lendo-base-a-v1-codex.webp"
          alt=""
          width={tamanho}
          height={tamanho}
          className="select-none mix-blend-multiply"
        />
      </span>
      <figcaption className="t-rotulo">ilustração gerada, não aprovada</figcaption>
    </figure>
  );
}

/** Assinatura à mão do Charlie: detalhe recorrente (rubrica de "lido", capa do estudo, boas-vindas).
    SLOT PROVISÓRIO em Mrs Saint Delafield (next/font, ver ./fontes.ts); a assinatura definitiva vem da T-014
    e entra aqui sem mudar quem usa. Abaixo de ~28 px a caneta não lê: use `rubrica` só como acento. */
export function AssinaturaCharlie({
  tamanho = 44,
  texto = "Charlie",
  tom = "tinta",
  className,
}: {
  tamanho?: number;
  texto?: string;
  /** tinta = cor do texto; acento = cor principal do Charlie (data-acento); suave = muted. */
  tom?: "tinta" | "acento" | "suave";
  className?: string;
}) {
  return (
    <span
      data-slot="assinatura-charlie"
      data-provisoria=""
      title="Assinatura provisória (T-014)"
      className={cn(
        "inline-block leading-none whitespace-nowrap select-none",
        tom === "tinta" && "text-foreground",
        tom === "acento" && "text-destaque",
        tom === "suave" && "text-muted-foreground",
        className,
      )}
      style={{ fontFamily: "var(--font-caneta)", fontSize: tamanho, lineHeight: 1.1, paddingInline: "0.08em" }}
    >
      {texto}
    </span>
  );
}

/** Item do rail sem tela nesta rodada: estado "próxima rodada", discreto. */
export function ProximaRodada({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-start justify-center gap-3 md:items-center md:text-center">
      <h1 className="t-titulo">{titulo}</h1>
      <p className="t-corpo max-w-md">{texto}</p>
      <p className="t-legenda">Próxima rodada da proposta.</p>
      <Link href="/proposta/charlie" className={cn(btn.secundario, "mt-2")}>
        Voltar à Biblioteca
      </Link>
    </div>
  );
}

/** 125 → "2:05"; 5400 → "1:30:00". */
export function relogio(seg: number) {
  const s = Math.max(0, Math.floor(seg));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${r}` : `${m}:${r}`;
}

/** Cores das anotações (as seis do produto), em tons que leem no papel. */
export const COR_NOTA: Record<string, { ponto: string; fundo: string; tinta: string; nome: string }> = {
  verde: { ponto: "#3f9a56", fundo: "rgb(63 154 86 / 0.12)", tinta: "#2c6e3d", nome: "Verde" },
  azul: { ponto: "#3d77c7", fundo: "rgb(61 119 199 / 0.12)", tinta: "#2b5893", nome: "Azul" },
  amarelo: { ponto: "#d4a514", fundo: "rgb(212 165 20 / 0.16)", tinta: "#7f6208", nome: "Amarelo" },
  vermelho: { ponto: "#d64545", fundo: "rgb(214 69 69 / 0.12)", tinta: "#9a2c2c", nome: "Vermelho" },
  rosa: { ponto: "#c0507f", fundo: "rgb(192 80 127 / 0.12)", tinta: "#8e3159", nome: "Rosa" },
  roxo: { ponto: "#7a5bc9", fundo: "rgb(122 91 201 / 0.12)", tinta: "#563c9c", nome: "Roxo" },
  laranja: { ponto: "#d1801f", fundo: "rgb(209 128 31 / 0.14)", tinta: "#8a5210", nome: "Laranja" },
};
