/* Artes das capas sem texto (§140, T-024): id do conteúdo → arquivo em public/casa/proposta/inicio/artes/.
   O título entra em CSS (<CapaArte>, Sentient branca embaixo à esquerda). Os episódios herdam a arte da coleção (a raiz)
   com o próprio título; as Sequências Proibidas ficam de fora (capas próprias em stories).

   VAZIO DE PROPÓSITO: nenhuma arte foi aprovada pela direção ainda. Sem arte no mapa, a capa do Ícaro (com o título
   gravado) aparece como sempre, sem título em CSS por cima. As candidatas estão em artes/candidatas/ e só a folha
   /direcao/thumbs as usa. Para ligar uma aprovada: copiar o webp para artes/<id>.webp e pôr aqui  "38": "38.webp". */
export const ARTES: Record<string, string> = {};
