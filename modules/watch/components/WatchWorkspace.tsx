"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Activity,
  AlertOctagon,
  Award,
  CheckCircle2,
  Eye,
  FileWarning,
  GraduationCap,
  Loader2,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { useThreatForgeStore } from "@/store/useThreatForgeStore";
import type { SyntheticTrainingScenario, WatchAnalysisResult } from "../types";

function severityChip(severity: string) {
  switch (severity.toLowerCase()) {
    case "critical":
      return "border-danger/50 bg-danger/10 text-danger";
    case "high":
      return "border-warning/50 bg-warning/10 text-warning";
    case "medium":
      return "border-info/50 bg-info/10 text-info";
    default:
      return "border-border bg-surface-elevated text-muted";
  }
}

export function WatchWorkspace() {
  const { watchTrainingMode, setWatchTrainingMode } = useThreatForgeStore();
  const [scenarios, setScenarios] = useState<SyntheticTrainingScenario[]>([]);
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>("");
  const [logs, setLogs] = useState<string>("");
  const [selectedLineNumbers, setSelectedLineNumbers] = useState<number[]>([]);
  const [revealedTraining, setRevealedTraining] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<WatchAnalysisResult | null>(null);

  useEffect(() => {
    let active = true;
    async function loadScenarios() {
      const res = await fetch("/api/watch");
      if (!res.ok) return;
      const data = (await res.json()) as { scenarios: SyntheticTrainingScenario[] };
      if (!active || !data.scenarios?.length) return;
      setScenarios(data.scenarios);
      setSelectedScenarioId(data.scenarios[0].id);
      setLogs(data.scenarios[0].logs);
    }
    void loadScenarios();
    return () => {
      active = false;
    };
  }, []);

  const currentScenario = scenarios.find((s) => s.id === selectedScenarioId) ?? null;

  function loadScenario(scenario: SyntheticTrainingScenario) {
    setSelectedScenarioId(scenario.id);
    setLogs(scenario.logs);
    setSelectedLineNumbers([]);
    setRevealedTraining(false);
    setResult(null);
    setError(null);
  }

  function toggleLineSelection(lineNumber: number) {
    if (revealedTraining) return;
    setSelectedLineNumbers((prev) =>
      prev.includes(lineNumber)
        ? prev.filter((n) => n !== lineNumber)
        : [...prev, lineNumber]
    );
  }

  async function runAnalysis(revealInTraining = false) {
    if (!logs.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/watch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ logs }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to analyze sample logs.");
      } else {
        setResult(data as WatchAnalysisResult);
        if (revealInTraining) {
          setRevealedTraining(true);
        }
      }
    } catch {
      setError("Network error while contacting /api/watch.");
    } finally {
      setLoading(false);
    }
  }

  const logLines = logs.replace(/\r\n/g, "\n").split("\n").filter((l) => l.length > 0);
  const expectedLines = currentScenario?.expectedAnomalousLines ?? [];
  const truePositives = selectedLineNumbers.filter((n) => expectedLines.includes(n));
  const falsePositives = selectedLineNumbers.filter((n) => !expectedLines.includes(n));

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      {/* Header + Mode Switch */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-surface p-5 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded bg-accent-soft px-2 py-0.5 font-mono text-xs font-semibold text-accent">
              MODULE 03
            </span>
            <h1 className="text-xl font-bold text-text">Watch — Blue-Team Copilot</h1>
          </div>
          <p className="mt-1 text-sm text-muted">
            Triage sample/synthetic logs with AI-assisted ATT&amp;CK mapping and incident report
            drafting, or switch to Training Mode to test your indicator-spotting skills.
          </p>
        </div>

        <div className="inline-flex shrink-0 rounded-lg border border-border bg-surface-elevated p-1">
          <button
            type="button"
            onClick={() => {
              setWatchTrainingMode(false);
              setRevealedTraining(false);
            }}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
              !watchTrainingMode
                ? "bg-accent text-accent-contrast"
                : "text-muted hover:text-text"
            }`}
          >
            <Activity className="h-3.5 w-3.5" />
            Log Copilot
          </button>
          <button
            type="button"
            onClick={() => {
              setWatchTrainingMode(true);
              setSelectedLineNumbers([]);
              setRevealedTraining(false);
              setResult(null);
              if (currentScenario) {
                setLogs(currentScenario.logs);
              }
            }}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
              watchTrainingMode
                ? "bg-accent text-accent-contrast"
                : "text-muted hover:text-text"
            }`}
          >
            <GraduationCap className="h-3.5 w-3.5" />
            Training Mode
          </button>
        </div>
      </div>

      {/* Synthetic Sample Disclaimer */}
      <div className="flex items-center gap-2.5 rounded-xl border border-warning/40 bg-warning/10 px-4 py-3 text-xs text-text">
        <FileWarning className="h-4 w-4 shrink-0 text-warning" />
        <span>
          <strong>Sample / Synthetic Data Only:</strong> Paste anonymized or synthetic logs only.
          ThreatForge never connects to live servers, SIEM agents, or production networks.
        </span>
      </div>

      {/* Scenario Picker */}
      <div className="rounded-xl border border-border bg-surface p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted">
            Built-in Synthetic Breach Scenarios
          </span>
          <div className="flex flex-wrap gap-2">
            {scenarios.map((scenario) => (
              <button
                key={scenario.id}
                type="button"
                onClick={() => loadScenario(scenario)}
                className={`rounded-md border px-2.5 py-1 text-xs transition ${
                  selectedScenarioId === scenario.id
                    ? "border-accent bg-accent-soft text-accent"
                    : "border-border bg-surface-elevated text-text hover:border-accent/50"
                }`}
              >
                <span className="mr-1.5 font-mono text-[10px] opacity-80">
                  [{scenario.difficulty}]
                </span>
                {scenario.title}
              </button>
            ))}
          </div>
        </div>

        {!watchTrainingMode ? (
          <>
            <label htmlFor="watch-log-textarea" className="sr-only">
              Sample or synthetic logs
            </label>
            <textarea
              id="watch-log-textarea"
              value={logs}
              onChange={(e) => setLogs(e.target.value)}
              rows={9}
              placeholder="Paste sample HTTP, auth, or cloud audit logs here..."
              className="w-full rounded-lg border border-border bg-bg p-3 font-mono text-xs leading-relaxed text-text placeholder:text-muted/60 focus:border-accent focus:outline-none"
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <span className="font-mono text-xs text-muted">
                {logLines.length} line{logLines.length === 1 ? "" : "s"} queued for local/AI
                inspection
              </span>
              <button
                type="button"
                disabled={loading || !logs.trim()}
                onClick={() => runAnalysis(false)}
                className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-contrast transition hover:opacity-90 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Analyzing Logs...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Analyze Sample Logs
                  </>
                )}
              </button>
            </div>
          </>
        ) : (
          <div className="space-y-4">
            {currentScenario && (
              <div className="rounded-lg border border-border bg-surface-elevated p-3 text-xs">
                <div className="font-semibold text-text">
                  Objective: {currentScenario.description}
                </div>
                <div className="mt-1 text-muted">
                  Environment: <span className="font-mono">{currentScenario.environment}</span> ·
                  Click the log lines you suspect are malicious indicators, then reveal the answer.
                </div>
              </div>
            )}

            <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-bg font-mono text-xs">
              {logLines.map((line, idx) => {
                const lineNum = idx + 1;
                const userPicked = selectedLineNumbers.includes(lineNum);
                const isExpected = expectedLines.includes(lineNum);

                let rowClass = "hover:bg-surface-elevated/60 text-text";
                if (!revealedTraining && userPicked) {
                  rowClass = "bg-accent-soft text-accent";
                } else if (revealedTraining) {
                  if (isExpected && userPicked) {
                    rowClass = "bg-accent/15 text-accent";
                  } else if (isExpected && !userPicked) {
                    rowClass = "bg-warning/15 text-warning";
                  } else if (!isExpected && userPicked) {
                    rowClass = "bg-danger/15 text-danger";
                  } else {
                    rowClass = "text-muted";
                  }
                }

                return (
                  <button
                    key={lineNum}
                    type="button"
                    onClick={() => toggleLineSelection(lineNum)}
                    className={`flex w-full items-start gap-3 px-3 py-2 text-left transition ${rowClass}`}
                  >
                    <span className="w-6 shrink-0 select-none text-right opacity-60">
                      {lineNum}
                    </span>
                    <span className="flex-1 break-all">{line}</span>
                    {!revealedTraining && userPicked && (
                      <span className="shrink-0 rounded border border-accent/50 px-1.5 py-0.5 text-[10px]">
                        FLAGGED
                      </span>
                    )}
                    {revealedTraining && isExpected && (
                      <span className="shrink-0 rounded border border-current px-1.5 py-0.5 text-[10px]">
                        {userPicked ? "SPOTTED" : "MISSED"}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-muted">
                Selected:{" "}
                <span className="font-mono font-bold text-text">
                  {selectedLineNumbers.length}
                </span>{" "}
                line{selectedLineNumbers.length === 1 ? "" : "s"}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedLineNumbers([]);
                    setRevealedTraining(false);
                    setResult(null);
                  }}
                  className="rounded-lg border border-border bg-surface-elevated px-3 py-2 text-xs font-semibold text-text hover:border-accent/50"
                >
                  Reset Guess
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => runAnalysis(true)}
                  className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-accent-contrast transition hover:opacity-90 disabled:opacity-50"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                  Check My Triage &amp; Reveal Answer
                </button>
              </div>
            </div>

            {revealedTraining && currentScenario && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-accent/40 bg-accent-soft p-4">
                <div className="flex items-center gap-2 text-sm font-bold text-text">
                  <Award className="h-5 w-5 text-accent" />
                  Training Score: {truePositives.length} / {expectedLines.length} indicators spotted
                </div>
                <div className="font-mono text-xs text-muted">
                  False positives: {falsePositives.length} · Missed:{" "}
                  {expectedLines.length - truePositives.length}
                </div>
              </div>
            )}
          </div>
        )}

        {error && (
          <div className="mt-3 rounded-lg border border-danger/40 bg-danger/10 p-3 text-xs text-danger">
            {error}
          </div>
        )}
      </div>

      {/* Results */}
      {result && (!watchTrainingMode || revealedTraining) && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="space-y-4"
        >
          {/* Incident Report Draft */}
          <div className="rounded-xl border border-border bg-surface p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertOctagon className="h-4 w-4 text-accent" />
                <h2 className="text-base font-bold text-text">
                  {result.incidentReport.title}
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`rounded border px-2 py-0.5 font-mono text-xs font-bold ${severityChip(
                    result.incidentReport.severity
                  )}`}
                >
                  {result.incidentReport.severity}
                </span>
                <span className="font-mono text-[11px] text-muted">
                  engine: {result.provider}
                </span>
              </div>
            </div>

            <p className="mt-2 text-sm leading-relaxed text-text/90">
              {result.incidentReport.executiveSummary}
            </p>

            {result.incidentReport.attackTechniques.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {result.incidentReport.attackTechniques.map((tech) => (
                  <span
                    key={tech}
                    className="rounded border border-accent/40 bg-accent-soft px-2 py-0.5 font-mono text-xs text-accent"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            )}

            <div className="mt-4 grid gap-4 border-t border-border pt-4 md:grid-cols-2">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-text">
                  Containment Actions
                </div>
                <ul className="mt-2 space-y-1.5 text-xs text-muted">
                  {result.incidentReport.containmentSteps.map((step) => (
                    <li key={step} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-text">
                  Eradication &amp; Hardening
                </div>
                <ul className="mt-2 space-y-1.5 text-xs text-muted">
                  {result.incidentReport.eradicationAndRecovery.map((step) => (
                    <li key={step} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-info" />
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Per-Line Findings */}
          <div className="rounded-xl border border-border bg-surface p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-text">
                <ShieldAlert className="h-4 w-4 text-warning" />
                Flagged Anomalous Lines ({result.findings.length})
              </div>
              {result.matchedSkillIds.length > 0 && (
                <span className="font-mono text-xs text-info">
                  skills matched: {result.matchedSkillIds.join(", ")}
                </span>
              )}
            </div>

            <div className="space-y-3">
              {result.findings.map((finding) => (
                <div
                  key={`${finding.lineNumber}-${finding.techniqueId}`}
                  className="rounded-lg border border-border bg-surface-elevated/70 p-4"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-bg px-2 py-0.5 font-mono text-xs font-bold text-text">
                      Line {finding.lineNumber}
                    </span>
                    <span
                      className={`rounded border px-2 py-0.5 font-mono text-[11px] font-bold uppercase ${severityChip(
                        finding.severity
                      )}`}
                    >
                      {finding.severity}
                    </span>
                    <span className="rounded border border-accent/40 bg-accent-soft px-2 py-0.5 font-mono text-xs text-accent">
                      {finding.techniqueId} · {finding.techniqueName}
                    </span>
                    {finding.matchedSkillId && (
                      <span className="ml-auto font-mono text-[11px] text-info">
                        plugin: {finding.matchedSkillId}
                      </span>
                    )}
                  </div>

                  <div className="mt-2 overflow-x-auto rounded border border-border bg-bg px-3 py-2 font-mono text-xs text-text">
                    {finding.rawLine}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-text/90">
                    <strong className="text-text">Why flagged:</strong> {finding.reason}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    <strong className="text-accent">Defense:</strong> {finding.remediationHint}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </motion.section>
  );
}
