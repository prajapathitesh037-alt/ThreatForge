import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";

export type AIProviderName = "anthropic" | "openai" | "offline-educational";

export interface AIGenerationOptions {
  systemPrompt: string;
  userPrompt: string;
  maxTokens?: number;
}

export interface AIGenerationResult {
  text: string;
  provider: AIProviderName;
}

const DEFENSIVE_POLICY_PREAMBLE = `
STRICT DEFENSIVE & EDUCATIONAL SAFETY POLICY:
1. You are ThreatForge, a purely educational defensive security tutor.
2. NEVER generate, output, complete, or optimize working exploit code, weaponized payloads, reverse shells, shellcode, or step-by-step exploitation instructions.
3. NEVER provide commands or instructions to scan, probe, or connect to live/real external or internal infrastructure.
4. Focus strictly on root-cause explanation, defensive architecture, MITRE ATT&CK / OWASP classification, detection engineering, and secure remediation diffs.
5. If a user asks for an exploit/PoC payload, politely refuse the offensive part and provide only the vulnerability explanation and defensive fix.
`.trim();

/**
 * Checks whether the request explicitly asks for live targeting or weaponized exploit generation
 * without any defensive context, so callers can enforce educational boundaries.
 */
export function containsLiveScanTarget(input: string): boolean {
  const normalized = input.toLowerCase();
  const offensiveIntent =
    /\b(generate (an? )?(exploit|payload|reverse shell|shellcode)|exploit this (target|ip|host|url)|scan (this )?(live )?(ip|host|domain|server)|hack into|pwn )\b/i;
  return offensiveIntent.test(normalized);
}

/**
 * Runs a server-side completion using Anthropic Claude or OpenAI if configured.
 * Returns null if no provider key is set so the caller can use its structured educational fallback.
 */
export async function generateDefensiveJSON(
  options: AIGenerationOptions
): Promise<AIGenerationResult | null> {
  if (typeof window !== "undefined") {
    throw new Error("AI engine must only be invoked on the server.");
  }

  const fullSystemPrompt = `${DEFENSIVE_POLICY_PREAMBLE}\n\n${options.systemPrompt}`;
  const maxTokens = options.maxTokens ?? 1800;

  const anthropicKey = process.env.ANTHROPIC_API_KEY?.trim();
  if (anthropicKey) {
    const client = new Anthropic({ apiKey: anthropicKey });
    const model = process.env.ANTHROPIC_MODEL?.trim() || "claude-3-5-sonnet-latest";
    const response = await client.messages.create({
      model,
      max_tokens: maxTokens,
      system: fullSystemPrompt,
      messages: [{ role: "user", content: options.userPrompt }],
    });
    const textBlock = response.content.find((block) => block.type === "text");
    if (textBlock && textBlock.type === "text") {
      return { text: textBlock.text, provider: "anthropic" };
    }
  }

  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  if (openaiKey) {
    const client = new OpenAI({ apiKey: openaiKey });
    const model = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";
    const response = await client.chat.completions.create({
      model,
      max_tokens: maxTokens,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: fullSystemPrompt },
        { role: "user", content: options.userPrompt },
      ],
    });
    const content = response.choices[0]?.message?.content;
    if (content) {
      return { text: content, provider: "openai" };
    }
  }

  return null;
}

/**
 * Safely parses JSON from an LLM response that may wrap output in markdown fences.
 */
export function extractJsonObject<T>(raw: string): T | null {
  const trimmed = raw.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    return null;
  }
  try {
    return JSON.parse(candidate.slice(start, end + 1)) as T;
  } catch {
    return null;
  }
}
