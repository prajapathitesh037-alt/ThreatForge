# ThreatForge

**Turn real CVEs, public attack patterns, and synthetic logs into clear defensive muscle memory.**

[![Live Website](https://img.shields.io/badge/Live%20App-threatforge--defensive.netlify.app-00C7B7?style=flat&logo=netlify)](https://threatforge-defensive.netlify.app)
[![License: MIT](https://img.shields.io/badge/License-MIT-00ff88.svg)](LICENSE)
[![GitHub Stars](https://img.shields.io/github/stars/prajapathitesh037-alt/ThreatForge?style=flat&color=4f46e5)](https://github.com/prajapathitesh037-alt/ThreatForge)
[![Build Status](https://img.shields.io/badge/build-passing-brightgreen.svg)](#local-development)
[![Deploy on Netlify](https://img.shields.io/badge/deploy-Netlify-00C7B7.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/prajapathitesh037-alt/ThreatForge)
[![Deploy on Vercel](https://img.shields.io/badge/deploy-Vercel-black.svg)](vercel.json)

**Live Website:** [https://threatforge-defensive.netlify.app](https://threatforge-defensive.netlify.app)

---

## Why This Exists

Most security tools are built either for offensive operators or for seasoned SOC teams drowning in raw alerts—leaving developers, students, and junior defenders without a safe place to connect *why* a bug breaks to *how* a real defense stops it. **ThreatForge exists purely for defensive security education**: it translates CVEs, vulnerable snippets, public MITRE ATT&CK / OWASP kill chains, and synthetic incident logs into plain-English explanations, visual break-points, and concrete code fixes—without ever generating working exploits or touching live infrastructure.

---

## Features & Modules

### 1. Decode — Vulnerability Explainer (`/modules/decode`)
- Accepts a **CVE ID** (e.g., `CVE-2021-44228`), a **code snippet**, or a **stack trace**.
- Pulls live **CVSS v3 score & vector** metadata from the **NVD CVE 2.0 API** (with curated offline fallback).
- Toggles instantly between **ELI5** and **Technical** explanation depth.
- Generates a **remediation code diff** in the same language as your input—never exploit PoCs.

### 2. Chain — Public Attack-Chain Visualizer (`/modules/chain`)
- Pick a **MITRE ATT&CK technique** or **OWASP Top 10 category** from the dropdown.
- Renders a **GSAP ScrollTrigger** horizontal timeline: `Recon → Initial Access → Execution → Persistence → Exfiltration`.
- Every stage links a **public real-world case study** and the **specific defensive control** that breaks the chain.
- Backed strictly by local JSON derived from public MITRE ATT&CK STIX data and `/skills/visualizations`.

### 3. Watch — Blue-Team Copilot (`/modules/watch`)
- Paste **sample/synthetic logs** (never live infrastructure) to flag anomalous lines, map each finding to a **MITRE ATT&CK technique ID**, and draft a structured **incident report**.
- Includes **Training Mode**: load a built-in synthetic breach scenario, click the lines you believe are malicious, and check your detection score before revealing the full blue-team walkthrough.

---

## Visual Preview

> *Add screenshots or recorded GIFs of the deployed app under `docs/media/` and replace the placeholders below.*

| Kill-Chain Animation (Module 2 — Chain) | Terminal & SaaS Themes |
| --- | --- |
| `![ThreatForge Kill-Chain GSAP Animation Placeholder](docs/media/chain-animation.gif)` | `![ThreatForge Dual Theme UI Placeholder](docs/media/theme-toggle.png)` |

| Vulnerability Decoder (Module 1 — Decode) | Blue-Team Training Mode (Module 3 — Watch) |
| --- | --- |
| `![ThreatForge Decode Diff Placeholder](docs/media/decode-diff.png)` | `![ThreatForge Watch Training Mode Placeholder](docs/media/watch-training.png)` |

---

## Tech Stack

- **Framework**: Next.js 14 (App Router), TypeScript, Tailwind CSS
- **Animation**: GSAP (`ScrollTrigger`) + Framer Motion
- **State**: Zustand (persisted theme, module selection, explanation depth, training state)
- **Server-Side AI Engine**: Anthropic Claude (`@anthropic-ai/sdk`) or OpenAI (`openai`) called strictly from Next.js API routes, with an offline educational fallback when no API key is set
- **Threat Data**: NVD CVE 2.0 API + local MITRE ATT&CK STIX-derived JSON
- **Deployment Target**: Vercel

---

## Local Development

```bash
# 1. Install dependencies
npm install

# 2. Configure optional server-side keys
cp .env.example .env.local
# Add ANTHROPIC_API_KEY or OPENAI_API_KEY (optional — offline educational mode works without keys)

# 3. Run the development server
npm run dev
```

Open `http://localhost:3000`.

### Quality Checks

```bash
npm run typecheck
npm run lint
npm run build
```

---

## How to Add a Skill / Plugin

ThreatForge includes a declarative plugin system in [`/skills/`](skills/) so contributors can add new capabilities **without editing core module code**:

1. **Choose a skill type** (documented in [`CONTRIBUTING.md`](CONTRIBUTING.md)):
   - `skills/parsers/` — New log-parser rules for **Watch** (`log-parser`)
   - `skills/visualizations/` — New 5-stage public attack chains for **Chain** (`attack-visualization`)
   - `skills/templates/` — New vulnerability explanation & remediation templates for **Decode** (`explanation-template`)
2. **Drop in a JSON or TypeScript skill config** matching `skills/types.ts` (see [`skills/parsers/nginx-waf-parser.json`](skills/parsers/nginx-waf-parser.json) or [`skills/parsers/kubernetes-audit-parser.ts`](skills/parsers/kubernetes-audit-parser.ts)).
3. **Register it** in [`skills/registry.ts`](skills/registry.ts) and verify with `npm run typecheck && npm run build`.

---

## License

Licensed under the [MIT License](LICENSE).
