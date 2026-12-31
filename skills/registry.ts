import type {
  AttackVisualizationSkill,
  ExplanationTemplateSkill,
  LogParserSkill,
  ThreatForgeSkill,
} from "./types";

import apiAuthJwtTemplate from "./templates/api-auth-jwt-template.json";
import supplyChainT1195 from "./visualizations/supply-chain-t1195.json";
import nginxWafParser from "./parsers/nginx-waf-parser.json";
import { kubernetesAuditParser } from "./parsers/kubernetes-audit-parser";

const REGISTERED_SKILLS: ThreatForgeSkill[] = [
  apiAuthJwtTemplate as ExplanationTemplateSkill,
  supplyChainT1195 as AttackVisualizationSkill,
  nginxWafParser as LogParserSkill,
  kubernetesAuditParser,
];

export function getAllSkills(): ThreatForgeSkill[] {
  return REGISTERED_SKILLS;
}

export function getExplanationTemplateSkills(): ExplanationTemplateSkill[] {
  return REGISTERED_SKILLS.filter(
    (skill): skill is ExplanationTemplateSkill => skill.kind === "explanation-template"
  );
}

export function getAttackVisualizationSkills(): AttackVisualizationSkill[] {
  return REGISTERED_SKILLS.filter(
    (skill): skill is AttackVisualizationSkill => skill.kind === "attack-visualization"
  );
}

export function getLogParserSkills(): LogParserSkill[] {
  return REGISTERED_SKILLS.filter(
    (skill): skill is LogParserSkill => skill.kind === "log-parser"
  );
}
