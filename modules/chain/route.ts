import { NextResponse } from "next/server";
import { getAttackVisualizationSkills } from "@/skills";
import coreChainsData from "./data/mitre-attack-chains.json";
import type { AttackChainDefinition, ChainCatalogResponse } from "./types";

export function getAllAttackChains(): AttackChainDefinition[] {
  const coreChains = coreChainsData as AttackChainDefinition[];
  const skillChains: AttackChainDefinition[] = getAttackVisualizationSkills().map(
    (skill) => ({
      id: skill.identifier,
      framework: skill.framework,
      identifier: skill.identifier,
      title: skill.title,
      overview: skill.overview,
      sourceAttribution: `Skill Plugin: ${skill.name} (v${skill.version})`,
      skillId: skill.id,
      stages: skill.stages,
    })
  );

  const byId = new Map<string, AttackChainDefinition>();
  for (const chain of coreChains) {
    byId.set(chain.id, chain);
  }
  for (const chain of skillChains) {
    byId.set(chain.id, chain);
  }
  return Array.from(byId.values());
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const allChains = getAllAttackChains();

  if (id) {
    const match = allChains.find(
      (c) => c.id.toLowerCase() === id.toLowerCase()
    );
    if (!match) {
      return NextResponse.json(
        { error: `Attack chain '${id}' not found.` },
        { status: 404 }
      );
    }
    return NextResponse.json(match, { status: 200 });
  }

  const payload: ChainCatalogResponse = {
    chains: allChains,
    datasetAttribution:
      "Local MITRE ATT&CK STIX & OWASP Top 10 dataset + /skills/visualization plugins (no live path generation).",
  };
  return NextResponse.json(payload, { status: 200 });
}
