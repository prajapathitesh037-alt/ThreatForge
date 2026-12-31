import type { ExplanationDepth } from "@/store/useThreatForgeStore";
import type { NvdCvssData } from "@/lib/nvd/client";
import type { AIProviderName } from "@/lib/ai/engine";

export type DecodeInputType = "cve" | "code" | "stacktrace";

export interface DecodeRequest {
  input: string;
  depth: ExplanationDepth;
  inputType?: DecodeInputType;
}

export interface DecodeCodeDiff {
  language: string;
  vulnerableCode: string;
  secureCode: string;
  unifiedDiff: string;
}

export interface DecodeAnalysisResult {
  detectedInputType: DecodeInputType;
  vulnerabilityClass: string;
  cweId: string | null;
  matchedSkillId: string | null;
  plainEnglishExplanation: string;
  depth: ExplanationDepth;
  cvss: NvdCvssData | {
    cveId: string | null;
    score: number | null;
    severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" | "NONE" | "UNKNOWN";
    vector: string | null;
    description: string | null;
    published: string | null;
    references: string[];
    cweIds: string[];
    source: "nvd-live" | "nvd-fallback" | "estimated-template";
  };
  realWorldImpacts: string[];
  remediationSteps: string[];
  remediationDiff: DecodeCodeDiff;
  safetyNotice: string;
  provider: AIProviderName | "skill-template";
}
