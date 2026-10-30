import fs from "fs";
import path from "path";

export interface JiraTicketPayload {
  key?: string;
  projectKey: string;
  issueType: "Task" | "Story" | "Epic";
  summary: string;
  description: string;
  assigneeRole: string;
  assigneeEmail: string;
  priority: "Highest" | "High" | "Medium" | "Low";
  dueDate: string;
  labels: string[];
  acceptanceCriteria: string[];
  customFields: {
    rbiReference: string;
    obligationKey: string;
    layer: "policy" | "process" | "system";
  };
  createdAt: string;
  status: "created_in_sandbox" | "synced_to_jira";
}

export function generateJiraPayload(params: {
  remediationId: string;
  title: string;
  ownerRole: string;
  ownerEmail: string;
  dueDate: string;
  layer: "policy" | "process" | "system";
  obligationKey: string;
  rbiReference: string;
  acceptanceCriteria: string[];
}): JiraTicketPayload {
  const payload: JiraTicketPayload = {
    key: `REG-${params.remediationId.replace(/[^0-9]/g, "").slice(0, 4) || "1001"}`,
    projectKey: "REG",
    issueType: params.layer === "system" ? "Story" : "Task",
    summary: `[Regulatory ECL-2026] ${params.title}`,
    description: `### Regulatory Change Work Item\n**Mandatory RBI Requirement:** ${params.rbiReference}\n**Obligation Key:** ${params.obligationKey}\n**Impact Layer:** ${params.layer.toUpperCase()}\n\n### Scope & Remediation\nExecute required adjustments before statutory deadline ${params.dueDate}.\n\n### Acceptance Criteria:\n${params.acceptanceCriteria.map((c, i) => `${i + 1}. ${c}`).join("\n")}`,
    assigneeRole: params.ownerRole,
    assigneeEmail: params.ownerEmail,
    priority: "High",
    dueDate: params.dueDate,
    labels: ["regulatory-change", "ecl-2026", "rbi-compliance", params.layer],
    acceptanceCriteria: params.acceptanceCriteria,
    customFields: {
      rbiReference: params.rbiReference,
      obligationKey: params.obligationKey,
      layer: params.layer,
    },
    createdAt: new Date().toISOString(),
    status: "created_in_sandbox",
  };

  // Offline Sandbox Fallback: append to data/jira_payloads.json
  try {
    const filePath = path.resolve(process.cwd(), "data", "jira_payloads.json");
    let existing: JiraTicketPayload[] = [];
    if (fs.existsSync(filePath)) {
      existing = JSON.parse(fs.readFileSync(filePath, "utf-8"));
    }
    // Update or append
    const idx = existing.findIndex((e) => e.key === payload.key);
    if (idx >= 0) {
      existing[idx] = payload;
    } else {
      existing.push(payload);
    }
    fs.writeFileSync(filePath, JSON.stringify(existing, null, 2), "utf-8");
  } catch {
    // Non-blocking file fallback
  }

  return payload;
}

