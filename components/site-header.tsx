"use client";
import Link from "next/link";
import { useState } from "react";
import { Brand } from "./brand";
import { Icon } from "./ui/icon";
export function SiteHeader() {
  const [open, setOpen] = useState(false);
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <div className="brand-lockup">
          <Brand />
          <span className="brand-divider" aria-hidden="true" />
          <div className="brand-descriptor">
            <strong>MBWAY.PRO</strong>
            <small>
              Pagamentos <b>·</b> Licenças <b>·</b> Onboarding
            </small>
          </div>
        </div>
        <button
          className="menu-toggle icon-button"
          aria-expanded={open}
          aria-controls="site-nav"
          aria-label={open ? "Fechar navegação" : "Abrir navegação"}
          onClick={() => setOpen(!open)}
        >
          <Icon name={open ? "close" : "menu"} />
        </button>
        <nav
          className={open ? "site-nav is-open" : "site-nav"}
          id="site-nav"
          aria-label="Navegação principal"
          onClick={() => setOpen(false)}
        >
          <a href="#produto">Produto</a>
          <a href="#metodos">Métodos de pagamento</a>
          <a href="#planos">Licenças</a>
          <a href="#onboarding">Onboarding</a>
          <a href="#planos">Preços</a>
          <Link href="/dashboard/support">Suporte</Link>
          <Link className="mobile-login-link" href="/login">
            Iniciar sessão
          </Link>
        </nav>
        <div className="header-actions">
          <span className="language-label" aria-label="Português de Portugal">
            <span aria-hidden="true">🇵🇹</span> PT
          </span>
          <Link className="btn btn-outline" href="/login">
            Iniciar sessão
          </Link>
          <Link className="btn btn-primary" href="/register">
            Criar conta <Icon name="arrow" size={16} />
          </Link>
        </div>
      </div>
    </header>
  );
}
