import type { SyntheticTrainingScenario } from "./types";

/**
 * Built-in 100% synthetic training scenarios using RFC 5737 documentation IPs
 * (192.0.2.0/24, 198.51.100.0/24, 203.0.113.0/24) for safe blue-team practice.
 */
export const SYNTHETIC_SCENARIOS: SyntheticTrainingScenario[] = [
  {
    id: "scenario-web-sqli-ssrf",
    title: "Web API Probe & Cloud Metadata Attempt",
    difficulty: "Beginner",
    environment: "Nginx Reverse Proxy + Node API (Synthetic)",
    description:
      "Spot the malicious SQL injection probe, path traversal attempt, and SSRF metadata request hidden inside normal web traffic.",
    expectedAnomalousLines: [3, 5, 7],
    logs: [
      `203.0.113.10 - - [14/May/2026:10:01:12 +0000] "GET /healthz HTTP/1.1" 200 15 "-" "kube-probe/1.30"`,
      `192.0.2.44 - - [14/May/2026:10:01:18 +0000] "GET /api/catalog?page=1 HTTP/1.1" 200 4120 "https://app.example.test/" "Mozilla/5.0"`,
      `198.51.100.77 - - [14/May/2026:10:01:24 +0000] "GET /api/users?email=test' OR 1=1-- HTTP/1.1" 500 289 "-" "sqlmap/1.8"`,
      `192.0.2.44 - - [14/May/2026:10:01:31 +0000] "GET /assets/logo.svg HTTP/1.1" 200 9412 "https://app.example.test/" "Mozilla/5.0"`,
      `198.51.100.77 - - [14/May/2026:10:01:36 +0000] "GET /files?name=../../../../etc/passwd HTTP/1.1" 400 184 "-" "curl/8.4.0"`,
      `192.0.2.19 - - [14/May/2026:10:01:40 +0000] "POST /api/login HTTP/1.1" 200 310 "https://app.example.test/login" "Mozilla/5.0"`,
      `198.51.100.77 - - [14/May/2026:10:01:45 +0000] "POST /api/webhooks/preview?url=http://169.254.169.254/latest/meta-data/ HTTP/1.1" 403 142 "-" "python-requests/2.32"`,
      `203.0.113.10 - - [14/May/2026:10:01:50 +0000] "GET /metrics HTTP/1.1" 200 2201 "-" "Prometheus/2.52"`,
    ].join("\n"),
  },
  {
    id: "scenario-ssh-cron-persistence",
    title: "SSH Brute Force & Cron Persistence",
    difficulty: "Intermediate",
    environment: "Linux Bastion Auth + Audit Log (Synthetic)",
    description:
      "Identify password spraying failures, a suspicious login from an unfamiliar source, and persistence via crontab modification.",
    expectedAnomalousLines: [2, 3, 5, 7],
    logs: [
      `2026-05-14T11:02:01Z bastion systemd[1]: Started Session 412 of user ops-deploy.`,
      `2026-05-14T11:04:11Z bastion sshd[8821]: Failed password for invalid user admin from 198.51.100.91 port 51204 ssh2`,
      `2026-05-14T11:04:13Z bastion sshd[8822]: Failed password for invalid user postgres from 198.51.100.91 port 51209 ssh2`,
      `2026-05-14T11:04:40Z bastion sshd[8830]: Accepted publickey for ops-deploy from 192.0.2.15 port 44112 ssh2`,
      `2026-05-14T11:05:02Z bastion sshd[8841]: Accepted password for svc-backup from 198.51.100.91 port 51310 ssh2`,
      `2026-05-14T11:05:19Z bastion sudo: ops-deploy : TTY=pts/0 ; PWD=/home/ops-deploy ; COMMAND=/usr/bin/systemctl status nginx`,
      `2026-05-14T11:05:44Z bastion crontab[8902]: (svc-backup) REPLACE (svc-backup) cmd="/tmp/.cache/sync.sh >/dev/null 2>&1"`,
      `2026-05-14T11:06:00Z bastion systemd[1]: Finished Daily apt download activities.`,
    ].join("\n"),
  },
  {
    id: "scenario-cloud-iam-exfil",
    title: "Cloud IAM Privilege Escalation & S3 Bulk Export",
    difficulty: "Advanced",
    environment: "Cloud Audit Trail (Synthetic JSON Lines)",
    description:
      "Distinguish routine CI reads from suspicious access-key creation, logging tampering, and bulk object export.",
    expectedAnomalousLines: [2, 4, 5],
    logs: [
      `{"ts":"2026-05-14T14:10:01Z","actor":"ci-runner","ip":"192.0.2.25","event":"GetObject","resource":"s3://artifacts-pub/build.tar.gz","status":"200"}`,
      `{"ts":"2026-05-14T14:12:09Z","actor":"dev-intern","ip":"203.0.113.88","event":"CreateAccessKey","targetUser":"prod-admin","status":"200"}`,
      `{"ts":"2026-05-14T14:12:40Z","actor":"monitoring-bot","ip":"192.0.2.30","event":"DescribeInstances","resource":"ec2:*","status":"200"}`,
      `{"ts":"2026-05-14T14:13:15Z","actor":"prod-admin","ip":"203.0.113.88","event":"StopLogging","resource":"cloudtrail/org-trail","status":"200"}`,
      `{"ts":"2026-05-14T14:14:02Z","actor":"prod-admin","ip":"203.0.113.88","event":"GetObjectBulk","resource":"s3://customer-pii-archive/*","bytes":482000000,"status":"200"}`,
      `{"ts":"2026-05-14T14:15:00Z","actor":"ci-runner","ip":"192.0.2.25","event":"PutObject","resource":"s3://artifacts-pub/coverage.xml","status":"200"}`,
    ].join("\n"),
  },
];
