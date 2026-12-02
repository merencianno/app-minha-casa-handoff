# Inventário do handoff · app Minha Casa

Tudo o que foi produzido para o app (Casa, Charlie e Fórum), separado em três grupos. Montado em 2026-12-02 a partir
do código, do registro de decisões do projeto de design e dos links publicados. Cada link foi conferido (HTTP 200)
nessa data.

- **A · Final, para usar.** A versão mais recente do app e a direção visual adotada. **Não aprovado como versão de
  produção; em alinhamento.**
- **B · Processo criativo.** Briefing, moodboard, apresentações, páginas de exploração, versões e testes que não foram
  para a direção final. **Não está aprovado:** serve para entender o caminho, não para implementar.
- **C · Fora deste handoff.** O lançamento do Ícaro e tudo o que não é o app.

**Status das frentes:** a Casa é o que segue agora. **O Charlie e o Fórum estão em stand-by e entram de forma
incremental**; ainda há alinhamento interno sobre o que vai ao ar.

"Repositório de origem" é o repositório de design (privado) de onde este saiu; o caminho entre parênteses é o de lá.

## A · Final, para usar

| # | O quê | Link | Caminho | Status |
|---|---|---|---|---|
| A1 | **Protótipo do app (a plataforma)**: Casa, Charlie e Fórum, versão mais recente (com a revisão do celular e do tablet e os cards finais) | https://mobile-revisao.app-aminha-casa.pages.dev/proposta/inicio | este repositório, `src/app/proposta/` (origem: branch `mobile-revisao`) | Mais recente. Não aprovado como produção; em alinhamento. Charlie e Fórum em stand-by |
| A2 | Charlie (dentro do A1) | https://mobile-revisao.app-aminha-casa.pages.dev/proposta/charlie | `src/app/proposta/charlie/` | Stand-by, entra incremental |
| A3 | Fórum (dentro do A1) | https://mobile-revisao.app-aminha-casa.pages.dev/proposta/forum | `src/app/proposta/forum/` | Stand-by, entra incremental |
| A4 | **Direção visual final** (a apresentação que fecha a direção: moodboard, marcas, telas e o caminho até o design system), com narração | https://apresentacao-charlie.app-aminha-casa.pages.dev/apresentacao-v4 | origem: branch `apresentacao-charlie`, `src/app/apresentacao-v4/` | Direção adotada. Em alinhamento |
| A5 | **Página de vendas do app** (o site do appaminhacasa refeito sobre a direção) | https://site-amc.app-aminha-casa.pages.dev/site | este repositório, `src/app/site/` e `public/site/` (origem: branch `site-amc`) | Peça em cima da direção; não publicada no domínio (appaminhacasa.com.br segue o site atual) |
| A6 | **Marcas finais** (Casa, Charlie, Fórum: horizontal, símbolo e KV, claro e escuro; medalhão da casa) | ver A4 e o Design System | `public/id/abertura/`, `public/id/medalhao/`, `public/id/marcas/` | Finais |
| A7 | **Design System** (tokens, temas, componentes, página navegável) | publicado com a página de handoff | `design-system/`, `docs/DESIGN-SYSTEM.md` | v0.1, extraído do código |
| A8 | **Desktop → web no celular → nativo** | — | `docs/MOBILE.md` | Guia para a etapa nativa |
| A9 | Auditoria do celular e performance antes × depois | — | `docs/mobile/auditoria.md`, `docs/mobile/performance.md` | Referência (as correções já estão no A1) |
| A10 | Backlog do que a apresentação mostra e o app ainda não tem | — | `docs/BACKLOG.md` | Aberto |

## B · Processo criativo (não aprovado)

Tudo aqui foi parte do caminho. O que não foi para a direção final não está aprovado.

### Briefing e base

| # | O quê | Link | Caminho (origem) | Status |
|---|---|---|---|---|
| B1 | **A home do processo**: índice com o briefing, a identidade, os guias e as telas de cada rodada | https://dev.app-aminha-casa.pages.dev/ | `src/app/page.tsx` (branch `dev`) | Processo |
| B2 | Linha do tempo das decisões (de agosto à call de 09/10) | https://dev.app-aminha-casa.pages.dev/briefing/linha-do-tempo | `src/app/briefing/linha-do-tempo/` | Processo |
| B3 | Call com o CTO de 14/10: citações e as 18 tarefas, com o que foi feito | https://dev.app-aminha-casa.pages.dev/direcao/call-cto | `src/app/direcao/call-cto/`, `briefing/2026-10-14-call-cto/` | 17 de 18 feitas; o Clube ficou para depois |
| B4 | Briefing consolidado (calls de 16/09 e 09/10, áudios, inventário de 104 telas) | — | `briefing/2026-10-11-briefing.md`, `briefing/2026-10-11-inventario-telas.md` | Documento interno |
| B5 | Módulos e primeiros prompts (Home, Charlie, Fórum, Perfil) | — | `modulos/` | Superado |
| B6 | **Moodboard** (board de referências de app, editorial e materiais) | dentro das apresentações: A4 e B29 | — | Referência; entrou na direção final pela apresentação |

### Identidade e direção (páginas `/direcao/*`, todas no preview da `dev`)

| # | O quê | Link | Status |
|---|---|---|---|
| B7 | Paleta white-first (board A/B) | https://dev.app-aminha-casa.pages.dev/direcao/paleta | Descartada: o escuro "biblioteca" e o azul de info foram reprovados; a paleta foi decidida depois (casa roxa e dourada, Charlie verde, Fórum azul) |
| B8 | Cor do Charlie: 5 paletas da capa (Poltrona, Tijolo, Carmim, Sistema, Sombra) | https://dev.app-aminha-casa.pages.dev/direcao/charlie/cor | Exploração; venceu o verde |
| B9 | Fonte e logo de pena do Charlie (4 logotipos) | https://dev.app-aminha-casa.pages.dev/direcao/marca | Arquivo |
| B10 | Identidade original (v1), atual (4.x), refinada, logo e variações, tipografia aplicada | https://dev.app-aminha-casa.pages.dev/direcao/id/refinada (e `/original`, `/atual`, `/logo`, `/tipografia`) | Original e atual são arquivo; as demais foram propostas |
| B11 | Logo com profundidade (relevo, extrusão, cunhado) | https://dev.app-aminha-casa.pages.dev/direcao/id/logo-3d | Proposta sem decisão |
| B12 | Ouro líquido em movimento e 12 botões de ouro | https://dev.app-aminha-casa.pages.dev/direcao/id/ouro-liquido · `/direcao/id/botoes` | Teste |
| B13 | Charlie hoje, refinado e tipografia de leitura | https://dev.app-aminha-casa.pages.dev/direcao/charlie/refinada (e `/atual`, `/tipografia`) | A Newsreader foi decidida; o resto ficou como exploração |
| B14 | Assinatura e símbolo do Charlie (caneta-tinteiro, leitor na poltrona) | https://dev.app-aminha-casa.pages.dev/direcao/charlie/assinatura | Superado pelas logos finais (A6) |
| B15 | Ilustrações do Charlie (cenas com easter-eggs do *Complete Investor*) | https://dev.app-aminha-casa.pages.dev/direcao/charlie/ilustracoes | Nenhuma cena aprovada inteira |
| B16 | Guia de imagem e guia de interações | https://dev.app-aminha-casa.pages.dev/direcao/imagem · `/direcao/interacoes` | Proposta; as interações entraram no app (ícone vivo) |
| B17 | Logo do topo e thumbs com título em CSS | https://dev.app-aminha-casa.pages.dev/direcao/logo-topo · `/direcao/thumbs` | Ficou para depois |
| B18 | Medalhão 3D, brasões do Charlie e do Fórum, "A" da casa (G1 escolhido) | https://dev.app-aminha-casa.pages.dev/direcao/id/medalhao | Brasões vetados ("nunca foi uma logo aprovada"); entraram as logos finais |
| B19 | Estudo zero "biblioteca pessoal contemporânea" (paletas A/B/C) | — | Superado, anterior ao repositório |

### Versões do app e testes

| # | O quê | Link | Status |
|---|---|---|---|
| B20 | Home do Charlie, conceito feito antes do briefing, e boas-vindas | https://dev.app-aminha-casa.pages.dev/charlie | Teste, não usado |
| B21 | Proposta do app antes da revisão do celular (estado da `dev`) | https://dev.app-aminha-casa.pages.dev/proposta/inicio | Superada pelo A1 |
| B22 | Aulas v1 e v2 (antes da v3, a atual) | https://dev.app-aminha-casa.pages.dev/proposta/inicio?versao=1 · `?versao=2` | Guardadas para comparar |
| B23 | Rodadas de execução assistida: casa única, player, menu de 3 frentes, medalhão vermelho | https://codex-dev.app-aminha-casa.pages.dev | Absorvida na `dev`; medalhão vermelho descartado |
| B24 | Versão white "sem amarras" (white por padrão, casa dourada com o A G1) | https://proposta-white.app-aminha-casa.pages.dev | Adiada; não foi para a direção |
| B25 | Canvas do user flow (35 telas, 117 ligações) e comentários por tela com áudio | https://fluxo-comentarios.app-aminha-casa.pages.dev/fluxo | Ferramenta de processo |
| B26 | Clube no formato Discord/Meet | — (tag `clube-discord` na origem) | Descartado: virou bento |
| B27 | Segundo cérebro no Charlie (biblioteca por selos, grafo) | — (branch `codex/segundo-cerebro-e-roteiro-2026-10-23` na origem) | Adiado; fora da direção |
| B28 | Sprint da designer no Figma (onboarding do Charlie, cards, campo, logos) | — (branch própria na origem) | Autoria da designer; o que foi aprovado entrou no A1 (cards, campo, logos) |

### Apresentações ao Ícaro (antes da final)

| # | O quê | Link | Status |
|---|---|---|---|
| B29 | Apresentação v1 (46 slides, moodboard, quadros do Figma, telas reais) | https://a7e18ec9.app-aminha-casa.pages.dev/apresentacao | Base das seguintes |
| B30 | Validação dos blocos animados do Figma | https://85401f08.app-aminha-casa.pages.dev/apresentacao | Processo |
| B31 | Apresentação v1 revisada (25/10) | https://direcao-icaro.app-aminha-casa.pages.dev/apresentacao | Substituída |
| B32 | Apresentação v2 (76 slides) | https://apresentacao-charlie.app-aminha-casa.pages.dev/apresentacao | **Vetada** ("inventou layout e frases") |
| B33 | Apresentação v3 (49 paradas) | https://apresentacao-charlie.app-aminha-casa.pages.dev/apresentacao-v3 | Substituída pela v4 (A4) |

## C · Fora deste handoff

Não entram aqui e não estão neste repositório:

- **Lançamento do Ícaro** (Lançamento Pago de 12/12, Crie o seu Próprio Sistema, Prospere, Proteção Patrimonial,
  campanha 12/12): páginas, VSLs, ads, trailer e teasers, board de gestão e de ads. Tem handoff próprio, entregue ao
  time do lançamento.
- Qualquer material de outros clientes ou projetos.

## Drive

O material do app **não está no Drive**: o código, as marcas e as páginas estão neste repositório e nos links acima.
No Drive do time ficam as fotos oficiais do Ícaro (estúdio, palestra, reels), úteis para capas e telas; o acesso é o
do próprio Drive.
