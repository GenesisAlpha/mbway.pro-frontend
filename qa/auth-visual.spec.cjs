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
for (const route of ["login", "register"])
  for (const [name, viewport] of Object.entries(sizes))
    test(`${route} premium composition and accessibility ${name}`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto("/" + route);
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator(".auth-atmosphere")).toBeVisible();
      await expect(
        page
          .getByRole("navigation", { name: "Acesso à conta" })
          .locator('[aria-current="page"]'),
      ).toHaveAttribute("href", `/${route}`);
      const scene = await page.locator(".auth-atmosphere").boundingBox();
      const form = await page.locator(".auth-main").boundingBox();
      if (name === "mobile") {
        expect(form.y).toBeGreaterThanOrEqual(scene.y + scene.height);
      } else {
        expect(form.x).toBeGreaterThanOrEqual(scene.x + scene.width - 1);
        expect(form.y).toBeCloseTo(scene.y, 0);
      }
      await expect(
        page.getByLabel(route === "login" ? "Email" : "Email profissional", {
          exact: true,
        }),
      ).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      expect(
        await page
          .locator(".auth-light-current")
          .evaluate((e) => getComputedStyle(e).animationName),
      ).toBe("none");
      if (name === "mobile") {
        const foot = await page.locator(".form-foot").boundingBox(),
          fab = await page.locator(".copilot-fab").boundingBox();
        expect(fab.y).toBeGreaterThanOrEqual(foot.y + foot.height);
      }
      await page.screenshot({
        path: `${out}/${route}-${name}.png`,
        fullPage: true,
        animations: "disabled",
      });
      const audit = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      fs.writeFileSync(
        `${out}/axe-${route}-${name}.json`,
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
test("landscape pauses, resumes and respects reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/login");
  const toggle = page.getByRole("button", {
    name: "Pausar animação decorativa",
  });
  await toggle.focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("button", { name: "Retomar animação decorativa" }),
  ).toHaveAttribute("aria-pressed", "true");
  expect(
    await page
      .locator(".auth-light-current")
      .evaluate((e) => getComputedStyle(e).animationPlayState),
  ).toBe("paused");
  await page.keyboard.press("Enter");
  expect(
    await page
      .locator(".auth-light-current")
      .evaluate((e) => getComputedStyle(e).animationPlayState),
  ).toBe("running");
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(
    await page
      .locator(".auth-light-current")
      .evaluate((e) => getComputedStyle(e).animationName),
  ).toBe("none");
});
test("progressive registration validates, retains fields and submits original payload only at confirmation", async ({
  page,
}) => {
  const requests = [];
  await page.route("**/api/auth/signup", (r) => {
    requests.push(r.request().postDataJSON());
    return r.fulfill({ json: { data: { confirmation_required: true } } });
  });
  await page.goto("/register");
  await page.getByLabel("Email profissional").fill("invalid");
  await page.getByLabel("Nome completo").click();
  await expect(page.getByText("Indica um email válido.")).toBeVisible();
  await page.getByLabel("Nome completo").fill("Visual QA");
  await page.getByLabel("Email profissional").fill("visual@example.test");
  await page
    .getByLabel("Palavra-passe", { exact: true })
    .fill("synthetic-password");
  await page.getByRole("button", { name: "Mostrar palavra-passe" }).click();
  await expect(
    page.getByLabel("Palavra-passe", { exact: true }),
  ).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "Ocultar palavra-passe" }).click();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Conta-nos sobre o teu negócio" }),
  ).toBeFocused();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText(
    "WhatsApp ou Telegram",
  );
  await page.getByLabel("WhatsApp").fill("+351000000000");
  await page.getByLabel("Empresa (opcional)").fill("Empresa QA");
  await page.getByLabel("Tipo de negócio").selectOption("Tecnologia");
  await page.getByLabel("Volume mensal estimado").selectOption("Até €5.000");
  await page.getByLabel("Países de operação").fill("Portugal, Brasil");
  await page.screenshot({ path: `${out}/register-step-2.png`, fullPage: true });
  await page.getByRole("button", { name: "Voltar", exact: true }).click();
  await expect(page.getByLabel("Nome completo")).toHaveValue("Visual QA");
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await expect(page.getByLabel("WhatsApp")).toHaveValue("+351000000000");
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  expect(requests).toHaveLength(0);
  await page.screenshot({ path: `${out}/register-step-3.png`, fullPage: true });
  await page
    .getByRole("button", { name: "Criar conta e aceder à DEMO" })
    .click();
  await expect(page.getByRole("status")).toContainText("email de confirmação");
  expect(requests).toEqual([
    {
      display_name: "Visual QA",
      email: "visual@example.test",
      password: "synthetic-password",
      company_name: "Empresa QA",
      business_type: "Tecnologia",
      monthly_volume_band: "Até €5.000",
      whatsapp: "+351000000000",
      telegram: "",
      operating_countries: ["Portugal", "Brasil"],
    },
  ]);
  await page.screenshot({
    path: `${out}/register-confirmation.png`,
    fullPage: true,
  });
});
