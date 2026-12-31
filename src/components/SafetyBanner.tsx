"use client";

import { ShieldCheck } from "lucide-react";

export function SafetyBanner() {
  return (
    <div className="border-b border-border bg-surface/90 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs text-muted sm:px-6">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 shrink-0 text-accent" />
          <span>
            <strong className="text-text">Defensive Education Only:</strong> ThreatForge explains
            vulnerabilities and visualizes public MITRE ATT&amp;CK / OWASP patterns. It never
            generates exploits or scans live infrastructure.
          </span>
        </div>
        <span className="rounded border border-border bg-surface-elevated px-2 py-0.5 font-mono text-[11px] text-accent">
          SAFE-MODE: ACTIVE
        </span>
      </div>
    </div>
  );
}
