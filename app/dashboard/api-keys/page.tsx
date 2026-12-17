"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

type KeyRow = { id: string; license_id?: string | null; label: string; key_prefix: string; status: string; last_used_at?: string | null; created_at: string };
type LicenseRow = { id: string; public_code: string; tier_code: string; status: string; account_reference?: string | null };

export default function ApiKeysPage() {
  const [rows, setRows] = useState<KeyRow[]>([]);
  const [licenses, setLicenses] = useState<LicenseRow[]>([]);
  const [selectedLicense, setSelectedLicense] = useState("");
  const [label, setLabel] = useState("Chave Produção");
  const [newKey, setNewKey] = useState("");
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setError("");
    setLoading(true);
    try {
      const [kr, lr] = await Promise.all([
        fetch("/api/merchant/api-keys", { cache: "no-store" }),
        fetch("/api/licenses/me", { cache: "no-store" }),
      ]);
      const kd = await kr.json();
      const ld = await lr.json();
      if (!kr.ok) throw new Error(kd.error?.message || "Não foi possível carregar as chaves.");
      const keyList = Array.isArray(kd.data) ? kd.data : [];
      const licList = Array.isArray(ld?.data) ? ld.data.filter((l: LicenseRow) => l.status === "ACTIVE") : [];
      setRows(keyList);
      setLicenses(licList);
      setSelectedLicense((prev) => prev || licList[0]?.id || "");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro inesperado.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function issueKey() {
    if (!selectedLicense || busy) return;
    setBusy(true);
    setError("");
    setNewKey("");
    try {
      const r = await fetch("/api/merchant/api-keys", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ license_id: selectedLicense, label: label.trim() || "Chave API" }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error?.message || "Não foi possível emitir a chave.");
      setNewKey(d.data?.key || "");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro ao emitir chave.");
    } finally {
      setBusy(false);
    }
  }

  async function revoke(id: string) {
    if (!window.confirm("Revogar esta chave? As integrações que a usam deixarão de funcionar.")) return;
    try {
      const r = await fetch(`/api/merchant/api-keys/${encodeURIComponent(id)}`, { method: "DELETE" });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error?.message || "Não foi possível revogar.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro inesperado.");
    }
  }

  return (
    <main className="shell" style={{ padding: "34px 0 80px" }}>
      <Link href="/dashboard" className="muted">
        ← Painel
      </Link>
      <div style={{ maxWidth: 900, margin: "28px auto" }}>
        <span className="eyebrow">Integração API</span>
        <h1 style={{ fontSize: 32, margin: "8px 0" }}>Chaves API por Licença</h1>
        <p className="muted">Emite ou roda uma chave `mbp_live_*` associada diretamente a cada licença ativa.</p>

        {licenses.length > 0 && (
          <div className="dash-panel" style={{ marginTop: 18, padding: 18 }}>
            <strong>Emitir / Rodar Chave</strong>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12, marginTop: 12 }}>
              <select value={selectedLicense} onChange={(e) => setSelectedLicense(e.target.value)} style={{ padding: "10px 12px", borderRadius: 8 }}>
                {licenses.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.tier_code} · {l.public_code}
                  </option>
                ))}
              </select>
              <input value={label} maxLength={80} onChange={(e) => setLabel(e.target.value)} placeholder="Nome da chave" />
              <button className="btn btn-primary" disabled={busy || !selectedLicense} onClick={() => void issueKey()}>
                {busy ? "A gerar…" : "Gerar nova chave"}
              </button>
            </div>
            {newKey && (
              <div className="dash-panel" style={{ marginTop: 14, padding: 12, background: "rgba(16,185,129,0.08)" }}>
                <strong>Guarda esta chave agora (não voltará a ser mostrada):</strong>
                <div style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 8, flexWrap: "wrap" }}>
                  <code style={{ wordBreak: "break-all" }}>{newKey}</code>
                  <button
                    className="btn btn-light"
                    onClick={() => {
                      void navigator.clipboard.writeText(newKey);
                      setCopied(true);
                    }}
                  >
                    {copied ? "Copiada ✓" : "Copiar"}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="dash-panel" style={{ marginTop: 18 }}>
          <strong>Chaves registadas</strong>
          {error && (
            <div className="form-error" style={{ marginTop: 12 }}>
              {error}
            </div>
          )}
          {loading ? (
            <p>A carregar…</p>
          ) : !error && rows.length === 0 ? (
            <p className="muted">Ainda não existem chaves emitidas.</p>
          ) : (
            rows.map((k) => (
              <div key={k.id} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "14px 0", borderBottom: "1px solid var(--line)", flexWrap: "wrap" }}>
                <div>
                  <strong>{k.label}</strong>
                  <div className="muted" style={{ fontSize: 12 }}>
                    {k.key_prefix}… · {k.status}
                  </div>
                </div>
                {k.status === "ACTIVE" && (
                  <button className="btn btn-light" onClick={() => void revoke(k.id)}>
                    Revogar
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </main>
  );
}
