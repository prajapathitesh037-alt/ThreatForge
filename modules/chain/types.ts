import type { AttackStageDefinition } from "@/skills/types";

export interface AttackChainDefinition {
  id: string;
  framework: "MITRE ATT&CK" | "OWASP Top 10";
  identifier: string;
  title: string;
  overview: string;
  sourceAttribution: string;
  skillId?: string;
  stages: AttackStageDefinition[];
}

export interface ChainCatalogResponse {
  chains: AttackChainDefinition[];
  datasetAttribution: string;
}
