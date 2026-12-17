"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { accountPresentation, useMerchant } from "@/components/merchant-context";
import { Badge, Card, EmptyState, ErrorState, Skeleton } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icon";
import { OperationChart } from "@/components/operation-chart";
import { CopilotOverview } from "@/components/copilot";

type PaymentRow = {
  id: string;
  merchant_reference?: string | null;
  amount: number | string;
  currency: string;
  status: string;
  created_at: string;
  metadata?: { settlement_mode?: string } | null;
};

const statusLabel: Record<string, { label: string; tone: "success" | "warning" | "danger" | "neutral" }> = {
  SUCCEEDED: { label: "Confirmado", tone: "success" },
  REQUIRES_ACTION: { label: "A aguardar pagamento", tone: "warning" },
  PENDING: { label: "Em verificação", tone: "warning" },
  PROCESSING: { label: "Em processamento", tone: "warning" },
  FAILED: { label: "Falhado", tone: "danger" },
  CANCELLED: { label: "Cancelado", tone: "neutral" },
};

export default function DashboardPage() {
  const { profile, licenses, loading, error, refresh } = useMerchant();
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [payLoading, setPayLoading] = useState(false);

  const merchant = profile?.merchant;
  const state = accountPresentation(merchant);
  const activeCount = state.demo ? 3 : licenses.filter((l) => l.status === "ACTIVE").length;

  useEffect(() => {
    if (!profile || state.demo) return;
    let active = true;
    setPayLoading(true);
    fetch("/api/payments", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (active && Array.isArray(d?.data)) setPayments(d.data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setPayLoading(false);
      });
    return () => {
      active = false;
    };
  }, [profile, state.demo]);

  if (loading) {
    return (
      <main className="premium-dashboard dashboard-loading" aria-busy="true">
        <p role="status">A carregar o teu espaço…</p>
        <div className="metric-grid">
          {[1, 2, 3, 4].map((v) => (
            <Skeleton key={v} className="metric-skeleton" />
          ))}
        </div>
        <Skeleton className="chart-skeleton" />
      </main>
    );
  }

  if (error || !profile) {
    return (
      <main className="premium-dashboard">
        <ErrorState retry={refresh}>{error || "Não foi possível obter o perfil da conta."}</ErrorState>
      </main>
    );
  }

  const totalSales = payments
    .filter((p) => p.status === "SUCCEEDED")
    .reduce((acc, p) => acc + Number(p.amount || 0), 0);
  const pendingVolume = payments
    .filter((p) => ["REQUIRES_ACTION", "PENDING", "PROCESSING"].includes(p.status))
    .reduce((acc, p) => acc + Number(p.amount || 0), 0);
  const succeededCount = payments.filter((p) => p.status === "SUCCEEDED").length;
  const successRate = payments.length > 0 ? ((succeededCount / payments.length) * 100).toFixed(1) + "%" : "—";

  return (
    <main className="premium-dashboard">
      {state.demo && (
        <div className="overview-demo-notice">
          <Badge tone="demo">DEMO</Badge>
          <div>
            <strong>Estás no modo DEMO.</strong> Os valores e operações apresentados são ilustrativos.{" "}
            <Link href="/dashboard/reservations" className="text-link">
              Ativar conta com licença
            </Link>
          </div>
        </div>
      )}

      <div className="metric-grid" role="group" aria-label="Indicadores de vendas e operação">
        <Card>
          <span className="metric-label">
            <Icon name="chart" />
            Vendas confirmadas
          </span>
          <strong className="metric-number">
            {state.demo ? "742 928,31 €" : `${totalSales.toFixed(2)} €`}
          </strong>
          <small>{state.demo ? "+18,4% · DEMO" : `${succeededCount} pagamento(s) liquidado(s)`}</small>
        </Card>

        <Card>
          <span className="metric-label">
            <Icon name="shield" />
            Transações
          </span>
          <strong className="metric-number">{state.demo ? "99,7%" : payments.length}</strong>
          <small>{state.demo ? "Taxa de sucesso · DEMO" : `Taxa de sucesso: ${successRate}`}</small>
        </Card>

        <Card>
          <span className="metric-label">
            <Icon name="clock" />
            Em curso / A aguardar
          </span>
          <strong className="metric-number">
            {state.demo ? "128 540,26 €" : `${pendingVolume.toFixed(2)} €`}
          </strong>
          <small>{state.demo ? "Liberações previstas · DEMO" : "Sessões ativas ou em verificação"}</small>
        </Card>

        <Card>
          <span className="metric-label">
            <Icon name="layers" />
            Licenças ativas
          </span>
          <strong className="metric-number">{activeCount}</strong>
          <small>
            <Link href="/dashboard/licenses" className="text-link">
              Gerir licenças →
            </Link>
          </small>
        </Card>
      </div>

      <div className="overview-layout">
        <div className="overview-main">
          <div className="dashboard-secondary-grid">
            <Card
              title="Últimas transações"
              action={
                <Link href="/dashboard/payments" className="text-link">
                  Ver todas <Icon name="chevron" size={14} />
                </Link>
              }
            >
              {state.demo ? (
                <ol className="activity-timeline">
                  {[
                    ["Venda · ORDER-DEMO-104", "€149,00 · D0 · Confirmado"],
                    ["Venda · ORDER-DEMO-103", "€59,90 · D0 · Confirmado"],
                    ["Venda · ORDER-DEMO-102", "€320,00 · D3 · Em liquidação"],
                  ].map(([title, detail], i) => (
                    <li key={title}>
                      <i className={i === 2 ? "blue" : ""} />
                      <div>
                        <strong>{title}</strong>
                        <p>{detail}</p>
                      </div>
                      <span>DEMO</span>
                    </li>
                  ))}
                </ol>
              ) : payLoading ? (
                <p className="muted">A carregar transações…</p>
              ) : payments.length > 0 ? (
                <ol className="activity-timeline">
                  {payments.slice(0, 5).map((p) => {
                    const st = statusLabel[p.status] ?? { label: p.status, tone: "neutral" as const };
                    const mode = p.metadata?.settlement_mode;
                    return (
                      <li key={p.id}>
                        <i className={p.status === "SUCCEEDED" ? "" : "blue"} />
                        <div>
                          <strong>{p.merchant_reference || p.id.slice(0, 12)}</strong>
                          <p>
                            {Number(p.amount).toFixed(2)} {p.currency}
                            {mode ? ` · ${mode}` : ""}
                          </p>
                        </div>
                        <Badge tone={st.tone}>{st.label}</Badge>
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <EmptyState title="Sem transações ainda." icon="chart">
                  Emite a tua chave API por licença e cria a primeira sessão de pagamento.
                </EmptyState>
              )}
            </Card>

            {state.demo ? (
              <OperationChart />
            ) : (
              <Card
                title="Operação comercial"
                action={
                  <Badge tone={state.active ? "success" : "warning"}>{state.label}</Badge>
                }
              >
                <p className="progress-caption">
                  {state.active
                    ? "Conta operacional. Utiliza as tuas chaves API por licença para processar vendas com liquidação D0 ou D3."
                    : "Adquire uma licença para ativar o processamento de vendas e receber chaves API dedicadas."}
                </p>
                <div style={{ display: "grid", gap: 10, marginTop: 14 }}>
                  <Link className="btn btn-primary" href="/dashboard/api-keys">
                    <Icon name="code" size={18} />
                    Chaves API por licença
                  </Link>
                  <Link className="btn btn-light" href="/dashboard/payments">
                    <Icon name="chart" size={18} />
                    Histórico de vendas
                  </Link>
                  <Link className="btn btn-light" href="/dashboard/developers">
                    <Icon name="layers" size={18} />
                    Documentação de integração
                  </Link>
                </div>
              </Card>
            )}
          </div>

          <section className="quick-actions">
            <h2>Ações rápidas</h2>
            <div>
              {[
                ["/dashboard/payments", "chart", "Vendas e transações"],
                ["/dashboard/api-keys", "code", "Chaves API"],
                ["/dashboard/reservations", "layers", "Comprar licença"],
                ["/dashboard/releases", "wallet", "Liberações D0 / D3"],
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
        </div>
        <CopilotOverview />
      </div>

      <footer className="dashboard-footer">
        <span>MBWAY.PRO · Operação comercial e liquidação.</span>
        <Link href="/dashboard/releases">
          Liberações previstas
          <Icon name="arrow" size={13} />
        </Link>
      </footer>
    </main>
  );
}
