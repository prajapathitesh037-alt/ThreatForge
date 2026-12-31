"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BookMarked,
  CheckCircle2,
  ExternalLink,
  GitBranch,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useThreatForgeStore } from "@/store/useThreatForgeStore";
import type { AttackChainDefinition, ChainCatalogResponse } from "../types";

gsap.registerPlugin(ScrollTrigger);

export function ChainWorkspace() {
  const { selectedChainId, setSelectedChainId } = useThreatForgeStore();
  const [chains, setChains] = useState<AttackChainDefinition[]>([]);
  const [attribution, setAttribution] = useState<string>("");
  const [activeStageIdx, setActiveStageIdx] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);

  const timelineRef = useRef<HTMLDivElement | null>(null);
  const progressLineRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    async function loadChains() {
      try {
        const res = await fetch("/api/chain");
        if (!res.ok) return;
        const data = (await res.json()) as ChainCatalogResponse;
        if (!active) return;
        setChains(data.chains);
        setAttribution(data.datasetAttribution);
        if (
          data.chains.length > 0 &&
          !data.chains.some((c) => c.id === selectedChainId)
        ) {
          setSelectedChainId(data.chains[0].id);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadChains();
    return () => {
      active = false;
    };
  }, [selectedChainId, setSelectedChainId]);

  const currentChain =
    chains.find((c) => c.id === selectedChainId) ?? chains[0] ?? null;

  useEffect(() => {
    if (!currentChain || !timelineRef.current) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>(".chain-stage-card");
      gsap.fromTo(
        cards,
        { opacity: 0, x: 24, y: 12 },
        {
          opacity: 1,
          x: 0,
          y: 0,
          duration: 0.45,
          stagger: 0.08,
          ease: "power2.out",
          scrollTrigger: {
            trigger: timelineRef.current,
            start: "top 85%",
            once: true,
          },
        }
      );

      if (progressLineRef.current) {
        gsap.fromTo(
          progressLineRef.current,
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 0.75,
            ease: "power2.out",
            transformOrigin: "left center",
            scrollTrigger: {
              trigger: timelineRef.current,
              start: "top 85%",
              once: true,
            },
          }
        );
      }
    }, timelineRef);

    return () => ctx.revert();
  }, [currentChain]);

  const selectedStage =
    currentChain?.stages[activeStageIdx] ?? currentChain?.stages[0] ?? null;

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      {/* Header & Dropdown */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-surface p-5 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded bg-accent-soft px-2 py-0.5 font-mono text-xs font-semibold text-accent">
              MODULE 02
            </span>
            <h1 className="text-xl font-bold text-text">
              Chain — Public Attack-Chain Visualizer
            </h1>
          </div>
          <p className="mt-1 text-sm text-muted">
            Select a MITRE ATT&amp;CK technique or OWASP Top 10 category to inspect each kill-chain
            stage and the defensive control that breaks it.
          </p>
        </div>

        <div className="w-full lg:w-96">
          <label
            htmlFor="chain-selector"
            className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted"
          >
            ATT&amp;CK Technique / OWASP Category
          </label>
          <select
            id="chain-selector"
            value={currentChain?.id ?? ""}
            onChange={(e) => {
              setSelectedChainId(e.target.value);
              setActiveStageIdx(0);
            }}
            disabled={loading}
            className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm font-medium text-text focus:border-accent focus:outline-none"
          >
            {chains.map((chain) => (
              <option key={chain.id} value={chain.id}>
                [{chain.framework}] {chain.title}
                {chain.skillId ? " (Skill Plugin)" : ""}
              </option>
            ))}
          </select>
        </div>
      </div>

      {currentChain && (
        <>
          {/* Overview Strip */}
          <div className="rounded-xl border border-border bg-surface p-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded border border-accent/40 bg-accent-soft px-2 py-0.5 font-mono text-xs font-semibold text-accent">
                <GitBranch className="h-3.5 w-3.5" />
                {currentChain.framework} · {currentChain.identifier}
              </span>
              {currentChain.skillId && (
                <span className="inline-flex items-center gap-1 rounded border border-info/40 bg-info/10 px-2 py-0.5 font-mono text-xs text-info">
                  <Sparkles className="h-3 w-3" />
                  skill: {currentChain.skillId}
                </span>
              )}
              <span className="ml-auto font-mono text-[11px] text-muted">
                {currentChain.sourceAttribution}
              </span>
            </div>
            <p className="mt-2 text-sm text-text/90">{currentChain.overview}</p>
          </div>

          {/* Horizontal GSAP Scroll-Triggered Timeline */}
          <div
            ref={timelineRef}
            className="rounded-xl border border-border bg-surface p-5"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                Kill-Chain Progression (Click any stage to inspect break control)
              </span>
              <span className="font-mono text-xs text-accent">
                Recon → Initial Access → Execution → Persistence → Exfiltration
              </span>
            </div>

            {/* Animated progress bar (desktop) */}
            <div className="relative mb-5 hidden h-1.5 w-full overflow-hidden rounded-full bg-surface-elevated lg:block">
              <div
                ref={progressLineRef}
                className="h-full w-full rounded-full bg-accent"
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
              {currentChain.stages.map((stage, idx) => {
                const isSelected = idx === activeStageIdx;
                return (
                  <button
                    key={stage.stage}
                    type="button"
                    onClick={() => setActiveStageIdx(idx)}
                    className={`chain-stage-card group flex flex-col justify-between rounded-xl border p-4 text-left transition ${
                      isSelected
                        ? "border-accent bg-accent-soft shadow-glow"
                        : "border-border bg-surface-elevated/60 hover:border-accent/50"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-bold text-accent">
                          0{idx + 1} · {stage.tacticId}
                        </span>
                        {idx < currentChain.stages.length - 1 && (
                          <ArrowRight className="hidden h-3.5 w-3.5 text-muted lg:block" />
                        )}
                      </div>
                      <h3 className="mt-1.5 text-sm font-bold text-text">
                        {stage.label}
                      </h3>
                      <div className="mt-1 font-mono text-[11px] text-muted">
                        {stage.techniqueId}
                      </div>
                      <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-muted">
                        {stage.description}
                      </p>
                    </div>

                    <div className="mt-4 border-t border-border/80 pt-2.5">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-accent">
                        <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{stage.defensiveControl.name}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Stage Deep-Dive Card */}
          {selectedStage && (
            <motion.div
              key={`${currentChain.id}-${selectedStage.stage}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className="grid gap-4 lg:grid-cols-2"
            >
              <div className="rounded-xl border border-border bg-surface p-5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-accent">
                    STAGE DETAIL · {selectedStage.label.toUpperCase()}
                  </span>
                  <span className="rounded border border-border bg-surface-elevated px-2 py-0.5 font-mono text-xs text-muted">
                    {selectedStage.techniqueId}
                  </span>
                </div>
                <h3 className="mt-2 text-lg font-bold text-text">
                  {selectedStage.techniqueName}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-text/90">
                  {selectedStage.description}
                </p>

                <div className="mt-4 rounded-lg border border-border bg-surface-elevated p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-bold text-text">
                      <BookMarked className="h-4 w-4 text-warning" />
                      Public Case Study ({selectedStage.caseStudy.year})
                    </span>
                    <a
                      href={selectedStage.caseStudy.referenceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-accent hover:underline"
                    >
                      Reference <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  <div className="mt-1.5 text-sm font-semibold text-text">
                    {selectedStage.caseStudy.title}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    {selectedStage.caseStudy.summary}
                  </p>
                </div>
              </div>

              {/* Defensive Control that Breaks the Chain */}
              <div className="rounded-xl border border-accent/40 bg-surface p-5 shadow-glow">
                <div className="flex items-center gap-2 font-mono text-xs font-semibold text-accent">
                  <ShieldCheck className="h-4 w-4" />
                  DEFENSIVE CONTROL THAT BREAKS THE CHAIN
                </div>
                <h3 className="mt-2 text-lg font-bold text-text">
                  {selectedStage.defensiveControl.name}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-text/90">
                  {selectedStage.defensiveControl.howItBreaksChain}
                </p>

                <div className="mt-4 rounded-lg border border-border bg-bg p-4">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-accent">
                    <CheckCircle2 className="h-4 w-4" />
                    Engineering Implementation Hint
                  </div>
                  <p className="mt-1.5 font-mono text-xs leading-relaxed text-muted">
                    {selectedStage.defensiveControl.implementationHint}
                  </p>
                </div>
              </div>
            </motion.div>
          )}

          <p className="text-right font-mono text-[11px] text-muted">{attribution}</p>
        </>
      )}
    </motion.section>
  );
}
