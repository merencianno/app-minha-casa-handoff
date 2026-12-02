> Registro histórico: o diagnóstico que guiou a revisão do celular. Quase tudo do "Top 15" já foi corrigido; o que ficou de fora está em `docs/MOBILE.md` e `docs/BACKLOG.md`.

# Auditoria do celular e do tablet — a proposta inteira (T-040, #39)

Data: 2026-10-25. Feita sobre o protótipo antes da revisão do celular (as correções já estão neste repositório). Playwright com `isMobile`, `hasTouch`, DSF 2 e `reducedMotion: reduce`, medindo overflow, alvos < 44 px, elementos fixos, menor fonte e altura de cada rota. Larguras: 320 × 568, 375 × 667, 390 × 844, 414 × 896 (celular); 768 × 1024 (tablet retrato) e 1024 × 768 (tablet paisagem). 33 rotas × 6 larguras = 198 prints, mais `charlie/estudo` e `perfil/alguem` em 3 larguras.

Como ler a severidade: **alta** = impede ou atrapalha a tarefa principal da tela no celular; **média** = incomoda,
faz procurar, erra o padrão de app; **baixa** = acabamento.

## O que vale para todas as telas (a casca)

| Ponto | O que acontece hoje | Severidade |
|---|---|---|
| Voltar | Não existe voltar global. Têm seta ou link próprio: aula ("Voltar ao início"), curso ("Voltar para A Minha Casa"), post do Fórum ("← Post"), conversa, estudo publicado ("← Fórum"), editor ("Voltar à Biblioteca"), vídeo do Charlie, PDF, configurações. **Não têm:** Salvos, Explorar, categoria, discussão, área, buscar, mensagens (lista), avisos, regras, salvos do Fórum, Biblioteca de vídeos, gravador, transcritor, mapa, clube, configurações do Charlie, perfil de outra pessoa, sua lista. Cada tela que tem usa um desenho diferente (seta solta, link com texto, seta dentro do cartão). | alta |
| Topo do celular | Até 767 px o topo é só a busca (64 px). Perfil, Salvos, sino e tema não existem no celular (pendência §223); só aparecem a partir de 768 (`data-topo-direita` é `md:flex`). O usuário do celular não chega ao próprio perfil nem às notificações sem digitar a URL. | alta |
| Menu central (pílula) | 288 × 60 a 772 px de topo em 390 × 844 (264 px em 320). Funciona e é legível, mas: (1) cobre a última linha de conteúdo de todo cartão que termina perto do pé (Biblioteca "Continuar", Gravador "Gravações", Clube, Mapa "Recentes", Feed); (2) no Fórum convive com dois botões flutuantes à direita (o "+" de 56 px a 700–756 e a bolha de mensagens a 640–688) e no Charlie tablet com o "+" `adicionar-flutuante`: três coisas flutuando no pé; (3) dentro do Charlie, as oito áreas ficam só no subnav de chips e a pílula repete as três frentes; (4) some no editor sem que nada ocupe o lugar. | média |
| Subnav de chips | Chips de 36 px de altura (Fórum: Menu, Feed, Explorar, Mensagens…; Charlie: Biblioteca de pensamentos, Biblioteca de vídeos, Gravador, Transcritor, Clube…), roláveis horizontalmente sem indicação de que continuam (o último aparece cortado: "Mens", "Bibl"). Alvo abaixo de 44 px e sem área segura entre eles. | média |
| Alvos < 44 px | Por rota em 390: Fórum 18–27 alvos pequenos por tela (chips de 36 px, ações de 32 px no post), Charlie 9–19 (chips e botões de 36–40 px do editor), Perfil 6 (abas "Estudos · 3" de 28 px, "Mais ações" de 32 px), Casa 1–5 (filtros de 38–40 px). O "Pular para o conteúdo" de 1 × 1 é o sr-only, fica fora. | média |
| Fonte mínima | 9 px no Início e na aula (rótulos "NOVO · PENSANDO ALTO · #18", "TRANSMISSÃO GRAVADA"), 9,5–10,5 em categoria, Explorar, Clube e Fórum. Abaixo de 11 px, no celular, é ilegível sem zoom. | média |
| Área segura | O `viewport` é o padrão do Next (`width=device-width, initial-scale=1`), sem `viewport-fit=cover`; os `env(safe-area-inset-bottom)` usados na pílula, no compositor e nos sheets valem 0 no iPhone. Sem PWA/standalone nada quebra, mas a tela não chega à borda. Em standalone (manifest futuro) a pílula ficaria sob a barra do sistema. | baixa |
| Teclado virtual | Nenhuma tela trata `visualViewport`: compositor do Fórum, campo de mensagem, busca do app, formulário de vídeo e o editor dependem da rolagem padrão do navegador. No iOS Safari a barra "fixed" do pé e a pílula ficam no meio da tela quando o teclado abre. | alta (editor e mensagens) · média (resto) |
| Overflow horizontal | Nenhum em nenhuma rota e largura (0 px). | — |
| Erros de página | Nenhum `pageerror` nas 198 cargas. O perfil de outra pessoa é `/proposta/perfil/marinasouza` (sem `@`; o export gera `marinasouza.html`); com `@` o `next dev` dá 500 e o export 404. Print extra feito na rota certa. | baixa |
| Movimento reduzido | `prefers-reduced-motion` tratado em 16 blocos (11 no `ui-casa.css`, 5 no `charlie.css`); a `.pressionar` e a `.gota` desligam. O vídeo do destaque continua tocando sozinho em reduced-motion. | baixa |
| Tablet | 768–1023 é um híbrido: topo do computador (lupa, sino, salvos, avatar) **mais** a pílula do celular **mais**, no Charlie e no Fórum, a sidebar lateral do computador **mais** o "+" flutuante. Quatro navegações na mesma tela. Em paisagem 1024 vira o computador (sem pílula), e o editor volta a editar. | média |

## Casa (Início, categoria, curso, aula, Explorar, Salvos)

| Rota | Como volta | Alvos e polegar | Área segura e teclado | O que sobra / falta | Sev. |
|---|---|---|---|---|---|
| `/inicio` | Raiz: não precisa. | 106 alvos, 1 pequeno. O destaque tem play/mudo de 44 px e setas de carrossel pequenas (os traços de página são decorativos). Em 320 o hero inteiro (rótulo, título, duração, "Assista já", play/mudo, setas) ocupa 100 % da altura e a pílula cobre o título "Continue assistindo". | Vídeo do destaque `preload="auto"` e autoplay (performance.md). | Falta avatar/sino no topo. Rótulos de 9 px. Fileiras com cartões de 16:9 pequenos. Em 768 o destaque fica baixo (16:9 em 768 de largura = 432 px) e a pílula cobre a fileira. | média |
| `/inicio/[categoria]` | Sem voltar (chega-se pelo Explorar ou pelo Início). | 38 alvos, 2 pequenos: "Ordem: Mais recentes" 161 × 32. | — | É um segundo hero por categoria com os professores: bonito, mas repete o Início. Falta o voltar. | média |
| `/inicio/curso/[id]` | Link "‹ Voltar para A Minha Casa" (texto, 40 px). | 8 alvos. "Começar" 44 px. | — | Lista de aulas abaixo do fold; a capa 16:9 e a citação cabem. Ok como tela reduzida; só padronizar o voltar. | baixa |
| `/inicio/aula/[id]` | Link "‹ Voltar ao início" (texto). | 21 alvos, 3 pequenos ("Ver a transcrição inteira" 34 × 34). Salvar/Concluir 44 px. | Comentários já abrem em sheet de 94 dvh com compositor sobre `safe-area`. | O player não é sticky: ao rolar a transcrição o vídeo some (no desktop há mini-player; no celular não). A transcrição está num cartão de altura fixa dentro da página (rolagem dentro de rolagem). Faltam abas (Transcrição / Comentários / Materiais). Fonte de 9 px no rótulo. | alta |
| `/explorar` | Sem voltar (chega-se pelo Início "ver tudo"). | 58 alvos, 5 pequenos (chips de filtro 38 px). | — | Funciona: cursos em carrossel, busca própria, filtros em chips, replays em grade de 2. O índice lateral do desktop some sem substituto (sem "ir para…"). | baixa |
| `/salvos` | **Sem voltar.** | 19 alvos, 5 pequenos (chips 40 px). | — | Lista correta, chips de origem. Só o voltar e o acesso: hoje só se chega por URL (não há Salvos no topo do celular). | alta (acesso) |

## Charlie

| Rota | Como volta | Alvos e polegar | Área segura e teclado | O que sobra / falta | Sev. |
|---|---|---|---|---|---|
| `/charlie` (Biblioteca) | Raiz da frente. | 83 alvos, 19 pequenos (chips do subnav 36 px; ícones de grade/lista 36 px). "Novo texto" 44 px, bem posicionado. | — | Capa 3:1 + cartão de busca + listas + "Continuar" com setas e "Suas listas" em chips; a pílula cobre o "Continuar". Em 768 a sidebar do computador aparece **e** a pílula **e** o "+" flutuante. 7 292 px de altura em 390 (muito longa). | média |
| `/charlie/editor` | Seta "Voltar à Biblioteca" (40 px) na barra própria; Esc. | 6 alvos no topo (40 px cada): título com seta, busca, aparência, mais. | **Sem `visualViewport`.** Nenhuma superfície de escrita. | **Com toque e ≤ 820 px é só leitura: "Modo leitura — pra editar, abra no computador."** Isso inclui iPad retrato (768). Não há barra de formatação, bolha de seleção, `+`/`/`, comentários nem marca-texto no toque. Em 320 o H1 do documento vira uma palavra por linha ("Juros / compostos: / o que a / calculadora / não mostra"). O selo de salvo fica no rodapé (`md:` só) e no celular vira texto apagado no fim do documento. | **alta** |
| `/charlie/estudo/[id]` | "← Fórum" (link). | — | — | Estudo publicado: capa, resumo, autora, "Abrir no caderno" e "Discutir no Fórum" de 44 px. Boa tela reduzida; só o voltar padronizado. | baixa |
| `/charlie/videos` | **Sem voltar.** | 48 alvos, 12 pequenos (subnav). | Formulário com campo de URL + "Abrir": sem `inputmode="url"`, sem `enterkeyhint="go"`. | Cartão de "Estudar um vídeo" acima das listas; a pílula cobre "Suas listas". | média |
| `/charlie/videos/[id]` | Seta "← História econômica do mundo" (lista de origem). | 40 alvos, 17 pequenos. "Anotar neste ponto" 44 px. | — | Player 16:9 com barra de tempo e carimbos; anotações abaixo. Em 390 cabe. O player não fica sticky ao rolar as anotações. | média |
| `/charlie/gravador` | **Sem voltar.** | 18 alvos, 9 pequenos (subnav). Botão de gravar 64 px, Marcar/Parar 44 px. | O gravar em 390 fica a 70 % da altura, acima da pílula: bom para o polegar. | "Gravações" cai sob a pílula; nada diz que há lista abaixo. Em 320 cabe. | baixa |
| `/charlie/transcritor` | **Sem voltar.** | 34 alvos, 11 pequenos. Abas Arquivo/YouTube/Aula 36 px. | Zona de "solte um áudio aqui" é desktop; no celular deveria ser "Escolher no aparelho" / "Gravar". | Fila com estados (pronta, 51 %) funciona; a pílula cobre a última. | média |
| `/charlie/mapa` | **Sem voltar.** | 38 alvos, 12 pequenos. | — | Lista de mapas: modelos em cartões de 2 colunas (em 320 vira 1 e corta "Resumo de lei…"), recentes em miniaturas. O editor do mapa (ao abrir um) tem `.mmtela` com altura `100dvh − topo − 5,5rem` e a barra flutuante de tópico sobre o tópico (pendência §146), sem gesto de pinça tratado. | média (lista) · alta (editor do mapa) |
| `/charlie/pdf` | "Voltar à Biblioteca" (155 × 40). | 6 alvos. | — | Sem PDF aberto é um estado vazio correto. O leitor (`LeitorPdf`) com PDF carrega `pdfjs-dist` sob demanda, mostra a página na largura, mas notas e OCR (`tesseract.js`) são painéis laterais `md:`. | média |
| `/charlie/clube` | **Sem voltar.** | 20 alvos, 11 pequenos. "Criar clube", "Aceitar/Recusar" 44 px. | — | A lista cabe. A sala (`CascaClube`) usa `h-[calc(100dvh−topo−…−6rem)]` com mesa, material e conversa empilhados: em 390 a chamada (`Chamada`) tem controles no pé sobre `safe-area`, mas o leitor em grupo e os comentários competem pela mesma altura. Em 320 o seletor de clube ocupa 90 px. | alta (sala) · baixa (lista) |
| `/charlie/configuracoes` | "Voltar à Biblioteca" (link). | 13 alvos, 9 pequenos (subnav). | — | Um cartão só. Ok. | baixa |

## Fórum

| Rota | Como volta | Alvos e polegar | Área segura e teclado | O que sobra / falta | Sev. |
|---|---|---|---|---|---|
| `/forum` (feed) | Raiz da frente. | 180 alvos, 27 pequenos: subnav 36 px, ações do post (Apoiar/Responder/Salvar) 32 px de altura, "…" 32 px. | Compositor no topo ("No que você e…" + 3 ícones) sem tratamento de teclado. | Dois flutuantes à direita ("+" 56 px a 700–756 e bolha de mensagens com contagem a 640–688, com um "×" de 20 px para fechar) mais a pílula no centro: o pé está lotado. Feed de 8 519 px. Em 320, o subnav mostra 2,5 chips e o compositor espreme o campo para 70 px ("No q…"). | média |
| `/forum/c/[post]` | "← Post" (seta + rótulo, 40 px). | 44 alvos, 18 pequenos. | — | O post abre como página com o feed atrás; o voltar funciona (`voltar.ts`). Texto em 15,5 px, bom. Apoios/respostas no pé do post sob a pílula. | baixa |
| `/forum/d/[discussao]` | **Sem voltar** (a discussão abre sem seta). | 36 alvos, 19 pequenos. | Campo "Escrever em R…" na própria tela. | Cabeçalho (macro-área, título, descrição, Salvar, aberta por) + compositor + abas + posts: cabe, mas só o Salvar tem 36 px. | média |
| `/forum/a/[área]` | **Sem voltar.** | 131 alvos, 22 pequenos. | — | Cabeçalho da área com "Abrir discussão" e discussões em chips; feed abaixo. 6 533 px. | média |
| `/forum/buscar` | **Sem voltar.** | 19 alvos. Campo de busca 48 px. | Sem `enterkeyhint="search"`, sem foco automático. | Estado vazio "Escreva pelo menos duas letras" com rótulo "a decidir" visível (conteúdo provisório na tela). | baixa |
| `/forum/mensagens` | **Sem voltar.** | 19 alvos, 13 pequenos (abas Autorizados/Pendentes 36 px). | — | Lista de conversas num cartão: ok. O `PainelMensagens` flutuante (bolha + "×") coexiste com esta tela. | baixa |
| `/forum/mensagens/[id]` | Seta no cartão da conversa (40 px). | 24 alvos, 19 pequenos (corações de 32 px nas mensagens). | Campo "Mensagem…" + emoji + enviar no pé **do cartão**, não do viewport: com o teclado aberto some sob o teclado no iOS; a pílula continua por cima. | A conversa vive dentro de um cartão com altura própria (rolagem dentro de rolagem). Estado "A mensagem não foi enviada · Tentar de novo" correto. | alta |
| `/forum/avisos` | **Sem voltar.** | 24 alvos, 12 pequenos. | — | Lista de notificações com avatares e pontinho: boa. O sino não existe no topo do celular para chegar aqui. | média (acesso) |
| `/forum/regras` | **Sem voltar.** | 22 alvos. | — | Texto corrido, ok. | baixa |
| `/forum/salvos` | **Sem voltar.** | 40 alvos, 18 pequenos. | — | Posts salvos com o estudo embutido em cartão: longo mas correto. | baixa |

## Perfil

| Rota | Como volta | Alvos e polegar | Área segura e teclado | O que sobra / falta | Sev. |
|---|---|---|---|---|---|
| `/perfil` | Raiz (mas sem entrada no celular). | 35 alvos, 6 pequenos: abas "Estudos · 3" / "Posts · 2" com 28 px de altura, "Mais ações" 32 px, rótulo de área 12 px. | — | Capa + avatar + nome + bio + 3 números + "Publicar um estudo" + "Editar minha casa" cabem num 390 × 844 com folga; é a tela mais próxima do Figma (Q22). Faltam o status "Visível", o lápis no canto e o cartão "Sua conta / Salvos / Dark Mode / Preferências" do Figma. | média |
| `/perfil/[arroba]` | Ver print `perfil/alguem-390.png` (rota `/perfil/marinasouza`). | — | — | Mesmo desenho do próprio perfil sem os botões de editar; precisa do voltar padronizado (chega-se pelo Fórum). | baixa |
| `/perfil/configuracoes` | Seta. | 11 alvos. | Busca de configuração sem `enterkeyhint`. | Lista de 5 grupos com chevron: é o padrão certo; só não é o cartão do Figma (ícone à esquerda, toggle à direita). | baixa |
| `/perfil/sua-lista` | **Sem voltar.** | 19 alvos, 5 pequenos (chips 40 px). | — | É a mesma tela de `/salvos` (duplicada). | baixa |

## Tablet (768 retrato e 1024 paisagem)

- **768 retrato:** topo do computador (sino, salvos, avatar, lupa) + pílula no pé. No Charlie e no Fórum, a sidebar
  lateral fixa (`vidro-leve@72-1016`, `forum-barra@72-1016`) também aparece, e o "+" flutuante (Charlie) ou o botão
  de mensagens (Fórum, `group.fixed@956-1004`) encosta na pílula. **O editor é só leitura em 768 com toque** (a trava
  é 820 px): um iPad não edita em retrato e edita em paisagem.
- **1024 paisagem:** é o computador. A pílula some (`lg:hidden`), o editor edita com rail e combar. Em 1024 × 768 o
  editor tem 2 barras fixas (topo 89 px e rodapé 36 px) e a folha fica com ~640 px úteis: aceitável. O Início em
  1024 mostra o destaque em 16:9 de 1024 (576 px) + fileiras: a pílula não cobre nada porque não existe.
- Alvos pequenos sobem no tablet (13–47 por tela) porque o layout do computador entra com `hover` em mente (botões de
  32–36 px) num aparelho de toque.

## Top 15 de problemas (ordem de impacto)

1. **Editor só leitura com toque até 820 px** (celular e iPad retrato): a parte mais preciosa do produto não edita no
   celular. `Editor.tsx:283-300`, `:1843`.
2. **Sem voltar global**: 19 das 33 rotas não têm voltar; as que têm usam 5 desenhos diferentes.
3. **Topo do celular sem Perfil, Salvos, sino e tema** (`CascaApp.tsx`, `data-topo-direita` é `md:flex`): o usuário
   do celular não chega ao perfil nem aos avisos.
4. **Teclado virtual não tratado** (sem `visualViewport`, sem `interactive-widget`): compositor, mensagens, busca e
   editor ficam sob o teclado no iOS; a pílula e os flutuantes sobem para o meio da tela.
5. **Conversa de mensagens dentro de um cartão** com o campo no pé do cartão: ao abrir o teclado, o campo some.
6. **Aula sem player sticky nem abas**: a transcrição é cartão de altura fixa (rolagem dentro de rolagem) e o vídeo
   some ao rolar.
7. **Pé lotado no Fórum**: pílula + "+" de 56 px + bolha de mensagens com "×" de 20 px, três flutuantes.
8. **Tablet com quatro navegações** (topo do computador, sidebar, pílula, "+"), e o editor só leitura em 768.
9. **Logo de 4,7 MB em toda página** (`casa-medalhao.svg` é um PNG dentro de um SVG) e avatares de 2,7 MB
   (`avatares-gravura.png` 1600 × 979) — ver `performance.md`.
10. **Chips de subnav de 36 px** (Fórum e Charlie), roláveis sem indicação e cortados ("Mens", "Bibl"); no Charlie, as
    oito áreas só existem ali.
11. **Sala do Clube e editor do mapa** com alturas calculadas por `100dvh` e painéis empilhados: não há versão
    reduzida; a barra do tópico cobre o tópico (§146).
12. **Ações do post de 32 px** (Apoiar/Responder/Salvar/…) e abas do perfil de 28 px: abaixo do mínimo de toque.
13. **Fontes de 9–10,5 px** nos rótulos do Início, da aula, do Clube e do Fórum.
14. **Pílula cobre a última linha de conteúdo** em toda tela que termina no fold (Biblioteca "Continuar", Gravador
    "Gravações", Mapa "Recentes", Fila do transcritor), sem `scroll-padding-bottom` e com `pb-32` que não basta nos
    cartões de altura fixa.
15. **Sem `viewport-fit=cover`, `enterkeyhint`/`inputmode`** nos campos, e o vídeo do destaque toca em
    reduced-motion: acabamentos de app que faltam.

As ideias para cada um estão em `ideias.md` (A = editor, B = voltar/topo/menu, C = telas reduzidas, D = tablet,
E = microinterações); as correções de peso em `performance.md`.
