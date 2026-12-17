"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";

type Plan = { code: string; name: string; current_price_eur: string | number; description?: string };
type Rail = { id: string; currency: string; network: string | null };
type Checkout = {
  order_id: string;
  payment_id: string;
  status: string;
  amount_eur: string | number;
  amount: string;
  currency: string;
  rail: string;
  instructions: Record<string, unknown>;
  declared_at?: string | null;
};
type Detail = { status: string; payment?: { status: string; declared_at?: string | null } | null };

const railMeta: Record<string, { label: string; group: string; badge: string }> = {
  IBAN_EUR: { label: "Transferência IBAN · EUR", group: "Bancário", badge: "SEPA EUR" },
  IBAN_GBP: { label: "Transferência IBAN · GBP", group: "Bancário", badge: "GBP" },
  PIX_BRL: { label: "PIX · Brasil", group: "Instantâneo", badge: "BRL" },
  USDT_TRC20: { label: "USDT · TRON", group: "Crypto", badge: "TRC20" },
  USDT_ERC20: { label: "USDT · Ethereum", group: "Crypto", badge: "ERC20" },
  USDT_SOLANA: { label: "USDT · Solana", group: "Crypto", badge: "Solana" },
  BTC_BITCOIN: { label: "Bitcoin · BTC", group: "Crypto", badge: "Bitcoin" },
};

const fieldLabels: Record<string, string> = {
  beneficiary: "Beneficiário",
  beneficiary_name: "Beneficiário",
  account_holder: "Titular",
  name: "Beneficiário",
  bank: "Banco",
  bank_name: "Banco",
  iban: "IBAN",
  bic: "BIC / SWIFT",
  bic_swift: "BIC / SWIFT",
  swift: "SWIFT",
  country_code: "País",
  sort_code: "Sort Code",
  account_number: "Conta",
  pix_key: "Chave PIX",
  pix_key_type: "Tipo de chave",
  key: "Chave PIX",
  address: "Endereço",
  wallet_address: "Endereço",
  network: "Rede",
  reference: "Referência",
  memo: "Memo",
  copy_paste: "Código PIX",
};

function buildQrPayload(railId: string, inst: Record<string, unknown>, amount: string): string {
  const str = (k: string) => (typeof inst[k] === "string" ? String(inst[k]) : "");
  if (railId === "IBAN_EUR") {
    const iban = str("iban").replace(/\s/g, "");
    const bic = str("bic") || str("bic_swift");
    const name = str("beneficiary_name") || str("beneficiary");
    return iban ? `BCD\n002\n1\nSCT\n${bic}\n${name}\n${iban}\nEUR${Number(amount).toFixed(2)}\n\n${str("reference")}` : "";
  }
  if (railId === "PIX_BRL") return str("copy_paste") || str("pix_key") || str("key");
  if (railId === "USDT_ERC20") return str("address") ? `ethereum:${str("address")}` : "";
  if (railId === "USDT_SOLANA") return str("address") ? `solana:${str("address")}` : "";
  if (railId === "USDT_TRC20") return str("address");
  if (railId === "BTC_BITCOIN") return str("address") ? `bitcoin:${str("address")}?amount=${amount}` : "";
  return "";
}

async function apiJson(url: string, init?: RequestInit) {
  const r = await fetch(url, { ...init, cache: "no-store" });
  const d = await r.json();
  if (!r.ok) throw new Error(d.error?.message || "Operação indisponível.");
  return d.data;
}

export default function ReservationPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [rails, setRails] = useState<Rail[]>([]);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [rail, setRail] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copiedKey, setCopiedKey] = useState("");
  const [checkout, setCheckout] = useState<Checkout | null>(null);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [reference, setReference] = useState("");
  const [declared, setDeclared] = useState(false);
  const [locked, setLocked] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState("");

  const attempt = useRef<{ request_id: string; rail: string; items: { tier_code: string; quantity: number }[] } | null>(null);
  const working = useRef(false);

  useEffect(() => {
    Promise.all([apiJson("/api/plans"), apiJson("/api/billing/rails")])
      .then(([p, r]) => {
        setPlans(Array.isArray(p?.plans) ? p.plans : []);
        const list = Array.isArray(r) ? r : [];
        setRails(list);
        setRail(list[0]?.id || "");
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Não foi possível carregar."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!checkout) return;
    const id = checkout.order_id;
    let active = true;
    const refresh = () =>
      apiJson("/api/billing/orders/" + encodeURIComponent(id))
        .then((d) => {
          if (active) setDetail(d);
        })
        .catch(() => {});
    void refresh();
    const timer = setInterval(refresh, 10000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [checkout]);

  useEffect(() => {
    if (!checkout) {
      setQrDataUrl("");
      return;
    }
    const payload = buildQrPayload(checkout.rail, checkout.instructions || {}, checkout.amount);
    if (!payload) {
      setQrDataUrl("");
      return;
    }
    QRCode.toDataURL(payload, { width: 172, margin: 1 })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(""));
  }, [checkout]);

  const items = plans.filter((p) => (cart[p.code] || 0) > 0).map((p) => ({ tier_code: p.code, quantity: cart[p.code] }));
  const quantity = items.reduce((n, i) => n + i.quantity, 0);
  const totalEur = plans.reduce((acc, p) => acc + Number(p.current_price_eur) * (cart[p.code] || 0), 0);
  const paid = detail?.status === "PAID" || checkout?.status === "PAID";
  const isFinal = paid || ["CANCELLED", "EXPIRED", "REFUNDED"].includes(detail?.status || checkout?.status || "");

  function stepQty(code: string, delta: number) {
    if (locked) return;
    setCart((c) => ({ ...c, [code]: Math.min(20, Math.max(0, (c[code] || 0) + delta)) }));
  }

  async function copyVal(k: string, val: string) {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedKey(k);
      setTimeout(() => setCopiedKey(""), 1800);
    } catch {
      setError("Seleciona o valor para copiar.");
    }
  }

  async function start() {
    if (working.current || !rail || quantity < 1 || quantity > 20) return;
    working.current = true;
    setBusy(true);
    setError("");
    if (!attempt.current) {
      attempt.current = { request_id: crypto.randomUUID(), rail, items };
      setLocked(true);
    }
    try {
      const d = await apiJson("/api/billing/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(attempt.current),
      });
      setCheckout(d);
      setDeclared(Boolean(d.declared_at));
    } catch (e) {
      setError((e instanceof Error ? e.message : "Checkout indisponível.") + " Repetir mantém a mesma referência.");
    } finally {
      working.current = false;
      setBusy(false);
    }
  }

  async function declare() {
    if (!checkout || working.current || reference.trim().length < 4) return;
    working.current = true;
    setBusy(true);
    setError("");
    try {
      await apiJson("/api/billing/orders/" + encodeURIComponent(checkout.order_id) + "/declare", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ reference }),
      });
      setDeclared(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível enviar.");
    } finally {
      working.current = false;
      setBusy(false);
    }
  }

  const infoNote =
    checkout?.instructions && typeof checkout.instructions.company_info === "string"
      ? checkout.instructions.company_info
      : "";

  return (
    <main className="shell" style={{ padding: "28px 0 72px" }}>
      <Link href="/dashboard" className="muted">
        ← Voltar ao painel
      </Link>
      <div className="dash-panel" style={{ maxWidth: 860, margin: "24px auto", padding: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, flexWrap: "wrap" }}>
          <div>
            <span className="eyebrow">Aquisição de Licenças</span>
            <h1 style={{ fontSize: 28, margin: "6px 0 4px" }}>Compra única · Acesso permanente</h1>
            <p className="muted" style={{ margin: 0 }}>
              Escolhe os planos, seleciona o meio de pagamento e confirma a transferência.
            </p>
          </div>
          {!checkout && quantity > 0 && (
            <div style={{ textAlign: "right" }}>
              <span className="muted" style={{ fontSize: 12 }}>Total ({quantity} lic.)</span>
              <div style={{ fontSize: 24, fontWeight: 700 }}>€{totalEur.toFixed(2)}</div>
            </div>
          )}
        </div>

        {loading ? (
          <p style={{ marginTop: 20 }}>A carregar catálogo…</p>
        ) : !checkout ? (
          <>
            <h2 style={{ fontSize: 16, marginTop: 22, marginBottom: 10 }}>1. Selecionar licenças</h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
              {plans.map((p) => {
                const qty = cart[p.code] || 0;
                return (
                  <div
                    key={p.code}
                    className="dash-panel"
                    style={{
                      padding: 14,
                      borderColor: qty > 0 ? "var(--accent, #2563eb)" : undefined,
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      gap: 10,
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                        <strong>{p.name}</strong>
                        <span>€{Number(p.current_price_eur).toFixed(0)}</span>
                      </div>
                      {p.description && (
                        <p className="muted" style={{ fontSize: 12, margin: "6px 0 0" }}>
                          {p.description}
                        </p>
                      )}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                      <button type="button" className="btn btn-light" disabled={locked || qty <= 0} onClick={() => stepQty(p.code, -1)}>
                        −
                      </button>
                      <strong>{qty}</strong>
                      <button type="button" className="btn btn-light" disabled={locked || quantity >= 20} onClick={() => stepQty(p.code, 1)}>
                        +
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <h2 style={{ fontSize: 16, marginTop: 22, marginBottom: 10 }}>2. Meio de pagamento</h2>
            {rails.length === 0 ? (
              <div className="dash-panel">Sem meios de pagamento disponíveis neste momento.</div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: 10, marginBottom: 18 }}>
                {rails.map((r) => {
                  const meta = railMeta[r.id] || { label: r.id, group: r.currency, badge: r.currency };
                  const selected = rail === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      aria-pressed={selected}
                      disabled={locked}
                      onClick={() => setRail(r.id)}
                      className={"btn " + (selected ? "btn-primary" : "btn-light")}
                      style={{
                        minHeight: 54,
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "flex-start",
                        justifyContent: "center",
                        padding: "8px 12px",
                        textAlign: "left",
                        whiteSpace: "normal",
                      }}
                    >
                      <span style={{ fontSize: 11, opacity: 0.78 }}>{meta.badge}</span>
                      <span style={{ fontSize: 13, fontWeight: 600 }}>{meta.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <button className="btn btn-primary full" disabled={busy || !rail || quantity < 1 || quantity > 20} onClick={() => void start()}>
              {busy ? "A gerar instruções…" : locked ? "Repetir pedido" : `Gerar pagamento (${quantity} licença${quantity === 1 ? "" : "s"} · €${totalEur.toFixed(2)})`}
            </button>
          </>
        ) : (
          <div style={{ marginTop: 18 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", paddingBottom: 14, borderBottom: "1px solid var(--line)" }}>
              <div>
                <span className="muted" style={{ fontSize: 12 }}>Pedido {checkout.order_id}</span>
                <h2 style={{ margin: "2px 0", fontSize: 20 }}>{railMeta[checkout.rail]?.label || checkout.rail}</h2>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: 24, fontWeight: 700 }}>
                  {checkout.amount} {checkout.currency}
                </div>
                <span className="demo-pill">
                  {paid ? "Pagamento confirmado" : isFinal ? detail?.status || checkout.status : declared || detail?.payment?.declared_at ? "Em revisão" : "A aguardar pagamento"}
                </span>
              </div>
            </div>

            {!isFinal && (
              <>
                <div style={{ display: "grid", gridTemplateColumns: qrDataUrl ? "1fr auto" : "1fr", gap: 16, alignItems: "start", marginTop: 16 }}>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 10 }}>
                    {Object.entries(checkout.instructions || {})
                      .filter(([k, v]) => fieldLabels[k] && typeof v === "string" && v)
                      .map(([k, v]) => (
                        <div
                          key={k}
                          className="dash-panel"
                          style={{ padding: "10px 12px", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 6, overflowWrap: "anywhere" }}
                        >
                          <span className="muted" style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.04em" }}>
                            {fieldLabels[k]}
                          </span>
                          <strong style={{ fontSize: 13, lineHeight: 1.35 }}>{String(v)}</strong>
                          <button
                            type="button"
                            className="btn btn-light"
                            style={{ alignSelf: "flex-start", padding: "4px 10px", fontSize: 12, minHeight: 28 }}
                            onClick={() => void copyVal(k, String(v))}
                          >
                            {copiedKey === k ? "Copiado ✓" : "Copiar"}
                          </button>
                        </div>
                      ))}
                  </div>

                  {qrDataUrl && (
                    <div className="dash-panel" style={{ padding: 12, textAlign: "center", minWidth: 196 }}>
                      <img src={qrDataUrl} alt="QR Code de pagamento" width={172} height={172} style={{ borderRadius: 6 }} />
                      <div className="muted" style={{ fontSize: 11, marginTop: 6 }}>
                        Ler com a app bancária / carteira
                      </div>
                    </div>
                  )}
                </div>

                {infoNote && (
                  <p className="muted" style={{ fontSize: 12, marginTop: 10, padding: "8px 12px", borderRadius: 8, background: "rgba(15,23,42,0.04)" }}>
                    Informação: {infoNote}
                  </p>
                )}

                <p className="muted" style={{ fontSize: 12, marginTop: 8 }}>
                  Confirma o titular/beneficiário, a moeda e a rede antes de transferir. Não repitas um pagamento já enviado.
                </p>

                {!declared && !detail?.payment?.declared_at && (
                  <div className="field" style={{ marginTop: 14 }}>
                    <label htmlFor="reference">Referência da transferência / hash da transação</label>
                    <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                      <input id="reference" style={{ flex: "1 1 260px" }} value={reference} maxLength={180} onChange={(e) => setReference(e.target.value)} placeholder="Ex.: ID da transferência ou txid" />
                      <button className="btn btn-primary" disabled={busy || reference.trim().length < 4} onClick={() => void declare()}>
                        Já efetuei o pagamento
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}

            {paid && (
              <div style={{ marginTop: 18 }}>
                <Link href="/dashboard/licenses" className="btn btn-primary">
                  Ver licenças ativas
                </Link>
              </div>
            )}
          </div>
        )}
        {error && (
          <div role="alert" className="form-error" style={{ marginTop: 14 }}>
            {error}
          </div>
        )}
      </div>
    </main>
  );
}
