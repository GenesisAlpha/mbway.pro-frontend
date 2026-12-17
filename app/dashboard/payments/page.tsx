"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

type Payment = {
  id: string;
  merchant_reference?: string;
  amount: number | string;
  currency: string;
  status: string;
  created_at: string;
  succeeded_at?: string | null;
  metadata?: { settlement_mode?: string } | null;
};

export default function PaymentsPage() {
  const [rows, setRows] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const r = await fetch("/api/payments", { cache: "no-store" });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error?.message || "Não foi possível carregar as transações.");
      setRows(d.data || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro inesperado.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  return (
    <main className="shell" style={{ padding: "34px 0 80px" }}>
      <Link href="/dashboard" className="muted">
        ← Painel
      </Link>
      <div style={{ maxWidth: 1000, margin: "28px auto" }}>
        <span className="eyebrow">Vendas & Operação</span>
        <h1 style={{ fontSize: 32, margin: "8px 0" }}>Transações</h1>
        <p className="muted">Pagamentos processados através das tuas licenças MBWAY.PRO.</p>
        <div className="dash-panel" style={{ marginTop: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <strong>Histórico ({rows.length})</strong>
            <button className="btn btn-light" onClick={() => void load()}>
              Atualizar
            </button>
          </div>
          {error && (
            <div className="form-error" style={{ marginTop: 12 }}>
              {error}
            </div>
          )}
          {loading ? (
            <p className="muted">A carregar…</p>
          ) : rows.length === 0 ? (
            <p className="muted" style={{ marginTop: 16 }}>
              Ainda não existem transações registadas. Cria uma sessão de pagamento via `POST /api/payments` com a tua chave API.
            </p>
          ) : (
            rows.map((p) => (
              <div
                key={p.id}
                style={{ display: "flex", justifyContent: "space-between", gap: 16, padding: "14px 0", borderBottom: "1px solid var(--line)", flexWrap: "wrap" }}
              >
                <div>
                  <strong>{p.merchant_reference || p.id}</strong>
                  <div className="muted" style={{ fontSize: 12 }}>
                    {new Date(p.created_at).toLocaleString("pt-PT")}
                    {p.metadata?.settlement_mode ? ` · Liquidação ${p.metadata.settlement_mode}` : ""}
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <strong>
                    {p.currency} {Number(p.amount).toFixed(2)}
                  </strong>
                  <div className="muted" style={{ fontSize: 12 }}>
                    {p.status}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </main>
  );
}
