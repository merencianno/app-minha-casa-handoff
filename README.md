# Minha Casa · protótipo do app (Casa, Charlie e Fórum)

O app **A Minha Casa** reúne três coisas num lugar só: a **Casa** (as aulas, o Início, o Explorar e o Perfil), o
**Charlie** (o caderno de estudo: editor, PDF com OCR, mapa mental, gravador, transcritor e clube de leitura) e o
**Fórum** (a praça de conversa da comunidade). Este repositório é o **front navegável** dessas três frentes, com a
direção visual adotada, para quem vai levar o app a produção: ver cada tela, abrir o código e portar.⁠‌‌​‌​‌​‌​​​​‌‌‌‌​​‌‌‌​​​⁠

> **Status:** protótipo de front. Sem backend, com dados simulados (mock data). **Não aprovado como versão de
> produção; em alinhamento.** O Charlie e o Fórum estão em stand-by e entram de forma incremental.

- **Ver rodando:** https://mobile-revisao.app-aminha-casa.pages.dev/proposta/inicio
- **Design System:** [`design-system/`](design-system/) · [`docs/DESIGN-SYSTEM.md`](docs/DESIGN-SYSTEM.md)
- **Desktop → celular → app nativo:** [`docs/MOBILE.md`](docs/MOBILE.md)
- **O que é final e o que foi processo:** [`HANDOFF-INVENTARIO.md`](HANDOFF-INVENTARIO.md)

## Sumário

1. [Para que serve](#para-que-serve)
2. [Stack](#stack)
3. [Como rodar](#como-rodar)
4. [Estrutura de pastas](#estrutura-de-pastas)
5. [Rotas e telas](#rotas-e-telas)
6. [Design System](#design-system)
7. [O que está pronto e o que falta](#o-que-está-pronto-e-o-que-falta)
8. [Decisões e limitações](#decisões-e-limitações)
9. [Contato e licença](#contato-e-licença)

## Para que serve

O problema: a direção visual nova do app precisava chegar a quem programa sem virar uma pilha de prints. Aqui cada
tela existe, navega e responde ao toque, nas três larguras (computador, tablet e celular), com os dados de exemplo no
lugar onde vai entrar o dado real.

Use para:

- **ver o comportamento** de cada tela (estados, transições, gestos) antes de reescrever no app de produção;
- **copiar os tokens** de cor, tipo, espaço e movimento ([`design-system/tokens.css`](design-system/tokens.css) e
  [`tokens.json`](design-system/tokens.json));
- **achar onde entra o dado real**: tudo o que é simulado mora em pastas `_dados/` (lista abaixo).

Não use para: subir em produção do jeito que está. Não há autenticação, API, banco nem regras de negócio.

## Stack

| Peça | Versão | Para quê |
|---|---|---|
| Next.js (App Router) | 15.5 | rotas e build **estático** (`output: "export"`, sem servidor) |
| React | 19.1 | UI |
| TypeScript | 5 | tipos (`strict`) |
| Tailwind CSS | 4.3 | utilitários, escopados em `.ui-casa` |
| shadcn/ui + Radix | — | menus, modais, sheets, tooltips (`src/components/ui/`) |
| lucide-react | — | ícones |
| pdf.js + Tesseract.js | — | leitor de PDF e OCR do Charlie, carregados sob demanda |
| Playwright | 1.63 | teste de responsividade |

Node 24 (`.nvmrc`). Fontes: Sentient (Fontshare) e Instrument Sans (OFL), auto-hospedadas em `public/fontes/`;
Newsreader, Inter, Literata, Fraunces e Barlow Condensed vêm do Google Fonts via `next/font`.

## Como rodar

```bash
git clone https://github.com/merencianno/app-minha-casa-handoff.git
cd app-minha-casa-handoff
npm ci            # o postinstall copia os workers do pdf.js e do Tesseract para public/charlie/ocr/
npm run dev       # http://localhost:3100  (a raiz abre o Início da Casa)
```

Outros comandos:

```bash
npm run typecheck        # tsc --noEmit
npm run build            # gera out/ (site estático, ~280 páginas)
npm run preview          # build + serve out/ na 3100
npm run test:responsive  # Playwright: rotas críticas em 320–3840 px (sobe o dev sozinho)
```

O `out/` sobe em qualquer host estático (Cloudflare Pages, Netlify, S3). Não há variável de ambiente: o protótipo
não fala com nada fora do navegador.

**Parâmetros de URL úteis** (só do protótipo, não aparecem na tela):

| Parâmetro | Efeito |
|---|---|
| `?tema=escuro` / `?tema=claro` | força o tema da frente |
| `?aparelho=celular` / `?aparelho=computador` | força o convite para baixar o app como em cada aparelho |
| `?apresentacao=1` | tira os rótulos de "exemplo" (modo de captura) |
| `?versao=1` / `?versao=2` | versões antigas das aulas e do Explorar, guardadas para comparar |
| `?vazio=1` (bibliotecas do Charlie), `?comentarios=0` (aula) | estados vazios |

## Estrutura de pastas

```
src/
  app/
    layout.tsx, globals.css     raiz (fontes do next/font)
    page.tsx                    redireciona para /proposta/inicio
    proposta/                   o app inteiro
      layout.tsx                casca comum às quatro frentes, viewport do celular, player global
      _casca/                   casca, abertura de cada app, convite para o app nativo, modo de apresentação
      _player/                  player de áudio e vídeo global (Media Session, PiP)
      inicio/                   Casa: Início, categoria, curso, aula (+ _dados/, _ui/)
      explorar/                 catálogo de aulas
      salvos/                   salvos da Casa
      charlie/                  Charlie: biblioteca, editor, PDF, mapa, vídeos, gravador, transcritor, clube
      forum/                    Fórum: feed, post, discussão, área, busca, mensagens, avisos, regras, salvos
      perfil/                   perfil, perfil de outra pessoa, configurações, sua lista
      atomos/                   vitrine dos átomos de UI por frente
    site/                       página de vendas do app (/site): _ui/ (dobras, copy.ts, site.css), _legal/ (termos e políticas)
  components/
    casa/                       a casca (CascaApp), subnav, gaveta, ícone vivo, campo de resposta, paletas
    ui/                         componentes shadcn (button, dialog, sheet, popover…)
  styles/
    ui-casa.css                 tokens e componentes do sistema (fonte da verdade do visual)
    fontes.ts                   Fraunces e Newsreader (next/font)
  assets/marca/                 QR do app
public/
  casa/ charlie/ forum/         capas, prévias, ilustrações, GIFs e áudios de exemplo
  id/                           marcas finais (abertura/, medalhao/, marcas/) e avatares
  fontes/                       Sentient e Instrument Sans
  site/                         assets da página de vendas: telas/, marca/, direcao/, depoimentos/, fotos/
design-system/                  tokens.css, tokens.json, página navegável (index.html)
docs/                           MOBILE.md, DESIGN-SYSTEM.md, BACKLOG.md, mobile/ (auditoria e performance)
tests/responsividade.spec.ts    rotas críticas em 9 larguras
```

**Onde mora o dado simulado** (o que troca por API):

| Pasta | O que simula |
|---|---|
| `src/app/proposta/inicio/_dados/` | catálogo de aulas, cursos, séries, professores, agenda, transcrições |
| `src/app/proposta/charlie/_dados/` | biblioteca de pensamentos, vídeos, clube, importados; persistência em `localStorage`/IndexedDB |
| `src/app/proposta/forum/_dados/` | posts, áreas, discussões, pessoas, mensagens, avisos |
| `src/app/proposta/perfil/_dados/` | perfis de exemplo |

O progresso do player, os salvos e as preferências ficam no navegador (chaves `casa:*`, `charlie:*`), no lugar das
rotas que o backend vai servir (o comentário de `_player/controle.ts` cita o `PUT /api/progresso/:id` do original).

## Rotas e telas

| Rota | Tela |
|---|---|
| `/proposta/inicio` | Início da Casa (destaque com vídeo, Continue assistindo, fileiras, Mentorias) |
| `/proposta/inicio/[categoria]` | Família, Investimentos, Essenciais |
| `/proposta/inicio/curso/[id]` | curso |
| `/proposta/inicio/aula/[id]` | aula: player, transcrição ao lado, comentários como chat, avaliação |
| `/proposta/explorar` | catálogo (cursos em cima, feed embaixo) |
| `/proposta/salvos` | salvos |
| `/proposta/charlie` | Biblioteca de pensamentos |
| `/proposta/charlie/editor` | editor (edita no toque, barra presa ao teclado) |
| `/proposta/charlie/pdf` | leitor de PDF com grifo e OCR |
| `/proposta/charlie/mapa` | mapa mental |
| `/proposta/charlie/videos`, `/videos/[id]` | biblioteca de vídeos e estudo de um vídeo |
| `/proposta/charlie/gravador`, `/transcritor` | gravador e transcritor |
| `/proposta/charlie/clube` | clube de leitura (sala, chamada, leitura em grupo) |
| `/proposta/charlie/estudo/[id]` | estudo publicado |
| `/proposta/charlie/configuracoes` | configurações do Charlie |
| `/proposta/forum` | feed |
| `/proposta/forum/c/[...]`, `/d/[slug]`, `/a/[slug]` | post, discussão, área |
| `/proposta/forum/buscar`, `/mensagens`, `/avisos`, `/regras`, `/salvos` | busca, mensagens, notificações, regras, salvos |
| `/proposta/perfil`, `/perfil/[arroba]` | perfil (sempre escuro) e perfil de outra pessoa |
| `/proposta/perfil/configuracoes`, `/sua-lista` | configurações da conta e lista |
| `/proposta/atomos/[frente]` | vitrine dos átomos de UI |
| `/site` | **página de vendas do app** (o site do appaminhacasa refeito sobre a direção; no ar em https://site-amc.app-aminha-casa.pages.dev/site). Código em [`src/app/site/`](src/app/site/); `?apresentacao=1` rola sozinha (modo vitrine) |
| `/site/termos-de-uso`, `/site/politicas` | páginas legais da página de vendas (texto literal do site atual) |

## Design System

Os tokens saem do código: [`src/styles/ui-casa.css`](src/styles/ui-casa.css) é a fonte que o app usa, e
[`design-system/tokens.css`](design-system/tokens.css) é a mesma coisa organizada por tema (papel, Casa noite,
Charlie dia e noite, Fórum dia e noite), com [`tokens.json`](design-system/tokens.json) gerado dele
(`node design-system/gerar-tokens-json.mjs`). A página navegável está em
[`design-system/index.html`](design-system/index.html) (abre direto no navegador) e o guia de uso em
[`docs/DESIGN-SYSTEM.md`](docs/DESIGN-SYSTEM.md).

Em uma linha: **uma cor por app** (Casa roxa com ouro, à noite; Charlie verde, de dia; Fórum azul, de dia), serifa
Sentient no título e sem serifa no corpo, vidro só no que flutua, alvo de toque de 44 px.

## O que está pronto e o que falta

**Pronto (no protótipo):**

- as três frentes navegáveis no computador, no tablet e no celular, com as marcas finais e a abertura de cada app;
- revisão do celular e do tablet: voltar em toda tela filha, topo do celular com conta e avisos, editor do Charlie
  editável no toque, teclado tratado nos campos, alvos de 44 px, área segura (`viewport-fit=cover`);
- performance do celular: logo de 3,5 MB para 46 KB, avatares leves, vídeo do destaque sem preload, fontes sem
  preload inútil ([`docs/mobile/performance.md`](docs/mobile/performance.md));
- o card único do Charlie e do Fórum, o campo de resposta, o apoio com o polegar verde, comentários como chat na aula.

**Falta:**

- **todo o backend**: autenticação, API, banco, upload, busca, notificações push, tempo real do clube e das mensagens;
- o que a apresentação mostra e ainda não é tela ([`docs/BACKLOG.md`](docs/BACKLOG.md)): modos de sala do clube,
  aviso para quem ficou para trás na leitura, o "depois" da reconstrução de PDF por I.A, arrastar estudo no toque;
- LCP do celular abaixo de 4 s (hoje 6–7 s em 4G simulado): esqueleto antes da hidratação, menos `backdrop-filter`
  empilhado, `dynamic()` nos painéis ([`docs/mobile/performance.md`](docs/mobile/performance.md));
- favicon e ícones do app a partir do medalhão final;
- o empacotamento nativo (iOS e Android): ver [`docs/MOBILE.md`](docs/MOBILE.md).

## Decisões e limitações

- **Estático de propósito.** `output: "export"`: nada de API route, middleware ou `searchParams` no servidor; toda
  rota dinâmica lista os ids em `generateStaticParams`. É o que permite abrir o protótipo em qualquer host.
- **Acrescentar sem mudar o fluxo.** A arquitetura e a ordem das telas são as do app original; a revisão deu
  acabamento sem reorganizar.
- **Web primeiro, app depois.** O desenho foi fechado no computador, depois no celular web; as nuances de iOS e
  Android vêm por último. Ver [`docs/MOBILE.md`](docs/MOBILE.md).
- **Tailwind sem preflight.** O reset vale só dentro de `.ui-casa` (`src/styles/ui-casa.css`), para conviver com
  páginas que não usam o sistema.
- **Comentários no código** citam `§NNN`, `T-NNN` e "pedido NN": são referências ao registro de decisões do projeto
  de design, que não acompanha este repositório. O porquê de cada escolha está escrito no próprio comentário.
- **Imagens de exemplo:** capas e prévias das aulas vêm do produto; ilustrações do Charlie e do Fórum são de
  exploração (algumas geradas) e não estão aprovadas para produção; avatares são gravuras de exemplo.
- **Segurança:** Next 15.5.29 (corrige o CVE-2025-66478). Não há segredo, chave nem `.env` neste repositório.

## Contato e licença

Direção visual e front do protótipo: Lucas, pelo grupo do time do app. Dúvidas de tela, comportamento ou token:
abra uma issue neste repositório.

Todos os direitos reservados ([`LICENSE`](LICENSE)). O repositório é público só para facilitar o handoff ao time
técnico do app; não há licença de uso, cópia ou redistribuição.
