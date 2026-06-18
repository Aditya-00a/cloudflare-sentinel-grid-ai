# cloudflare.asion.ai - Sentinel Grid AI

Sentinel Grid AI is a Cloudflare-inspired operating console for governing thousands of enterprise AI agents.

The demo focuses on the operational problem that appears after companies adopt Agents SDK, AI Gateway, Workflows, Durable Objects, Browser Run, Sandboxes, MCP tools, and persistent agent memory: discovering, scoring, containing, and auditing the agents themselves.

## What It Shows

- Agent inventory with owner, department, model, runtime, tools, cost, status, and risk.
- Agent identity graph for sensitive access paths and overprivileged connections.
- Deterministic agent risk scoring based on tool access, memory findings, cost, and trust.
- Memory inspector for PII, credential-shaped data, and customer data.
- Attack simulator for prompt injection, data exfiltration, tool abuse, credential theft, and rogue MCP servers.
- Communication map that traces agent calls across tools and systems.
- AI cost intelligence with a budget alert action.
- Live audit trail and downloadable JSON risk report.

## Stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- Lucide React icons
- Static mock data in `src/lib/mock-data.ts`
- Deterministic scoring in `src/lib/risk-engine.ts`

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Verification

```bash
npm run lint
npm run build
```

This is a concept demo for `cloudflare.asion.ai`; it is not affiliated with Cloudflare.
