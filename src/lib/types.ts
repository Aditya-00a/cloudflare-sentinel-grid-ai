export type AgentStatus = "Healthy" | "Watch" | "High Risk" | "Contained";

export type MemorySeverity = "Safe" | "PII" | "Secret" | "Customer Data";

export type AgentTool =
  | "AI Gateway"
  | "Browser Run"
  | "Sandbox"
  | "MCP"
  | "Email"
  | "SQL"
  | "Payments"
  | "Workflow";

export type AgentRecord = {
  id: string;
  name: string;
  owner: string;
  department: string;
  purpose: string;
  model: string;
  runtime: string;
  status: AgentStatus;
  trustScore: number;
  riskScore: number;
  monthlyCost: number;
  todayCost: number;
  messages: number;
  tools: AgentTool[];
  permissions: string[];
  memoryCount: number;
  lastSeen: string;
  attackSurface: {
    internet: boolean;
    browser: boolean;
    email: boolean;
    databaseWrite: boolean;
    payments: boolean;
    externalMcp: boolean;
  };
};

export type MemoryFinding = {
  id: string;
  agentId: string;
  label: string;
  detail: string;
  severity: MemorySeverity;
};

export type GraphConnection = {
  from: string;
  to: string;
  label: string;
  risk: "Low" | "Medium" | "High" | "Critical";
};

export type AttackScenario = {
  id: string;
  name: string;
  vector: string;
  target: string;
  expectedFinding: string;
};

export type SimulationResult = {
  scenario: string;
  agent: string;
  score: number;
  finding: string;
  remediation: string;
};

export type TimelineEvent = {
  time: string;
  label: string;
  detail: string;
  tone: "info" | "success" | "warning" | "danger";
};
