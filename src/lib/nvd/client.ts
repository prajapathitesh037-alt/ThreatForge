export interface NvdCvssData {
  cveId: string;
  score: number | null;
  severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" | "NONE" | "UNKNOWN";
  vector: string | null;
  description: string | null;
  published: string | null;
  references: string[];
  cweIds: string[];
  source: "nvd-live" | "nvd-fallback";
}

interface NvdCacheEntry {
  data: NvdCvssData;
  expiresAt: number;
}

const nvdCache = new Map<string, NvdCacheEntry>();
const CACHE_TTL_MS = 1000 * 60 * 30;

const WELL_KNOWN_CVE_FALLBACKS: Record<string, NvdCvssData> = {
  "CVE-2021-44228": {
    cveId: "CVE-2021-44228",
    score: 10.0,
    severity: "CRITICAL",
    vector: "CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:C/C:H/I:H/A:H",
    description:
      "Apache Log4j2 JNDI features used in configuration, log messages, and parameters do not protect against attacker-controlled LDAP and other JNDI-related endpoints (Log4Shell).",
    published: "2021-12-10T10:15:09.143",
    references: [
      "https://logging.apache.org/log4j/2.x/security.html",
      "https://nvd.nist.gov/vuln/detail/CVE-2021-44228",
    ],
    cweIds: ["CWE-502", "CWE-400", "CWE-20"],
    source: "nvd-fallback",
  },
  "CVE-2023-34362": {
    cveId: "CVE-2023-34362",
    score: 9.8,
    severity: "CRITICAL",
    vector: "CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H",
    description:
      "A SQL injection vulnerability in Progress MOVEit Transfer web application allows unauthenticated remote actors to gain unauthorized access to the underlying database.",
    published: "2023-06-02T14:15:10.000",
    references: [
      "https://community.progress.com/s/article/MOVEit-Transfer-Critical-Vulnerability-31May2023",
      "https://nvd.nist.gov/vuln/detail/CVE-2023-34362",
    ],
    cweIds: ["CWE-89"],
    source: "nvd-fallback",
  },
  "CVE-2024-3094": {
    cveId: "CVE-2024-3094",
    score: 10.0,
    severity: "CRITICAL",
    vector: "CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:C/C:H/I:H/A:H",
    description:
      "Malicious code was discovered in the upstream tarballs of xz, starting with version 5.6.0, interfering with SSH authentication via systemd/liblzma.",
    published: "2024-03-29T17:15:23.000",
    references: [
      "https://nvd.nist.gov/vuln/detail/CVE-2024-3094",
      "https://www.openwall.com/lists/oss-security/2024/03/29/4",
    ],
    cweIds: ["CWE-506"],
    source: "nvd-fallback",
  },
  "CVE-2017-5638": {
    cveId: "CVE-2017-5638",
    score: 10.0,
    severity: "CRITICAL",
    vector: "CVSS:3.0/AV:N/AC:L/PR:N/UI:N/S:C/C:H/I:H/A:H",
    description:
      "The Jakarta Multipart parser in Apache Struts 2 performs improper exception handling and OGNL evaluation when parsing Content-Type headers.",
    published: "2017-03-10T22:59:00.000",
    references: [
      "https://cwiki.apache.org/confluence/display/WW/S2-045",
      "https://nvd.nist.gov/vuln/detail/CVE-2017-5638",
    ],
    cweIds: ["CWE-20"],
    source: "nvd-fallback",
  },
};

export function normalizeCveId(input: string): string | null {
  const match = input.trim().toUpperCase().match(/\bCVE-\d{4}-\d{4,7}\b/);
  return match ? match[0] : null;
}

function normalizeSeverity(raw?: string): NvdCvssData["severity"] {
  const upper = raw?.toUpperCase();
  if (
    upper === "CRITICAL" ||
    upper === "HIGH" ||
    upper === "MEDIUM" ||
    upper === "LOW" ||
    upper === "NONE"
  ) {
    return upper;
  }
  return "UNKNOWN";
}

export async function fetchNvdCve(cveId: string): Promise<NvdCvssData | null> {
  if (typeof window !== "undefined") {
    throw new Error("NVD client must only be invoked on the server.");
  }

  const normalized = normalizeCveId(cveId);
  if (!normalized) return null;

  const cached = nvdCache.get(normalized);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const headers: Record<string, string> = {
    Accept: "application/json",
    "User-Agent": "ThreatForge-Defensive-Learning/0.1",
  };
  const apiKey = process.env.NVD_API_KEY?.trim();
  if (apiKey) {
    headers.apiKey = apiKey;
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6500);
    const url = `https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=${encodeURIComponent(normalized)}`;
    const res = await fetch(url, { headers, signal: controller.signal });
    clearTimeout(timeout);

    if (res.ok) {
      const payload = (await res.json()) as {
        vulnerabilities?: Array<{
          cve?: {
            id?: string;
            published?: string;
            descriptions?: Array<{ lang?: string; value?: string }>;
            weaknesses?: Array<{ description?: Array<{ value?: string }> }>;
            references?: Array<{ url?: string }>;
            metrics?: {
              cvssMetricV31?: Array<{
                cvssData?: {
                  baseScore?: number;
                  baseSeverity?: string;
                  vectorString?: string;
                };
              }>;
              cvssMetricV30?: Array<{
                cvssData?: {
                  baseScore?: number;
                  baseSeverity?: string;
                  vectorString?: string;
                };
              }>;
            };
          };
        }>;
      };

      const vuln = payload.vulnerabilities?.[0]?.cve;
      if (vuln) {
        const v31 = vuln.metrics?.cvssMetricV31?.[0]?.cvssData;
        const v30 = vuln.metrics?.cvssMetricV30?.[0]?.cvssData;
        const metric = v31 ?? v30;
        const enDesc =
          vuln.descriptions?.find((d) => d.lang === "en")?.value ??
          vuln.descriptions?.[0]?.value ??
          null;
        const cweIds = (vuln.weaknesses ?? [])
          .flatMap((w) => w.description ?? [])
          .map((d) => d.value ?? "")
          .filter((v) => /^CWE-\d+$/i.test(v));
        const references = (vuln.references ?? [])
          .map((r) => r.url ?? "")
          .filter(Boolean)
          .slice(0, 4);

        const data: NvdCvssData = {
          cveId: vuln.id ?? normalized,
          score: typeof metric?.baseScore === "number" ? metric.baseScore : null,
          severity: normalizeSeverity(metric?.baseSeverity),
          vector: metric?.vectorString ?? null,
          description: enDesc,
          published: vuln.published ?? null,
          references,
          cweIds,
          source: "nvd-live",
        };
        nvdCache.set(normalized, { data, expiresAt: Date.now() + CACHE_TTL_MS });
        return data;
      }
    }
  } catch {
    // Fall back to curated public NVD cache when offline or rate-limited
  }

  const fallback = WELL_KNOWN_CVE_FALLBACKS[normalized] ?? null;
  if (fallback) {
    nvdCache.set(normalized, { data: fallback, expiresAt: Date.now() + CACHE_TTL_MS });
  }
  return fallback;
}
