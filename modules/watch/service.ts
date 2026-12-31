import { extractJsonObject, generateDefensiveJSON } from "@/lib/ai/engine";
import { getLogParserSkills } from "@/skills";
import type {
  AnomalousLogFinding,
  IncidentReportSummary,
  WatchAnalysisResult,
} from "./types";

const SYNTHETIC_NOTICE =
  "Sample / synthetic log analysis only. ThreatForge never connects to live infrastructure or active production endpoints.";

interface HeuristicRule {
  pattern: RegExp;
  severity: AnomalousLogFinding["severity"];
  techniqueId: string;
  techniqueName: string;
  reason: string;
  remediationHint: string;
}

const BUILTIN_RULES: HeuristicRule[] = [
  {
    pattern: /(failed password|authentication failure|invalid user)/i,
    severity: "medium",
    techniqueId: "T1110",
    techniqueName: "Brute Force",
    reason: "Repeated failed authentication attempts consistent with credential guessing or password spraying.",
    remediationHint: "Enforce SSH key-only auth, rate-limit via fail2ban/WAF, and block offending source IPs.",
  },
  {
    pattern: /(accepted password .* (198\.51\.100|203\.0\.113)|accepted password for svc-)/i,
    severity: "high",
    techniqueId: "T1078",
    techniqueName: "Valid Accounts",
    reason: "Password-based login succeeded on a service account or immediately followed brute-force failures.",
    remediationHint: "Rotate credentials immediately, disable interactive password login on service accounts, and audit session history.",
  },
  {
    pattern: /(crontab.*replace|\/tmp\/\.\w+|chmod\s+\+x\s+\/tmp)/i,
    severity: "critical",
    techniqueId: "T1053.003",
    techniqueName: "Scheduled Task/Job: Cron",
    reason: "Crontab modification pointing to a hidden temporary directory (`/tmp/.`) indicates persistence setup.",
    remediationHint: "Remove unauthorized cron jobs, inspect `/tmp` artifacts offline, and alert on crontab edits via auditd.",
  },
  {
    pattern: /(createaccesskey|attachuserpolicy|putrolepolicy)/i,
    severity: "critical",
    techniqueId: "T1098.001",
    techniqueName: "Account Manipulation: Additional Cloud Credentials",
    reason: "Creation of new IAM access keys for a privileged user outside standard provisioning workflows.",
    remediationHint: "Revoke the newly created IAM access key immediately and require hardware-MFA step-up for IAM mutations.",
  },
  {
    pattern: /(stoplogging|deletetrail|clear-eventlog)/i,
    severity: "critical",
    techniqueId: "T1562.008",
    techniqueName: "Impair Defenses: Disable or Modify Cloud Logs",
    reason: "Attempt to disable audit logging (`StopLogging`), a strong indicator of defense evasion.",
    remediationHint: "Re-enable organization CloudTrail immediately and lock logging policies with SCPs (Service Control Policies).",
  },
  {
    pattern: /(getobjectbulk|bytes["']?\s*:\s*[1-9]\d{7,}|pii|exfil)/i,
    severity: "critical",
    techniqueId: "T1530",
    techniqueName: "Data from Cloud Storage",
    reason: "High-volume bulk read against sensitive object storage buckets.",
    remediationHint: "Revoke active IAM session tokens, restrict bucket access to VPC endpoints, and enable DLP/GuardDuty alerts.",
  },
];

interface AiWatchShape {
  findings: Array<{
    lineNumber: number;
    severity: "critical" | "high" | "medium" | "low";
    techniqueId: string;
    techniqueName: string;
    reason: string;
    remediationHint: string;
  }>;
  incidentReport: IncidentReportSummary;
}

export async function analyzeSyntheticLogs(
  logs: string
): Promise<WatchAnalysisResult> {
  const lines = logs
    .replace(/\r\n/g, "\n")
    .split("\n")
    .filter((line, idx, arr) => !(idx === arr.length - 1 && line.trim() === ""));

  const parserSkills = getLogParserSkills();
  const matchedSkillIds = new Set<string>();
  const findingsByLine = new Map<number, AnomalousLogFinding>();

  // 1. Run /skills/ log-parser plugins + built-in blue-team rules
  lines.forEach((rawLine, index) => {
    const lineNumber = index + 1;
    if (!rawLine.trim()) return;

    for (const skill of parserSkills) {
      for (const rule of skill.rules) {
        const regex = new RegExp(rule.pattern, rule.flags ?? "i");
        if (regex.test(rawLine)) {
          matchedSkillIds.add(skill.id);
          if (!findingsByLine.has(lineNumber)) {
            findingsByLine.set(lineNumber, {
              lineNumber,
              rawLine,
              severity: rule.severity,
              techniqueId: rule.techniqueId,
              techniqueName: rule.techniqueName,
              reason: rule.reason,
              remediationHint: rule.remediationHint,
              matchedSkillId: skill.id,
            });
          }
        }
      }
    }

    for (const rule of BUILTIN_RULES) {
      if (rule.pattern.test(rawLine) && !findingsByLine.has(lineNumber)) {
        findingsByLine.set(lineNumber, {
          lineNumber,
          rawLine,
          severity: rule.severity,
          techniqueId: rule.techniqueId,
          techniqueName: rule.techniqueName,
          reason: rule.reason,
          remediationHint: rule.remediationHint,
        });
      }
    }
  });

  const numberedSample = lines
    .slice(0, 120)
    .map((line, i) => `${i + 1}: ${line}`)
    .join("\n");

  // 2. Try server-side AI blue-team copilot if configured
  const aiResult = await generateDefensiveJSON({
    systemPrompt: `You are ThreatForge Module 3 (Watch), a blue-team SOC copilot analyzing SYNTHETIC sample logs for educational triage.
Flag anomalous lines, explain why each line is suspicious, map each to a MITRE ATT&CK technique ID (e.g. T1190, T1110, T1053.003), and draft a concise incident report.
Return ONLY valid JSON matching:
{
  "findings": [
    {
      "lineNumber": number,
      "severity": "critical" | "high" | "medium" | "low",
      "techniqueId": "string",
      "techniqueName": "string",
      "reason": "string",
      "remediationHint": "string"
    }
  ],
  "incidentReport": {
    "title": "string",
    "severity": "CRITICAL" | "HIGH" | "MEDIUM" | "LOW",
    "executiveSummary": "string",
    "attackTechniques": ["Txxxx - Name"],
    "containmentSteps": ["string", "string"],
    "eradicationAndRecovery": ["string", "string"]
  }
}`,
    userPrompt: `Analyze these numbered synthetic log lines:\n${numberedSample}`,
  }).catch(() => null);

  if (aiResult) {
    const parsed = extractJsonObject<AiWatchShape>(aiResult.text);
    if (parsed && Array.isArray(parsed.findings) && parsed.incidentReport) {
      const mergedFindings: AnomalousLogFinding[] = parsed.findings
        .filter((f) => f.lineNumber >= 1 && f.lineNumber <= lines.length)
        .map((f) => {
          const existing = findingsByLine.get(f.lineNumber);
          return {
            lineNumber: f.lineNumber,
            rawLine: lines[f.lineNumber - 1],
            severity: f.severity ?? existing?.severity ?? "medium",
            techniqueId: f.techniqueId || existing?.techniqueId || "T1078",
            techniqueName: f.techniqueName || existing?.techniqueName || "Suspicious Activity",
            reason: f.reason,
            remediationHint: f.remediationHint,
            matchedSkillId: existing?.matchedSkillId,
          };
        });

      return {
        totalLines: lines.length,
        findings: mergedFindings,
        incidentReport: parsed.incidentReport,
        matchedSkillIds: Array.from(matchedSkillIds),
        provider: aiResult.provider,
        syntheticDataNotice: SYNTHETIC_NOTICE,
      };
    }
  }

  // 3. Deterministic blue-team + /skills parser fallback
  const findings = Array.from(findingsByLine.values()).sort(
    (a, b) => a.lineNumber - b.lineNumber
  );

  const hasCritical = findings.some((f) => f.severity === "critical");
  const hasHigh = findings.some((f) => f.severity === "high");
  const reportSeverity: IncidentReportSummary["severity"] = hasCritical
    ? "CRITICAL"
    : hasHigh
      ? "HIGH"
      : findings.length > 0
        ? "MEDIUM"
        : "LOW";

  const uniqueTechniques = Array.from(
    new Set(findings.map((f) => `${f.techniqueId} — ${f.techniqueName}`))
  );

  const incidentReport: IncidentReportSummary =
    findings.length > 0
      ? {
          title: `Blue-Team Triage Report: ${findings.length} Suspicious Indicator${findings.length === 1 ? "" : "s"} Flagged`,
          severity: reportSeverity,
          executiveSummary: `Analyzed ${lines.length} synthetic log lines and identified ${findings.length} anomalous event${findings.length === 1 ? "" : "s"} across ${uniqueTechniques.length} MITRE ATT&CK technique${uniqueTechniques.length === 1 ? "" : "s"}. Immediate containment should focus on credential/session revocation and blocking flagged indicators.`,
          attackTechniques: uniqueTechniques,
          containmentSteps: Array.from(
            new Set(findings.map((f) => f.remediationHint))
          ).slice(0, 4),
          eradicationAndRecovery: [
            "Audit surrounding timestamps (+/- 15 minutes) for lateral movement or secondary persistence.",
            "Confirm log integrity and add detection rules covering the observed ATT&CK techniques.",
          ],
        }
      : {
          title: "Blue-Team Triage Report: No Anomalous Signatures Detected",
          severity: "LOW",
          executiveSummary: `Analyzed ${lines.length} synthetic log lines. No high-confidence attack indicators matched current rules or loaded /skills parsers.`,
          attackTechniques: [],
          containmentSteps: [
            "Continue routine baseline monitoring and verify log retention coverage.",
          ],
          eradicationAndRecovery: [
            "If suspicious behavior is still suspected, add a custom log-parser skill under /skills/parsers/.",
          ],
        };

  return {
    totalLines: lines.length,
    findings,
    incidentReport,
    matchedSkillIds: Array.from(matchedSkillIds),
    provider: matchedSkillIds.size > 0 ? "skill-parser" : "offline-educational",
    syntheticDataNotice: SYNTHETIC_NOTICE,
  };
}
