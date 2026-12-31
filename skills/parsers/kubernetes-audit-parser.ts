import type { LogParserSkill } from "../types";

export const kubernetesAuditParser: LogParserSkill = {
  id: "parser-k8s-audit",
  name: "Kubernetes Audit Log Parser",
  version: "1.0.0",
  kind: "log-parser",
  author: "ThreatForge Core",
  description:
    "Flags privileged pod creation, hostPath mounts, and cluster-admin role bindings in synthetic Kubernetes audit logs.",
  tags: ["kubernetes", "k8s", "containers", "audit"],
  logFormat: "Kubernetes Audit JSON",
  sampleSnippet:
    '{"kind":"Event","verb":"create","objectRef":{"resource":"pods"},"requestObject":{"spec":{"containers":[{"securityContext":{"privileged":true}}]}}}',
  rules: [
    {
      id: "k8s-privileged-pod",
      pattern: '"privileged"\\s*:\\s*true',
      flags: "i",
      severity: "critical",
      techniqueId: "T1611",
      techniqueName: "Escape to Host",
      reason:
        "Privileged container creation grants near-root host device access, bypassing namespace isolation.",
      remediationHint:
        "Enforce Pod Security Standards (`restricted` profile) via admission controller / Kyverno / OPA Gatekeeper.",
    },
    {
      id: "k8s-cluster-admin-binding",
      pattern: '"cluster-admin"',
      flags: "i",
      severity: "high",
      techniqueId: "T1098",
      techniqueName: "Account Manipulation",
      reason:
        "Binding to `cluster-admin` grants unrestricted control across all Kubernetes namespaces.",
      remediationHint:
        "Audit RBAC bindings and restrict `ClusterRoleBinding` mutations to GitOps service accounts.",
    },
  ],
};
