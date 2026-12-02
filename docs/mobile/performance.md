> Registro histórico da frente de performance do celular (antes × depois). As correções 1–4 e 11 já estão neste repositório.

# Performance no celular — Lighthouse antes e lista de correções (T-040, #39)

Data: 2026-10-25. Medido no **build de produção exportado** (`npm run build`, `output: export`, servido com `serve out`), Lighthouse 13.5 com emulação mobile (Moto G Power, 4G lento simulado, CPU 4×), Chromium do
Playwright. Um `run` por rota: o
número exato varia ±5, a ordem de grandeza não.

## Antes

| Rota | Perf | A11y | FCP | LCP | TBT | CLS | SI | Total | JS | Imagens | Mídia | Fontes | Req. |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `/proposta/inicio` | 64 | 100 | 2,1 s | **29,4 s** | 340 ms | 0,073 | 2,9 s | 6,5 MB | 356 KB | 4,6 MB | 638 KB | 749 KB | 119 |
| `/proposta/charlie` | 59 | 100 | 2,4 s | **29,4 s** | 360 ms | 0 | 5,4 s | 5,5 MB | 464 KB | 4,1 MB | 0 | 749 KB | 86 |
| `/proposta/charlie/editor` | 62 | 100 | 1,8 s | 8,7 s | 470 ms | 0,035 | 3,1 s | 1,2 MB | 386 KB | 0 | 0 | 749 KB | 58 |
| `/proposta/forum` | 66 | 95 | 2,1 s | **41,1 s** | 300 ms | 0,001 | 2,8 s | 7,6 MB | 368 KB | 6,4 MB | 0 | 731 KB | 90 |
| `/proposta/perfil` | 69 | 98 | 1,7 s | **40,7 s** | 210 ms | 0,086 | 2,5 s | 7,3 MB | 364 KB | 6,1 MB | 0 | 699 KB | 74 |
| `/proposta/inicio/aula/159` | 70 | 100 | 2,1 s | **25,4 s** | 170 ms | 0,073 | 2,3 s | 4,8 MB | 357 KB | 3,5 MB | 0 | 749 KB | 70 |

Leitura: o JS está saudável (350–460 KB transferidos por rota, TBT abaixo de 500 ms), o CSS é pequeno (70–80 KB) e
o layout quase não pula. **O problema é peso de imagem**: toda rota com casca carrega 3,5 MB de logo e, no Fórum e
no Perfil, mais 2,6 MB de avatares; com isso o LCP em 4G simulado passa de 25 s. O editor, sem imagem, ainda tem LCP
de 8,7 s porque o documento só aparece depois da hidratação e do IndexedDB (o HTML exportado não tem o texto).

Acessibilidade apontada: Fórum `heading-order` e `target-size` (os 32 px das ações do post); Perfil `target-size`;
Início `label-content-name-mismatch` (um botão cujo rótulo visível difere do `aria-label`).

## Correções, por ganho estimado

| # | Correção | Onde | Ganho estimado (4G simulado) | Esforço |
|---|---|---|---|---|
| 1 | **Logo da casa: trocar o SVG de 4,7 MB (é um PNG em base64 dentro de um `<pattern>`) por SVG vetorial de verdade ou por PNG/WebP de 2× o tamanho exibido (≤ 20 KB).** Carrega em toda página (`CascaApp.tsx:123`, `LOGO_CASA`), inclusive no menu central. Pendência §223 (a direção ainda decide se mantém o desenho; manter o desenho não exige manter o peso). | `public/id/medalhao/casa-medalhao.svg`, `CascaApp.tsx` | −3,5 MB por rota; LCP de 25–41 s para < 4 s; Perf +20 a +25 em todas as rotas | baixo |
| 2 | **Avatares: `avatares-gravura.png` (1600 × 979, 2,6 MB) como sprite de fundo de todo avatar.** Cortar em arquivos por pessoa (WebP ≤ 8 KB cada, 2 tamanhos: 40 e 96 px) ou, no mínimo, converter o sprite para WebP (~250 KB). | `src/components/casa/AvatarPadrao.tsx:32` | −2,4 MB no Fórum, Perfil, mensagens e avisos; LCP −10 s | baixo |
| 3 | **Vídeo do destaque: `preload="auto"` + autoplay** baixa 638 KB antes de qualquer interação, também em reduced-motion e Economia de dados. Trocar por `preload="none"` + poster, tocar só quando visível (IntersectionObserver) e nunca com `prefers-reduced-motion` ou `navigator.connection.saveData`. | `inicio/_ui/Destaque.tsx:201` | −638 KB no Início; menos CPU na rolagem | baixo |
| 4 | **Fontes: o layout raiz carrega Inter, Literata e Barlow Condensed por `next/font` (7 arquivos, ~650 KB) em toda rota**, mas a proposta usa Instrument Sans e Sentient (auto-hospedadas, 160 KB) e Newsreader; Inter é só o fallback de `--sf`, Barlow é de outra área do site e Literata só o Charlie usa. Mover Literata para o layout do Charlie, tirar Inter e Barlow do `src/app/layout.tsx` (ou movê-las para o layout da área que as usa), e deixar `display: swap` explícito. | `src/app/layout.tsx:2-7` | −250 a −400 KB por rota; FCP −0,3 a −0,6 s | médio (conferir as outras áreas do site) |
| 5 | **Capas do Charlie**: `c05-tres-envelopes-v2.webp` com 194 KB e outras na mesma faixa na Biblioteca; servir em 2 larguras (`srcset` 480/960) e `loading="lazy"` fora do fold. | `charlie/_ui/Biblioteca.tsx`, `public/charlie/proposta/capas/` | −300 a −500 KB na Biblioteca; SI de 5,4 s para ~3 s | baixo |
| 6 | **Editor: conteúdo visível antes da hidratação.** O export entrega o editor vazio; o texto chega do IndexedDB no cliente. Entregar no HTML um esqueleto da folha (título + 3 linhas) com a altura final, e priorizar a leitura do documento ativo antes do resto (abas, notas). | `charlie/_ui/Editor.tsx` | LCP de 8,7 s para ~3 s; sem salto de layout | médio |
| 7 | **Tesseract e pdfjs já são `import()` sob demanda** (`pdf/ocr.ts:46`, `pdf/converter.ts:28`): nenhuma rota principal os carrega. Só confirmar que o leitor de PDF não importa o `converter` na montagem; e pré-buscar (`<link rel="prefetch">`) o chunk do pdfjs ao abrir a lista de PDFs, não antes. | — | 0 agora; evita regressão | — |
| 8 | **Client components da casca**: 174 dos 314 `.tsx` têm `"use client"`; a casca inteira (`CascaApp`, menu, busca, `FundoVivo`, `Toaster`) hidrata em toda rota. O JS já está em 350–460 KB; a sobra está em `mainthread-work-breakdown` ("Style & Layout" 1,1–1,2 s por rota). Reduzir `backdrop-filter` empilhado (topo + pílula + cartões de vidro + `FundoVivo` fixo em tela cheia) nas telas de lista, e trocar o `FundoVivo` por gradiente estático em `prefers-reduced-motion` e em `saveData`. | `CascaApp.tsx`, `FundoVivo.tsx`, `ui-casa.css` | Style & Layout −30 a −50 %; rolagem mais lisa em Android médio | médio |
| 9 | **DOM do feed do Fórum**: 180 alvos e 8 519 px de altura em 390 com os posts inteiros. Paginar ou virtualizar depois do 10.º post ("carregar mais"). | `forum/_ui/Feed*.tsx` | TBT −100 ms; memória | médio |
| 10 | **`unused-javascript`**: chunk da aula (20 KB) carregado no Início e 32 KB de `5551-*.js` no editor: `dynamic()` nos painéis que só abrem por ação (comentários da aula, mapa dentro do editor, estúdio de imagem). | — | −50 KB | baixo |
| 11 | **Meta viewport**: acrescentar `viewport-fit=cover` e `interactive-widget=resizes-content` (Chrome Android) pelo `export const viewport` do Next, para a área segura e o teclado (`auditoria.md`, `ideias.md` A1). | `src/app/layout.tsx` | não é peso; é correção de comportamento | baixo |
| 12 | **Cache**: o `serve` local não define `cache-control`; no Cloudflare Pages os `_next/static` já saem imutáveis. Conferir no preview que `public/id/**` e `public/fontes/**` têm cache longo. | `_headers` do Pages | repetição de visita | baixo |

**Depois dos itens 1–3** (um dia de trabalho, sem mexer em layout) a conta por rota cai de 4,8–7,6 MB para 1,0–1,5 MB,
e o LCP simulado para a faixa de 3–4 s; é o que torna o app "muito bem performático no celular" antes de qualquer
redesenho. Os itens 4, 6 e 8 trazem o resto. O "depois" será medido com o mesmo comando e colado abaixo.

## Como repetir

```bash
npm run build && npx serve out -l 3100          # um processo por vez
CHROME_PATH=$(node -e 'console.log(require("playwright").chromium.executablePath())') \
npx lighthouse http://127.0.0.1:3100/proposta/inicio --form-factor=mobile --screenEmulation.mobile \
  --throttling-method=simulate --only-categories=performance,accessibility,best-practices \
  --output=json --output-path=lighthouse-inicio.json \
  --chrome-flags="--headless=new --no-sandbox" --quiet
```

## Depois (itens 1–4 e 11, commit `d4d4c92`)

Medido em 2026-10-25, **antes e depois na mesma máquina e em sequência** (o "antes" recompilado do commit-base
`eee239f` numa pasta de rascunho; o "depois" logo em seguida), mesmo comando do "Como repetir".
No "antes" desta rodada o
Lighthouse falhou em `/inicio` e `/aula` (sem LCP em 60 s; os números dessas duas linhas são os da tabela de cima).

| Rota | Perf | A11y | FCP | LCP | TBT | CLS | SI | Total | JS | Imagens | Mídia | Fontes | Req. |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `/proposta/inicio` | 64 → **66** | 100 | 2,1 → 2,1 s | 29,4 → **7,0 s** | 340 → 350 ms | 0,073 → 0 | 2,9 → 2,5 s | 6,5 → **2,7 MB** | 356 KB | 4,6 MB → 1,2 MB | 638 KB | 749 → 418 KB | 118 → 114 |
| `/proposta/charlie` | 55 → **69** | 100 | 2,1 → 2,1 s | 28,6 → **6,3 s** | 580 → 250 ms | 0,074 | 4,1 → 2,2 s | 5,5 → **1,7 MB** | 464 KB | 4,1 MB → 700 KB | 0 | 749 → 418 KB | 84 → 80 |
| `/proposta/charlie/editor` | 61 → **63** | 100 | 1,8 → 1,8 s | 8,8 → **6,7 s** | 490 → 490 ms | 0,035 | 3,1 → 2,7 s | 1,2 → **0,9 MB** | 386 KB | 0 | 0 | 749 → 418 KB | 55 → 51 |
| `/proposta/forum` | 65 → **72** | 95 | 2,1 → 2,1 s | 41,1 → **6,9 s** | 340 → 130 ms | 0,001 → 0,074 | 2,9 → 2,6 s | 7,6 → **1,2 MB** | 368 KB | 6,4 MB → 289 KB | 0 | 731 → 400 KB | 88 → 87 |
| `/proposta/perfil` | 66 → **70** | 98 | 1,7 → 1,7 s | 40,4 → **6,9 s** | 290 → 220 ms | 0,086 | 2,5 → 1,9 s | 7,3 → **0,9 MB** | 364 KB | 6,1 MB → 76 KB | 0 | 699 → 369 KB | 73 → 69 |
| `/proposta/inicio/aula/159` | 70 → **73** | 100 | 2,1 → 2,1 s | 25,4 → **6,4 s** | 170 → 140 ms | 0,073 | 2,3 → 2,1 s | 4,8 → **1,0 MB** | 356 KB | 3,5 MB → 115 KB | 0 | 749 → 418 KB | 69 → 65 |

O que mudou de fato: a logo caiu de 3,5 MB para 46 KB na rede, os avatares de 2,6 MB para 3–15 KB cada, e as fontes
pré-carregadas de 749 para ~418 KB. **Correção da leitura do item 4:** os ~650 KB de fonte não eram Inter + Literata +
Barlow; eram a **Fraunces** (2 arquivos, ~275 KB, declarada no layout da proposta e sem uso desde o §140), a Newsreader
(em uso) e a Inter. Barlow e Literata nunca eram baixadas (o navegador só busca fonte que um texto pede). A correção
foi `preload: false` na Fraunces, na Barlow e na Literata, sem mexer no `--sf` nem no corpo do site.

O que falta para o LCP ficar abaixo de 4 s (próximas rodadas): o LCP agora é a imagem grande do destaque / da capa,
com ~2 s de "element render delay" (ela só pinta depois da hidratação do client component que a monta) — itens 6
(esqueleto do editor, feito na frente do editor), 8 (menos `backdrop-filter` empilhado) e 10 (`dynamic()` nos painéis).
O vídeo do destaque continua contando 638 KB no Início porque o Lighthouse o deixa visível e o `play()` o busca; em
`prefers-reduced-motion`, com Economia de dados ou fora da tela ele não desce mais.
