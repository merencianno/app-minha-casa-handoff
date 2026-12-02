# Design System · Minha Casa (Casa, Charlie, Fórum)

Versão 0.1. Extraído do código do protótipo e da direção visual adotada; não acrescenta estética nova. **Não
aprovado como versão de produção; em alinhamento.**

- Página navegável: [`design-system/index.html`](../design-system/index.html) (abre direto no navegador; troca o tema
  no topo).
- Tokens: [`design-system/tokens.css`](../design-system/tokens.css) (fonte) e
  [`design-system/tokens.json`](../design-system/tokens.json) (gerado: `node design-system/gerar-tokens-json.mjs`).
- No app: [`src/styles/ui-casa.css`](../src/styles/ui-casa.css) é a implementação viva. Os nomes das variáveis são os
  mesmos nos dois lugares.

## Princípios

1. **Uma cor por app.** Casa: roxo de ação e ouro nos detalhes, à noite. Charlie: verde de ação, roxo da casa nos
   detalhes, de dia. Fórum: azul, de dia (o topo continua roxo: é a casa por cima). O Perfil é sempre escuro.
2. **Serifa no título, sem serifa no corpo.** Sentient nos títulos e na leitura; Instrument Sans (fallback SF Pro /
   system-ui) no resto; Newsreader no texto longo do Charlie.
3. **Vidro só no que flutua** (topo, pílula, popover, modal, sheet). Conteúdo é opaco e descola do fundo por sombra e
   por um filete de luz no alto.
4. **44 px de alvo**, 11 px de letra mínima no celular, 16 px no texto digitado.
5. **Movimento curto**, `ease-out` para entrar, mola só no toque; com movimento reduzido, nada se mexe.
6. **Acrescentar sem mudar o fluxo.** A arquitetura das telas é a do app original.

## Temas

| Tema | Onde | Fundo | Tinta | Ação | Detalhe |
|---|---|---|---|---|---|
| `casa-noite` | Início, aulas, Explorar, Salvos, Perfil | `#0d0d10` | `#f5f2ec` | `#6d4fd6` | ouro `#e3c88f` |
| `papel` | dia padrão (acento da casa) | `#f6f2ea` | `#1f1828` | `#2a1446` | `#6a4bc4` |
| `charlie-dia` | Charlie | `#f3f4f2` | `#171a18` | `#15803d` | `#6a4bc4` |
| `charlie-noite` | Charlie no escuro | `#0d0d10` | `#f5f2ec` | `#15803d` | `#a48bf0` |
| `forum-dia` | Fórum | `#f0f4fa` | `#141a26` | `#2456c9` | `#2456c9` |
| `forum-noite` | Fórum no escuro | `#0d0d10` | `#f5f2ec` | `#7ea6ff` | `#7ea6ff` |

Contraste medido no código: branco no verde `#15803d` = 5,0:1; branco no azul `#2456c9` = 6,5:1; azul `#7ea6ff` no
preto = 8,4:1.

## Fundamentos

| Grupo | Tokens |
|---|---|
| Espaço | `--e-1` 4 · `--e-2` 8 · `--e-3` 12 · `--e-4` 16 · `--e-6` 24 · `--e-8` 32 · `--e-12` 48 · `--e-16` 64; `--gutter` 16 → 32 → até 80 px |
| Raio | controle 10–12 · painel 16–20 · cápsula (`9999px`) só em chip, badge e pílula · card do Fórum 12 · card-j 36 × `--k` |
| Tipo | `.t-display` 28→40 · `.t-titulo` 22→28 · `.t-subtitulo` 17→18 · `.t-card` 15 · `.t-corpo` 15/1,6 · `.t-leitura` 18→19 (68ch) · `.t-legenda` 13 · `.t-rotulo` 12 |
| Sombra | `--sombra-1`, `--sombra-2`, `--sombra-descola` (cards e painéis), `--glass-sombra` (vidro) |
| Vidro | blur 28 / 44 (espesso) / 18 (fino), saturação 200 %; fallback opaco sem `backdrop-filter` e com `prefers-reduced-transparency` |
| Movimento | toque 90 · rápida 120 · base 200 · painel 320 · entrada 420 · selo 1200 ms; `--ease-out`, `--ease-in`, `--ease-mola`; abertura de app até 900 ms |

## Componentes

| Componente | Variações e estados | Código |
|---|---|---|
| Botão | primário, secundário, contorno, fantasma, perigo, link, ouro (só Casa/noite); tamanhos xs 24 · sm 28 · default 32 · lg 36 · `app` 44 em cápsula; estados hover, foco (anel de 3 px no `--ring`), press (0,97), desligado (50 %) | `src/components/ui/button.tsx` |
| Pílula das frentes | Casa / Charlie / Fórum; ativo com `--item-ativo`; vidro | `src/components/casa/CascaApp.tsx` |
| Subnav | rail no desktop, chips roláveis no celular (≥ 44 px), gaveta só na raiz do Charlie e do Fórum | `Subnav.tsx`, `GavetaDaFrente.tsx` |
| Card (`.card-j`) | pensamento do Charlie e post do Fórum; `--k` 0,7125 (Fórum desktop), 0,625 (Biblioteca e celular); claro e escuro; hover sobe 1 px | `ui-casa.css` |
| Cartão do Fórum | sem borda, raio 12, sombra leve; no escuro vira anel; cascata de entrada | `.cartao-forum` |
| Campo de resposta | avatar, pílula que cresce até 160 px, clipe, GIF, enviar; foco com anel | `CampoDeResposta.tsx`, `.campo-j` |
| Lista de opções | item de 52–56 px, ícone à esquerda, toggle ou seta à direita | `perfil/configuracoes/_ui/` |
| Confirmação | pílula verde perto do que mudou, some em 1,2 s | toasts (`sonner`) e selo do editor |
| Ícone vivo | traçar, deslocar, voltar, subir, girar, balançar, pulsar; o hover é do controle | `IconeVivo.tsx` |
| Abertura de app | cor do app + logo final, ≤ 900 ms, só na primeira entrada da sessão | `_casca/TransicaoDeFrente.tsx` |
| Marca-texto | quatro canetas: amarela, vermelha, azul, verde | `charlie/_ui/charlie.css` |

## Marcas

As logos finais estão em `public/id/abertura/` (horizontal, símbolo e KV de cada app, em versão clara e escura) e o
medalhão da casa em `public/id/medalhao/`. Use sempre os arquivos, nunca redesenhe.

## Como evoluir

1. Mude o valor em `src/styles/ui-casa.css` (o app) **e** em `design-system/tokens.css`.
2. Rode `node design-system/gerar-tokens-json.mjs` para atualizar o JSON.
3. Confira na página do DS e no app, nos seis temas.
