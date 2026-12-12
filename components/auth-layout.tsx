import type { ReactNode } from "react";
import Link from "next/link";
import { AuthAtmosphere } from "./auth-atmosphere";
import { getSeason } from "@/lib/season";

export function AuthLayout({
  mode,
  children,
}: {
  mode: "login" | "register";
  children: ReactNode;
}) {
  const login = mode === "login";
  return (
    <main className="auth-wrap premium-auth auth-composition">
      <div className="auth-frame">
        <AuthAtmosphere mode={mode} season={getSeason()} />
        <section className="auth-main" aria-labelledby="auth-heading">
          <div className="auth-card">
            <nav className="auth-access" aria-label="Acesso à conta">
              <Link href="/login" aria-current={login ? "page" : undefined}>
                Iniciar sessão
              </Link>
              <Link href="/register" aria-current={!login ? "page" : undefined}>
                Criar conta
              </Link>
            </nav>
            <h1 id="auth-heading">
              {login ? "Bem-vindo de volta" : "Cria a tua conta"}
            </h1>
            <p className="sub">
              {login
                ? "Acede à tua conta MBWAY.PRO."
                : "Três passos para começares a usar a MBWAY.PRO."}
            </p>
            {children}
          </div>
        </section>
      </div>
    </main>
  );
}
