"use client";
import Link from "next/link";
import { useState } from "react";
import {
  accountPresentation,
  useMerchant,
  type License,
} from "@/components/merchant-context";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Progress,
  Skeleton,
  Toast,
} from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icon";
import { OperationChart } from "@/components/operation-chart";
import { BrandMark } from "@/components/brand";
import { CopilotOverview } from "@/components/copilot";
const demoLicenses: License[] = [
  {
    id: "demo-1",
    public_code: "DEMO-LIC-001",
    tier_code: "D0 Limited",
    status: "ACTIVE",
    is_perpetual: true,
  },
  {
    id: "demo-2",
    public_code: "DEMO-LIC-002",
    tier_code: "D0 Unlimited",
    status: "ACTIVE",
    is_perpetual: true,
  },
  {
    id: "demo-3",
    public_code: "DEMO-LIC-003",
    tier_code: "D3 Unlimited",
    status: "PENDING",
    is_perpetual: true,
  },
];
export default function DashboardPage() {
  const { profile, licenses, loading, error, licenseError, refresh } =
    useMerchant();
  const [expanded, setExpanded] = useState(false),
    [copied, setCopied] = useState("");
  const merchant = profile?.merchant,
    state = accountPresentation(merchant),
    rows = state.demo ? demoLicenses : licenses;
  const activeCount = rows.filter((l) => l.status === "ACTIVE").length;
  const emailConfirmed = profile?.user?.email_confirmed === true;
  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied("Referência copiada.");
    } catch {
      setCopied("Não foi possível copiar. Seleciona a referência manualmente.");
    }
  }
  if (loading)
    return (
      <main className="premium-dashboard dashboard-loading" aria-busy="true">
        <BrandMark animated />
        <p role="status">A carregar o teu espaço…</p>
        <div className="metric-grid">
          {[1, 2, 3, 4].map((v) => (
            <Skeleton key={v} className="metric-skeleton" />
          ))}
        </div>
        <Skeleton className="chart-skeleton" />
      </main>
    );
  if (error || !profile)
    return (
      <main className="premium-dashboard">
        <ErrorState retry={refresh}>
          {error || "Não foi possível obter o perfil da conta."}
        </ErrorState>
      </main>
    );
  return (
    <main className="premium-dashboard">
      {state.demo && (
        <div className="overview-demo-notice">
          <Badge tone="demo">DEMO</Badge>
          <div>
            <strong>Estás no modo DEMO.</strong> Os valores e operações
            apresentados são ilustrativos.
          </div>
        </div>
      )}
      <div
        className="metric-grid"
        role="group"
        aria-label="Indicadores da operação"
      >
        <Card>
          <span className="metric-label">
            <Icon name="layers" />
            Licenças ativas
          </span>
          <strong className="metric-number">
            {licenseError && !state.demo ? "—" : activeCount}
          </strong>
          <small>
            {state.demo
              ? "Exemplos de licenças DEMO"
              : licenseError
                ? "Consulta indisponível"
                : "Confirmadas pela plataforma"}
          </small>
        </Card>
        {[
          ["chart", "Volume (30 dias)", "742 928,31 €", "+18,4% · DEMO"],
          ["shield", "Taxa de sucesso", "99,7%", "+0,2 p.p. · DEMO"],
          [
            "clock",
            "Liberações previstas",
            "128 540,26 €",
            "Próximos 7 dias · DEMO",
          ],
        ].map(([icon, label, example, detail]) => (
          <Card key={label}>
            <span className="metric-label">
              <Icon name={icon} />
              {label}
            </span>
            <strong className="metric-status">
              {state.demo ? example : "Indisponível"}
            </strong>
            <small className={state.demo ? "metric-example" : undefined}>
              {state.demo ? detail : "Dados operacionais indisponíveis"}
            </small>
          </Card>
        ))}
      </div>
      <div className="overview-layout">
        <div className="overview-main">
          <div className="dashboard-primary-grid">
            <Card
              className="next-steps-card"
              title="Onboarding da conta"
              action={
                <span className="muted">
                  {state.demo
                    ? "75% · DEMO"
                    : emailConfirmed
                      ? "Email confirmado"
                      : "Em acompanhamento"}
                </span>
              }
            >
              {state.demo ? (
                <Progress
                  value={75}
                  label="Progresso ilustrativo do onboarding"
                />
              ) : (
                <p className="progress-caption">
                  {state.active
                    ? "A tua conta foi validada."
                    : "Consulta as etapas e confirma os dados necessários à ativação."}
                </p>
              )}
              <ul className="next-step-list">
                <li>
                  <span className={emailConfirmed ? "step-done" : "step-open"}>
                    <Icon name={emailConfirmed ? "check" : "mail"} size={14} />
                  </span>
                  <span>
                    {emailConfirmed
                      ? "Email confirmado"
                      : "Confirma o teu email"}
                  </span>
                </li>
                <li>
                  <Link href="/dashboard/onboarding">
                    <span className="step-open">
                      <Icon name="shield" size={14} />
                    </span>
                    {state.restricted
                      ? "Consultar acompanhamento"
                      : "Completar o onboarding"}
                    <Icon name="chevron" size={14} />
                  </Link>
                </li>
                <li>
                  <Link href="/dashboard/licenses">
                    <span className="step-open">
                      <Icon name="layers" size={14} />
                    </span>
                    {state.active
                      ? "Gerir as tuas licenças"
                      : "Acompanhar as licenças"}
                    <Icon name="chevron" size={14} />
                  </Link>
                </li>
              </ul>
            </Card>
            <Card
              className={`account-notice overview-account ${state.restricted ? "notice-restricted" : ""}`}
              title="Estado da conta"
            >
              <Badge
                tone={
                  state.demo
                    ? "demo"
                    : state.restricted
                      ? "danger"
                      : state.active
                        ? "success"
                        : "warning"
                }
              >
                <Icon name={state.restricted ? "lock" : "check"} size={15} />
                {state.label}
              </Badge>
              <p>
                {state.demo
                  ? "Explora o dashboard com dados de exemplo antes de ativar a tua conta."
                  : state.restricted
                    ? "Consulta o suporte para conhecer os próximos passos."
                    : state.active
                      ? "Conta validada. O processamento de clientes está em preparação."
                      : "A ativação depende da confirmação financeira e das validações aplicáveis."}
              </p>
            </Card>
          </div>
          <section className="quick-actions">
            <h2>Ações rápidas</h2>
            <div>
              {[
                ["/dashboard/reservations", "layers", "Explorar licenças"],
                ["/dashboard/api-keys", "code", "Gerir chaves API"],
                ["/dashboard/destinations", "wallet", "Configurar destinos"],
                ["/dashboard/payments", "chart", "Consultar pagamentos"],
              ].map(([href, icon, label], i) => (
                <Link
                  key={href}
                  className={`btn ${i === 0 && !state.restricted ? "btn-primary" : "btn-light"}`}
                  href={href}
                >
                  <Icon name={icon} size={21} />
                  {label}
                </Link>
              ))}
            </div>
          </section>
          <div className="dashboard-secondary-grid">
            <Card
              title="Últimas atividades"
              action={
                <Badge tone={state.demo ? "demo" : "neutral"}>
                  {state.demo ? "DEMO" : "Licenças"}
                </Badge>
              }
            >
              {state.demo ? (
                <ol className="activity-timeline">
                  {[
                    [
                      "Licença de exemplo ativada",
                      "Referência DEMO-LIC-001 · Simulação",
                    ],
                    [
                      "Perfil de demonstração preparado",
                      "Um espaço seguro para conhecer a plataforma",
                    ],
                    [
                      "Jornada de onboarding",
                      "Explora cada etapa antes de começar",
                    ],
                  ].map(([title, detail], i) => (
                    <li key={title}>
                      <i className={i === 1 ? "blue" : ""} />
                      <div>
                        <strong>{title}</strong>
                        <p>{detail}</p>
                      </div>
                      <span>Exemplo</span>
                    </li>
                  ))}
                </ol>
              ) : licenseError ? (
                <ErrorState retry={refresh}>{licenseError}</ErrorState>
              ) : rows.some((l) => l.activated_at) ? (
                <ol className="activity-timeline">
                  {rows
                    .filter((l) => l.activated_at)
                    .slice(0, 3)
                    .map((l) => (
                      <li key={l.id}>
                        <i />
                        <div>
                          <strong>Licença ativada</strong>
                          <p>{l.public_code}</p>
                        </div>
                        <time>
                          {new Date(l.activated_at!).toLocaleDateString(
                            "pt-PT",
                          )}
                        </time>
                      </li>
                    ))}
                </ol>
              ) : (
                <EmptyState title="A tua atividade começa aqui." icon="clock">
                  Os eventos de ativação aparecerão quando forem confirmados
                  pela plataforma.
                </EmptyState>
              )}
            </Card>
            {state.demo ? (
              <OperationChart />
            ) : (
              <Card title="Operação (30 dias)" className="overview-operation">
                <EmptyState title="Indicadores indisponíveis." icon="chart">
                  {state.restricted
                    ? "Os indicadores operacionais estão indisponíveis para esta conta."
                    : "Os indicadores serão apresentados quando estiverem disponíveis na plataforma."}
                </EmptyState>
              </Card>
            )}
          </div>
        </div>
        <CopilotOverview />
      </div>
      <div className="overview-licenses">
        <Card
          title="As tuas licenças"
          action={
            <Link href="/dashboard/licenses" className="text-link">
              Ver todas
              <Icon name="chevron" size={14} />
            </Link>
          }
        >
          {licenseError && !state.demo ? (
            <ErrorState retry={refresh}>{licenseError}</ErrorState>
          ) : rows.length ? (
            <>
              <div
                className="license-table"
                role="table"
                aria-label={
                  state.demo
                    ? "Licenças de demonstração"
                    : "Licenças adquiridas"
                }
              >
                {rows.slice(0, expanded ? undefined : 3).map((l) => (
                  <div className="license-row" role="row" key={l.id}>
                    <span role="cell" className="surface-icon">
                      <Icon name="layers" />
                    </span>
                    <div role="cell">
                      <strong>{l.tier_code.replaceAll("_", " ")}</strong>
                      <button
                        className="reference-copy"
                        onClick={() => copy(l.public_code)}
                        title="Copiar referência"
                      >
                        {l.public_code}
                      </button>
                    </div>
                    <span role="cell">
                      <Badge
                        tone={l.status === "ACTIVE" ? "success" : "warning"}
                      >
                        {l.status === "ACTIVE"
                          ? "Ativa"
                          : l.status === "PENDING"
                            ? "Em preparação"
                            : l.status}
                      </Badge>
                    </span>
                  </div>
                ))}
              </div>
              {rows.length > 3 && (
                <Button variant="ghost" onClick={() => setExpanded(!expanded)}>
                  {expanded ? "Mostrar menos" : "Mostrar todas"}
                </Button>
              )}
              <p className="license-note">
                {state.demo
                  ? "Referências fictícias, exclusivas da demonstração."
                  : "Referências de licenciamento. Não são contas bancárias."}
              </p>
            </>
          ) : (
            <EmptyState title="Ainda não tens licenças." icon="layers">
              Explora o catálogo e consulta as condições de cada licença.
            </EmptyState>
          )}
        </Card>
      </div>
      <footer className="dashboard-footer">
        <span>MBWAY.PRO · Clareza em cada etapa.</span>
        <Link href="/dashboard/releases">
          Liberações previstas
          <Icon name="arrow" size={13} />
        </Link>
      </footer>
      {copied && (
        <Toast>
          {copied}
          <button onClick={() => setCopied("")} aria-label="Fechar aviso">
            <Icon name="close" size={14} />
          </button>
        </Toast>
      )}
    </main>
  );
}
