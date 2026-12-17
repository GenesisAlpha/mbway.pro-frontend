import { NextResponse } from "next/server";

export interface SessionPayload {
  access_token?: string;
  refresh_token?: string;
  expires_at?: number;
}

export function setSessionCookies(response: NextResponse, session: SessionPayload): void {
  const secure = process.env.NODE_ENV === "production";
  const maxAge = typeof session.expires_at === "number"
    ? Math.max(60, session.expires_at - Math.floor(Date.now() / 1000))
    : 60 * 60;
  if (session.access_token) {
    response.cookies.set("mbway_access", session.access_token, {
      httpOnly: true, secure, sameSite: "lax", path: "/", maxAge,
    });
  }
  if (session.refresh_token) {
    response.cookies.set("mbway_refresh", session.refresh_token, {
      httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30,
    });
  }
}

export function clearSessionCookies(response: NextResponse): void {
  response.cookies.set("mbway_access", "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 0 });
  response.cookies.set("mbway_refresh", "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 0 });
}

export function backendUrl(): string {
  const value = process.env.MBWAY_BACKEND_URL?.trim() || (process.env.NODE_ENV === "development" ? "http://localhost:4000" : "https://api.mbway.pro");
  return value.replace(/\/$/, "");
}

export function backendHeaders(init?: HeadersInit): Headers {
  const headers = new Headers(init);
  const bypass = process.env.MBWAY_API_PROTECTION_BYPASS;
  if (bypass) headers.set("x-vercel-protection-bypass", bypass);
  return headers;
}
