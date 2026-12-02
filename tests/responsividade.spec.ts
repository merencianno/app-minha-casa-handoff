import { readdirSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { expect, test, type Page } from "@playwright/test";

const appDir = resolve(process.cwd(), "src/app");
const widths = [320, 375, 390, 414, 768, 1024, 1440, 2560, 3840] as const;
const criticalRoutes = [
  "/proposta/inicio", "/proposta/explorar", "/proposta/charlie",
  "/proposta/charlie/editor", "/proposta/charlie/clube", "/proposta/forum",
  "/proposta/perfil", "/proposta/inicio/aula/149", "/proposta/inicio/aula/70",
] as const;
// Representantes de cada padrão de rota dinâmica do export, retirados dos dados de exemplo.
const dynamicRoutes = [
  "/proposta/perfil/marinasouza", "/proposta/inicio/familia",
  "/proposta/inicio/curso/22",
  "/proposta/inicio/aula/149", "/proposta/forum/mensagens",
  "/proposta/forum/mensagens/c-davi", "/proposta/forum/d/d-revisao",
  "/proposta/forum/c/p01", "/proposta/forum/buscar",
  "/proposta/forum/buscar/revis", "/proposta/forum/a/estudos-e-aprendizado",
  "/proposta/charlie/videos/vv0_0", "/proposta/charlie/estudo/c01",
  "/proposta/atomos/inicio",
] as const;

function staticRoutes(): string[] {
  const pages: string[] = [];
  function visit(dir: string) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) visit(path);
      else if (entry.name === "page.tsx") {
        const parts = relative(appDir, dir).split(sep).filter((part) => part !== ".");
        if (parts.every((part) => !part.includes("["))) pages.push("/" + parts.join("/"));
      }
    }
  }
  visit(appDir);
  return pages.sort();
}

async function brokenVisibleLocalImages(page: Page): Promise<string[]> {
  return page.evaluate(async () => {
    const images = [...document.images].filter((img) => {
      const r = img.getBoundingClientRect();
      const style = getComputedStyle(img);
      if (style.display === "none" || style.visibility === "hidden") return false;
      if (r.width < 2 || r.height < 2 || r.bottom <= 0 || r.top >= innerHeight) return false;
      if (r.right <= 0 || r.left >= innerWidth) return false;
      try { return new URL(img.currentSrc || img.src, location.href).origin === location.origin; }
      catch { return false; }
    });
    await Promise.all(images.map((img) => img.complete ? undefined : new Promise<void>((done) => {
      img.addEventListener("load", () => done(), { once: true });
      img.addEventListener("error", () => done(), { once: true });
      setTimeout(done, 5_000);
    })));
    return images.filter((img) => !img.complete || img.naturalWidth === 0)
      .map((img) => img.currentSrc || img.src);
  });
}

async function inspectLayout(page: Page, route: string, width: number) {
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator("body")).toBeVisible();
  const metrics = await page.evaluate(() => ({
    viewport: innerWidth, html: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  expect(metrics.html, route + " " + width + "px: overflow no html").toBeLessThanOrEqual(metrics.viewport + 2);
  expect(metrics.body, route + " " + width + "px: overflow no body").toBeLessThanOrEqual(metrics.viewport + 2);

  if (route.startsWith("/proposta/")) {
    await expect(page.locator("main#conteudo")).toBeVisible();
    if (route !== "/proposta/charlie/editor") {
      const header = page.locator("[data-topo-linha]");
      await expect(header).toBeVisible();
      const controlsOutside = await header.evaluate((row) => {
        const rowRect = row.getBoundingClientRect();
        return [...row.querySelectorAll<HTMLElement>("a, button")]
          .filter((el) => {
            const r = el.getBoundingClientRect();
            const style = getComputedStyle(el);
            return style.display !== "none" && style.visibility !== "hidden" &&
              r.width > 1 && r.height > 1 &&
              r.top >= rowRect.top - 2 && r.bottom <= rowRect.bottom + 2;
          })
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return r.left < -2 || r.right > innerWidth + 2;
          })
          .map((el) => ({
            label: el.getAttribute("aria-label") || el.textContent?.trim().slice(0, 40) || el.tagName,
            left: Math.round(el.getBoundingClientRect().left),
            right: Math.round(el.getBoundingClientRect().right),
          }));
      });
      expect(controlsOutside, route + " " + width + "px: controles do topo cortados").toEqual([]);
      if (width < 1024) {
        await expect(page.locator(".barra-baixo nav[aria-label='Frentes']")).toBeVisible();
        if (width < 768) await expect(header.getByRole("button", { name: "Buscar no app" })).toBeVisible();
      } else {
        await expect(page.locator(".barra-baixo")).toBeHidden();
        await expect(page.locator("header nav[aria-label='Frentes']")).toBeVisible();
      }
    }
  }
  expect(await brokenVisibleLocalImages(page), route + " " + width + "px: imagens locais quebradas").toEqual([]);
}

test.describe("telas principais em nove larguras", () => {
  for (const route of criticalRoutes) for (const width of widths) {
    test(route + " em " + width + "px", async ({ page }) => {
      const pageErrors: string[] = [];
      page.on("pageerror", (error) => pageErrors.push(error.message));
      await page.setViewportSize({ width, height: width < 768 ? 844 : 900 });
      const response = await page.goto(route, { waitUntil: "domcontentloaded" });
      expect(response?.status(), route + ": HTTP").toBe(200);
      await inspectLayout(page, route, width);
      expect(pageErrors, route + " " + width + "px: erro no navegador").toEqual([]);
    });
  }
});

test.describe("rotas do export", () => {
  for (const route of staticRoutes()) {
    test("estática " + route, async ({ request }) => {
      expect((await request.get(route)).status(), route).toBe(200);
    });
  }
  for (const route of dynamicRoutes) {
    test("dinâmica " + route, async ({ request }) => {
      expect((await request.get(route)).status(), route).toBe(200);
    });
  }
});

test.describe("menu central do celular (T-029)", () => {
  const nomes = ["A Minha Casa", "Charlie", "Fórum"];
  for (const width of [390, 320] as const) {
    test("em " + width + "px: pílula centrada, três frentes, atual marcada, sem cobrir o fim da página", async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      expect((await page.goto("/proposta/inicio", { waitUntil: "domcontentloaded" }))?.status()).toBe(200);
      await expect(page.locator(".vt[data-pausado]")).toBeVisible();
      const nav = page.locator(".barra-baixo nav[aria-label='Frentes']");
      await expect(nav).toBeVisible();
      await expect(nav.getByRole("link")).toHaveCount(3);
      for (const name of nomes) {
        const link = nav.getByRole("link", { name, exact: true });
        await expect(link).toBeVisible();
        const r = await link.boundingBox();
        expect(r!.width, name + ": alvo largo").toBeGreaterThanOrEqual(44);
        expect(r!.height, name + ": alvo alto").toBeGreaterThanOrEqual(44);
      }
      await expect(nav.getByRole("link", { name: "A Minha Casa", exact: true })).toHaveAttribute("aria-current", "page");
      await expect(nav.getByRole("link", { name: "Charlie", exact: true })).not.toHaveAttribute("aria-current", "page");
      const caixa = (await nav.boundingBox())!;
      expect(Math.abs(caixa.x + caixa.width / 2 - width / 2), "centrada").toBeLessThanOrEqual(2);
      expect(caixa.x + caixa.width, "dentro da tela").toBeLessThanOrEqual(width);
      expect(caixa.y + caixa.height, "acima da borda de baixo").toBeLessThanOrEqual(844 - 12);
      /* a busca no topo; o Explorar fora do menu */
      await expect(page.locator("[data-topo-linha]").getByRole("button", { name: "Buscar no app" })).toBeVisible();
      await expect(nav.getByRole("link", { name: "Explorar" })).toHaveCount(0);
      /* o último item da página fica por cima do menu, não por baixo */
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await page.waitForTimeout(300);
      const fimDoConteudo = await page.evaluate(() => {
        const main = document.querySelector("main#conteudo")!;
        const vis = [...main.querySelectorAll<HTMLElement>("*")].filter((el) => {
          const r = el.getBoundingClientRect();
          const st = getComputedStyle(el);
          return r.width > 1 && r.height > 1 && st.visibility !== "hidden" && st.position !== "fixed";
        });
        return Math.max(...vis.map((el) => el.getBoundingClientRect().bottom));
      });
      const navDepois = (await nav.boundingBox())!;
      expect(fimDoConteudo, "último item acima do menu").toBeLessThanOrEqual(navDepois.y);
      await nav.getByRole("link", { name: "Charlie", exact: true }).click();
      await expect(page).toHaveURL(/\/proposta\/charlie\/?$/);
      await expect(page.locator(".barra-baixo nav[aria-label='Frentes']").getByRole("link", { name: "Charlie", exact: true })).toHaveAttribute("aria-current", "page");
    });
  }
  test("em 1440px o menu central some e o do topo fica", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    expect((await page.goto("/proposta/charlie", { waitUntil: "domcontentloaded" }))?.status()).toBe(200);
    await expect(page.locator(".barra-baixo")).toBeHidden();
    await expect(page.locator("header nav[aria-label='Frentes']")).toBeVisible();
  });
  test("em 768px (tablet) o menu central fica", async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    expect((await page.goto("/proposta/forum", { waitUntil: "domcontentloaded" }))?.status()).toBe(200);
    const nav = page.locator(".barra-baixo nav[aria-label='Frentes']");
    await expect(nav).toBeVisible();
    await expect(nav.getByRole("link", { name: "Fórum", exact: true })).toHaveAttribute("aria-current", "page");
  });
});

test("navbar conserva vidro e Charlie usa a logo final no canto", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  expect((await page.goto("/proposta/inicio", { waitUntil: "domcontentloaded" }))?.status()).toBe(200);
  const nav = page.getByRole("navigation", { name: "Frentes" });
  await expect(nav).toHaveAttribute("data-tres", "");
  await expect(nav.locator(".menu-vidro-grupo")).toHaveCount(3);
  const alturas = await nav.locator(".menu-vidro-grupo").evaluateAll((grupos) =>
    grupos.map((grupo) => Math.round(grupo.getBoundingClientRect().top)),
  );
  expect(alturas[1]).toBe(alturas[0]);
  expect(alturas[2]).toBe(alturas[0]);
  const espacos = await nav.locator(".menu-vidro-grupo").evaluateAll((grupos) =>
    grupos.slice(1).map((grupo, i) => Math.round(grupo.getBoundingClientRect().left - grupos[i].getBoundingClientRect().right)),
  );
  expect(espacos[0]).toBe(espacos[1]);
  const filtro = await nav.locator(".menu-vidro-vidro").evaluate((el) => getComputedStyle(el).backdropFilter);
  expect(filtro).toContain("blur(");
  await nav.getByRole("link", { name: "Charlie" }).click();
  await expect(page).toHaveURL(/\/proposta\/charlie\/?$/);
  // a logo final dela (T-040, §338): o leitor em gravura colorida e o nome na tinta do tema (preto no claro)
  const logo = page.locator(".topo-logo-charlie .topo-logo-final[data-marca='charlie']");
  await expect(logo).toBeVisible();
  const estilo = await logo.evaluate((el) => ({
    simbolo: getComputedStyle(el.querySelector(".tlf-simbolo")!).backgroundImage,
    nome: getComputedStyle(el.querySelector(".tlf-nome")!).maskImage,
    cor: getComputedStyle(el.querySelector(".tlf-nome")!).backgroundColor,
  }));
  expect(estilo.simbolo).toContain("charlie-kv-gravura");
  expect(estilo.nome).toContain("charlie-kv-nome");
  expect(estilo.cor).not.toBe("rgb(63, 125, 78)");
});

test("troca de frente abre cada app com a logo, curta, só na primeira entrada da sessão, e permite pular", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/proposta/inicio", { waitUntil: "domcontentloaded" });
  // a capa do primeiro carregamento some sozinha
  await expect(page.locator(".tf-inicial")).toHaveCount(0, { timeout: 4000 });
  const nav = page.getByRole("navigation", { name: "Frentes" });
  const cases = [
    { name: "Charlie", app: "charlie", route: /\/proposta\/charlie\/?$/ },
    { name: "Fórum", app: "forum", route: /\/proposta\/forum\/?$/ },
  ] as const;
  for (const item of cases) {
    await nav.getByRole("link", { name: item.name }).click({ noWaitAfter: true });
    const overlay = page.locator(".transicao-frente:not(.tf-inicial)");
    await expect(overlay).toHaveAttribute("data-app", item.app);
    await expect(overlay.locator(`img[src*="/id/abertura/${item.app}-horizontal"]`)).toHaveCount(1);
    await overlay.waitFor({ state: "detached", timeout: 4000 });
    await expect(page).toHaveURL(item.route);
  }
  // A Minha Casa já abriu nesta sessão (o primeiro carregamento): volta direto, sem capa
  await nav.getByRole("link", { name: "A Minha Casa" }).click();
  await expect(page).toHaveURL(/\/proposta\/inicio\/?$/);
  await expect(page.locator(".transicao-frente")).toHaveCount(0);
  // e o Charlie também, na segunda vez
  await nav.getByRole("link", { name: "Charlie" }).click();
  await expect(page).toHaveURL(/\/proposta\/charlie\/?$/);
  await expect(page.locator(".transicao-frente")).toHaveCount(0);
});

test("transição pode ser pulada com uma tecla", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/proposta/inicio", { waitUntil: "domcontentloaded" });
  await expect(page.locator(".tf-inicial")).toHaveCount(0, { timeout: 4000 });
  await page.getByRole("navigation", { name: "Frentes" }).getByRole("link", { name: "Charlie" }).click({ noWaitAfter: true });
  await expect(page.locator(".transicao-frente")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".transicao-frente")).toHaveCount(0);
  await expect(page).toHaveURL(/\/proposta\/charlie\/?$/);
});

test("transição no celular cabe na tela e respeita movimento reduzido", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/proposta/inicio", { waitUntil: "domcontentloaded" });
  await expect(page.locator(".tf-inicial")).toHaveCount(0, { timeout: 4000 });
  const nav = page.locator(".barra-baixo nav[aria-label='Frentes']");
  await nav.getByRole("link", { name: "Fórum" }).click({ noWaitAfter: true });
  const overlay = page.locator(".transicao-frente");
  await expect(overlay).toHaveAttribute("data-app", "forum");
  await expect(overlay.locator(".tf-logo")).toBeVisible();
  const logo = await overlay.locator(".tf-logo").boundingBox();
  expect(logo).not.toBeNull();
  expect(logo!.x).toBeGreaterThanOrEqual(0);
  expect(logo!.x + logo!.width).toBeLessThanOrEqual(390);
  await overlay.waitFor({ state: "detached" });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await nav.getByRole("link", { name: "Charlie" }).click();
  await expect(page).toHaveURL(/\/proposta\/charlie\/?$/);
  await expect(page.locator(".transicao-frente .tf-logo")).toHaveCount(0);
});

test("categorias conservam as mesmas pílulas entre Todos e Família", async ({ page }) => {
  expect((await page.goto("/proposta/inicio", { waitUntil: "domcontentloaded" }))?.status()).toBe(200);
  const nav = page.getByRole("navigation", { name: "Categorias" });
  await expect(nav.getByRole("link", { name: "Todos" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByText("Ver por tema")).toHaveCount(0);
  const classes = await nav.getByRole("link", { name: "Família" }).getAttribute("class");
  await nav.getByRole("link", { name: "Família" }).click();
  await expect(page).toHaveURL(/\/proposta\/inicio\/familia\/?$/);
  await expect(nav.getByRole("link", { name: "Família" })).toHaveAttribute("aria-current", "page");
  expect(await nav.getByRole("link", { name: "Família" }).getAttribute("class")).toContain("border");
  expect(classes).toContain("border");
});

test("curso abre a lista completa e cada aula permite voltar", async ({ page }) => {
  expect((await page.goto("/proposta/inicio/curso/22", { waitUntil: "domcontentloaded" }))?.status()).toBe(200);
  const aulas = page.locator(".curso-aula");
  expect(await aulas.count()).toBeGreaterThan(1);
  await aulas.first().click();
  await expect(page).toHaveURL(/\/proposta\/inicio\/aula\//);
  await expect(page.getByRole("link", { name: /Voltar|Curso|Início/ }).first()).toBeVisible();
});

test("áudio continua no Charlie e pode ser encerrado no mini player", async ({ page }) => {
  expect((await page.goto("/proposta/inicio/aula/149", { waitUntil: "domcontentloaded" }))?.status()).toBe(200);
  await page.locator(".epi-player").getByRole("button", { name: "Tocar" }).click();
  // A troca de frente é navegação dentro do app. Um page.goto recarrega o documento
  // e recria o elemento <audio>, o que não representa o clique do usuário na navbar.
  await page.getByRole("navigation", { name: "Frentes" }).getByRole("link", { name: "Charlie" }).click();
  await expect(page).toHaveURL(/\/proposta\/charlie\/?$/);
  const mini = page.getByRole("region", { name: /Tocando agora|Áudio em pausa/ });
  await expect(mini).toBeVisible();
  await mini.getByRole("button", { name: "Fechar player e parar áudio" }).click();
  await expect(page.locator(".mini-player")).toHaveCount(0);
});

test("responder comentário abre campo no próprio comentário", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  expect((await page.goto("/proposta/inicio/aula/149", { waitUntil: "domcontentloaded" }))?.status()).toBe(200);
  const primeiro = page.locator(".epi-cmt .av2-comentario").first();
  await primeiro.getByRole("button", { name: "Responder" }).click();
  const resposta = primeiro.getByPlaceholder("Escreva uma resposta…");
  await expect(resposta).toBeFocused();
  await resposta.fill("Minha resposta de teste");
  await primeiro.getByRole("button", { name: "Publicar" }).click();
  await expect(primeiro.getByText("Minha resposta de teste")).toBeVisible();
});

test("comentários da aula avulsa têm largura de leitura e resposta confortável", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  expect((await page.goto("/proposta/inicio/aula/70", { waitUntil: "domcontentloaded" }))?.status()).toBe(200);
  const secao = page.locator(".aul-avulsa-rodape .cmt-secao");
  await expect(secao).toBeVisible();
  expect((await secao.boundingBox())?.width).toBeGreaterThanOrEqual(740);
  const primeiro = secao.locator(".av2-comentario").first();
  await primeiro.getByRole("button", { name: "Responder" }).click();
  const campo = primeiro.getByPlaceholder("Escreva uma resposta…");
  await expect(campo).toBeFocused();
  expect((await campo.boundingBox())?.height).toBeGreaterThanOrEqual(90);
});

test("conversa no celular abre quase inteira e permite responder no comentário", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  expect((await page.goto("/proposta/inicio/aula/70", { waitUntil: "domcontentloaded" }))?.status()).toBe(200);
  await page.locator(".aul-avulsa-rodape .aul-comentarios > section > button").click();
  const folha = page.getByRole("dialog");
  await expect(folha).toBeVisible();
  expect((await folha.boundingBox())?.height).toBeGreaterThanOrEqual(760);
  const primeiro = folha.locator(".av2-comentario").first();
  await primeiro.getByRole("button", { name: "Responder" }).click();
  const campo = primeiro.getByPlaceholder("Escreva uma resposta…");
  await expect(campo).toBeFocused();
  await campo.fill("Resposta escrita dentro da conversa");
  await primeiro.getByRole("button", { name: "Publicar" }).click();
  await expect(primeiro.getByText("Resposta escrita dentro da conversa")).toBeVisible();
});

test("os seis cursos de uma aula usam o mesmo layout avulso", async ({ page }) => {
  const aulas = ["21", "33", "39", "68", "70", "102"];
  test.setTimeout(90_000);
  for (const id of aulas) {
    await page.setViewportSize({ width: 1440, height: 900 });
    expect((await page.goto(`/proposta/inicio/aula/${id}`, { waitUntil: "domcontentloaded" }))?.status(), `aula ${id}`).toBe(200);
    const layout = page.locator(".aul--avulsa");
    await expect(layout, `aula ${id} no desktop`).toBeVisible();
    const conversa = layout.locator(".aul-avulsa-rodape .cmt-secao");
    await expect(conversa).toBeVisible();
    expect((await conversa.boundingBox())?.width, `largura da conversa na aula ${id}`).toBeGreaterThanOrEqual(740);
    await expect(layout.locator(".aul-avulsa-avaliacao")).toBeVisible();

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(layout.locator(".aul-avulsa-rodape .aul-comentarios > section > button")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `sem corte horizontal na aula ${id}`).toBeLessThanOrEqual(390);
  }
});

test("temas do editor mudam também a barra superior", async ({ page }) => {
  expect((await page.goto("/proposta/charlie/editor?id=c01", { waitUntil: "domcontentloaded" }))?.status()).toBe(200);
  const editor = page.locator(".editor-charlie");
  await editor.getByRole("radio", { name: "Escuro" }).click();
  await expect(editor).toHaveAttribute("data-tema", "escuro");
  const cores = await editor.evaluate((el) => ({
    barra: getComputedStyle(el.querySelector(":scope > .sticky")!).backgroundColor,
    documento: getComputedStyle(el.querySelector(".doc-charlie")!).backgroundColor,
  }));
  expect(cores.barra).not.toBe("rgb(255, 255, 255)");
  expect(cores.documento).not.toBe("rgb(255, 255, 255)");
  await editor.getByRole("radio", { name: "Sépia" }).click();
  await expect(editor).toHaveAttribute("data-tema", "sepia");
});

test("perfil oferece cinco gravuras e a roxa vem selecionada", async ({ page }) => {
  expect((await page.goto("/proposta/inicio", { waitUntil: "domcontentloaded" }))?.status()).toBe(200);
  await page.getByRole("button", { name: "Menu da conta" }).click();
  await page.getByRole("button", { name: "Trocar o avatar" }).click();
  const opcoes = page.getByRole("radiogroup", { name: "Avatar" }).getByRole("radio");
  await expect(opcoes).toHaveCount(5);
  await expect(opcoes.first()).toHaveAttribute("aria-label", "Gravura roxa");
  await expect(opcoes.first()).toHaveAttribute("aria-checked", "true");
  /* T-040: cada gravura é um WebP próprio (AvatarPadrao), não mais o recorte da prancha */
  const imagem = await opcoes.first().locator("img").evaluate((el) => (el as HTMLImageElement).currentSrc || (el as HTMLImageElement).src);
  expect(imagem).toContain("/id/avatares/avatar-1-");
});

test("controles do destaque têm alvo de toque e mudam o slide", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  expect((await page.goto("/proposta/inicio", { waitUntil: "domcontentloaded" }))?.status()).toBe(200);
  await expect(page.locator(".vt[data-pausado]")).toBeVisible();
  const controls = page.locator(".vt-controles .vt-botao, .vt-controles .vt-traco");
  await expect(controls.first()).toBeVisible();
  for (const control of await controls.all()) {
    if (!(await control.isVisible())) continue;
    const box = await control.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(44);
    expect(box?.height).toBeGreaterThanOrEqual(44);
  }
  await page.getByRole("button", { name: "Destaque 2 de 4" }).click();
  await expect(page.getByRole("button", { name: "Destaque 2 de 4" })).toHaveAttribute("aria-current", "true");
});

test.describe("aula em áudio depois de rolar", () => {
  for (const width of [390, 768, 1440]) {
    test("player não cobre comentários em " + width + "px", async ({ page }) => {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      expect((await page.goto("/proposta/inicio/aula/149", { waitUntil: "domcontentloaded" }))?.status()).toBe(200);
      const player = page.locator(".epi-player");
      const comments = page.locator(".epi-cmt");
      await expect(player).toBeVisible();
      await expect(comments).toBeVisible();
      if (width === 1440) await expect(page.locator(".epi-lado .epi-trans")).toBeVisible();
      await comments.evaluate((element) => element.scrollIntoView({ block: "start", behavior: "instant" }));
      const boxes = await page.evaluate(() => ({
        playerBottom: document.querySelector(".epi-player")!.getBoundingClientRect().bottom,
        commentsTop: document.querySelector(".epi-cmt")!.getBoundingClientRect().top,
      }));
      expect(boxes.playerBottom, "player sobrepôs comentários: " + JSON.stringify(boxes))
        .toBeLessThanOrEqual(boxes.commentsTop + 1);
    });
  }
});
