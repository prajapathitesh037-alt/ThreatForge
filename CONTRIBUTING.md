# Contributing to ThreatForge

Thank you for helping grow **ThreatForge** as an open-source **defensive security learning platform**.

## Defensive Safety Policy (Non-Negotiable)

All contributions must uphold ThreatForge's educational and defensive mission:

- **Never** add weaponized exploits, functional PoC attack payloads, reverse shells, or offensive automation.
- **Never** add code that connects to, scans, or probes live external or internal infrastructure.
- All attack visualizations and training logs must be derived from **public frameworks** (MITRE ATT&CK, OWASP Top 10, NVD) or **synthetic data** (e.g., RFC 5737 test IP ranges `192.0.2.0/24`, `198.51.100.0/24`, `203.0.113.0/24`).

---

## Architecture Overview

```text
ThreatForge/
├── modules/
│   ├── decode/        # Module 1: CVE / code / stacktrace explainer + remediation diff
│   ├── chain/         # Module 2: GSAP horizontal MITRE ATT&CK / OWASP timeline
│   └── watch/         # Module 3: Synthetic log copilot + blue-team training mode
├── skills/            # Contributor plugin registry (JSON or TypeScript configs)
│   ├── parsers/       # Log-parser skills consumed by Watch
│   ├── visualizations/# Attack-chain skills consumed by Chain
│   ├── templates/     # Explanation-template skills consumed by Decode
│   ├── types.ts       # Canonical TypeScript plugin contract
│   └── registry.ts    # Skill exports
└── src/
    ├── app/           # Next.js 14 App Router + API route entrypoints
    ├── lib/           # Server-side AI engine & NVD CVE API client
    └── store/         # Zustand UI state
```

Each module in `/modules/` is self-contained with its own `components/`, `route.ts`, and `types.ts`.

---

## The `/skills/` Plugin Contract

Contributors can add new defensive capabilities **without touching any core module code** by adding a skill configuration under `/skills/` and registering it in `skills/registry.ts`.

Every skill shares `SkillMetadata` (defined in `skills/types.ts`):

```ts
export interface SkillMetadata {
  id: string;          // Unique kebab-case identifier, e.g. "parser-nginx-waf"
  name: string;        // Human-readable title
  version: string;     // SemVer string, e.g. "1.0.0"
  kind: "log-parser" | "attack-visualization" | "explanation-template";
  author: string;
  description: string;
  tags: string[];
}
```

### 1. Log Parser Skill (`kind: "log-parser"`)

Consumed automatically by **Module 3 (Watch)** to flag suspicious lines and map them to MITRE ATT&CK techniques.

- Location: `skills/parsers/<name>.json` or `skills/parsers/<name>.ts`
- Required fields:
  - `logFormat`: Name of the log format (e.g. `"Nginx Combined Access Log"`)
  - `sampleSnippet`: Synthetic example snippet (use RFC 5737 IPs)
  - `rules`: Array of `{ id, pattern, flags?, severity, techniqueId, techniqueName, reason, remediationHint }`

### 2. Attack Visualization Skill (`kind: "attack-visualization"`)

Consumed automatically by **Module 2 (Chain)** and added to the technique/category dropdown.

- Location: `skills/visualizations/<name>.json` or `.ts`
- Required fields:
  - `framework`: `"MITRE ATT&CK"` | `"OWASP Top 10"`
  - `identifier`: e.g. `"T1195"`
  - `title`: Dropdown display title
  - `overview`: Short defensive summary
  - `stages`: Ordered array of **5** stages covering `recon`, `initial-access`, `execution`, `persistence`, and `exfiltration`, each with `caseStudy` and `defensiveControl`.

### 3. Explanation Template Skill (`kind: "explanation-template"`)

Consumed automatically by **Module 1 (Decode)** when user input matches `matchPatterns`.

- Location: `skills/templates/<name>.json` or `.ts`
- Required fields:
  - `matchPatterns`: Regex strings matched against pasted code/traces
  - `vulnerabilityClass`, `cweId`, `language`, `defaultCvss`
  - `eli5Summary` and `technicalSummary`
  - `realWorldImpacts`, `vulnerableSnippet`, `remediatedSnippet`, `remediationNotes`

### Registering Your Skill

1. Add your `.json` or `.ts` file inside `skills/parsers/`, `skills/visualizations/`, or `skills/templates/`.
2. Import and append it to `REGISTERED_SKILLS` in `skills/registry.ts`.
3. Run `npm run typecheck`, `npm run lint`, and `npm run build` before opening a pull request.
