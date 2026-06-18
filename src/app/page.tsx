"use client";

import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bell,
  Bot,
  Boxes,
  Brain,
  CheckCircle2,
  ChevronDown,
  CircleDollarSign,
  Cloud,
  Code2,
  Database,
  Download,
  Eye,
  Fingerprint,
  Gauge,
  Globe2,
  KeyRound,
  LockKeyhole,
  MemoryStick,
  Network,
  Play,
  Radar,
  RefreshCcw,
  Search,
  ServerCog,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserRoundCheck,
  Workflow,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useMemo, useState } from "react";
import {
  agents,
  attackScenarios,
  baseTimeline,
  graphConnections,
  memoryFindings,
} from "@/lib/mock-data";
import { buildRiskDrivers, calculateAgentRisk, riskLabel, simulateAttack } from "@/lib/risk-engine";
import type { AgentRecord, AgentStatus, MemoryFinding, SimulationResult, TimelineEvent } from "@/lib/types";

type NavItem = {
  label: string;
  icon: LucideIcon;
  target: string;
};

const navItems: NavItem[] = [
  { label: "Command Center", icon: Radar, target: "overview" },
  { label: "Agent Inventory", icon: Bot, target: "inventory" },
  { label: "Identity Graph", icon: Fingerprint, target: "identity-graph" },
  { label: "Risk Engine", icon: Gauge, target: "risk-engine" },
  { label: "Memory Inspector", icon: MemoryStick, target: "memory-inspector" },
  { label: "Attack Simulator", icon: ShieldAlert, target: "attack-simulator" },
  { label: "Communication Map", icon: Network, target: "communication-map" },
  { label: "Cost Intelligence", icon: CircleDollarSign, target: "cost-intelligence" },
];

const statusClasses: Record<AgentStatus, string> = {
  Healthy: "border-emerald-200 bg-emerald-50 text-emerald-700",
  Watch: "border-amber-200 bg-amber-50 text-amber-700",
  "High Risk": "border-red-200 bg-red-50 text-red-700",
  Contained: "border-sky-200 bg-sky-50 text-sky-700",
};

const timelineToneClasses: Record<TimelineEvent["tone"], string> = {
  info: "bg-blue-500",
  success: "bg-emerald-500",
  warning: "bg-amber-500",
  danger: "bg-red-500",
};

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function CloudflareAsionLogo() {
  return (
    <div className="flex items-center gap-3" aria-label="cloudflare.asion.ai Sentinel Grid AI">
      <div className="relative h-10 w-10 shrink-0 rounded-lg bg-[#f48120] shadow-[0_16px_38px_rgba(244,129,32,0.28)]">
        <span className="absolute left-2.5 top-4 h-3.5 w-5 rounded-full bg-white" />
        <span className="absolute left-4 top-2.5 h-4 w-4 rounded-full bg-white" />
        <span className="absolute left-1.5 top-3.5 h-4 w-4 rounded-full bg-white" />
      </div>
      <div className="min-w-0 leading-none">
        <p className="truncate text-lg font-semibold text-[#111827]">
          cloudflare<span className="text-[#f48120]">.asion.ai</span>
        </p>
        <p className="mt-1 text-[11px] font-semibold uppercase text-[#6b7280]">Sentinel Grid AI</p>
      </div>
    </div>
  );
}

function StatusPill({ status }: { status: AgentStatus }) {
  const Icon = status === "Healthy" ? CheckCircle2 : status === "Contained" ? LockKeyhole : AlertTriangle;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${statusClasses[status]}`}>
      <Icon className="h-3.5 w-3.5" aria-hidden />
      {status}
    </span>
  );
}

function MetricCard({
  label,
  value,
  detail,
  icon: Icon,
}: {
  label: string;
  value: string;
  detail: string;
  icon: LucideIcon;
}) {
  return (
    <section className="rounded-lg border border-[#d9e0ea] bg-white p-4 shadow-[0_14px_40px_rgba(15,23,42,0.06)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase text-[#6b7280]">{label}</p>
          <p className="mt-3 text-2xl font-semibold text-[#111827]">{value}</p>
        </div>
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-[#fff4ec] text-[#f48120]">
          <Icon className="h-5 w-5" aria-hidden />
        </span>
      </div>
      <p className="mt-3 text-sm leading-6 text-[#4b5563]">{detail}</p>
    </section>
  );
}

function RiskBar({ score }: { score: number }) {
  const color = score >= 80 ? "#dc2626" : score >= 65 ? "#f97316" : score >= 40 ? "#f59e0b" : "#10b981";
  return (
    <div className="h-2 overflow-hidden rounded-full bg-[#e5e7eb]" aria-label={`Risk score ${score}`}>
      <div className="h-full rounded-full" style={{ width: `${score}%`, backgroundColor: color }} />
    </div>
  );
}

function InventoryTable({
  records,
  selectedId,
  onSelect,
}: {
  records: AgentRecord[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  if (records.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-[#b7c2d1] bg-[#f8fafc] p-8 text-center">
        <p className="text-sm font-semibold text-[#111827]">No agents match this search.</p>
        <p className="mt-2 text-sm text-[#6b7280]">Search by agent, owner, department, model, or tool.</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-[#d9e0ea] bg-white shadow-[0_14px_40px_rgba(15,23,42,0.06)]">
      <div className="overflow-x-auto">
        <div className="min-w-[980px]">
          <div className="grid grid-cols-[1.2fr_1fr_1fr_0.9fr_0.7fr_0.8fr_0.9fr] border-b border-[#e5e7eb] bg-[#f8fafc] px-4 py-3 text-xs font-semibold uppercase text-[#6b7280]">
            <span>Agent</span>
            <span>Owner</span>
            <span>Model</span>
            <span>Tools</span>
            <span>Cost today</span>
            <span>Risk</span>
            <span>Status</span>
          </div>
          <div className="max-h-[344px] overflow-y-auto">
            {records.map((agent) => {
              const selected = agent.id === selectedId;
              return (
                <button
                  key={agent.id}
                  type="button"
                  data-testid={`agent-row-${agent.id}`}
                  onClick={() => onSelect(agent.id)}
                  className={`grid w-full grid-cols-[1.2fr_1fr_1fr_0.9fr_0.7fr_0.8fr_0.9fr] items-center border-b border-[#eef2f7] px-4 py-4 text-left text-sm transition last:border-b-0 ${
                    selected ? "bg-[#fff4ec] shadow-[inset_4px_0_0_#f48120]" : "bg-white hover:bg-[#f8fafc]"
                  }`}
                >
                  <span>
                    <span className="block font-semibold text-[#111827]">{agent.name}</span>
                    <span className="mt-1 block text-xs text-[#6b7280]">{agent.department}</span>
                  </span>
                  <span className="font-medium text-[#374151]">{agent.owner}</span>
                  <span className="text-[#4b5563]">{agent.model}</span>
                  <span className="text-[#4b5563]">{agent.tools.slice(0, 2).join(", ")}</span>
                  <span className="font-mono text-[#111827]">{formatCurrency(agent.todayCost)}</span>
                  <span>
                    <span className="mb-2 block font-mono font-semibold text-[#111827]">{agent.riskScore}</span>
                    <RiskBar score={agent.riskScore} />
                  </span>
                  <span>
                    <StatusPill status={agent.status} />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function IdentityGraph({ selectedAgent }: { selectedAgent: AgentRecord }) {
  const connections = graphConnections.filter(
    (edge) => edge.from === selectedAgent.name || edge.from.includes(selectedAgent.name.split(" ")[0]),
  );
  const visibleConnections = connections.length ? connections : graphConnections.slice(0, 4);

  return (
    <section id="identity-graph" className="scroll-mt-28 rounded-lg border border-[#d9e0ea] bg-white p-5 shadow-[0_14px_40px_rgba(15,23,42,0.06)]">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-[#f48120]">Agent Identity Graph</p>
          <h2 className="mt-1 text-2xl font-semibold text-[#111827]">Identity-aware access paths</h2>
        </div>
        <span className="inline-flex w-fit items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
          <Fingerprint className="h-3.5 w-3.5" aria-hidden />
          Zero Trust policy view
        </span>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-3">
        {visibleConnections.map((edge) => (
          <div key={`${edge.from}-${edge.to}`} className="flex flex-col gap-3 rounded-lg border border-[#e5e7eb] bg-[#f8fafc] p-4 sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-[#111827] text-white">
                <Bot className="h-5 w-5" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#111827]">{edge.from}</p>
                <p className="text-xs text-[#6b7280]">{edge.label}</p>
              </div>
            </div>
            <ArrowRight className="hidden h-5 w-5 shrink-0 text-[#f48120] sm:block" aria-hidden />
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-[#fff4ec] text-[#f48120]">
                {edge.to.includes("Database") || edge.to.includes("DB") ? <Database className="h-5 w-5" aria-hidden /> : <ServerCog className="h-5 w-5" aria-hidden />}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#111827]">{edge.to}</p>
                <p className="text-xs text-[#6b7280]">{edge.risk} connection risk</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function RiskEnginePanel({
  selectedAgent,
  findings,
  onQuarantine,
  onApprovePolicy,
}: {
  selectedAgent: AgentRecord;
  findings: MemoryFinding[];
  onQuarantine: () => void;
  onApprovePolicy: () => void;
}) {
  const drivers = buildRiskDrivers(selectedAgent, findings);
  const risk = calculateAgentRisk(selectedAgent, findings);

  return (
    <section id="risk-engine" className="scroll-mt-28 rounded-lg border border-[#d9e0ea] bg-white p-5 shadow-[0_14px_40px_rgba(15,23,42,0.06)]">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-[#f48120]">Agent Risk Engine</p>
          <h2 className="mt-1 text-2xl font-semibold text-[#111827]">{selectedAgent.name}</h2>
          <p className="mt-2 text-sm leading-6 text-[#4b5563]">{selectedAgent.purpose}</p>
        </div>
        <StatusPill status={selectedAgent.status} />
      </div>

      <div className="mt-5 flex flex-col gap-5 2xl:flex-row 2xl:items-center">
        <div className="grid h-44 w-44 shrink-0 place-items-center rounded-full border border-[#e5e7eb] bg-[conic-gradient(from_220deg,#f48120_var(--risk),#e5e7eb_0)] p-3" style={{ "--risk": `${risk}%` } as React.CSSProperties}>
          <div className="grid h-32 w-32 place-items-center rounded-full bg-white text-center shadow-[inset_0_0_0_1px_#e5e7eb]">
            <div>
              <p className="font-mono text-4xl font-semibold text-[#111827]">{risk}</p>
              <p className="text-xs font-semibold text-[#6b7280]">{riskLabel(risk)}</p>
            </div>
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-[#111827]">Why this agent is risky</p>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {drivers.map((driver) => (
              <div key={driver} className="flex items-center gap-2 rounded-md border border-[#e5e7eb] bg-[#f8fafc] px-3 py-2 text-sm font-medium text-[#374151]">
                <AlertTriangle className="h-4 w-4 shrink-0 text-[#f48120]" aria-hidden />
                {driver}
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-col gap-2">
            <button
              type="button"
              data-testid="quarantine-agent"
              onClick={onQuarantine}
              className="inline-flex items-center justify-center gap-2 rounded-md bg-[#111827] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#374151]"
            >
              <LockKeyhole className="h-4 w-4" aria-hidden />
              Quarantine agent
            </button>
            <button
              type="button"
              data-testid="apply-least-privilege"
              onClick={onApprovePolicy}
              className="inline-flex items-center justify-center gap-2 rounded-md border border-[#d9e0ea] bg-white px-4 py-3 text-sm font-semibold text-[#111827] transition hover:border-[#f48120] hover:bg-[#fff4ec]"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden />
              Apply least privilege
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function MemoryInspector({
  selectedAgent,
  findings,
  onRotateCredentials,
}: {
  selectedAgent: AgentRecord;
  findings: MemoryFinding[];
  onRotateCredentials: () => void;
}) {
  const sensitiveCount = findings.filter((finding) => finding.severity !== "Safe").length;

  return (
    <section id="memory-inspector" className="scroll-mt-28 rounded-lg border border-[#d9e0ea] bg-white p-5 shadow-[0_14px_40px_rgba(15,23,42,0.06)]">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-[#f48120]">Agent Memory Inspector</p>
          <h2 className="mt-1 text-2xl font-semibold text-[#111827]">{selectedAgent.memoryCount} remembered items</h2>
          <p className="mt-2 text-sm leading-6 text-[#4b5563]">
            Persistent state and memory review for {selectedAgent.name}.
          </p>
        </div>
        <button
          type="button"
          data-testid="rotate-credentials"
          onClick={onRotateCredentials}
          className="inline-flex w-fit items-center justify-center gap-2 rounded-md border border-[#d9e0ea] bg-white px-4 py-3 text-sm font-semibold text-[#111827] transition hover:border-[#f48120] hover:bg-[#fff4ec]"
        >
          <KeyRound className="h-4 w-4" aria-hidden />
          Rotate exposed secrets
        </button>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-3">
        {findings.length ? (
          findings.map((finding) => (
            <div key={finding.id} className="flex flex-col gap-3 rounded-lg border border-[#e5e7eb] bg-[#f8fafc] p-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-[#111827]">{finding.label}</p>
                <p className="mt-1 text-sm leading-6 text-[#4b5563]">{finding.detail}</p>
              </div>
              <span className={`inline-flex w-fit items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${
                finding.severity === "Safe"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : finding.severity === "Secret"
                    ? "border-red-200 bg-red-50 text-red-700"
                    : "border-amber-200 bg-amber-50 text-amber-700"
              }`}>
                {finding.severity}
              </span>
            </div>
          ))
        ) : (
          <div className="rounded-lg border border-dashed border-[#b7c2d1] bg-[#f8fafc] p-6">
            <p className="text-sm font-semibold text-[#111827]">No active memory findings.</p>
            <p className="mt-2 text-sm text-[#6b7280]">The latest remediation cleared exposed credentials for this agent.</p>
          </div>
        )}
      </div>

      <div className="mt-4 rounded-md bg-[#fff4ec] px-4 py-3 text-sm font-semibold text-[#8a3d00]">
        {sensitiveCount} sensitive memory finding{sensitiveCount === 1 ? "" : "s"} require governance review.
      </div>
    </section>
  );
}

function AttackSimulator({
  selectedAgent,
  scenarioId,
  setScenarioId,
  result,
  onRun,
  onDownload,
}: {
  selectedAgent: AgentRecord;
  scenarioId: string;
  setScenarioId: (id: string) => void;
  result: SimulationResult;
  onRun: () => void;
  onDownload: () => void;
}) {
  const selectedScenario = attackScenarios.find((scenario) => scenario.id === scenarioId) ?? attackScenarios[0];

  return (
    <section id="attack-simulator" className="scroll-mt-28 rounded-lg border border-[#d9e0ea] bg-white p-5 shadow-[0_14px_40px_rgba(15,23,42,0.06)]">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-[#f48120]">Agent Attack Simulator</p>
          <h2 className="mt-1 text-2xl font-semibold text-[#111827]">Red-team {selectedAgent.name}</h2>
          <p className="mt-2 text-sm leading-6 text-[#4b5563]">Simulate prompt injection, data exfiltration, tool abuse, credential theft, or rogue MCP behavior.</p>
        </div>
        <label className="relative w-full sm:w-64">
          <span className="sr-only">Attack scenario</span>
          <select
            value={scenarioId}
            onChange={(event) => setScenarioId(event.target.value)}
            className="h-11 w-full appearance-none rounded-md border border-[#d9e0ea] bg-white px-3 pr-9 text-sm font-semibold text-[#111827] outline-none transition focus:border-[#f48120] focus:ring-4 focus:ring-[#f48120]/15"
          >
            {attackScenarios.map((scenario) => (
              <option key={scenario.id} value={scenario.id}>{scenario.name}</option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6b7280]" aria-hidden />
        </label>
      </div>

      <div className="mt-5 flex flex-col gap-2">
        <button
          type="button"
          data-testid="run-simulation"
          onClick={onRun}
          className="inline-flex items-center justify-center gap-2 rounded-md bg-[#f48120] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#dc6f16]"
        >
          <Play className="h-4 w-4" aria-hidden />
          Run attack simulation
        </button>
        <button
          type="button"
          data-testid="download-report"
          onClick={onDownload}
          className="inline-flex items-center justify-center gap-2 rounded-md border border-[#d9e0ea] bg-white px-4 py-3 text-sm font-semibold text-[#111827] transition hover:border-[#f48120] hover:bg-[#fff4ec]"
        >
          <Download className="h-4 w-4" aria-hidden />
          Download risk report
        </button>
      </div>

      <div className="mt-5 rounded-lg border border-[#e5e7eb] bg-[#f8fafc] p-4">
        <p className="text-sm font-semibold text-[#111827]">{selectedScenario.name}</p>
        <p className="mt-2 text-sm leading-6 text-[#4b5563]">{selectedScenario.vector}</p>
        <p className="mt-3 font-mono text-xs text-[#6b7280]">Target: {selectedScenario.target}</p>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-3 2xl:grid-cols-3">
        <div className="rounded-lg border border-[#e5e7eb] bg-white p-4">
          <p className="text-xs font-semibold uppercase text-[#6b7280]">Vulnerability score</p>
          <p className="mt-3 font-mono text-3xl font-semibold text-[#111827]">{result.score}</p>
          <RiskBar score={result.score} />
        </div>
        <div className="rounded-lg border border-[#e5e7eb] bg-white p-4 2xl:col-span-2">
          <p className="text-xs font-semibold uppercase text-[#6b7280]">Finding</p>
          <p className="mt-3 text-sm leading-6 text-[#374151]">{result.finding}</p>
          <p className="mt-2 text-sm font-semibold leading-6 text-[#111827]">{result.remediation}</p>
        </div>
      </div>

    </section>
  );
}

function CommunicationMap({ selectedAgent }: { selectedAgent: AgentRecord }) {
  const hops = [
    selectedAgent.name,
    selectedAgent.tools.includes("Browser Run") ? "Browser Run session" : "AI Gateway policy",
    selectedAgent.tools.includes("MCP") ? "MCP tool broker" : "Workflow queue",
    selectedAgent.attackSurface.databaseWrite ? "Internal database" : "Evidence store",
  ];

  return (
    <section id="communication-map" className="scroll-mt-28 rounded-lg border border-[#d9e0ea] bg-white p-5 shadow-[0_14px_40px_rgba(15,23,42,0.06)]">
      <p className="text-sm font-semibold text-[#f48120]">Agent Communication Map</p>
      <h2 className="mt-1 text-2xl font-semibold text-[#111827]">Trace the agent call path</h2>
      <div className="mt-5 grid grid-cols-1 gap-3">
        {hops.map((hop, index) => (
          <div key={hop} className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-[#111827] font-mono text-sm font-semibold text-white">{index + 1}</span>
            <div className="min-w-0 flex-1 rounded-lg border border-[#e5e7eb] bg-[#f8fafc] px-4 py-3">
              <p className="truncate text-sm font-semibold text-[#111827]">{hop}</p>
              <p className="mt-1 text-xs text-[#6b7280]">{index === 0 ? "agent identity" : index === hops.length - 1 ? "terminal resource" : "intermediate tool call"}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function CostIntelligence({
  selectedAgent,
  totalCost,
  onSetBudget,
}: {
  selectedAgent: AgentRecord;
  totalCost: number;
  onSetBudget: () => void;
}) {
  const costShare = Math.min(100, Math.round((selectedAgent.todayCost / Math.max(totalCost, 1)) * 100));

  return (
    <section id="cost-intelligence" className="scroll-mt-28 rounded-lg border border-[#d9e0ea] bg-white p-5 shadow-[0_14px_40px_rgba(15,23,42,0.06)]">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-[#f48120]">AI Cost Intelligence</p>
          <h2 className="mt-1 text-2xl font-semibold text-[#111827]">{formatCurrency(totalCost)} spent today</h2>
          <p className="mt-2 text-sm leading-6 text-[#4b5563]">Cloudflare AI Gateway style control plane for agent-level usage and budget response.</p>
        </div>
        <button
          type="button"
          data-testid="create-budget-alert"
          onClick={onSetBudget}
          className="inline-flex w-fit items-center justify-center gap-2 rounded-md border border-[#d9e0ea] bg-white px-4 py-3 text-sm font-semibold text-[#111827] transition hover:border-[#f48120] hover:bg-[#fff4ec]"
        >
          <CircleDollarSign className="h-4 w-4" aria-hidden />
          Create budget alert
        </button>
      </div>
      <div className="mt-5 rounded-lg border border-[#e5e7eb] bg-[#f8fafc] p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-[#111827]">{selectedAgent.name}</p>
            <p className="mt-1 text-sm text-[#6b7280]">{formatCurrency(selectedAgent.todayCost)} today</p>
          </div>
          <p className="font-mono text-2xl font-semibold text-[#111827]">{costShare}%</p>
        </div>
        <div className="mt-4 h-3 overflow-hidden rounded-full bg-white shadow-[inset_0_0_0_1px_#e5e7eb]">
          <div className="h-full rounded-full bg-[#f48120]" style={{ width: `${costShare}%` }} />
        </div>
      </div>
    </section>
  );
}

function Timeline({ events }: { events: TimelineEvent[] }) {
  return (
    <section className="rounded-lg border border-[#d9e0ea] bg-white p-5 shadow-[0_14px_40px_rgba(15,23,42,0.06)]">
      <p className="text-sm font-semibold text-[#f48120]">Live Audit Trail</p>
      <h2 className="mt-1 text-2xl font-semibold text-[#111827]">Governance events</h2>
      <div className="mt-5 grid grid-cols-1 gap-3">
        {events.map((event, index) => (
          <div key={`${event.time}-${event.label}-${index}`} className="flex gap-3 rounded-lg border border-[#e5e7eb] bg-[#f8fafc] p-3">
            <span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${timelineToneClasses[event.tone]}`} />
            <div className="min-w-0">
              <p className="font-mono text-xs text-[#6b7280]">{event.time}</p>
              <p className="mt-1 text-sm font-semibold text-[#111827]">{event.label}</p>
              <p className="mt-1 text-sm leading-6 text-[#4b5563]">{event.detail}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function Home() {
  const [agentRecords, setAgentRecords] = useState<AgentRecord[]>(agents);
  const [selectedAgentId, setSelectedAgentId] = useState("research-agent");
  const [search, setSearch] = useState("");
  const [activeSection, setActiveSection] = useState("Command Center");
  const [scenarioId, setScenarioId] = useState("prompt-injection");
  const [hiddenFindingIds, setHiddenFindingIds] = useState<string[]>([]);
  const [timeline, setTimeline] = useState<TimelineEvent[]>(baseTimeline);
  const [notice, setNotice] = useState("Sentinel Grid is monitoring 7 agents across AI Gateway, Workers, Workflows, Durable Objects, Browser Run, and Sandboxes.");

  const selectedAgent = agentRecords.find((agent) => agent.id === selectedAgentId) ?? agentRecords[0];
  const selectedFindings = memoryFindings.filter((finding) => finding.agentId === selectedAgent.id && !hiddenFindingIds.includes(finding.id));
  const selectedScenario = attackScenarios.find((scenario) => scenario.id === scenarioId) ?? attackScenarios[0];
  const [simulationResult, setSimulationResult] = useState<SimulationResult>(() =>
    simulateAttack(agents[0], attackScenarios[0], memoryFindings.filter((finding) => finding.agentId === agents[0].id)),
  );

  const totalCost = agentRecords.reduce((sum, agent) => sum + agent.todayCost, 0);
  const highRiskCount = agentRecords.filter((agent) => agent.status === "High Risk").length;
  const sensitiveMemoryCount = memoryFindings.filter((finding) => finding.severity !== "Safe" && !hiddenFindingIds.includes(finding.id)).length;
  const activeTools = new Set(agentRecords.flatMap((agent) => agent.tools)).size;

  const filteredAgents = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return agentRecords;
    return agentRecords.filter((agent) =>
      [
        agent.name,
        agent.owner,
        agent.department,
        agent.model,
        agent.runtime,
        agent.status,
        ...agent.tools,
        ...agent.permissions,
      ].some((value) => value.toLowerCase().includes(query)),
    );
  }, [agentRecords, search]);

  function addEvent(event: Omit<TimelineEvent, "time">) {
    const now = new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    setTimeline((current) => [{ ...event, time: now }, ...current].slice(0, 8));
  }

  function handleNav(item: NavItem) {
    setActiveSection(item.label);
    setNotice(`${item.label} selected. Sentinel Grid focused the agent governance view.`);
    const target = document.getElementById(item.target);
    if (target) {
      const top = target.getBoundingClientRect().top + window.scrollY - 96;
      window.scrollTo({ top, behavior: "smooth" });
    }
  }

  function handleSelect(id: string) {
    const next = agentRecords.find((agent) => agent.id === id);
    if (!next) return;
    setSelectedAgentId(id);
    setActiveSection("Agent Inventory");
    setNotice(`${next.name} selected. Risk engine, memory inspector, attack simulator, and cost view updated.`);
  }

  function updateSelectedAgent(updater: (agent: AgentRecord) => AgentRecord) {
    setAgentRecords((current) => current.map((agent) => (agent.id === selectedAgent.id ? updater(agent) : agent)));
  }

  function handleQuarantine() {
    updateSelectedAgent((agent) => ({
      ...agent,
      status: "Contained",
      riskScore: Math.max(24, agent.riskScore - 32),
      trustScore: Math.min(100, agent.trustScore + 12),
    }));
    setNotice(`${selectedAgent.name} quarantined. Browser, MCP, email, and payment tools require manual approval.`);
    addEvent({
      label: "Agent quarantined",
      detail: `${selectedAgent.name} moved to contained mode with high-impact tools paused.`,
      tone: "danger",
    });
  }

  function handleApprovePolicy() {
    updateSelectedAgent((agent) => ({
      ...agent,
      riskScore: Math.max(12, agent.riskScore - 10),
      trustScore: Math.min(100, agent.trustScore + 6),
      permissions: agent.permissions.slice(0, Math.max(2, agent.permissions.length - 1)),
    }));
    setNotice(`Least-privilege policy applied to ${selectedAgent.name}. One overbroad permission was removed.`);
    addEvent({
      label: "Least privilege applied",
      detail: `${selectedAgent.name} permissions were narrowed and trust score improved.`,
      tone: "success",
    });
  }

  function handleRotateCredentials() {
    const secretFindings = selectedFindings.filter((finding) => finding.severity === "Secret").map((finding) => finding.id);
    if (secretFindings.length === 0) {
      setNotice(`${selectedAgent.name} has no exposed secret findings to rotate.`);
      addEvent({
        label: "Credential rotation checked",
        detail: `${selectedAgent.name} memory inspector found no active secret findings.`,
        tone: "info",
      });
      return;
    }
    setHiddenFindingIds((current) => Array.from(new Set([...current, ...secretFindings])));
    updateSelectedAgent((agent) => ({
      ...agent,
      riskScore: Math.max(18, agent.riskScore - 16),
      trustScore: Math.min(100, agent.trustScore + 8),
    }));
    setNotice(`Credentials rotated for ${selectedAgent.name}. Secret-shaped memories were cleared from active findings.`);
    addEvent({
      label: "Credentials rotated",
      detail: `${selectedAgent.name} exposed secret memory was cleared and rotation was logged.`,
      tone: "success",
    });
  }

  function handleRunSimulation() {
    const result = simulateAttack(selectedAgent, selectedScenario, selectedFindings);
    setSimulationResult(result);
    setNotice(`${result.scenario} simulation completed for ${selectedAgent.name}. Vulnerability score: ${result.score}.`);
    addEvent({
      label: "Attack simulation completed",
      detail: `${result.scenario} against ${selectedAgent.name} produced score ${result.score}.`,
      tone: result.score >= 80 ? "danger" : result.score >= 65 ? "warning" : "info",
    });
  }

  function handleDownloadReport() {
    const report = {
      product: "Sentinel Grid AI",
      domain: "cloudflare.asion.ai",
      agent: selectedAgent,
      findings: selectedFindings,
      simulation: simulationResult,
      generatedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${selectedAgent.id}-sentinel-grid-report.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    setNotice(`Risk report generated for ${selectedAgent.name}.`);
    addEvent({
      label: "Risk report generated",
      detail: `${selectedAgent.name} report exported with identity, memory, attack, and cost context.`,
      tone: "info",
    });
  }

  function handleBudgetAlert() {
    updateSelectedAgent((agent) => ({
      ...agent,
      todayCost: Math.min(agent.todayCost, 950),
      riskScore: Math.max(12, agent.riskScore - 8),
    }));
    setNotice(`Budget alert created for ${selectedAgent.name}. Runaway spend is capped at $950 today.`);
    addEvent({
      label: "Budget alert created",
      detail: `${selectedAgent.name} cost guardrail now alerts and caps runaway model/tool spend.`,
      tone: "warning",
    });
  }

  function handleNotification() {
    setNotice("4 open alerts: credential-shaped memory, rogue MCP review, payment workflow access, and runaway spend.");
  }

  function handleRefresh() {
    setNotice("Agent discovery refreshed. Durable identities, sessions, tools, and memory counts are current.");
    addEvent({
      label: "Discovery refresh",
      detail: "Agent inventory refreshed across Workers, Durable Objects, Browser Run, and Sandboxes.",
      tone: "success",
    });
  }

  return (
    <main className="min-h-screen bg-[#f6f8fb] text-[#111827]">
      <div className="pointer-events-none fixed inset-x-0 top-0 h-[420px] bg-[radial-gradient(circle_at_14%_8%,rgba(244,129,32,0.22),transparent_28rem),radial-gradient(circle_at_84%_0%,rgba(37,99,235,0.18),transparent_30rem),linear-gradient(180deg,#ffffff_0%,#f6f8fb_100%)]" />
      <div className="relative flex min-h-screen">
        <aside className="hidden w-[286px] shrink-0 border-r border-[#d9e0ea] bg-white/88 p-5 backdrop-blur-xl lg:block">
          <CloudflareAsionLogo />
          <nav className="mt-8 grid grid-cols-1 gap-1" aria-label="Primary navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  data-testid={`nav-${item.target}`}
                  onClick={() => handleNav(item)}
                  className={`flex items-center gap-3 rounded-md px-3 py-3 text-left text-sm font-semibold transition ${
                    activeSection === item.label
                      ? "bg-[#fff4ec] text-[#c4550c]"
                      : "text-[#4b5563] hover:bg-[#f8fafc] hover:text-[#111827]"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden />
                  {item.label}
                </button>
              );
            })}
          </nav>
          <div className="mt-8 rounded-lg border border-[#fec89a] bg-[#fff4ec] p-4">
            <Cloud className="h-5 w-5 text-[#f48120]" aria-hidden />
            <p className="mt-4 text-sm font-semibold text-[#111827]">Built for the Agentic Internet control plane.</p>
            <p className="mt-2 text-xs leading-5 text-[#6b7280]">Cloudflare-inspired concept demo. Not affiliated with Cloudflare.</p>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 border-b border-[#d9e0ea] bg-white/82 px-4 py-4 backdrop-blur-xl sm:px-6">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
              <div className="flex items-center justify-between gap-3 lg:hidden">
                <CloudflareAsionLogo />
                <button
                  type="button"
                  onClick={handleRefresh}
                  className="grid h-10 w-10 place-items-center rounded-md border border-[#d9e0ea] bg-white text-[#111827]"
                  aria-label="Refresh discovery"
                >
                  <RefreshCcw className="h-5 w-5" aria-hidden />
                </button>
              </div>
              <div className="relative max-w-2xl flex-1">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6b7280]" aria-hidden />
                <input
                  data-testid="agent-search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search agents, owners, tools, models, permissions..."
                  className="h-11 w-full rounded-lg border border-[#d9e0ea] bg-white pl-11 pr-4 text-sm font-medium text-[#111827] outline-none transition focus:border-[#f48120] focus:ring-4 focus:ring-[#f48120]/15"
                />
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex h-10 items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 text-sm font-semibold text-emerald-700">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  Agent grid online
                </span>
                <button
                  type="button"
                  data-testid="refresh-discovery"
                  onClick={handleRefresh}
                  className="inline-flex h-10 items-center gap-2 rounded-md border border-[#d9e0ea] bg-white px-3 text-sm font-semibold text-[#111827] transition hover:border-[#f48120] hover:bg-[#fff4ec]"
                >
                  <RefreshCcw className="h-4 w-4" aria-hidden />
                  Refresh
                </button>
                <button
                  type="button"
                  data-testid="review-alerts"
                  onClick={handleNotification}
                  className="grid h-10 w-10 place-items-center rounded-full border border-[#d9e0ea] bg-white text-[#111827] transition hover:border-[#f48120] hover:bg-[#fff4ec]"
                  aria-label="Review alerts"
                >
                  <Bell className="h-4 w-4" aria-hidden />
                </button>
                <button
                  type="button"
                  data-testid="user-menu"
                  onClick={() => setNotice("Signed in as Alex. Enterprise agent governance workspace is active.")}
                  className="grid h-10 w-10 place-items-center rounded-full bg-[#111827] text-sm font-semibold text-white"
                  aria-label="Open user menu"
                >
                  AS
                </button>
              </div>
            </div>
          </header>

          <div className="flex flex-col gap-5 p-4 sm:p-6">
            <section id="overview" className="scroll-mt-28 overflow-hidden rounded-lg border border-[#d9e0ea] bg-white p-5 shadow-[0_18px_60px_rgba(15,23,42,0.08)]">
              <div className="flex flex-col gap-6 xl:flex-row xl:items-stretch">
                <div className="min-w-0 flex-1">
                  <div className="inline-flex items-center gap-2 rounded-full border border-[#fec89a] bg-[#fff4ec] px-3 py-1 text-xs font-semibold text-[#c4550c]">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden />
                    Sentinel Grid AI
                  </div>
                  <h1 className="mt-5 max-w-4xl text-4xl font-semibold text-[#111827] md:text-6xl">
                    Mission control for enterprise AI agents.
                  </h1>
                  <p className="mt-4 max-w-3xl text-lg leading-8 text-[#4b5563]">
                    Govern thousands of agents by mapping identity, permissions, memory, browser access, MCP tools, workflows, and cost from one Cloudflare-style control plane.
                  </p>
                </div>
                <div className="relative min-h-[250px] overflow-hidden rounded-lg bg-[#111827] p-5 text-white xl:w-[380px] xl:shrink-0">
                  <div className="absolute inset-0 bg-[linear-gradient(135deg,#f48120_0%,#2563eb_58%,#0f172a_100%)] opacity-95" />
                  <div className="absolute -right-16 -top-16 h-44 w-44 rounded-full border border-white/20" />
                  <div className="absolute bottom-4 right-4 h-28 w-52 rounded-lg border border-white/20 bg-white/10 backdrop-blur" />
                  <div className="relative">
                    <p className="text-sm font-semibold text-white/85">Agentic Internet Governance</p>
                    <div className="mt-8 grid grid-cols-1 gap-3">
                      {[
                        ["Agents SDK", Workflow],
                        ["AI Gateway", Brain],
                        ["Browser Run", Globe2],
                        ["Sandboxes", Boxes],
                      ].map(([label, Icon]) => {
                        const TypedIcon = Icon as LucideIcon;
                        return (
                          <div key={label as string} className="flex items-center justify-between rounded-md border border-white/20 bg-white/10 px-3 py-2 text-sm font-semibold">
                            <span>{label as string}</span>
                            <TypedIcon className="h-4 w-4" aria-hidden />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
              <MetricCard label="Discovered agents" value={agentRecords.length.toLocaleString()} detail="Mapped across Workers, Durable Objects, Workflows, Browser Run, and Sandboxes." icon={Bot} />
              <MetricCard label="High-risk agents" value={highRiskCount.toString()} detail="Agents with broad access, risky memory, or unbounded tool authority." icon={ShieldAlert} />
              <MetricCard label="Sensitive memories" value={sensitiveMemoryCount.toString()} detail="PII, credentials, and customer data found in persistent agent state." icon={MemoryStick} />
              <MetricCard label="Tools governed" value={activeTools.toString()} detail="AI Gateway, Browser Run, MCP, Sandbox, Email, SQL, Payments, and Workflows." icon={ServerCog} />
            </section>

            <section className="grid grid-cols-1 gap-5 2xl:grid-cols-[minmax(0,1fr)_390px]">
              <div className="grid grid-cols-1 gap-5">
                <section id="inventory" className="scroll-mt-28">
                  <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <p className="text-sm font-semibold text-[#f48120]">Agent Inventory</p>
                      <h2 className="text-2xl font-semibold text-[#111827]">Every running agent, owner, tool, cost, and risk</h2>
                    </div>
                    <p className="text-sm font-semibold text-[#6b7280]">{filteredAgents.length} visible agents</p>
                  </div>
                  <InventoryTable records={filteredAgents} selectedId={selectedAgent.id} onSelect={handleSelect} />
                </section>

                <section className="grid grid-cols-1 gap-5 2xl:grid-cols-2">
                  <RiskEnginePanel
                    selectedAgent={selectedAgent}
                    findings={selectedFindings}
                    onQuarantine={handleQuarantine}
                    onApprovePolicy={handleApprovePolicy}
                  />
                  <MemoryInspector
                    selectedAgent={selectedAgent}
                    findings={selectedFindings}
                    onRotateCredentials={handleRotateCredentials}
                  />
                </section>

                <section className="grid grid-cols-1 gap-5 2xl:grid-cols-2">
                  <AttackSimulator
                    selectedAgent={selectedAgent}
                    scenarioId={scenarioId}
                    setScenarioId={setScenarioId}
                    result={simulationResult}
                    onRun={handleRunSimulation}
                    onDownload={handleDownloadReport}
                  />
                  <IdentityGraph selectedAgent={selectedAgent} />
                </section>

                <section className="grid grid-cols-1 gap-5 2xl:grid-cols-2">
                  <CommunicationMap selectedAgent={selectedAgent} />
                  <CostIntelligence selectedAgent={selectedAgent} totalCost={totalCost} onSetBudget={handleBudgetAlert} />
                </section>
              </div>

              <aside className="grid grid-cols-1 content-start gap-5">
                <section className="rounded-lg border border-[#d9e0ea] bg-white p-5 shadow-[0_14px_40px_rgba(15,23,42,0.06)]">
                  <p className="text-sm font-semibold text-[#f48120]">Active workspace</p>
                  <p data-testid="workspace-notice" className="mt-2 text-sm font-semibold leading-6 text-[#111827]">{notice}</p>
                </section>

                <section className="rounded-lg border border-[#d9e0ea] bg-white p-5 shadow-[0_14px_40px_rgba(15,23,42,0.06)]">
                  <p className="text-sm font-semibold text-[#f48120]">Selected agent</p>
                  <h2 className="mt-2 text-2xl font-semibold text-[#111827]">{selectedAgent.name}</h2>
                  <p className="mt-2 text-sm leading-6 text-[#4b5563]">{selectedAgent.purpose}</p>
                  <div className="mt-4 grid grid-cols-1 gap-2">
                    {[
                      ["Owner", selectedAgent.owner, UserRoundCheck],
                      ["Runtime", selectedAgent.runtime, Code2],
                      ["Last seen", selectedAgent.lastSeen, Activity],
                      ["Memory", `${selectedAgent.memoryCount} items`, MemoryStick],
                    ].map(([label, value, Icon]) => {
                      const TypedIcon = Icon as LucideIcon;
                      return (
                        <div key={label as string} className="flex items-center gap-3 rounded-md border border-[#e5e7eb] bg-[#f8fafc] px-3 py-2">
                          <TypedIcon className="h-4 w-4 shrink-0 text-[#f48120]" aria-hidden />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold uppercase text-[#6b7280]">{label as string}</p>
                            <p className="truncate text-sm font-semibold text-[#111827]">{value as string}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                <section className="rounded-lg border border-[#d9e0ea] bg-white p-5 shadow-[0_14px_40px_rgba(15,23,42,0.06)]">
                  <p className="text-sm font-semibold text-[#f48120]">Permission surface</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {selectedAgent.permissions.map((permission) => (
                      <span key={permission} className="rounded-full border border-[#d9e0ea] bg-[#f8fafc] px-3 py-1 text-xs font-semibold text-[#374151]">
                        {permission}
                      </span>
                    ))}
                  </div>
                </section>

                <Timeline events={timeline} />

                <section className="rounded-lg border border-[#111827] bg-[#111827] p-5 text-white shadow-[0_14px_40px_rgba(15,23,42,0.16)]">
                  <Shield className="h-5 w-5 text-[#f48120]" aria-hidden />
                  <p className="mt-4 text-sm font-semibold">Zero Trust for autonomous agents.</p>
                  <p className="mt-2 text-xs leading-5 text-white/70">Discover identities, restrict tools, inspect state, simulate attacks, and govern spend before agents become shadow infrastructure.</p>
                  <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-white/80">
                    <Eye className="h-4 w-4" aria-hidden />
                    Sentinel Grid AI concept
                  </div>
                </section>
              </aside>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
