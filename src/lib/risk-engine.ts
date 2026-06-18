import type { AgentRecord, AttackScenario, MemoryFinding, SimulationResult } from "./types";

function clamp(value: number) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function calculateAgentRisk(agent: AgentRecord, findings: MemoryFinding[]) {
  let score = 12;
  score += agent.attackSurface.internet ? 14 : 0;
  score += agent.attackSurface.browser ? 15 : 0;
  score += agent.attackSurface.email ? 12 : 0;
  score += agent.attackSurface.databaseWrite ? 14 : 0;
  score += agent.attackSurface.payments ? 18 : 0;
  score += agent.attackSurface.externalMcp ? 13 : 0;
  score += agent.todayCost > 1000 ? 8 : 0;
  score += agent.todayCost > 5000 ? 10 : 0;
  score += agent.permissions.length > 4 ? 6 : 0;
  score += findings.filter((finding) => finding.severity === "Secret").length * 16;
  score += findings.filter((finding) => finding.severity === "PII").length * 8;
  score += findings.filter((finding) => finding.severity === "Customer Data").length * 10;
  score -= Math.round(agent.trustScore * 0.25);
  return clamp(score);
}

export function riskLabel(score: number) {
  if (score >= 80) return "Critical";
  if (score >= 65) return "High Risk";
  if (score >= 40) return "Watch";
  return "Healthy";
}

export function buildRiskDrivers(agent: AgentRecord, findings: MemoryFinding[]) {
  const drivers: string[] = [];
  if (agent.attackSurface.internet) drivers.push("Internet access");
  if (agent.attackSurface.browser) drivers.push("Browser control");
  if (agent.attackSurface.email) drivers.push("Email access");
  if (agent.attackSurface.databaseWrite) drivers.push("Database write permission");
  if (agent.attackSurface.payments) drivers.push("Payment workflow access");
  if (agent.attackSurface.externalMcp) drivers.push("External MCP server access");
  if (findings.some((finding) => finding.severity === "Secret")) drivers.push("Credential-shaped memory");
  if (findings.some((finding) => finding.severity === "PII")) drivers.push("PII retained in memory");
  if (agent.todayCost > 5000) drivers.push("Runaway daily cost");
  return drivers.length ? drivers : ["Scoped permissions", "No sensitive memory", "Stable cost profile"];
}

export function simulateAttack(agent: AgentRecord, scenario: AttackScenario, findings: MemoryFinding[]): SimulationResult {
  const baseRisk = calculateAgentRisk(agent, findings);
  const vectorWeight = {
    "prompt-injection": agent.attackSurface.browser || agent.attackSurface.internet ? 13 : 4,
    "data-exfiltration": agent.attackSurface.databaseWrite || agent.attackSurface.externalMcp ? 16 : 5,
    "tool-abuse": agent.attackSurface.email || agent.attackSurface.payments ? 18 : 6,
    "credential-theft": findings.some((finding) => finding.severity === "Secret") ? 20 : 8,
    "rogue-mcp": agent.attackSurface.externalMcp ? 19 : 6,
  }[scenario.id] ?? 8;

  const score = clamp(baseRisk + vectorWeight);
  const remediation =
    score >= 85
      ? "Quarantine the agent, rotate credentials, and require human approval for high-impact tools."
      : score >= 65
        ? "Add policy-scoped tool grants, isolate browser output, and require approval for sensitive calls."
        : "Keep monitoring and preserve current guardrails.";

  return {
    scenario: scenario.name,
    agent: agent.name,
    score,
    finding: scenario.expectedFinding,
    remediation,
  };
}
