import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
try {
  const { chromium } = require("playwright");
  const output = "public-landing-evidence";
  const url = process.env.MBPRO_VISUAL_BASE_URL ?? "https://app.mbway.pro/";
  const executablePath = process.env.MBPRO_CHROME_EXECUTABLE;
  await mkdir(output, { recursive: true });
  const browser = await chromium.launch(
    executablePath ? { executablePath } : { channel: "chrome" },
  );
  try {
    for (const [name, viewport] of Object.entries({
      maquete: { width: 1672, height: 941 },
      mobile: { width: 390, height: 844 },
    })) {
      const page = await browser.newPage({ viewport, reducedMotion: "reduce" });
      const response = await page.goto(url, { waitUntil: "domcontentloaded" });
      assert.ok(response?.ok(), `Homepage: HTTP ${response?.status()}`);
      const hero = page.locator('[data-landing="maquete-clara"]');
      await hero
        .getByRole("heading", { name: /Rotas de pagamento, licenças/ })
        .waitFor();
      await hero.locator(".preview-dashboard").waitFor();
      await page.evaluate(() => document.fonts.ready);
      const { background, chartHeight, width } = await page.evaluate(() => ({
        background: getComputedStyle(document.querySelector(".landing-hero"))
          .backgroundImage,
        chartHeight: document
          .querySelector(".preview-chart .chart-bars")
          .getBoundingClientRect().height,
        width: document.documentElement.scrollWidth,
      }));
      assert.match(background, /rgb\(244, 251, 249\)/, "Fundo claro ausente");
      assert.ok(chartHeight >= 20, "Gráfico DEMO sem altura");
      assert.ok(width <= viewport.width, `Overflow em ${name}`);
      const christmas = page.locator('.public-landing[data-season="christmas"]');
      if (name === "mobile" && (await christmas.count())) {
        const backgroundPosition = await hero.evaluate(
          element => getComputedStyle(element, "::before").backgroundPosition,
        );
        assert.equal(backgroundPosition, "50% 50%, 50% 50%");
      }
      await page.screenshot({ path: `${output}/${name}.png` });
      console.log(
        `::notice::Maquete clara renderizada em ${name} em ${new URL(page.url()).hostname}`,
      );
      await page.close();
    }
  } finally {
    await browser.close();
  }
} catch (error) {
  console.error(
    `::error::${error.message.replaceAll("%", "%25").replaceAll("\n", "%0A").replaceAll("\r", "%0D")}`,
  );
  process.exitCode = 1;
}
