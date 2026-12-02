/* Mapa das Configurações (T-024, pedido 72, item 39): as seções da lista da esquerda e o índice da busca
   "Buscar configuração". A rota interna mora no hash (#conta/senha), porque o site é estático (T-020).

   `oculta`: entra no código pronta, mas não aparece. Para mostrar, tire o `oculta` (ou abra a página com
   ?todas para ver como fica). A direção: "Privacidade e segurança eu acho que não tem por que ter no momento". */

export type IdSecao = "conta" | "seguranca" | "privacidade" | "notificacoes" | "acessibilidade" | "recursos";

export type Secao = { id: IdSecao; nome: string; oculta?: boolean };

export const SECOES: Secao[] = [
  { id: "conta", nome: "Sua conta" },
  { id: "seguranca", nome: "Segurança e acesso à conta", oculta: true },
  { id: "privacidade", nome: "Privacidade e segurança", oculta: true },
  { id: "notificacoes", nome: "Notificações" },
  { id: "acessibilidade", nome: "Acessibilidade, exibição e idiomas" },
  { id: "recursos", nome: "Recursos adicionais" },
];

/* Central de Ajuda: sai do app (seta ↗, como no X). O app original manda a ajuda para o WhatsApp do suporte
   (05-suporte, ios/56-suporte: "fale.appaminhacasa.com.br"). Slot: trocar quando a casa tiver uma central. */
export const CENTRAL_DE_AJUDA = "https://fale.appaminhacasa.com.br";
export const EMAIL_SUPORTE = "suporte@appaminhacasa.com.br";
/* Mock evidente, o mesmo dos prints do app original (10-editar-nome, ios/55). */
export const EMAIL_DA_CONTA = "marina.souza@exemplo.com";

/** Uma entrada da busca. `alvo` é o id do controle dentro da seção (rola até ele). */
export type Entrada = { rota: string; titulo: string; secao: IdSecao | null; alvo?: string; termos?: string; externo?: string };

export const INDICE: Entrada[] = [
  { rota: "conta/informacoes", titulo: "Informações da conta", secao: "conta", termos: "nome e-mail email telefone foto celular" },
  { rota: "conta/senha", titulo: "Altere sua senha", secao: "conta", termos: "senha trocar mudar" },
  { rota: "conta/dados", titulo: "Faça download de um arquivo com seus dados", secao: "conta", termos: "baixar arquivo dados exportar" },
  { rota: "conta/desativar", titulo: "Desative sua conta", secao: "conta", termos: "excluir apagar desativar encerrar" },
  { rota: "conta", alvo: "cfg-sair", titulo: "Sair da conta", secao: "conta", termos: "sair logout desconectar" },
  { rota: "seguranca", titulo: "Aparelhos conectados", secao: "seguranca", termos: "sessões aparelhos celular sair de todos" },
  { rota: "privacidade", titulo: "Mensagens diretas", secao: "privacidade", termos: "mensagens quem pode pendentes" },
  { rota: "notificacoes/preferencias", titulo: "Preferências de notificação", secao: "notificacoes", termos: "push e-mail email respostas citações apoios mensagens aulas ao vivo recados novidades" },
  { rota: "notificacoes/filtros", titulo: "Filtros de notificação", secao: "notificacoes", termos: "silenciar qualidade filtro" },
  { rota: "acessibilidade", alvo: "cfg-tema", titulo: "Tema", secao: "acessibilidade", termos: "claro escuro modo escuro noite cor" },
  { rota: "acessibilidade", alvo: "cfg-fonte", titulo: "Fonte", secao: "acessibilidade", termos: "letra serifa sem serifa" },
  { rota: "acessibilidade", alvo: "cfg-tamanho", titulo: "Tamanho do texto", secao: "acessibilidade", termos: "fonte letra maior menor zoom" },
  { rota: "acessibilidade", alvo: "cfg-movimento", titulo: "Reduzir movimento", secao: "acessibilidade", termos: "animação animações movimento" },
  { rota: "acessibilidade", alvo: "cfg-online", titulo: "Aparecer online", secao: "acessibilidade", termos: "presença invisível visível online" },
  { rota: "acessibilidade", alvo: "cfg-idioma", titulo: "Idioma do app", secao: "acessibilidade", termos: "idioma língua português inglês english" },
  { rota: "recursos", alvo: "cfg-suporte", titulo: "Ajuda e suporte", secao: "recursos", termos: "whatsapp e-mail email suporte contato ajuda perguntas frequentes faq" },
  { rota: "recursos", alvo: "cfg-sobre", titulo: "Termos de Uso", secao: "recursos", termos: "termos" },
  { rota: "recursos", alvo: "cfg-sobre", titulo: "Política de Privacidade", secao: "recursos", termos: "privacidade" },
  { rota: "recursos", alvo: "cfg-sobre", titulo: "Política de cookies", secao: "recursos", termos: "cookies" },
  { rota: "recursos", alvo: "cfg-diversos", titulo: "Carreiras", secao: "recursos", termos: "vagas trabalhe" },
  { rota: "recursos", alvo: "cfg-diversos", titulo: "Desenvolvedores", secao: "recursos", termos: "api desenvolvedor" },
  { rota: "", titulo: "Central de Ajuda", secao: null, termos: "ajuda suporte", externo: CENTRAL_DE_AJUDA },
];

export const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();

export function buscar(termo: string, secoes: Secao[]): Entrada[] {
  const t = normalizar(termo);
  if (!t) return [];
  const visiveis = new Set(secoes.map((s) => s.id));
  const daSecao: Entrada[] = secoes.map((s) => ({ rota: s.id, titulo: s.nome, secao: s.id }));
  return [...daSecao, ...INDICE.filter((e) => e.secao === null || visiveis.has(e.secao))].filter((e) =>
    normalizar(`${e.titulo} ${e.termos ?? ""}`).includes(t),
  );
}
