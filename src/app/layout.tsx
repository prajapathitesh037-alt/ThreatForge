import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";

export const metadata: Metadata = {
  title: "ThreatForge — AI-Powered Defensive Security Learning Platform",
  description:
    "Educational defensive security workbench: decode vulnerabilities with NVD CVSS context, visualize MITRE ATT&CK kill-chain breaks, and practice blue-team log triage.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="terminal" suppressHydrationWarning>
      <body className="min-h-screen antialiased selection:bg-accent selection:text-accent-contrast">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
