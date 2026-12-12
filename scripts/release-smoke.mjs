import assert from "node:assert/strict";

const site = "https://mbway.pro";
const api = "https://api.mbway.pro";
const isProductionRelease = process.env.GITHUB_EVENT_NAME === "push";
const verifyPublishedDesign = isProductionRelease || process.env.GITHUB_EVENT_NAME === "workflow_dispatch";
const allChecks = [
  ["Landing", site, "/", 200, async r => {
    const html = await r.text();
    assert.ok(/MBWAY\.PRO/i.test(html), "Marca ausente.");
    const hasNewHero = html.includes('data-landing="maquete-clara"') && html.includes("Rotas de pagamento, licenças");
    report(`Homepage publicada: ${hasNewHero ? "abertura da maquete clara" : "abertura anterior"}`);
    if (verifyPublishedDesign) assert.ok(hasNewHero, "A homepage ainda serve a abertura anterior.");
  }],
  ["Login", site, "/login", 200, async r => {
    const html = await r.text();
    assert.ok(html.includes("<form"), "Formulário ausente.");
    if (verifyPublishedDesign) {
      assert.ok(html.includes("auth-composition") && html.includes("Bem-vindo de volta"), "O login ainda serve a composição anterior.");
    }
  }],
  ["Registo", site, "/register", 200, async r => {
    const html = await r.text();
    assert.ok(html.includes("<form"), "Formulário ausente.");
    if (verifyPublishedDesign) {
      assert.ok(html.includes("auth-composition") && html.includes("Etapas do registo"), "O registo ainda serve a composição anterior.");
    }
  }],
  ["Catálogo no site", site, "/api/plans", 200, async r => {
    assert.ok((await r.json()).data.plans.length > 0, "O site não recebeu planos.");
  }],
  ["Sessão anónima", site, "/api/me", 401],
  ["Admin anónimo", site, "/api/admin/billing", 401],
  ["API live", api, "/health/live", 200, async r => assert.equal((await r.json()).service, "mbway-pro-api")],
  ["API ready", api, "/health/ready", 200, async r => {
    const data = await r.json();
    assert.equal(data.status, "ready");
    assert.equal(data.dependencies.supabase, "connected");
  }],
  ["Catálogo API", api, "/api/plans", 200, async r => {
    assert.ok((await r.json()).data.plans.length > 0, "O catálogo não tem planos.");
  }],
];
const target = process.argv[2] ?? "all";
assert.ok(["all", "frontend", "api"].includes(target), "Unknown smoke target");
const checks = allChecks.filter(([, origin]) => target === "all" || (target === "frontend" ? origin === site : origin === api));
const report = message => console.log(process.env.GITHUB_ACTIONS ? "::notice::" + message : message);

async function verify([label, origin, path, status, inspect]) {
  const options = {
    redirect: "manual",
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
    headers: { accept: path.startsWith("/api/") || path.startsWith("/health/") ? "application/json" : "text/html" },
  };
  let response = await fetch(new URL(path, origin), options);
  const location = response.headers.get("location");
  if (origin === site && [301, 302, 307, 308].includes(response.status) && location) {
    const target = new URL(location, origin);
    if (target.origin === "https://app.mbway.pro" && target.pathname === path && !target.search) {
      await response.body?.cancel();
      try {
        response = await fetch(target, options);
      } catch (error) {
        throw new Error(`app.mbway.pro: ${error.cause?.code ?? error.message}`, { cause: error });
      }
      console.log(`${label}: redirecionamento confirmado para app.mbway.pro`);
    }
  }
  const deploymentError = response.headers.get("x-vercel-error");
  const redirect = response.headers.get("location");
  const destination = redirect ? new URL(redirect, origin).hostname : null;
  const metadata = [deploymentError, destination && `redireciona para ${destination}`]
    .filter(Boolean).join(", ");
  if (response.status !== status) {
    await response.body?.cancel();
    throw new Error(`HTTP ${response.status}, esperado ${status}${metadata ? ` (${metadata})` : ""}.`);
  }
  if (inspect) await inspect(response);
  else await response.body?.cancel();
  return `${label}: HTTP ${status}`;
}

// Vercel and GitHub receive the push independently. Retry while production is updating.
const maxAttempts = isProductionRelease ? 10 : 1;
for (let attempt = 1; attempt <= maxAttempts; attempt++) {
  const results = await Promise.allSettled(checks.map(verify));
  if (results.every(result => result.status === "fulfilled")) {
    for (const result of results) report(result.value);
    break;
  }
  for (const [index, result] of results.entries()) {
    if (result.status === "fulfilled") {
      if (attempt === maxAttempts) report(result.value);
    }
    else {
      const message = `${checks[index][0]}: ${result.reason.message}`;
      const upstreamCause = result.reason.cause?.code ?? result.reason.cause?.message;
      const detail = upstreamCause ? `${message} (${upstreamCause})` : message;
      const prefix = process.env.GITHUB_ACTIONS && attempt === maxAttempts ? "::error::" : "";
      console.error(prefix + detail.replaceAll("%", "%25").replaceAll("\n", "%0A").replaceAll("\r", "%0D"));
    }
  }
  if (attempt === maxAttempts) {
    if (!isProductionRelease && target !== "frontend") {
      for (const [origin, paths] of [
        ["https://mbway-pro-git-feat-final-release-001-mgj-expert.vercel.app", ["/login"]],
        ["https://mbway-pro-api-git-feat-phase1-license-engine-mgj-expert.vercel.app", ["/api/health/live", "/health/live"]],
        [api, ["/api/health/live"]],
      ]) {
        for (const path of paths) {
          try {
            const response = await fetch(new URL(path, origin), {
              redirect: "manual", signal: AbortSignal.timeout(5000),
            });
            const error = response.headers.get("x-vercel-error");
            console.log(`::notice::${new URL(origin).hostname}${path} HTTP ${response.status}${error ? ` (${error})` : ""}`);
            await response.body?.cancel();
          } catch (error) {
            console.log(`::notice::${new URL(origin).hostname}${path}: ${error.cause?.code ?? error.message}`);
          }
        }
      }
    }
    process.exitCode = 1;
  }
  else await new Promise(resolve => setTimeout(resolve, 15000));
}
