import type { AIProviderName } from "@/lib/ai/engine";

export interface AnomalousLogFinding {
  lineNumber: number;
  rawLine: string;
  severity: "critical" | "high" | "medium" | "low";
  techniqueId: string;
  techniqueName: string;
  reason: string;
  remediationHint: string;
  matchedSkillId?: string;
}

export interface IncidentReportSummary {
  title: string;
  severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  executiveSummary: string;
  attackTechniques: string[];
  containmentSteps: string[];
  eradicationAndRecovery: string[];
}

export interface WatchAnalysisResult {
  totalLines: number;
  findings: AnomalousLogFinding[];
  incidentReport: IncidentReportSummary;
  matchedSkillIds: string[];
  provider: AIProviderName | "skill-parser";
  syntheticDataNotice: string;
}

export interface SyntheticTrainingScenario {
  id: string;
  title: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  environment: string;
  description: string;
  logs: string;
  expectedAnomalousLines: number[];
}
