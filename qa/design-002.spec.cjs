const { test, expect } = require("@playwright/test");
const { AxeBuilder } = require("@axe-core/playwright");
const fs = require("node:fs");
const out = "/workspace/mbway-visual-tools/design-002";
test.beforeEach(async ({ page }) => {
  await page.route("**/api/me", (r) =>
    r.fulfill({
      json: {
        data: {
          user: { email: "visual@example.test", email_confirmed: true },
          merchant: {
            display_name: "Visual QA",
            status: "DEMO",
            is_demo: true,
            processing_enabled: false,
          },
        },
      },
    }),
  );
  await page.route("**/api/licenses/me", (r) =>
    r.fulfill({ json: { data: [] } }),
  );
});
const sizes = {
  maquete: { width: 1672, height: 941 },
  desktop1920: { width: 1920, height: 1080 },
  desktop1440: { width: 1440, height: 900 },
  desktop1280: { width: 1280, height: 720 },
  tablet: { width: 768, height: 1024 },
  mobile: { width: 390, height: 844 },
};
for (const [name, viewport] of Object.entries(sizes))
  test(`landing composition, navigation and accessibility: ${name}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Rotas de pagamento, licenças",
    );
    await expect(
      page.locator('[data-landing="maquete-clara"] .preview-dashboard'),
    ).toBeVisible();
    const order = await page
      .locator(
        ".landing-body > :is(.copilot-strip, .payment-section, .onboarding-strip)",
      )
      .evaluateAll((elements) => elements.map((element) => element.className));
    expect(order).toEqual([
      "copilot-strip",
      "payment-section",
      "onboarding-strip",
    ]);
    if (name === "maquete") {
      const frame = await page.locator(".preview-dashboard").boundingBox();
      const copy = await page.locator(".hero-copy").boundingBox();
      expect(frame.x).toBeGreaterThan(copy.x + copy.width);
      expect(
        await page
          .locator(".preview-dashboard")
          .evaluate((frame) => getComputedStyle(frame).transform),
      ).not.toBe("none");
      await expect(page.locator(".assurances")).toBeInViewport();
    }
    await expect(
      page.getByText("Os planos estarão disponíveis em breve."),
    ).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    const marks = page.locator(".payment-brand-rail img");
    await expect(marks).toHaveCount(10);
    expect(
      await marks.evaluateAll((images) => images.map((image) => image.alt)),
    ).toEqual([
      "MB WAY",
      "Multibanco",
      "Bizum",
      "BLIK",
      "PIX",
      "USDT",
      "American Express",
      "Bancontact",
      "Mastercard",
      "Visa",
    ]);
    await expect
      .poll(async () =>
        marks.evaluateAll((images) =>
          images.every((image) => image.complete && image.naturalWidth > 0),
        ),
      )
      .toBe(true);
    expect(
      await marks.evaluateAll((images) =>
        images.every((image) => {
          const box = image.getBoundingClientRect();
          return (
            Math.abs(
              box.width / box.height - image.naturalWidth / image.naturalHeight,
            ) < 0.04 &&
            getComputedStyle(image).objectFit === "contain" &&
            getComputedStyle(image).filter === "none"
          );
        }),
      ),
    ).toBe(true);
    await expect(page.locator("#payment-availability")).toContainText(
      "Disponibilidade sujeita a integração e homologação",
    );
    await page
      .locator(".payment-brand-collection")
      .screenshot({ path: `${out}/payment-rail-${name}.png` });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: `${out}/landing-${name}.png`,
      fullPage: true,
      animations: "disabled",
    });
    await page.screenshot({
      path: `${out}/viewport-${name}.png`,
      animations: "disabled",
    });
    const axe = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    fs.writeFileSync(
      `${out}/axe-${name}.json`,
      JSON.stringify(axe.violations, null, 2),
    );
    expect(
      axe.violations.map((x) => ({ id: x.id, nodes: x.nodes.length })),
    ).toEqual([]);
    expect(errors).toEqual([]);
    await page.getByRole("link", { name: "Ver demonstração" }).click();
    await expect(page).toHaveURL(/\/demo$/);
    await expect(
      page.getByText("DEMO · Dados exclusivamente ilustrativos"),
    ).toBeVisible();
  });
test("mobile menu and Copilot keyboard flow", async ({ page }) => {
  await page.setViewportSize(sizes.mobile);
  await page.goto("/");
  await page.getByRole("button", { name: "Abrir navegação" }).click();
  await expect(
    page.getByRole("navigation", { name: "Navegação principal" }),
  ).toBeVisible();
  await page
    .getByRole("navigation", { name: "Navegação principal" })
    .getByRole("link", { name: "Onboarding", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Abrir navegação" }),
  ).toHaveAttribute("aria-expanded", "false");
  await page.getByRole("button", { name: "Abrir guia", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog).toBeFocused();
  await page.getByRole("button", { name: "Como começar?" }).click();
  await expect(page.getByRole("log")).toContainText("Cria a tua conta");
  await page
    .getByRole("button", { name: "Contactar suporte", exact: true })
    .click();
  await expect(page.getByRole("log")).toContainText("não cria tickets");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Abrir guia", exact: true }),
  ).toBeFocused();
});
test("auth forms retain request contracts; synthetic requests only", async ({
  page,
}) => {
  await page.route("**/api/auth/login", async (route) => {
    expect(route.request().postDataJSON()).toEqual({
      email: "visual@example.test",
      password: "synthetic-password",
    });
    await route.fulfill({
      status: 401,
      json: { error: { message: "Credenciais de teste rejeitadas." } },
    });
  });
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill("visual@example.test");
  await page
    .getByLabel("Palavra-passe", { exact: true })
    .fill("synthetic-password");
  await page
    .getByRole("button", { name: "Entrar na plataforma", exact: true })
    .click();
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: "Credenciais de teste rejeitadas." }),
  ).toContainText("Credenciais de teste rejeitadas.");
  await page.screenshot({ path: `${out}/login.png`, fullPage: true });
  await page.route("**/api/auth/signup", async (route) => {
    const data = route.request().postDataJSON();
    expect(data.email).toBe("visual@example.test");
    expect(data.whatsapp).toBe("+351000000000");
    expect(data.operating_countries).toEqual(["Portugal"]);
    await route.fulfill({ status: 200, json: { data: {} } });
  });
  await page.goto("/register");
  await page.getByLabel("Nome completo").fill("Visual DEMO");
  await page.getByLabel("Email profissional").fill("visual@example.test");
  await page
    .getByLabel("Palavra-passe", { exact: true })
    .fill("synthetic-password");
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page.getByLabel("WhatsApp").fill("+351000000000");
  await page.getByLabel("Países de operação").fill("Portugal");
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page
    .getByRole("button", { name: "Criar conta e aceder à DEMO" })
    .click();
  await expect(page.getByRole("status")).toContainText("email de confirmação");
  await page.screenshot({ path: `${out}/register.png`, fullPage: true });
});
test("DEMO and pending merchants preserve server states", async ({ page }) => {
  for (const status of ["DEMO", "PAID_PENDING_REVIEW"]) {
    await page.route("**/api/me", (route) =>
      route.fulfill({
        json: {
          data: {
            user: { email: "visual@example.test" },
            merchant: {
              display_name: "Visual QA",
              status,
              is_demo: status === "DEMO",
            },
          },
        },
      }),
    );
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Visual QA",
    );
    if (status === "DEMO")
      await expect(page.getByText("Estás no modo DEMO.")).toBeVisible();
    else {
      await expect(page.getByText("Em validação").first()).toBeVisible();
      await expect(page.getByText("Licença comercial ativa.")).toHaveCount(0);
    }
    await page.screenshot({
      path: `${out}/dashboard-${status}.png`,
      fullPage: true,
    });
    await page.unroute("**/api/me");
  }
});
test("checkout shows PIX while pending and hides it after confirmed payment", async ({
  page,
}) => {
  await page.route("**/api/plans", (route) =>
    route.fulfill({
      json: {
        data: {
          plans: [
            {
              code: "QA_DEMO",
              name: "Plano de teste DEMO",
              current_price_eur: 10,
              original_price_eur: 10,
              discount_percent: 0,
            },
          ],
        },
      },
    }),
  );
  await page.route("**/api/billing/checkout", async (route) => {
    expect(route.request().postDataJSON()).toEqual({
      tier_code: "QA_DEMO",
      payer_name: "Visual DEMO",
      payer_document: "00000000000",
    });
    await route.fulfill({
      json: {
        data: {
          order_id: "qa-order",
          status: "PENDING",
          amount_eur: 10,
          amount_brl: 60,
          fx_rate: 6,
          pix: { copy_paste: "DEMO-NOT-A-PAYMENT" },
        },
      },
    });
  });
  let orderStatus = "PENDING";
  await page.route("**/api/billing/orders/qa-order", (route) =>
    route.fulfill({
      json: {
        data: {
          id: "qa-order",
          status: orderStatus,
          payment: { status: orderStatus === "PAID" ? "CONFIRMED" : "PENDING" },
        },
      },
    }),
  );
  await page.goto("/dashboard/reservations");
  await page.getByLabel("Nome do pagador").fill("Visual DEMO");
  await page.getByLabel("CPF do pagador").fill("00000000000");
  await page
    .getByRole("button", { name: "Continuar para pagamento PIX" })
    .click();
  await expect(page.getByText("Estado do pagamento: PENDING")).toBeVisible();
  await page.getByRole("button", { name: "Atualizar estado" }).click();
  await expect(
    page.getByText("Pagamento confirmado.", { exact: true }),
  ).toHaveCount(0);
  await expect(page.getByText(/MisticPay/)).toHaveCount(0);
  await page.screenshot({
    path: `${out}/checkout-pending.png`,
    fullPage: true,
  });
  await expect(page.getByLabel("PIX copia e cola")).toBeVisible();
  orderStatus = "PAID";
  await page.getByRole("button", { name: "Atualizar estado" }).click();
  await expect(
    page.getByText("Pagamento confirmado.", { exact: true }),
  ).toBeVisible();
  await expect(page.getByLabel("PIX copia e cola")).toHaveCount(0);
  await expect(page.getByText(/Conta ativada/)).toHaveCount(0);
});
test("new information surfaces and admin denied state remain honest", async ({
  page,
}) => {
  for (const slug of [
    "onboarding",
    "orders",
    "releases",
    "destinations",
    "developers",
    "support",
  ]) {
    await page.goto(`/dashboard/${slug}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("main")).not.toContainText("404");
  }
  await page.route("**/api/admin/reservations", (route) =>
    route.fulfill({
      status: 403,
      json: { error: { message: "Sem permissão administrativa." } },
    }),
  );
  await page.goto("/admin");
  await expect(page.getByText("Sem permissão administrativa.")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Confirmar pagamento recebido" }),
  ).toHaveCount(0);
  await page.screenshot({ path: `${out}/admin-denied.png`, fullPage: true });
});
test("reduced motion disables grid animation", async ({ page }) => {
  await page.goto("/");
  expect(
    await page
      .locator(".grid-plane")
      .evaluate((e) => getComputedStyle(e).animationName),
  ).toBe("none");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  expect(
    await page
      .locator(".grid-plane")
      .evaluate((e) => getComputedStyle(e).animationName),
  ).toBe("grid-drift");
});

test("seasonal calendar and explicit overrides are independent of financial state", async ({
  page,
}) => {
  const ts = require("../node_modules/typescript");
  const vm = require("node:vm");
  const path = require("node:path");
  const code = ts.transpileModule(
    fs.readFileSync(path.resolve(__dirname, "../lib/season.ts"), "utf8"),
    { compilerOptions: { module: ts.ModuleKind.CommonJS } },
  ).outputText;
  const engine = {};
  const environment = {};
  vm.runInNewContext(code, { exports: engine, process: { env: environment } });
  expect(engine.seasonForDate(new Date("2026-12-11T12:00:00Z"))).toBe(
    "christmas",
  );
  expect(engine.seasonForDate(new Date("2026-12-27T12:00:00Z"))).toBe(
    "new-year",
  );
  expect(engine.seasonForDate(new Date("2027-01-07T12:00:00Z"))).toBe(
    "new-year",
  );
  expect(engine.seasonForDate(new Date("2027-01-08T12:00:00Z"))).toBe(
    "standard",
  );
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  for (const theme of ["standard", "christmas", "new-year", "product-launch"]) {
    environment.MBPRO_VISUAL_THEME = theme;
    environment.MBPRO_VISUAL_INTENSITY = "subtle";
    expect(engine.getSeason()).toEqual({ theme, intensity: "subtle" });
    await page
      .locator(".mbpro-site")
      .evaluate((el, value) => (el.dataset.season = value), theme);
    if (theme === "standard" || theme === "product-launch")
      await expect(page.locator(".seasonal-decor")).toBeHidden();
    if (theme === "new-year")
      await expect(page.locator(".pine-left")).toBeHidden();
    if (theme === "christmas")
      await expect(page.locator(".seasonal-decor")).toBeVisible();
    await page.screenshot({
      path: `${out}/theme-${theme}.png`,
      fullPage: true,
      animations: "disabled",
    });
  }
});
