export type Tipo = "modulo" | "serie_video" | "serie_audio" | "sequencia" | "transmissao" | "aula" | "parte_video" | "episodio_audio";
export type CategoriaId = "familia" | "investimentos";

export type Conteudo = {
  id: string;
  tipo: Tipo;
  nome: string;
  descricao?: string;
  duracaoS?: number;
  categoria?: CategoriaId;
  agendadaEm?: string;
  apresentadores?: string;
  numero?: number;
  /** tem transcrição no pacote (áudio com texto) */
  transcricao?: boolean;
  /** há prévia em vídeo recortada em public/casa/proposta/inicio/previas/<id>.mp4 */
  previa?: boolean;
  /** há quadro da prévia (sem texto na arte) em previas/<id>.jpg */
  quadro?: boolean;
  /** há capa de 1280 px em grandes/<id>.webp */
  grande?: boolean;
  /** o pacote não trouxe a capa (replays antigos): recorte do print 13 */
  semCapa?: boolean;
  progresso?: { posicaoS: number; duracaoS: number; concluida: boolean; em?: string | null };
  filhos?: Conteudo[];
};
