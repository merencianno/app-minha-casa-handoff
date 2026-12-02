# Do desktop ao app nativo: como o protótipo foi pensado e o que falta para iOS e Android

Este documento explica a ordem em que o app foi desenhado (**desktop → web no celular → app nativo**), o que muda
em cada etapa e o que ainda precisa ser feito para o app sair na App Store e na Google Play. A parte do celular web
já foi feita neste repositório; a parte nativa é a próxima, e é aqui que ela começa.

## A ideia em uma frase

Decidir **o que** cada tela faz no lugar onde cabe tudo (o computador), depois decidir **como** isso cabe no polegar
(o celular no navegador), e só por último ajustar **o que é de cada sistema** (iOS e Android). Cada etapa herda as⁠‌‌​‌​‌​‌​​​​‌‌‌‌​​‌‌‌​​​⁠
decisões da anterior em vez de reabrir. Na call de 14/10 a regra ficou assim: "fazer a versão responsiva em cima disso
aqui, das regras já com o martelo batido, evita retrabalho".

```
 1. DESKTOP (web)            2. WEB NO CELULAR            3. APP NATIVO
 ┌──────────────────────┐    ┌──────────┐                 ┌──────────┐ ┌──────────┐
 │ topo │                │    │  topo    │                 │ iOS      │ │ Android  │
 │──────┤   conteúdo     │ →  │ conteúdo │       →         │ HIG      │ │ Material │
 │ rail │   em colunas   │    │ 1 coluna │                 │ gestos,  │ │ voltar,  │
 │      │                │    │ (pílula) │                 │ áreas... │ │ edge...  │
 └──────────────────────┘    └──────────┘                 └──────────┘ └──────────┘
 o QUÊ: fluxo, conteúdo,     o COMO: polegar, teclado,     o DE CADA UM: navegação,
 hierarquia, estados         toque, rede lenta             sistema, loja, push, mídia
```

## Etapa 1 · Desktop (feita)

O que se decide aqui e **não muda depois**:

- o fluxo e a ordem das telas (o do app original, mantido);
- o conteúdo de cada tela, a hierarquia (o que é título, o que é ação principal), os estados (vazio, carregando,
  erro, apoiado, salvo);
- a linguagem visual: tokens, tipografia, cor por app (o [Design System](DESIGN-SYSTEM.md)).

No código: largura a partir de 64rem (1024 px), rail lateral no Charlie e no Fórum, topo com busca, sino, salvos e
avatar, hover com ícones vivos.

## Etapa 2 · Web no celular e no tablet (feita neste repositório)

Mesmas telas, mesmo fluxo. O que muda é **como** se chega a cada coisa. A auditoria completa (33 rotas × 6 larguras)
está em [`mobile/auditoria.md`](mobile/auditoria.md); o antes e depois de performance em
[`mobile/performance.md`](mobile/performance.md).

| Tema | Desktop | Celular (web) | Onde está no código |
|---|---|---|---|
| **Layout** | colunas, rail lateral | uma coluna; o rail vira chips roláveis no topo e uma gaveta (hambúrguer) só na raiz do Charlie e do Fórum | `components/casa/Subnav.tsx`, `GavetaDaFrente.tsx` |
| **Navegação entre apps** | menu no topo | pílula de vidro no pé (Casa, Charlie, Fórum) | `components/casa/CascaApp.tsx` |
| **Voltar** | link ou breadcrumb | seta de voltar em toda tela filha, no mesmo lugar | `_casca/CascaProposta.tsx` |
| **Topo** | busca, sino, salvos, avatar | busca + avatar que abre um sheet da conta (perfil, salvos, tema, avisos) | `CascaApp.tsx` |
| **Toque** | hover, ponteiro fino | alvo mínimo de 44 px (`.alvo` estende a área sem engordar o desenho); hover só com `(hover: hover)` | `styles/ui-casa.css` |
| **Gestos** | clique, arrastar | toque, rolagem horizontal nos chips, sheets que descem; arrastar estudo ainda não existe no toque | `docs/BACKLOG.md` |
| **Áreas seguras** | — | `viewport-fit=cover` + `env(safe-area-inset-*)` na pílula, no compositor e nos sheets | `app/proposta/layout.tsx` |
| **Teclado** | físico | `interactive-widget=resizes-content`, barra de formato do editor presa ao teclado (`visualViewport`), `enterkeyhint`/`inputmode` nos campos, texto ≥ 16 px (o Safari dá zoom abaixo disso) | `charlie/_ui/editor/`, `CampoDeResposta.tsx` |
| **Tipo** | escala desktop | a mesma escala um degrau abaixo; nada menor que 11 px | `.t-*` em `ui-casa.css` |
| **Player** | mini player e PiP | player preso no alto da aula ao rolar; Media Session (controles na tela de bloqueio) | `_player/` |
| **Rede e peso** | — | logo e avatares leves, vídeo sem preload, OCR e PDF carregados sob demanda | `mobile/performance.md` |
| **Tablet (768–1023)** | — | uma navegação só, sem somar topo do desktop + pílula + rail; o editor edita em retrato | `ui-casa.css` |

Regra que valeu na revisão: **acrescentar e consertar, nunca reorganizar.** Ficou de fora de propósito (mudaria o
fluxo): o Clube em abas, mensagens em duas telas, abas na aula, Início reordenado.

## Etapa 3 · App nativo (a fazer)

### Antes de tudo: o que vai para o nativo

Hoje o app nas lojas já existe ("A Minha Casa" na App Store e na Google Play), e o desenho do time foi: **o nativo
é o hub e o conteúdo** (a Casa: aulas, player, perfil), e os apps de estudo e comunidade (Charlie e Fórum) **seguem
na web**. Este protótipo respeita isso: a Casa é o que mais se beneficia de ser nativa (player com Chromecast,
AirPlay, PiP e áudio em segundo plano); o Charlie (editor, PDF, OCR) e o Fórum rodam bem no navegador e podem abrir
dentro do app numa WebView ou numa aba do sistema enquanto estão em stand-by.

### O que muda do web para o nativo

| Tema | iOS (Human Interface Guidelines) | Android (Material 3) |
|---|---|---|
| **Navegação principal** | tab bar no pé, até 5 itens, rótulo sempre visível | navigation bar no pé (3–5 destinos); navigation rail em tablet |
| **Voltar** | botão "‹" no canto esquerdo da barra + **gesto de arrastar da borda esquerda**; nunca um botão de voltar no conteúdo | **botão/gesto de voltar do sistema** (obrigatório tratar; *predictive back* no Android 14+); seta na top app bar como reforço |
| **Topo** | large title que encolhe ao rolar | top app bar (small/medium/large) que recolhe ao rolar |
| **Sheets e menus** | sheet com detents (meio e cheio), action sheet para ações destrutivas | bottom sheet modal/padrão, menus ancorados |
| **Áreas seguras** | notch/Dynamic Island no alto, home indicator embaixo (34 pt) | barra de status e de gestos; **edge-to-edge** é padrão no Android 15 (desenhar atrás e respeitar os insets) |
| **Alvos de toque** | mínimo 44 × 44 pt | mínimo 48 × 48 dp |
| **Tipografia** | SF Pro + Dynamic Type (o usuário aumenta a letra; o layout tem que aguentar) | Roboto/fonte da marca + escala do sistema (sp) |
| **Teclado** | barra de acessórios, `returnKeyType`, o teclado empurra o conteúdo (KeyboardAvoiding) | `imeOptions`, `windowSoftInputMode=adjustResize` |
| **Feedback** | háptico leve (UIImpactFeedback) em salvar, apoiar, concluir | ripple no toque, háptico opcional |
| **Mídia** | AirPlay, PiP, áudio em background (Background Modes), tela de bloqueio | Chromecast, PiP, serviço de mídia em foreground, notificação de mídia |
| **Push** | APNs, pedir permissão no momento certo (não na primeira abertura) | FCM, canal de notificação, permissão no Android 13+ |
| **Links** | Universal Links (o link do site abre o app) | App Links (verificados por `assetlinks.json`) |
| **Loja** | revisão da Apple; app de conteúdo sem venda dentro dele evita a regra de compra in-app | Play Console, testes internos/fechados antes da produção |
| **Tema escuro** | segue o sistema ou a escolha do app | idem; Material You (cor dinâmica) é opcional, a marca manda |

O que **não muda** do web para o nativo: tokens (cor, tipo, espaço, raio, movimento), conteúdo, hierarquia, estados
e o fluxo. Os tokens estão em [`design-system/tokens.json`](../design-system/tokens.json) prontos para virar um tema do
React Native (ver abaixo).

### Três caminhos de empacotamento, para este app em Next

| Caminho | Como é | Prós | Contras | Para este app |
|---|---|---|---|---|
| **PWA** (manifest + service worker) | o próprio site, "instalável" pela tela inicial | zero código novo; um deploy atualiza todos; bom para Android | no iOS, sem presença na App Store, push limitado (só PWA instalado, iOS 16.4+), sem Chromecast/AirPlay de verdade, sem background de áudio confiável | serve para o **Charlie e o Fórum** enquanto estão em stand-by; **não substitui** o app da Casa |
| **Capacitor** (o `out/` dentro de uma casca nativa) | o build estático deste repositório vira o conteúdo de uma WebView, com plugins nativos (push, haptics, status bar, share) | reaproveita **100 % deste código** (o export estático já é o formato que ele pede); um time só; chega às duas lojas | é uma WebView: rolagem, gestos e transições nunca ficam idênticos ao nativo; player avançado (Chromecast, PiP, background) exige plugins e trabalho nativo; risco de a Apple recusar app que "é só um site" | bom para **prototipar nas lojas rápido** ou para empacotar o Charlie/Fórum dentro do app; fraco para a Casa e o player |
| **React Native / Expo** (reescrever a UI em componentes nativos) | as telas viram componentes RN; a lógica e os tokens são portados | experiência nativa de verdade (gestos, navegação, teclado, acessibilidade); player nativo; EAS para build e atualização OTA; casa com um app em RN que já exista | reescrever a UI (o JSX e o CSS deste repositório não rodam direto; Tailwind vira NativeWind ou StyleSheet); duas bases de UI (web e app) para manter | **o caminho para a Casa** (hub, aulas, player, perfil). Este repositório vira a referência visual e de comportamento; os tokens viram o tema |

**Recomendação para começar:** Casa em React Native/Expo (o app nativo), Charlie e Fórum na web, abertos dentro do
app por WebView (ou aba do sistema) até saírem do stand-by. Assim nada deste protótipo se perde: a web continua viva
para o que é web, e o nativo começa pelo que mais ganha com ser nativo.

### Portando os tokens para React Native

```ts
// tema.ts: lido de design-system/tokens.json
import tokens from "./tokens.json";

export const casaNoite = {
  fundo: tokens.temas["casa-noite"].background,     // #0d0d10
  tinta: tokens.temas["casa-noite"].foreground,     // #f5f2ec
  acao: tokens.temas["casa-noite"].primary,         // #6d4fd6
  detalhe: tokens.temas["casa-noite"]["ouro-texto"], // #e3c88f
};
export const espaco = { 1: 4, 2: 8, 3: 12, 4: 16, 6: 24, 8: 32, 12: 48, 16: 64 };
export const raio = { controle: 10, controleLg: 12, painel: 16, painelLg: 20 };
export const duracao = { toque: 90, rapida: 120, base: 200, painel: 320, entrada: 420 };
```

As curvas (`cubic-bezier`) viram `Easing.bezier(...)` no Reanimated; os `rem` viram números (1rem = 16). O vidro
(`backdrop-filter`) vira `BlurView` (expo-blur) e deve ficar só no que flutua, como na web.

## Checklist de pronto (por tela, antes de dizer que o nativo está pronto)

**Layout e navegação**

- [ ] A tela tem voltar pelo sistema (gesto no iOS, botão/gesto no Android) e ele leva ao lugar certo.
- [ ] A navegação principal é a do sistema (tab bar / navigation bar) e mostra onde a pessoa está.
- [ ] Nada fica sob o notch, a Dynamic Island, a barra de status ou o indicador de início (insets aplicados).
- [ ] Funciona em retrato e, no tablet, em paisagem; sem rolagem horizontal acidental.

**Toque e teclado**

- [ ] Todo alvo tem 44 pt (iOS) / 48 dp (Android) no mínimo.
- [ ] Ao abrir o teclado, o campo ativo e o botão de enviar continuam visíveis.
- [ ] Tipo de teclado certo (`email`, `url`, `numeric`) e tecla de ação certa (enviar, buscar, próximo).
- [ ] Texto aumentado pelo sistema (Dynamic Type / escala de fonte) não quebra a tela.

**Conteúdo e estados**

- [ ] Estados vazio, carregando (esqueleto), erro com "tentar de novo" e sem conexão.
- [ ] Imagens no tamanho certo para a tela; listas longas virtualizadas.
- [ ] Tema escuro conferido; contraste AA (os tokens já foram medidos).

**Mídia, sistema e loja**

- [ ] Áudio continua com a tela bloqueada; controles na tela de bloqueio; PiP; AirPlay/Chromecast.
- [ ] Push com permissão pedida no contexto (depois de uma ação, não na primeira abertura).
- [ ] Links do site abrem o app (Universal Links / App Links).
- [ ] Movimento reduzido respeitado; leitor de tela (VoiceOver / TalkBack) lê rótulos e ordem certos.
- [ ] Ícone, splash e nome nas lojas; política de privacidade; build de teste (TestFlight / teste interno) aprovado.

## Onde pedir ajuda neste repositório

- O comportamento esperado de cada tela: rode `npm run dev` e abra no celular pela rede local
  (`npm run dev -- -H 0.0.0.0`) ou use o link público do README.
- O porquê de uma decisão: o comentário no topo do componente explica (as referências `§NNN` e `T-NNN` apontam para o
  registro de design, fora deste repositório).
- O que ainda não é tela: [`BACKLOG.md`](BACKLOG.md).
