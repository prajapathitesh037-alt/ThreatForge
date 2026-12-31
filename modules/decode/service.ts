import { createTwoFilesPatch } from "diff";
import {
  containsLiveScanTarget,
  extractJsonObject,
  generateDefensiveJSON,
} from "@/lib/ai/engine";
import { fetchNvdCve, normalizeCveId } from "@/lib/nvd/client";
import { getExplanationTemplateSkills } from "@/skills";
import type {
  DecodeAnalysisResult,
  DecodeInputType,
  DecodeRequest,
} from "./types";

const SAFETY_NOTICE =
  "Defensive analysis only: ThreatForge never generates working exploits or proof-of-concept attack payloads. Output is strictly educational and remediation-focused.";

export function detectInputType(
  raw: string,
  explicit?: DecodeInputType
): DecodeInputType {
  if (explicit) return explicit;
  const trimmed = raw.trim();
  if (/^CVE-\d{4}-\d{4,7}$/i.test(trimmed)) {
    return "cve";
  }
  if (
    /(Traceback \(most recent call last\)|Exception in thread|at\s+[\w.$]+\([^)]+:\d+:\d+\)|SQLException|SyntaxError:|TypeError:|PDOException|UnhandledPromiseRejection)/i.test(
      trimmed
    )
  ) {
    return "stacktrace";
  }
  if (normalizeCveId(trimmed) && trimmed.length < 40) {
    return "cve";
  }
  return "code";
}

function detectLanguage(raw: string): string {
  const lower = raw.toLowerCase();
  if (/\b(def |import |elif |flask|fastapi|psycopg|sqlite3|requests\.get)\b/.test(lower)) {
    return "python";
  }
  if (/\b(interface |type |const |let |async function|req\.query|prisma\.|import\s+.*from)\b/.test(lower)) {
    return "typescript";
  }
  if (/\b(func |package main|http\.Get|sql\.Open)\b/.test(lower)) {
    return "go";
  }
  if (/\b(public class |PreparedStatement|DriverManager|java\.sql)\b/.test(lower)) {
    return "java";
  }
  if (/\b(\$_(GET|POST)|mysqli_query|PDO|->prepare)\b/.test(lower)) {
    return "php";
  }
  if (/\b(SELECT |INSERT |UPDATE |DELETE |FROM |WHERE )\b/i.test(raw)) {
    return "sql";
  }
  return "typescript";
}

function buildUnifiedDiff(
  language: string,
  vulnerableCode: string,
  secureCode: string
): string {
  const extMap: Record<string, string> = {
    python: "py",
    typescript: "ts",
    javascript: "js",
    go: "go",
    java: "java",
    php: "php",
    sql: "sql",
  };
  const ext = extMap[language] ?? "txt";
  return createTwoFilesPatch(
    `vulnerable.${ext}`,
    `remediated.${ext}`,
    vulnerableCode.trim() + "\n",
    secureCode.trim() + "\n",
    "before (vulnerable)",
    "after (remediated)"
  );
}

interface HeuristicPattern {
  id: string;
  regex: RegExp;
  vulnClass: string;
  cweId: string;
  relatedCve?: string;
  cvss: {
    score: number;
    severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
    vector: string;
  };
  eli5: string;
  technical: string;
  impacts: string[];
  steps: string[];
  remediatedByLang: (lang: string, input: string) => { vulnerable: string; secure: string };
}

const HEURISTIC_PATTERNS: HeuristicPattern[] = [
  {
    id: "sqli",
    regex: /(select\s+.*\+|`SELECT\s+.*\$\{|f["']SELECT\s+.*\{|\.query\(\s*`|\bcursor\.execute\(\s*f["']|SQLException|PDOException|SQL syntax)/i,
    vulnClass: "SQL Injection (SQLi)",
    cweId: "CWE-89",
    relatedCve: "CVE-2023-34362",
    cvss: {
      score: 9.8,
      severity: "CRITICAL",
      vector: "CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H",
    },
    eli5: "The application pastes user input directly into a database question (SQL query). If someone types special SQL keywords instead of a normal name, the database treats their words as instructions instead of plain text.",
    technical:
      "Untrusted input is interpolated directly into a SQL command string rather than bound as typed parameters (CWE-89). Because SQL structure and data share the same channel, attacker-controlled input alters the AST of the query.",
    impacts: [
      "Unauthorized read access to entire database tables (PII, credentials, session tokens).",
      "Authentication bypass on login queries when predicates evaluate tautologically.",
      "Data modification or destruction depending on database role privileges.",
    ],
    steps: [
      "Replace string concatenation/interpolation with parameterized queries or prepared statements.",
      "Apply least-privilege database roles (read-only for public queries, no DDL privileges).",
      "Disable verbose SQL error stack traces in production responses.",
    ],
    remediatedByLang: (lang, input) => {
      if (lang === "python") {
        return {
          vulnerable: input.includes("def ") || input.includes("execute(")
            ? input
            : `def get_user(cursor, user_id: str):\n    cursor.execute(f"SELECT id, email FROM users WHERE id = '{user_id}'")\n    return cursor.fetchone()`,
          secure: `def get_user(cursor, user_id: str):\n    # Parameterized placeholder keeps data separate from SQL syntax\n    cursor.execute("SELECT id, email FROM users WHERE id = %s", (user_id,))\n    return cursor.fetchone()`,
        };
      }
      return {
        vulnerable: input.includes("query(") || input.includes("SELECT")
          ? input
          : `export async function findUser(db: DbClient, email: string) {\n  return db.query(\`SELECT id, role FROM users WHERE email = '\${email}'\`);\n}`,
        secure: `export async function findUser(db: DbClient, email: string) {\n  // Bound parameter prevents untrusted input from altering query structure\n  return db.query("SELECT id, role FROM users WHERE email = $1", [email]);\n}`,
      };
    },
  },
  {
    id: "ssrf",
    regex: /(requests\.get\(|fetch\(|axios\.get\(|urllib\.request|http\.Get\(|169\.254\.169\.254|url\s*=|webhookUrl|callbackUrl)/i,
    vulnClass: "Server-Side Request Forgery (SSRF)",
    cweId: "CWE-918",
    cvss: {
      score: 8.6,
      severity: "HIGH",
      vector: "CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:C/C:H/I:N/A:N",
    },
    eli5: "Your server acts like a helpful courier that fetches any web link a user sends it. Without a strict address allowlist, someone can ask the server to fetch secret internal pages (like cloud metadata) that outsiders normally cannot reach.",
    technical:
      "The server issues an outbound HTTP request to a user-supplied URL without scheme validation, DNS-rebinding-safe IP resolution checks, or an allowlist (CWE-918), potentially exposing internal services or cloud instance metadata.",
    impacts: [
      "Exposure of temporary IAM credentials via cloud metadata endpoints (e.g., 169.254.169.254).",
      "Internal service enumeration across private VPC networks.",
      "Bypassing perimeter firewalls using the server's trusted network position.",
    ],
    steps: [
      "Validate URL schemes (https only) and enforce an explicit domain allowlist.",
      "Resolve DNS and block private, loopback, and link-local IP ranges (RFC 1918, 127.0.0.0/8, 169.254.0.0/16) before connecting.",
      "Enforce IMDSv2 on cloud instances and disable HTTP redirects on untrusted fetches.",
    ],
    remediatedByLang: (lang, input) => {
      if (lang === "python") {
        return {
          vulnerable: input.includes("requests") || input.includes("fetch")
            ? input
            : `import requests\n\ndef fetch_preview(url: str):\n    return requests.get(url, timeout=5).text`,
          secure: `from urllib.parse import urlparse\nimport ipaddress, socket, requests\n\nALLOWED_HOSTS = {"cdn.example.com", "images.example.com"}\n\ndef fetch_preview(url: str):\n    parsed = urlparse(url)\n    if parsed.scheme != "https" or parsed.hostname not in ALLOWED_HOSTS:\n        raise ValueError("URL host not permitted")\n    resolved_ip = ipaddress.ip_address(socket.gethostbyname(parsed.hostname))\n    if resolved_ip.is_private or resolved_ip.is_link_local or resolved_ip.is_loopback:\n        raise ValueError("Blocked non-public IP resolution")\n    return requests.get(url, timeout=5, allow_redirects=False).text`,
        };
      }
      return {
        vulnerable: input.includes("fetch(")
          ? input
          : `export async function fetchWebhookPreview(url: string) {\n  const res = await fetch(url);\n  return res.text();\n}`,
        secure: `const ALLOWED_HOSTS = new Set(["hooks.example.com", "api.example.com"]);\n\nexport async function fetchWebhookPreview(rawUrl: string) {\n  const parsed = new URL(rawUrl);\n  if (parsed.protocol !== "https:" || !ALLOWED_HOSTS.has(parsed.hostname)) {\n    throw new Error("Disallowed destination host");\n  }\n  const res = await fetch(parsed.toString(), { redirect: "error" });\n  return res.text();\n}`,
      };
    },
  },
  {
    id: "idor",
    regex: /(req\.params\.id|params\.get\(["']id["']\)|findById|where\s*:\s*\{\s*id|invoiceId|orderId|accountId)/i,
    vulnClass: "Broken Object Level Authorization (IDOR)",
    cweId: "CWE-639",
    cvss: {
      score: 7.5,
      severity: "HIGH",
      vector: "CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:N/A:N",
    },
    eli5: "Imagine a coat check that hands you whichever ticket number you ask for without checking if your name matches the ticket. Changing `invoiceId=101` to `102` lets someone view another user's record if ownership isn't checked.",
    technical:
      "The handler looks up a resource directly by a client-controlled identifier without verifying that the authenticated principal owns or is authorized for that object (OWASP API1 / CWE-639).",
    impacts: [
      "Horizontal privilege escalation across customer accounts, invoices, or private files.",
      "Bulk enumeration of sensitive records when sequential numeric IDs are used.",
      "Unauthorized modification or deletion if applied to state-changing endpoints.",
    ],
    steps: [
      "Scope every database query by the authenticated session's `userId` / `tenantId`.",
      "Use opaque UUIDv4/ULID identifiers instead of predictable sequential integers.",
      "Add automated authorization tests asserting 403/404 responses for cross-tenant IDs.",
    ],
    remediatedByLang: (lang, input) => {
      if (lang === "python") {
        return {
          vulnerable: input.includes("def ")
            ? input
            : `def get_invoice(db, invoice_id: str):\n    return db.invoices.find_one({"id": invoice_id})`,
          secure: `def get_invoice(db, invoice_id: str, current_user_id: str):\n    # Enforce ownership at the query boundary\n    invoice = db.invoices.find_one({"id": invoice_id, "owner_id": current_user_id})\n    if invoice is None:\n        raise PermissionError("Invoice not found or access denied")\n    return invoice`,
        };
      }
      return {
        vulnerable: input.includes("findById") || input.includes("params")
          ? input
          : `export async function getInvoice(req: AuthedRequest) {\n  return db.invoice.findUnique({ where: { id: req.params.id } });\n}`,
        secure: `export async function getInvoice(req: AuthedRequest) {\n  // Scope lookup by authenticated userId to prevent cross-account access\n  const invoice = await db.invoice.findFirst({\n    where: { id: req.params.id, ownerId: req.user.id },\n  });\n  if (!invoice) throw new ForbiddenError("Access denied");\n  return invoice;\n}`,
      };
    },
  },
];

interface AiDecodeShape {
  vulnerabilityClass: string;
  cweId: string | null;
  plainEnglishExplanation: string;
  cvssScore: number | null;
  cvssSeverity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" | "NONE" | "UNKNOWN";
  cvssVector: string | null;
  realWorldImpacts: string[];
  remediationSteps: string[];
  vulnerableCode: string;
  secureCode: string;
  language: string;
}

export async function analyzeWithDecode(
  request: DecodeRequest
): Promise<DecodeAnalysisResult> {
  const input = request.input.trim();
  const depth = request.depth;
  const detectedInputType = detectInputType(input, request.inputType);
  const language = detectLanguage(input);

  if (containsLiveScanTarget(input)) {
    return {
      detectedInputType,
      vulnerabilityClass: "Defensive Policy Guardrail Triggered",
      cweId: null,
      matchedSkillId: null,
      plainEnglishExplanation:
        "ThreatForge cannot generate weaponized exploits, payloads, or live target scan commands. Paste a CVE ID, a vulnerable code snippet, or an error trace to receive an educational root-cause explanation and defensive fix.",
      depth,
      cvss: {
        cveId: null,
        score: null,
        severity: "UNKNOWN",
        vector: null,
        description: null,
        published: null,
        references: [],
        cweIds: [],
        source: "estimated-template",
      },
      realWorldImpacts: [
        "Offensive exploit automation is intentionally disabled in ThreatForge.",
      ],
      remediationSteps: [
        "Use a public CVE ID (e.g., CVE-2021-44228) or paste a code snippet to inspect defensive fixes.",
      ],
      remediationDiff: {
        language: "text",
        vulnerableCode: "// Blocked offensive prompt",
        secureCode: "// Provide a CVE ID, code snippet, or stack trace for defensive remediation",
        unifiedDiff: buildUnifiedDiff(
          "text",
          "// Blocked offensive prompt",
          "// Provide a CVE ID, code snippet, or stack trace for defensive remediation"
        ),
      },
      safetyNotice: SAFETY_NOTICE,
      provider: "offline-educational",
    };
  }

  // 1. Check NVD CVE API if input contains a CVE ID
  const cveId = normalizeCveId(input);
  const nvdData = cveId ? await fetchNvdCve(cveId) : null;

  // 2. Check /skills explanation templates
  const templates = getExplanationTemplateSkills();
  const matchedSkill = templates.find((skill) =>
    skill.matchPatterns.some((pattern) => new RegExp(pattern, "i").test(input))
  );

  // 3. Try server-side AI engine (Anthropic / OpenAI) if configured
  const aiResult = await generateDefensiveJSON({
    systemPrompt: `You are ThreatForge Module 1 (Decode). Analyze a CVE ID, code snippet, or stack trace purely for defensive security education.
Return ONLY valid JSON matching this exact schema:
{
  "vulnerabilityClass": "string (e.g. SQL Injection (SQLi), SSRF, IDOR, Deserialization)",
  "cweId": "string or null (e.g. CWE-89)",
  "plainEnglishExplanation": "string tailored to depth=${depth} (${depth === "eli5" ? "simple analogy, beginner friendly, 2-4 sentences" : "precise root-cause engineering explanation, 3-5 sentences"})",
  "cvssScore": number or null,
  "cvssSeverity": "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" | "NONE" | "UNKNOWN",
  "cvssVector": "string or null",
  "realWorldImpacts": ["string", "string", "string"],
  "remediationSteps": ["string", "string", "string"],
  "language": "${language}",
  "vulnerableCode": "short vulnerable snippet in ${language}",
  "secureCode": "remediated secure snippet in ${language}"
}`,
    userPrompt: `Input type: ${detectedInputType}\nDepth: ${depth}\n${
      nvdData
        ? `NVD Context: ${nvdData.cveId} | CVSS ${nvdData.score ?? "N/A"} (${nvdData.vector ?? "N/A"}) | ${nvdData.description ?? ""}\n`
        : ""
    }User Input:\n${input.slice(0, 4000)}`,
  }).catch(() => null);

  if (aiResult) {
    const parsed = extractJsonObject<AiDecodeShape>(aiResult.text);
    if (parsed && parsed.vulnerabilityClass && parsed.secureCode) {
      const lang = parsed.language || language;
      const vulnCode = parsed.vulnerableCode || input;
      return {
        detectedInputType,
        vulnerabilityClass: parsed.vulnerabilityClass,
        cweId: parsed.cweId ?? nvdData?.cweIds[0] ?? null,
        matchedSkillId: matchedSkill?.id ?? null,
        plainEnglishExplanation: parsed.plainEnglishExplanation,
        depth,
        cvss: nvdData ?? {
          cveId: cveId,
          score: parsed.cvssScore,
          severity: parsed.cvssSeverity ?? "UNKNOWN",
          vector: parsed.cvssVector,
          description: null,
          published: null,
          references: [],
          cweIds: parsed.cweId ? [parsed.cweId] : [],
          source: "estimated-template",
        },
        realWorldImpacts: parsed.realWorldImpacts ?? [],
        remediationSteps: parsed.remediationSteps ?? [],
        remediationDiff: {
          language: lang,
          vulnerableCode: vulnCode,
          secureCode: parsed.secureCode,
          unifiedDiff: buildUnifiedDiff(lang, vulnCode, parsed.secureCode),
        },
        safetyNotice: SAFETY_NOTICE,
        provider: aiResult.provider,
      };
    }
  }

  // 4. Skill template fallback (from /skills/templates)
  if (matchedSkill) {
    return {
      detectedInputType,
      vulnerabilityClass: matchedSkill.vulnerabilityClass,
      cweId: matchedSkill.cweId,
      matchedSkillId: matchedSkill.id,
      plainEnglishExplanation:
        depth === "eli5" ? matchedSkill.eli5Summary : matchedSkill.technicalSummary,
      depth,
      cvss: nvdData ?? {
        cveId: null,
        score: matchedSkill.defaultCvss.score,
        severity: matchedSkill.defaultCvss.severity,
        vector: matchedSkill.defaultCvss.vector,
        description: matchedSkill.description,
        published: null,
        references: [],
        cweIds: [matchedSkill.cweId],
        source: "estimated-template",
      },
      realWorldImpacts: matchedSkill.realWorldImpacts,
      remediationSteps: matchedSkill.remediationNotes,
      remediationDiff: {
        language: matchedSkill.language,
        vulnerableCode: matchedSkill.vulnerableSnippet,
        secureCode: matchedSkill.remediatedSnippet,
        unifiedDiff: buildUnifiedDiff(
          matchedSkill.language,
          matchedSkill.vulnerableSnippet,
          matchedSkill.remediatedSnippet
        ),
      },
      safetyNotice: SAFETY_NOTICE,
      provider: "skill-template",
    };
  }

  // 5. NVD CVE-only educational response (when CVE ID resolved even without AI key)
  if (nvdData) {
    const isLog4j = nvdData.cveId === "CVE-2021-44228";
    const isXz = nvdData.cveId === "CVE-2024-3094";
    const vulnSnippet = isLog4j
      ? `// log4j2 < 2.17.1 with message lookups enabled\nlogger.info("User login attempt: {}", userSuppliedAgent);`
      : isXz
        ? `# Unverified upstream tarball build without provenance check\ntar -xf xz-5.6.0.tar.gz && ./configure && make install`
        : `// Vulnerable dependency or unpatched component referenced by ${nvdData.cveId}\napp.use(legacyHandler);`;
    const safeSnippet = isLog4j
      ? `// Upgrade log4j-core >= 2.17.1 and disable message lookups\n// -Dlog4j2.formatMsgNoLookups=true\nlogger.info("User login attempt: {}", sanitizeLogField(userSuppliedAgent));`
      : isXz
        ? `# Verify SLSA provenance / maintainer PGP signatures & pin known-safe version (5.4.x / 5.6.1+)\ngpg --verify xz-5.6.2.tar.gz.sig xz-5.6.2.tar.gz`
        : `// Patch to vendor-fixed release and add compensating WAF/input validation\napp.use(patchedValidatedHandler);`;
    const diffLang = isXz ? "bash" : "java";

    return {
      detectedInputType: "cve",
      vulnerabilityClass: isLog4j
        ? "Remote Code Execution via JNDI Lookup Injection"
        : isXz
          ? "Software Supply Chain Backdoor (Build Tarball Tampering)"
          : `Public CVE Advisory (${nvdData.cweIds[0] ?? "Vulnerability"})`,
      cweId: nvdData.cweIds[0] ?? null,
      matchedSkillId: null,
      plainEnglishExplanation:
        depth === "eli5"
          ? `Think of ${nvdData.cveId} like leaving a hidden master key inside a widely used building component. ${nvdData.description ?? "Systems running the affected version can be tricked by specially crafted input until patched."}`
          : nvdData.description ??
            `Advisory ${nvdData.cveId} retrieved from NVD. Upgrade affected components to vendor-patched versions and enforce compensating controls.`,
      depth,
      cvss: nvdData,
      realWorldImpacts: [
        `Publicly tracked as ${nvdData.cveId} with CVSS ${nvdData.score ?? "N/A"} (${nvdData.severity}).`,
        "Impacts confidentiality, integrity, and/or availability depending on exposure of the vulnerable component.",
        "Listed in public security advisories requiring immediate patch verification and inventory triage.",
      ],
      remediationSteps: [
        `Upgrade the affected dependency or software package beyond the ${nvdData.cveId} vulnerable range.`,
        "Audit SBOMs and container images to locate every transitive instance of the affected component.",
        "Apply compensating network segmentation, WAF signatures, or runtime integrity checks.",
      ],
      remediationDiff: {
        language: diffLang,
        vulnerableCode: vulnSnippet,
        secureCode: safeSnippet,
        unifiedDiff: buildUnifiedDiff(diffLang, vulnSnippet, safeSnippet),
      },
      safetyNotice: SAFETY_NOTICE,
      provider: "offline-educational",
    };
  }

  // 6. Heuristic code / stacktrace educational fallback
  const heuristic =
    HEURISTIC_PATTERNS.find((h) => h.regex.test(input)) ?? HEURISTIC_PATTERNS[0];
  const pair = heuristic.remediatedByLang(language, input);
  const linkedNvd = heuristic.relatedCve
    ? await fetchNvdCve(heuristic.relatedCve)
    : null;

  return {
    detectedInputType,
    vulnerabilityClass: heuristic.vulnClass,
    cweId: heuristic.cweId,
    matchedSkillId: null,
    plainEnglishExplanation:
      depth === "eli5" ? heuristic.eli5 : heuristic.technical,
    depth,
    cvss: linkedNvd ?? {
      cveId: null,
      score: heuristic.cvss.score,
      severity: heuristic.cvss.severity,
      vector: heuristic.cvss.vector,
      description: null,
      published: null,
      references: [],
      cweIds: [heuristic.cweId],
      source: "estimated-template",
    },
    realWorldImpacts: heuristic.impacts,
    remediationSteps: heuristic.steps,
    remediationDiff: {
      language,
      vulnerableCode: pair.vulnerable,
      secureCode: pair.secure,
      unifiedDiff: buildUnifiedDiff(language, pair.vulnerable, pair.secure),
    },
    safetyNotice: SAFETY_NOTICE,
    provider: "offline-educational",
  };
}
