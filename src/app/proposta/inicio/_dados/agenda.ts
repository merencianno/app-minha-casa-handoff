/* MOCK (Figma, §J68 item 13): as próximas transmissões do card "Próximas" da home. O pacote do produto não traz
   agenda nenhuma (a última transmissão é o Pensando Alto #018, de 05/10/2026), então tudo aqui é dado de teste
   para validar a formatação: as datas, as horas e os rótulos são genéricos ("Pensando Alto #19", "Mentoria ao vivo")
   e não são títulos de aula reais. Trocar pela agenda da API quando ela existir. */

export type Agendada = {
  id: string;
  /** rótulo genérico (mock): o quadro e o número, ou o tipo da transmissão */
  titulo: string;
  /** o quadro, quando há (vira o sobretítulo dourado) */
  quadro: string | null;
  /** início, ISO com o fuso de Brasília */
  inicio: string;
  /** a que vem primeiro e já está marcada como ao vivo: ponto vermelho pulsando */
  aoVivo: boolean;
  /** fundo do item em destaque: um quadro sem texto do Pensando Alto (o da transmissão #018) */
  capa: string | null;
};

export const AGENDA: Agendada[] = [
  { id: "mock-pa-19", titulo: "Pensando Alto #19", quadro: "Pensando Alto", inicio: "2026-10-15T20:00:00-03:00", aoVivo: true, capa: "/casa/proposta/inicio/previas/159.jpg" },
  { id: "mock-mentoria", titulo: "Mentoria ao vivo", quadro: null, inicio: "2026-10-21T20:00:00-03:00", aoVivo: false, capa: null },
  { id: "mock-pa-20", titulo: "Pensando Alto #20", quadro: "Pensando Alto", inicio: "2026-10-29T20:00:00-03:00", aoVivo: false, capa: null },
];

const FUSO = "America/Sao_Paulo";
/** { dia: "15", mes: "out", semana: "qui", hora: "20h" } */
export function quando(iso: string) {
  const d = new Date(iso);
  const parte = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, ...o }).format(d).replace(".", "");
  const h = Number(parte({ hour: "2-digit", hourCycle: "h23" }));
  const m = Number(parte({ minute: "2-digit" }));
  return {
    dia: parte({ day: "2-digit" }),
    mes: parte({ month: "short" }),
    semana: parte({ weekday: "short" }),
    hora: m ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`,
  };
}
