const { test, expect } = require("@playwright/test");
const { AxeBuilder } = require("@axe-core/playwright");
const fs = require("node:fs");
const out = "/workspace/mbway-visual-tools/design-003";
fs.mkdirSync(out, { recursive: true });
const sizes = {
  desktop1920: { width: 1920, height: 1080 },
  desktop1440: { width: 1440, height: 900 },
  desktop1280: { width: 1280, height: 720 },
  tablet: { width: 768, height: 1024 },
  mobile: { width: 390, height: 844 },
};
async function mock(page, status = "DEMO", licenseFail = false) {
  await page.route("**/api/me", (r) =>
    r.fulfill({
      json: {
        data: {
          user: { email: "visual@example.test", email_confirmed: true },
          merchant: {
            display_name: "Empresa, Lda.",
            status,
            is_demo: status === "DEMO" || status === "PAID_PENDING_REVIEW",
            processing_enabled: status === "ACTIVE",
          },
        },
      },
    }),
  );
  await page.route("**/api/licenses/me", (r) =>
    r.fulfill(
      licenseFail
        ? { status: 503, json: { error: { message: "Unavailable" } } }
        : {
            json: {
              data:
                status === "ACTIVE"
                  ? [
                      {
                        id: "qa-license",
                        public_code: "QA-LIC-001",
                        tier_code: "D0_LIMITED",
                        status: "ACTIVE",
                        is_perpetual: true,
                        activated_at: "2026-12-10T12:00:00Z",
                      },
                    ]
                  : [],
            },
          },
    ),
  );
}
for (const [name, viewport] of Object.entries(sizes))
  test(`dashboard composition and accessibility ${name}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await mock(page);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/dashboard");
    await expect(page.getByText("Estás no modo DEMO.")).toBeVisible();
    const guide = page.getByRole("complementary", { name: "MB-Pro Copilot" });
    if (viewport.width >= 1190) {
      await expect(guide).toBeVisible();
      const side = await guide.boundingBox();
      const panels = await page.locator(".overview-main").boundingBox();
      expect(side.x).toBeGreaterThan(panels.x + panels.width);
    } else {
      await expect(guide).toBeHidden();
    }
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `${out}/dashboard-${name}.png`,
      fullPage: true,
      animations: "disabled",
    });
    const audit = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    fs.writeFileSync(
      `${out}/axe-dashboard-${name}.json`,
      JSON.stringify(audit.violations, null, 2),
    );
    expect(
      audit.violations.map((v) => ({
        id: v.id,
        nodes: v.nodes.map((n) => n.target),
      })),
    ).toEqual([]);
    expect(errors).toEqual([]);
  });
for (const status of [
  "PENDING_ONBOARDING",
  "RESERVATION_PENDING",
  "PAID_PENDING_REVIEW",
  "ACTIVE",
  "SUSPENDED",
])
  test(`real account isolation: ${status}`, async ({ page }) => {
    await mock(page, status);
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Empresa",
    );
    await expect(page.locator(".chart-bars")).toHaveCount(0);
    await expect(
      page.getByRole("group", { name: "Indicadores da operação" }),
    ).not.toContainText(/742\s928|128\s540|99,7%/);
    await expect(page.getByText("DEMO-LIC-001", { exact: true })).toHaveCount(
      0,
    );
    await expect(page.locator(".metric-grid:visible")).not.toContainText(
      "Simulado",
    );
    if (status === "ACTIVE") {
      await expect(page.getByText("QA-LIC-001").first()).toBeVisible();
      await expect(page.locator(".metric-grid:visible")).toContainText(
        "Indisponível",
      );
    } else {
      await expect(page.locator(".metric-grid:visible")).toContainText(
        "Indisponível",
      );
      if (status === "PAID_PENDING_REVIEW") {
        await expect(page.locator(".account-notice")).toContainText(
          "Em validação",
        );
      }
      if (status === "RESERVATION_PENDING") {
        await expect(page.locator(".account-notice")).toContainText(
          "Pagamento pendente",
        );
      }
      await expect(page.locator(".metric-grid:visible")).not.toContainText(
        "Autorizado",
      );
    }
    await page.screenshot({
      path: `${out}/dashboard-${status}.png`,
      fullPage: true,
    });
  });
test("unavailable license API does not invent zero or demo records; retry refetches", async ({
  page,
}) => {
  await mock(page, "ACTIVE", true);
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator(".metric-number")).toHaveText("—");
  await expect(
    page.getByText("Não foi possível consultar as licenças.").first(),
  ).toBeVisible();
  await page.unroute("**/api/licenses/me");
  await page.route("**/api/licenses/me", (r) =>
    r.fulfill({ json: { data: [] } }),
  );
  await page.getByRole("button", { name: "Atualizar", exact: true }).click();
  await expect(page.locator(".metric-number")).toHaveText("0");
  await expect(page.getByText("Ainda não tens licenças.")).toBeVisible();
});
test("dashboard navigation, chart keyboard tooltips, profile and guide work", async ({
  page,
}) => {
  await mock(page);
  await page.setViewportSize(sizes.desktop1440);
  await page.goto("/dashboard");
  await expect(page.getByText("Estás no modo DEMO.")).toBeVisible();
  await page.getByRole("button", { name: "Recolher navegação" }).click();
  await expect(page.locator(".workspace")).toHaveClass(/sidebar-collapsed/);
  await page.getByRole("button", { name: "Expandir navegação" }).click();
  await page.getByRole("button", { name: "7 dias", exact: true }).click();
  await expect(page.locator(".chart-bars button")).toHaveCount(7);
  await page.locator(".chart-bars button").first().focus();
  await expect(page.locator(".chart-tooltip")).toContainText("12 operações");
  await page.getByRole("button", { name: "Navegação rápida" }).click();
  await page.getByLabel("Procurar uma página").fill("Developers");
  await expect(
    page
      .getByRole("navigation", { name: "Resultados de navegação" })
      .getByRole("link"),
  ).toHaveCount(1);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Perfil e sessão" }).click();
  await expect(
    page.getByRole("dialog", { name: "Perfil e sessão" }),
  ).toContainText("visual@example.test");
  await page.keyboard.press("Escape");
  await page
    .getByRole("button", { name: "Consultar liberações previstas" })
    .click();
  await expect(page.getByRole("log")).toContainText(
    "As previsões dependem dos dados",
  );
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Abrir guia Copilot" }).click();
  await expect(
    page.getByRole("dialog", { name: "MB-Pro Copilot" }),
  ).toBeFocused();
  await page
    .getByRole("button", { name: "Acompanhar a ativação", exact: true })
    .click();
  await expect(page.getByRole("log")).toContainText("não aprova documentação");
  await page.getByRole("button", { name: "Expandir painel" }).click();
  await expect(page.locator(".premium-copilot")).toHaveClass(
    /copilot-expanded/,
  );
  await page.screenshot({
    path: `${out}/dashboard-copilot.png`,
    fullPage: true,
  });
  const audit = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(
    audit.violations.map((v) => ({
      id: v.id,
      targets: v.nodes.map((n) => n.target),
    })),
  ).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", { name: "Abrir guia Copilot" }),
  ).toBeFocused();
});
test("unauthenticated users redirect and account load errors can recover", async ({
  page,
}) => {
  await page.route("**/api/me", (r) =>
    r.fulfill({ status: 401, json: { error: {} } }),
  );
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login$/);
  await page.unroute("**/api/me");
  await page.route("**/api/me", (r) =>
    r.fulfill({ status: 503, json: { error: {} } }),
  );
  await page.goto("/dashboard");
  await expect(page.locator("main").getByRole("alert")).toContainText(
    "Não foi possível carregar",
  );
  await page.unroute("**/api/me");
  await mock(page);
  await page.getByRole("button", { name: "Tentar novamente" }).click();
  await expect(page.getByText("Estás no modo DEMO.")).toBeVisible();
});

test("restriction takes precedence over a stale demo flag", async ({
  page,
}) => {
  await mock(page, "SUSPENDED");
  await page.route("**/api/me", (r) =>
    r.fulfill({
      json: {
        data: {
          user: { email: "restricted@example.test" },
          merchant: {
            display_name: "Conta restrita",
            status: "SUSPENDED",
            is_demo: true,
            processing_enabled: true,
          },
        },
      },
    }),
  );
  await page.goto("/dashboard");
  await expect(page.locator(".account-notice")).toContainText("Suspensa");
  await expect(page.locator(".chart-bars")).toHaveCount(0);
  await expect(page.locator(".metric-grid:visible")).toContainText(
    "Indisponível",
  );
});
