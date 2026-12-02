# Changelog

Formato: [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/).

## [0.2.0] - 2026-12-02

### Adicionado
- Página de vendas do app na rota `/site` (código em `src/app/site/`, assets em `public/site/`), vinda da branch
  `site-amc` do repositório de design, com as páginas legais `/site/termos-de-uso` e `/site/politicas`.

## [0.1.0] - 2026-12-02

### Adicionado
- Protótipo navegável das três frentes (Casa, Charlie, Fórum) com dados simulados, build estático.
- Revisão do celular e do tablet: voltar em toda tela filha, topo do celular com a conta, editor do Charlie
  editável no toque, teclado tratado, alvos de 44 px, área segura.
- Performance do celular: logo e avatares leves, vídeo do destaque sem preload, fontes sem preload inútil.
- Design System: `design-system/tokens.css`, `tokens.json` e a página navegável.
- Documentação de handoff: README, `docs/MOBILE.md`, `docs/DESIGN-SYSTEM.md`, `docs/BACKLOG.md`,
  `HANDOFF-INVENTARIO.md`.

### Segurança
- Next.js 15.5.4 → 15.5.29 (CVE-2025-66478).
