"use client";

import { useState } from "react";
import {
  Activity,
  GitBranch,
  Layers,
  Menu,
  Shield,
  Sun,
  Terminal,
  X,
} from "lucide-react";
import { ActiveModule, useThreatForgeStore } from "@/store/useThreatForgeStore";

interface NavbarProps {
  skillCount: number;
  onOpenSkills: () => void;
}

const NAV_ITEMS: Array<{
  id: ActiveModule;
  label: string;
  subtitle: string;
  icon: typeof Shield;
}> = [
  { id: "decode", label: "Decode", subtitle: "Vuln Explainer", icon: Shield },
  { id: "chain", label: "Chain", subtitle: "ATT&CK Timeline", icon: GitBranch },
  { id: "watch", label: "Watch", subtitle: "Blue-Team Copilot", icon: Activity },
];

export function Navbar({ skillCount, onOpenSkills }: NavbarProps) {
  const { theme, toggleTheme, activeModule, setActiveModule } = useThreatForgeStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-bg/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-accent/40 bg-accent-soft text-accent shadow-glow">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-bold tracking-tight text-text">ThreatForge</span>
              <span className="hidden rounded border border-border bg-surface-elevated px-1.5 py-0.5 font-mono text-[10px] text-muted sm:inline-block">
                DEFENSIVE LAB
              </span>
            </div>
            <p className="hidden text-[11px] text-muted sm:block">
              Learn vulnerabilities, kill-chain breaks &amp; blue-team triage
            </p>
          </div>
        </div>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-1.5 md:flex" aria-label="Primary modules">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveModule(item.id)}
                className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-left transition ${
                  active
                    ? "border-accent/60 bg-accent-soft text-accent shadow-glow"
                    : "border-transparent text-muted hover:border-border hover:bg-surface hover:text-text"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="text-xs font-semibold">{item.label}</span>
                <span className="text-[10px] opacity-75">{item.subtitle}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenSkills}
            className="hidden items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-text transition hover:border-accent/50 hover:text-accent sm:flex"
            title="View loaded /skills plugins"
          >
            <Layers className="h-3.5 w-3.5 text-accent" />
            <span>Skills ({skillCount})</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="flex items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-text transition hover:border-accent/50 hover:text-accent"
          >
            {theme === "terminal" ? (
              <>
                <Sun className="h-3.5 w-3.5 text-warning" />
                <span className="hidden sm:inline">SaaS Light</span>
              </>
            ) : (
              <>
                <Terminal className="h-3.5 w-3.5 text-accent" />
                <span className="hidden sm:inline">Terminal</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="rounded-lg border border-border bg-surface p-1.5 text-text md:hidden"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav */}
      {mobileOpen && (
        <div className="border-t border-border bg-surface px-4 py-3 md:hidden">
          <div className="grid grid-cols-3 gap-2">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeModule === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveModule(item.id);
                    setMobileOpen(false);
                  }}
                  className={`flex flex-col items-center gap-1 rounded-lg border px-2 py-2 text-center text-xs ${
                    active
                      ? "border-accent/60 bg-accent-soft text-accent"
                      : "border-border bg-surface-elevated text-muted"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span className="font-semibold">{item.label}</span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => {
              onOpenSkills();
              setMobileOpen(false);
            }}
            className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg border border-border bg-surface-elevated px-3 py-2 text-xs font-medium text-text"
          >
            <Layers className="h-3.5 w-3.5 text-accent" />
            <span>Loaded Skills ({skillCount})</span>
          </button>
        </div>
      )}
    </header>
  );
}
