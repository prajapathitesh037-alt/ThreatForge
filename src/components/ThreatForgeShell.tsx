"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Activity, GitBranch, Shield } from "lucide-react";
import { DecodeWorkspace } from "@/modules/decode";
import { ChainWorkspace } from "@/modules/chain";
import { WatchWorkspace } from "@/modules/watch";
import type { ThreatForgeSkill } from "@/skills/types";
import { useThreatForgeStore } from "@/store/useThreatForgeStore";
import { Navbar } from "./Navbar";
import { SafetyBanner } from "./SafetyBanner";
import { SkillsDrawer } from "./SkillsDrawer";

interface ThreatForgeShellProps {
  initialSkills: ThreatForgeSkill[];
}

export function ThreatForgeShell({ initialSkills }: ThreatForgeShellProps) {
  const { activeModule, setActiveModule } = useThreatForgeStore();
  const [skillsOpen, setSkillsOpen] = useState(false);
  const heroRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!heroRef.current) return;
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.from(".hero-stagger", {
        opacity: 0,
        y: 12,
        duration: 0.4,
        stagger: 0.06,
        ease: "power2.out",
      });
    }, heroRef);

    return () => ctx.revert();
  }, []);

  return (
    <div className="flex min-h-screen flex-col">
      <SafetyBanner />
      <Navbar
        skillCount={initialSkills.length}
        onOpenSkills={() => setSkillsOpen(true)}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:py-8">
        {/* Compact Hero / Module Switcher */}
        <div
          ref={heroRef}
          className="mb-6 rounded-2xl border border-border bg-surface p-5 sm:p-6"
        >
          <div className="hero-stagger flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent-soft px-3 py-1 font-mono text-[11px] font-semibold text-accent">
                OPEN-SOURCE DEFENSIVE SECURITY WORKBENCH
              </div>
              <h2 className="mt-3 text-2xl font-bold tracking-tight text-text sm:text-3xl">
                Understand vulnerabilities. Break attack chains. Sharpen blue-team triage.
              </h2>
              <p className="mt-2 text-sm text-muted">
                Powered by NVD CVSS data, public MITRE ATT&amp;CK / OWASP frameworks, and
                contributor skills under <code className="font-mono text-accent">/skills/</code>.
              </p>
            </div>

            <div className="hero-stagger grid grid-cols-3 gap-2 sm:w-auto">
              <button
                type="button"
                onClick={() => setActiveModule("decode")}
                className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${
                  activeModule === "decode"
                    ? "border-accent bg-accent-soft text-accent shadow-glow"
                    : "border-border bg-surface-elevated text-text hover:border-accent/40"
                }`}
              >
                <Shield className="h-4 w-4" />
                <span className="mt-2 text-xs font-bold">01. Decode</span>
                <span className="text-[11px] text-muted">CVE &amp; code fix</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveModule("chain")}
                className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${
                  activeModule === "chain"
                    ? "border-accent bg-accent-soft text-accent shadow-glow"
                    : "border-border bg-surface-elevated text-text hover:border-accent/40"
                }`}
              >
                <GitBranch className="h-4 w-4" />
                <span className="mt-2 text-xs font-bold">02. Chain</span>
                <span className="text-[11px] text-muted">ATT&amp;CK timeline</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveModule("watch")}
                className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${
                  activeModule === "watch"
                    ? "border-accent bg-accent-soft text-accent shadow-glow"
                    : "border-border bg-surface-elevated text-text hover:border-accent/40"
                }`}
              >
                <Activity className="h-4 w-4" />
                <span className="mt-2 text-xs font-bold">03. Watch</span>
                <span className="text-[11px] text-muted">Log triage</span>
              </button>
            </div>
          </div>
        </div>

        {activeModule === "decode" && <DecodeWorkspace />}
        {activeModule === "chain" && <ChainWorkspace />}
        {activeModule === "watch" && <WatchWorkspace />}
      </main>

      <footer className="border-t border-border bg-surface/60 py-4 text-center text-xs text-muted">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          ThreatForge · Defensive Security Education Platform · Built for Vercel ·{" "}
          <span className="font-mono text-accent">No live scanning · No exploit generation</span>
        </div>
      </footer>

      <SkillsDrawer
        open={skillsOpen}
        onClose={() => setSkillsOpen(false)}
        skills={initialSkills}
      />
    </div>
  );
}
