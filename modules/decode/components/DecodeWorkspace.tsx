"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Code2,
  Cpu,
  ExternalLink,
  Loader2,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { useThreatForgeStore } from "@/store/useThreatForgeStore";
import type { DecodeAnalysisResult } from "../types";

const DECODE_SAMPLES: Array<{ label: string; kind: string; value: string }> = [
  {
    label: "CVE-2021-44228 (Log4Shell)",
    kind: "CVE ID",
    value: "CVE-2021-44228",
  },
  {
    label: "TypeScript SQLi Snippet",
    kind: "Code",
    value: `export async function findUser(db: DbClient, email: string) {\n  return db.query(\`SELECT id, role FROM users WHERE email = '\${email}'\`);\n}`,
  },
  {
    label: "Python SSRF Preview Fetch",
    kind: "Code",
    value: `import requests\n\ndef fetch_preview(url: str):\n    return requests.get(url, timeout=5).text`,
  },
  {
    label: "JWT Skill Template Match",
    kind: "Skill Demo",
    value: `import jwt from "jsonwebtoken";\n\nexport function getUser(authHeader: string) {\n  const token = authHeader.replace(/^Bearer\\s+/i, "");\n  return jwt.decode(token);\n}`,
  },
];

function severityBadgeClass(severity: string) {
  switch (severity) {
    case "CRITICAL":
      return "border-danger/50 bg-danger/10 text-danger";
    case "HIGH":
      return "border-warning/50 bg-warning/10 text-warning";
    case "MEDIUM":
      return "border-info/50 bg-info/10 text-info";
    default:
      return "border-border bg-surface-elevated text-muted";
  }
}

export function DecodeWorkspace() {
  const { decodeDepth, setDecodeDepth } = useThreatForgeStore();
  const [input, setInput] = useState(DECODE_SAMPLES[1].value);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DecodeAnalysisResult | null>(null);

  async function runDecode(overrideDepth = decodeDepth, overrideInput = input) {
    if (!overrideInput.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/decode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: overrideInput, depth: overrideDepth }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to decode input.");
      } else {
        setResult(data as DecodeAnalysisResult);
      }
    } catch {
      setError("Network error while contacting /api/decode.");
    } finally {
      setLoading(false);
    }
  }

  function handleDepthChange(nextDepth: "eli5" | "technical") {
    setDecodeDepth(nextDepth);
    if (result) {
      void runDecode(nextDepth, input);
    }
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-surface p-5 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded bg-accent-soft px-2 py-0.5 font-mono text-xs font-semibold text-accent">
              MODULE 01
            </span>
            <h1 className="text-xl font-bold text-text">Decode — Vulnerability Explainer</h1>
          </div>
          <p className="mt-1 text-sm text-muted">
            Paste a CVE ID, vulnerable snippet, or error trace to get plain-English root cause,
            real NVD CVSS v3 metadata, and a remediation diff in the same language.
          </p>
        </div>

        {/* ELI5 vs Technical Toggle */}
        <div
          className="inline-flex shrink-0 rounded-lg border border-border bg-surface-elevated p-1"
          role="group"
          aria-label="Explanation depth"
        >
          <button
            type="button"
            onClick={() => handleDepthChange("eli5")}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
              decodeDepth === "eli5"
                ? "bg-accent text-accent-contrast shadow-sm"
                : "text-muted hover:text-text"
            }`}
          >
            ELI5
          </button>
          <button
            type="button"
            onClick={() => handleDepthChange("technical")}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
              decodeDepth === "technical"
                ? "bg-accent text-accent-contrast shadow-sm"
                : "text-muted hover:text-text"
            }`}
          >
            Technical
          </button>
        </div>
      </div>

      {/* Input Panel */}
      <div className="rounded-xl border border-border bg-surface p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted">
            Sample Inputs
          </span>
          <div className="flex flex-wrap gap-2">
            {DECODE_SAMPLES.map((sample) => (
              <button
                key={sample.label}
                type="button"
                onClick={() => setInput(sample.value)}
                className="rounded-md border border-border bg-surface-elevated px-2.5 py-1 text-xs text-text transition hover:border-accent/60 hover:text-accent"
              >
                <span className="mr-1.5 font-mono text-[10px] text-accent">[{sample.kind}]</span>
                {sample.label}
              </button>
            ))}
          </div>
        </div>

        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={6}
          placeholder="Paste a CVE ID (e.g. CVE-2021-44228), code snippet, or stack trace..."
          className="w-full rounded-lg border border-border bg-bg p-3 font-mono text-sm text-text placeholder:text-muted/60 focus:border-accent focus:outline-none"
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted">
            Guardrail active: Exploit payloads and PoCs are never generated.
          </p>
          <button
            type="button"
            disabled={loading || !input.trim()}
            onClick={() => runDecode(decodeDepth, input)}
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-contrast transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Decoding...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Decode Vulnerability
              </>
            )}
          </button>
        </div>

        {error && (
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-danger/40 bg-danger/10 p-3 text-xs text-danger">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Results */}
      {result && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="space-y-4"
        >
          {/* Summary + CVSS Row */}
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="rounded-xl border border-border bg-surface p-5 lg:col-span-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded border border-accent/40 bg-accent-soft px-2 py-0.5 font-mono text-xs font-semibold text-accent">
                  {result.detectedInputType.toUpperCase()}
                </span>
                {result.cweId && (
                  <span className="rounded border border-border bg-surface-elevated px-2 py-0.5 font-mono text-xs text-muted">
                    {result.cweId}
                  </span>
                )}
                {result.matchedSkillId && (
                  <span className="rounded border border-info/40 bg-info/10 px-2 py-0.5 font-mono text-xs text-info">
                    skill: {result.matchedSkillId}
                  </span>
                )}
                <span className="ml-auto flex items-center gap-1 font-mono text-[11px] text-muted">
                  <Cpu className="h-3.5 w-3.5" />
                  {result.provider}
                </span>
              </div>

              <h2 className="mt-3 text-lg font-bold text-text">{result.vulnerabilityClass}</h2>
              <p className="mt-2 text-sm leading-relaxed text-text/90">
                {result.plainEnglishExplanation}
              </p>

              <div className="mt-4 rounded-lg border border-border bg-surface-elevated/70 p-3 text-xs text-muted">
                <BookOpen className="mr-1.5 inline h-3.5 w-3.5 text-accent" />
                {result.safetyNotice}
              </div>
            </div>

            {/* CVSS Card */}
            <div className="rounded-xl border border-border bg-surface p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                  CVSS v3 Metadata
                </span>
                <span
                  className={`rounded border px-2 py-0.5 font-mono text-xs font-bold ${severityBadgeClass(
                    result.cvss.severity
                  )}`}
                >
                  {result.cvss.severity}
                </span>
              </div>

              <div className="mt-3 flex items-baseline gap-2">
                <span className="font-mono text-4xl font-bold text-text">
                  {result.cvss.score !== null ? result.cvss.score.toFixed(1) : "N/A"}
                </span>
                <span className="text-xs text-muted">/ 10.0</span>
              </div>

              {result.cvss.cveId && (
                <div className="mt-2 font-mono text-xs font-semibold text-accent">
                  {result.cvss.cveId}
                </div>
              )}

              {result.cvss.vector && (
                <div className="mt-3 rounded border border-border bg-bg p-2 font-mono text-[11px] break-all text-muted">
                  {result.cvss.vector}
                </div>
              )}

              <div className="mt-3 text-[11px] text-muted">
                Source:{" "}
                <span className="font-mono text-text">{result.cvss.source}</span>
              </div>

              {result.cvss.references.length > 0 && (
                <div className="mt-3 space-y-1 border-t border-border pt-3">
                  {result.cvss.references.slice(0, 2).map((ref) => (
                    <a
                      key={ref}
                      href={ref}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1 truncate text-xs text-accent hover:underline"
                    >
                      <ExternalLink className="h-3 w-3 shrink-0" />
                      <span className="truncate">{ref}</span>
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Impacts + Remediation Checklist */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-border bg-surface p-5">
              <div className="flex items-center gap-2 text-sm font-bold text-text">
                <ShieldAlert className="h-4 w-4 text-warning" />
                Real-World Impact Examples
              </div>
              <ul className="mt-3 space-y-2 text-sm text-muted">
                {result.realWorldImpacts.map((impact) => (
                  <li key={impact} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-warning" />
                    <span>{impact}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-border bg-surface p-5">
              <div className="flex items-center gap-2 text-sm font-bold text-text">
                <CheckCircle2 className="h-4 w-4 text-accent" />
                Defensive Remediation Steps
              </div>
              <ul className="mt-3 space-y-2 text-sm text-muted">
                {result.remediationSteps.map((step) => (
                  <li key={step} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Remediation Code Diff */}
          <div className="rounded-xl border border-border bg-surface p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-text">
                <Code2 className="h-4 w-4 text-accent" />
                Remediation Code Diff
              </div>
              <span className="rounded border border-border bg-surface-elevated px-2 py-0.5 font-mono text-xs text-accent">
                language: {result.remediationDiff.language}
              </span>
            </div>

            <div className="overflow-x-auto rounded-lg border border-border bg-bg p-3 font-mono text-xs leading-relaxed">
              {result.remediationDiff.unifiedDiff.split("\n").map((line, index) => {
                let lineClass = "text-muted";
                if (line.startsWith("+") && !line.startsWith("+++")) {
                  lineClass = "bg-accent/10 text-accent";
                } else if (line.startsWith("-") && !line.startsWith("---")) {
                  lineClass = "bg-danger/10 text-danger";
                } else if (line.startsWith("@@")) {
                  lineClass = "text-info";
                }
                return (
                  <div key={`${index}-${line.slice(0, 12)}`} className={`px-2 ${lineClass}`}>
                    {line || " "}
                  </div>
                );
              })}
            </div>
          </div>
        </motion.div>
      )}
    </motion.section>
  );
}
