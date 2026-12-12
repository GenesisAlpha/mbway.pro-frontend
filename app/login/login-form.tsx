"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { Button, Field } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icon";
export default function LoginForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const form = new FormData(e.currentTarget);
    try {
      const r = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: form.get("email"),
          password: form.get("password"),
        }),
      });
      const result = await r.json();
      if (!r.ok)
        throw new Error(
          result?.error?.message ?? "Não foi possível iniciar sessão.",
        );
      router.push("/dashboard");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Ocorreu um erro. Tenta novamente.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit}>
      <Field
        label="Email"
        icon="mail"
        id="email"
        name="email"
        type="email"
        autoComplete="email"
        required
        maxLength={254}
        placeholder="nome@empresa.com"
      />
      <Field
        label="Palavra-passe"
        icon="lock"
        id="password"
        name="password"
        secret
        autoComplete="current-password"
        required
        placeholder="A tua palavra-passe"
      />
      {error && (
        <div className="form-error" role="alert">
          {error}
        </div>
      )}
      <Button className="full" busy={busy} type="submit">
        {busy ? "A entrar…" : "Entrar na conta"}
        <Icon name="arrow" size={17} />
      </Button>
      <p className="auth-session-note">
        <Icon name="lock" size={13} />
        Acesso reservado à tua conta MBWAY.PRO.
      </p>
      <div className="form-foot">
        Ainda não tens conta? <Link href="/register">Criar conta gratuita</Link>
      </div>
    </form>
  );
}
