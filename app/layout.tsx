import type { Metadata } from "next";
import "./globals.css";
import "./mbpro.css";
import "./premium.css";
import "./public-landing.css";
import "./experience.css";
import { MerchantProvider } from "@/components/merchant-context";
import { Copilot } from "@/components/copilot";

export const metadata: Metadata = {
  title: "MB-Pro | MBWAY.PRO — Licenças e onboarding",
  description:
    "A tua operação começa com clareza. Licenças, onboarding e acompanhamento MBWAY.PRO.",
  icons: { icon: "/brand/favicon.svg", shortcut: "/brand/mbpro-app-icon.svg" },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-PT">
      <body>
        <MerchantProvider>
          {children}
          <Copilot />
        </MerchantProvider>
      </body>
    </html>
  );
}
