"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Brand } from "./brand";
import { Icon } from "./ui/icon";
import { OpenCopilot } from "./copilot";
import { Badge, Button, Dialog, Field, Tooltip } from "./ui/primitives";
import { accountPresentation, useMerchant } from "./merchant-context";
export const merchantLinks = [
  ["/dashboard", "grid", "Visão geral"],
  ["/dashboard/licenses", "layers", "Licenças"],
  ["/dashboard/reservations", "wallet", "Catálogo e checkout"],
  ["/dashboard/orders", "document", "Encomendas"],
  ["/dashboard/onboarding", "shield", "Onboarding"],
  ["/dashboard/payments", "chart", "Pagamentos"],
  ["/dashboard/releases", "clock", "Liberações previstas"],
  ["/dashboard/destinations", "wallet", "Destinos financeiros"],
  ["/dashboard/api-keys", "code", "Chaves API"],
  ["/dashboard/developers", "book", "Developers"],
  ["/dashboard/support", "support", "Suporte"],
];
const adminLinks = [
  ["/admin", "grid", "Visão geral"],
  ["/admin/billing", "layers", "Billing e licenças"],
  ["/dashboard", "arrow", "Área merchant"],
];
export function WorkspaceShell({
  children,
  admin = false,
}: {
  children: React.ReactNode;
  admin?: boolean;
}) {
  const path = usePathname(),
    router = useRouter();
  const { profile, refresh, loading } = useMerchant(),
    state = accountPresentation(profile?.merchant);
  const overview = !admin && path === "/dashboard";
  const [collapsed, setCollapsed] = useState(false),
    [search, setSearch] = useState(false),
    [query, setQuery] = useState(""),
    [account, setAccount] = useState(false),
    [busy, setBusy] = useState(false),
    [logoutError, setLogoutError] = useState("");
  const links = admin ? adminLinks : merchantLinks;
  async function logout() {
    setBusy(true);
    setLogoutError("");
    try {
      const r = await fetch("/api/auth/logout", { method: "POST" });
      if (!r.ok) throw new Error();
      router.replace("/login");
    } catch {
      setLogoutError("Não foi possível terminar a sessão. Tenta novamente.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div
      className={`workspace premium-workspace ${admin ? "admin-workspace" : ""} ${overview ? "workspace-overview" : ""} ${collapsed ? "sidebar-collapsed" : ""}`}
    >
      <a className="skip-link" href="#workspace-content">
        Saltar para o conteúdo
      </a>
      <aside className="workspace-sidebar">
        <div className="sidebar-brand">
          <Brand compact={collapsed} />
        </div>
        <button
          className="sidebar-toggle"
          onClick={() => setCollapsed(!collapsed)}
          aria-label={collapsed ? "Expandir navegação" : "Recolher navegação"}
          aria-expanded={!collapsed}
        >
          <Icon name="collapse" size={18} />
        </button>
        <span className="nav-caption">
          {admin ? "ADMINISTRAÇÃO" : "ESPAÇO DE TRABALHO"}
        </span>
        <nav
          aria-label={
            admin ? "Navegação administrativa" : "Navegação da área merchant"
          }
        >
          {links.map(([href, icon, label]) => (
            <Link
              key={href}
              href={href}
              aria-label={label}
              title={collapsed ? label : undefined}
              aria-current={path === href ? "page" : undefined}
            >
              <Icon name={icon} size={19} />
              <span>
                {overview && href === "/dashboard" ? "Dashboard" : label}
              </span>
              {path === href && <i />}
            </Link>
          ))}
        </nav>
        <OpenCopilot
          className="sidebar-copilot"
          label="Abrir guia da plataforma"
        >
          <span className="copilot-emblem">
            <Icon name="sparkle" />
          </span>
          <strong>MB-Pro Copilot</strong>
          <span>Clareza em cada etapa.</span>
          <small>
            Guia informativo
            <Icon name="chevron" size={14} />
          </small>
        </OpenCopilot>
        <small className="sidebar-disclaimer">
          MBWAY.PRO
          <br />
          {admin
            ? "Operações sujeitas às permissões do backend."
            : "Licenciamento e acompanhamento. As contas virtuais não são contas bancárias."}
        </small>
      </aside>
      <div className="workspace-area">
        <header className="workspace-topbar">
          {overview ? (
            <div className="overview-greeting">
              <h1>
                {profile?.merchant
                  ? `Bom dia, ${profile.merchant.company_name || profile.merchant.display_name || "bem-vindo"}`
                  : "Dashboard"}
              </h1>
              <p>Aqui está o resumo da tua operação.</p>
            </div>
          ) : (
            <div className="workspace-breadcrumb">
              <Link href="/">MBWAY.PRO</Link>
              <span>/</span>
              <strong>
                {links.find(([href]) => href === path)?.[2] ??
                  "Área de trabalho"}
              </strong>
            </div>
          )}
          <div className="workspace-tools">
            {overview && (
              <Tooltip label="Atualizar">
                <button
                  type="button"
                  className="icon-button"
                  aria-label="Atualizar"
                  disabled={loading}
                  onClick={refresh}
                >
                  <Icon name="refresh" size={18} />
                </button>
              </Tooltip>
            )}
            <Tooltip label="Navegar na plataforma">
              <button
                className="icon-button"
                aria-label="Navegação rápida"
                onClick={() => setSearch(true)}
              >
                <Icon name="search" size={19} />
              </button>
            </Tooltip>
            <OpenCopilot className="icon-button">
              <span className="sr-only">Abrir guia Copilot</span>
              <Icon name="sparkle" size={19} />
            </OpenCopilot>
            {!admin && (
              <button
                className="account-trigger"
                onClick={() => setAccount(true)}
                aria-label="Perfil e sessão"
              >
                <span className="account-avatar">
                  {(profile?.merchant?.display_name ?? "MB")
                    .slice(0, 2)
                    .toUpperCase()}
                </span>
                <span>
                  {profile?.merchant?.company_name ||
                    profile?.merchant?.display_name ||
                    "A tua conta"}
                </span>
                <Icon name="down" size={14} />
              </button>
            )}
          </div>
        </header>
        <div className="workspace-content" id="workspace-content">
          {children}
        </div>
      </div>
      <Dialog
        open={search}
        onClose={() => setSearch(false)}
        title="Navegação rápida"
      >
        <Field
          id="navigation-search"
          label="Procurar uma página"
          icon="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Licenças, onboarding, suporte…"
        />
        <nav className="quick-navigation" aria-label="Resultados de navegação">
          {links
            .filter(([, , label]) =>
              label
                .toLocaleLowerCase("pt")
                .includes(query.toLocaleLowerCase("pt")),
            )
            .map(([href, icon, label]) => (
              <Link key={href} href={href} onClick={() => setSearch(false)}>
                <Icon name={icon} />
                {label}
                <Icon name="arrow" size={16} />
              </Link>
            ))}
          {!links.some(([, , label]) =>
            label
              .toLocaleLowerCase("pt")
              .includes(query.toLocaleLowerCase("pt")),
          ) && <p>Não encontrámos essa página.</p>}
        </nav>
      </Dialog>
      <Dialog
        open={account}
        onClose={() => setAccount(false)}
        title="Perfil e sessão"
      >
        <div className="profile-summary">
          <span className="account-avatar">
            {(profile?.merchant?.display_name ?? "MB")
              .slice(0, 2)
              .toUpperCase()}
          </span>
          <h3>{profile?.merchant?.display_name ?? "A tua conta"}</h3>
          <p>{profile?.user?.email}</p>
          <Badge
            tone={state.demo ? "demo" : state.restricted ? "danger" : "neutral"}
          >
            {state.label}
          </Badge>
        </div>
        <p className="muted">
          Os dados e permissões desta conta são confirmados pela plataforma.
        </p>
        {logoutError && <p role="alert">{logoutError}</p>}
        <Button variant="light" busy={busy} onClick={logout}>
          Terminar sessão
        </Button>
      </Dialog>
    </div>
  );
}
