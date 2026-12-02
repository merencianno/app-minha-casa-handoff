/* Paletas do Charlie em teste (log §28, T-005). Os mesmos hex estão em src/styles/ui-casa.css, sob
   [data-paleta="..."]: mudar um lado exige mudar o outro. Nenhuma está aprovada.

   Origem: a capa de "Charlie Munger: The Complete Investor" (modulos/charlie/referencias/2026-10-10-capa-…),
   amostrada por pixel (ImageMagick, faixas de luminância dos pixels do matiz certo):
   - poltrona: 28 107 px vermelhos; livro na mão: 3 520 px amarelos. */

export const CAPA = {
  poltrona: { luz: "#C7614B", meio: "#A44D3E", sombra: "#723B31" },
  livro: { luz: "#CFB352", meio: "#C4A851", sombra: "#866E41" },
  /** O papel atual do dia ("muito amareladão", §28). */
  papel: "#F6F2EA",
} as const;

export type IdPaleta = "ardosia" | "verde" | "casa" | "capa" | "poltrona" | "tijolo" | "carmim" | "sistema" | "sombra";
export type Intensidade = "nenhum" | "sutil" | "visivel";

export const IDS_PALETA = ["ardosia", "verde", "casa", "capa", "poltrona", "tijolo", "carmim", "sistema", "sombra"] as const satisfies readonly IdPaleta[];
export const INTENSIDADES = ["nenhum", "sutil", "visivel"] as const satisfies readonly Intensidade[];
export const NOME_INTENSIDADE: Record<Intensidade, string> = { nenhum: "Nenhum", sutil: "Sutil", visivel: "Visível" };

/** A do Charlie: Verde, a opção 2 da direção (T-024, pedido 80: uma cor por frente, o Charlie verde com roxo). A
    Ardósia (opção 1) fica guardada, sem aplicar. */
export const PALETA_PADRAO: IdPaleta = "verde";

type Tom = {
  fundo: string;
  superficie: string;
  tinta: string;
  suave: string;
  /** vermelho de ação: fundo do botão, texto branco */
  acao: string;
  acaoHover: string;
  /** texto do botão de ação (branco, salvo na noite da casa, onde o botão é ouro) */
  acaoTexto?: string;
  /** vermelho como texto/ícone sobre o fundo (link, "Publicável", foco) */
  vermelhoTexto: string;
  /** amarelo de destaque: marca-texto, selo, progresso, estrela. Nunca texto sobre o fundo. */
  amarelo: string;
  /** amarelo escurecido para quando precisa ler (texto ou contorno de estrela) */
  amareloTinta: string;
  /** marca-texto do editor (sólido, sobre a superfície) */
  marcaTexto: string;
  /** seleção suave (item ativo, chip marcado) */
  selecao: string;
  /** perigo: framboesa, longe do vermelho de ação (≥ 30° de matiz) e sempre com ícone + verbo */
  perigo: string;
};

export type Paleta = {
  id: IdPaleta;
  nome: string;
  ideia: string;
  /** fundo e acentos para o seletor */
  amostra: [fundo: string, vermelho: string, amarelo: string];
  dia: Tom;
  noite: Tom & { base: "noite da casa" | "verde-biblioteca" };
  /** as que já existiam: só para comparar */
  referencia?: boolean;
};

const NOITE_CASA = { fundo: "#120D19", superficie: "#1C1526", tinta: "#F5F2EC", suave: "#B3AABF" };
const BIBLIOTECA = { fundo: "#0F1412", superficie: "#161C19", tinta: "#ECE5D6", suave: "#A7A493" };
const PERIGO_DIA = "#A3195B";
const PERIGO_NOITE = "#F07BA6";

export const PALETAS: Paleta[] = [
  {
    id: "ardosia",
    nome: "Ardósia",
    ideia: "Opção 1 da direção (guardada desde o pedido 80): o vermelho do Tijolo na ação, preto e branco na maior parte e um azul-ardósia de apoio nos detalhes, com cinzas azulados.",
    amostra: ["#EEF1F6", "#A44D3E", "#3D4FB0"],
    dia: {
      fundo: "#EEF1F6", superficie: "#FFFFFF", tinta: "#141821", suave: "#586174",
      acao: "#A44D3E", acaoHover: "#8E3F32", vermelhoTexto: "#9A4537",
      amarelo: "#3D4FB0", amareloTinta: "#2F3E94", marcaTexto: "#DBE2FF", selecao: "#E3E7F8", perigo: PERIGO_DIA,
    },
    noite: {
      base: "noite da casa", ...NOITE_CASA,
      acao: "#A44D3E", acaoHover: "#B55A4A", vermelhoTexto: "#E58F78",
      amarelo: "#94A3F5", amareloTinta: "#B3BEF8", marcaTexto: "#94A3F5", selecao: "#1E2340", perigo: PERIGO_NOITE,
    },
  },
  {
    id: "verde",
    nome: "Verde",
    ideia: "Opção 2 da direção (a do Charlie desde o pedido 80): o verde de ação do Charlie original com o roxo da casa nos detalhes.",
    amostra: ["#F3F4F2", "#15803D", "#6A4BC4"],
    dia: {
      fundo: "#F3F4F2", superficie: "#FFFFFF", tinta: "#171A18", suave: "#5D635F",
      acao: "#15803D", acaoHover: "#116A32", vermelhoTexto: "#15803D",
      amarelo: "#6A4BC4", amareloTinta: "#553A9E", marcaTexto: "#E6DCFA", selecao: "#EBE4F6", perigo: PERIGO_DIA,
    },
    noite: {
      base: "noite da casa", ...NOITE_CASA,
      acao: "#15803D", acaoHover: "#1A9447", vermelhoTexto: "#6EE7A0",
      amarelo: "#A48BF0", amareloTinta: "#A48BF0", marcaTexto: "#A48BF0", selecao: "#2C2340", perigo: PERIGO_NOITE,
    },
  },
  {
    id: "poltrona",
    nome: "Poltrona",
    ideia: "O tomate da luz da poltrona e o ocre do livro, num branco quente-neutro. A mais fiel à capa.",
    amostra: ["#F7F7F5", "#B8472F", "#C9A94E"],
    dia: {
      fundo: "#F7F7F5", superficie: "#FFFFFF", tinta: "#1C1B1A", suave: "#6B6762",
      acao: "#B8472F", acaoHover: "#A33C27", vermelhoTexto: "#A9402B",
      amarelo: "#C9A94E", amareloTinta: "#7A5F1E", marcaTexto: "#F1E2AC", selecao: "#F8E6E1", perigo: PERIGO_DIA,
    },
    noite: {
      base: "noite da casa", ...NOITE_CASA,
      acao: "#B8472F", acaoHover: "#C9553C", vermelhoTexto: "#EE8C74",
      amarelo: "#D9BC68", amareloTinta: "#D9BC68", marcaTexto: "#D9BC68", selecao: "#3A1F22", perigo: PERIGO_NOITE,
    },
  },
  {
    id: "tijolo",
    nome: "Tijolo",
    ideia: "O meio-tom literal da poltrona com o amarelo mostarda, num branco neutro. Quieta, de papelaria.",
    amostra: ["#F4F4F2", "#A44D3E", "#D6A532"],
    dia: {
      fundo: "#F4F4F2", superficie: "#FFFFFF", tinta: "#1E1D1B", suave: "#66635E",
      acao: "#A44D3E", acaoHover: "#8E3F32", vermelhoTexto: "#9A4537",
      amarelo: "#D6A532", amareloTinta: "#7C5A10", marcaTexto: "#F4DD9C", selecao: "#F3E4E0", perigo: PERIGO_DIA,
    },
    noite: {
      base: "verde-biblioteca", ...BIBLIOTECA,
      acao: "#A44D3E", acaoHover: "#B55A4A", vermelhoTexto: "#E58F78",
      amarelo: "#D6B867", amareloTinta: "#D6B867", marcaTexto: "#D6B867", selecao: "#2E2220", perigo: PERIGO_NOITE,
    },
  },
  {
    id: "carmim",
    nome: "Carmim",
    ideia: "Um carmim profundo com amarelo manteiga, num branco frio. Mais séria, de encadernação.",
    amostra: ["#F2F3F4", "#9B2C2C", "#F1D67E"],
    dia: {
      fundo: "#F2F3F4", superficie: "#FFFFFF", tinta: "#1B1D20", suave: "#62666C",
      acao: "#9B2C2C", acaoHover: "#85232A", vermelhoTexto: "#9B2C2C",
      amarelo: "#F1D67E", amareloTinta: "#76590F", marcaTexto: "#F7E6A8", selecao: "#F4E3E3", perigo: "#8A1F6B",
    },
    noite: {
      base: "noite da casa", ...NOITE_CASA,
      acao: "#9B2C2C", acaoHover: "#AE3A38", vermelhoTexto: "#EC8A86",
      amarelo: "#F1D67E", amareloTinta: "#F1D67E", marcaTexto: "#F1D67E", selecao: "#371B22", perigo: "#E58BD0",
    },
  },
  {
    id: "sistema",
    nome: "Sistema",
    ideia: "O cinza da Apple (#F5F5F7) com um tomate mais vivo e o ocre claro do livro. A mais produto.",
    amostra: ["#F5F5F7", "#BA3F2A", "#CFB352"],
    dia: {
      fundo: "#F5F5F7", superficie: "#FFFFFF", tinta: "#1D1D1F", suave: "#6E6E73",
      acao: "#BA3F2A", acaoHover: "#A23522", vermelhoTexto: "#B13A26",
      amarelo: "#CFB352", amareloTinta: "#7A5F1E", marcaTexto: "#F2E4B0", selecao: "#FBE8E4", perigo: PERIGO_DIA,
    },
    noite: {
      base: "verde-biblioteca", ...BIBLIOTECA,
      acao: "#BA3F2A", acaoHover: "#CB4D37", vermelhoTexto: "#EE8C74",
      amarelo: "#DCC06A", amareloTinta: "#DCC06A", marcaTexto: "#DCC06A", selecao: "#33201C", perigo: PERIGO_NOITE,
    },
  },
  {
    id: "sombra",
    nome: "Sombra",
    ideia: "A sombra da poltrona, quase vinho, com o ocre do livro. A mais escura e a de maior contraste.",
    amostra: ["#F5F5F3", "#8E3B2E", "#C4A851"],
    dia: {
      fundo: "#F5F5F3", superficie: "#FFFFFF", tinta: "#1D1C1A", suave: "#67645F",
      acao: "#8E3B2E", acaoHover: "#7A3227", vermelhoTexto: "#8E3B2E",
      amarelo: "#C4A851", amareloTinta: "#74591B", marcaTexto: "#EEDFAA", selecao: "#F1E3E0", perigo: PERIGO_DIA,
    },
    noite: {
      base: "noite da casa", ...NOITE_CASA,
      acao: "#8E3B2E", acaoHover: "#A04536", vermelhoTexto: "#E4917E",
      amarelo: "#D4B862", amareloTinta: "#D4B862", marcaTexto: "#D4B862", selecao: "#351D20", perigo: PERIGO_NOITE,
    },
  },
  {
    id: "casa",
    nome: "Casa",
    ideia: "A de hoje: papel #F6F2EA, ameixa na ação e ametista no destaque. Fica para comparar.",
    amostra: ["#F6F2EA", "#2A1446", "#6A4BC4"],
    referencia: true,
    dia: {
      fundo: "#F6F2EA", superficie: "#FFFDF9", tinta: "#1F1828", suave: "#675F72",
      acao: "#2A1446", acaoHover: "#3A2160", vermelhoTexto: "#6A4BC4",
      amarelo: "#D4A514", amareloTinta: "#7E5F26", marcaTexto: "#FAE3A0", selecao: "#EBE4F6", perigo: "#B5312A",
    },
    noite: {
      base: "noite da casa", ...NOITE_CASA,
      acao: "#E3C88F", acaoHover: "#ECD6A6", acaoTexto: "#2A1446", vermelhoTexto: "#A48BF0",
      amarelo: "#E3C88F", amareloTinta: "#E3C88F", marcaTexto: "#E3C88F", selecao: "#2C2340", perigo: "#E5675E",
    },
  },
  {
    id: "capa",
    nome: "Antes",
    ideia: "O que existia: o papel #F6F2EA com o vermelho #B24A35 da poltrona, sem amarelo.",
    amostra: ["#F6F2EA", "#B24A35", "#D4A514"],
    referencia: true,
    dia: {
      fundo: "#F6F2EA", superficie: "#FFFDF9", tinta: "#1F1828", suave: "#675F72",
      acao: "#B24A35", acaoHover: "#9D3B28", vermelhoTexto: "#A9432F",
      amarelo: "#D4A514", amareloTinta: "#7E5F26", marcaTexto: "#FAE3A0", selecao: "#F6E3DC", perigo: "#B5312A",
    },
    noite: {
      base: "noite da casa", ...NOITE_CASA,
      acao: "#E3C88F", acaoHover: "#ECD6A6", acaoTexto: "#2A1446", vermelhoTexto: "#A48BF0",
      amarelo: "#E3C88F", amareloTinta: "#E3C88F", marcaTexto: "#E3C88F", selecao: "#2C2340", perigo: "#E5675E",
    },
  },
];

export const paletaPorId = (id: IdPaleta) => PALETAS.find((p) => p.id === id) ?? PALETAS[0]!;

/* ---------- Contraste WCAG 2.x ---------- */

function luminancia(hex: string) {
  const h = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const f = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r!) + 0.7152 * f(g!) + 0.0722 * f(b!);
}

export function contraste(a: string, b: string) {
  const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m);
  return (x! + 0.05) / (y! + 0.05);
}

/** Texto: AA 4,5. Elemento gráfico e texto grande: 3. Decorativo: não se mede contra AA. */
export type Exigencia = "texto" | "grafico" | "decorativo";
export type Par = { rotulo: string; frente: string; fundo: string; exige: Exigencia };

/** Os pares que cada paleta usa de fato, por tema. */
export function paresDe(t: Tom, noite = false): Par[] {
  return [
    { rotulo: "Botão: texto na ação", frente: t.acaoTexto ?? "#FFFFFF", fundo: t.acao, exige: "texto" },
    { rotulo: "Tinta no fundo", frente: t.tinta, fundo: t.fundo, exige: "texto" },
    { rotulo: "Tinta suave no fundo", frente: t.suave, fundo: t.fundo, exige: "texto" },
    { rotulo: "Tinta suave na superfície", frente: t.suave, fundo: t.superficie, exige: "texto" },
    { rotulo: "Vermelho como texto no fundo", frente: t.vermelhoTexto, fundo: t.fundo, exige: "texto" },
    { rotulo: "Tinta no marca-texto", frente: noite ? "#1B1720" : t.tinta, fundo: t.marcaTexto, exige: "texto" },
    { rotulo: "Selo: tinta escura no amarelo", frente: "#1B1720", fundo: t.amarelo, exige: "texto" },
    { rotulo: "Amarelo de texto no fundo", frente: t.amareloTinta, fundo: t.fundo, exige: "texto" },
    { rotulo: "Foco (anel) no fundo", frente: t.vermelhoTexto, fundo: t.fundo, exige: "grafico" },
    noite
      ? { rotulo: "Perigo como texto no fundo", frente: t.perigo, fundo: t.fundo, exige: "texto" }
      : { rotulo: "Perigo: branco no botão", frente: "#FFFFFF", fundo: t.perigo, exige: "texto" },
    { rotulo: "Amarelo puro no fundo (só barra e mancha)", frente: t.amarelo, fundo: t.fundo, exige: "decorativo" },
  ];
}

export function passa(c: number, exige: Exigencia) {
  if (exige === "decorativo") return null;
  return c >= (exige === "texto" ? 4.5 : 3);
}
