export type SkillKind =
  | "log-parser"
  | "attack-visualization"
  | "explanation-template";

export interface SkillMetadata {
  id: string;
  name: string;
  version: string;
  kind: SkillKind;
  author: string;
  description: string;
  tags: string[];
}

export interface LogParserRule {
  id: string;
  pattern: string;
  flags?: string;
  severity: "critical" | "high" | "medium" | "low";
  techniqueId: string;
  techniqueName: string;
  reason: string;
  remediationHint: string;
}

export interface LogParserSkill extends SkillMetadata {
  kind: "log-parser";
  logFormat: string;
  sampleSnippet: string;
  rules: LogParserRule[];
}

export type KillChainStageKey =
  | "recon"
  | "initial-access"
  | "execution"
  | "persistence"
  | "exfiltration";

export interface AttackStageDefinition {
  stage: KillChainStageKey;
  label: string;
  tacticId: string;
  techniqueId: string;
  techniqueName: string;
  description: string;
  caseStudy: {
    title: string;
    year: number;
    summary: string;
    referenceUrl: string;
  };
  defensiveControl: {
    name: string;
    howItBreaksChain: string;
    implementationHint: string;
  };
}

export interface AttackVisualizationSkill extends SkillMetadata {
  kind: "attack-visualization";
  framework: "MITRE ATT&CK" | "OWASP Top 10";
  identifier: string;
  title: string;
  overview: string;
  stages: AttackStageDefinition[];
}

export interface ExplanationTemplateSkill extends SkillMetadata {
  kind: "explanation-template";
  matchPatterns: string[];
  vulnerabilityClass: string;
  cweId: string;
  language: string;
  defaultCvss: {
    score: number;
    severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
    vector: string;
  };
  eli5Summary: string;
  technicalSummary: string;
  realWorldImpacts: string[];
  vulnerableSnippet: string;
  remediatedSnippet: string;
  remediationNotes: string[];
}

export type ThreatForgeSkill =
  | LogParserSkill
  | AttackVisualizationSkill
  | ExplanationTemplateSkill;
