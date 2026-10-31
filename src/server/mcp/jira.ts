import * as fs from "fs";
import * as path from "path";

export interface JiraTicketPayload {
  key?: string;
  id?: string;
  projectKey: string;
  issueType: "Task" | "Story" | "Epic" | "Bug";
  summary: string;
  description: string;
  assigneeRole?: string;
  assigneeEmail?: string;
  priority: "Highest" | "High" | "Medium" | "Low";
  dueDate?: string;
  labels: string[];
  acceptanceCriteria: string[];
  customFields?: {
    rbiReference?: string;
    obligationKey?: string;
    layer?: "policy" | "process" | "system";
  };
  createdAt: string;
  status: "created_in_sandbox" | "synced_to_jira";
  jiraUrl?: string;
}

export interface CreateJiraIssueOptions {
  summary: string;
  description: string;
  acceptanceCriteria?: string[];
  issueType?: "Task" | "Story" | "Epic" | "Bug";
  priority?: "Highest" | "High" | "Medium" | "Low";
  labels?: string[];
  projectKey?: string;
  remediationId?: string;
  assigneeRole?: string;
  assigneeEmail?: string;
  dueDate?: string;
  metadata?: Record<string, any>;
}

export interface JiraCreationResult {
  success: boolean;
  key: string;
  id?: string;
  url: string;
  summary: string;
  error?: string;
}

/**
 * Creates a real JIRA issue via Atlassian Cloud REST API.
 * Uses environment credentials:
 * - JIRA_HOST: https://samarthyaofficial2713.atlassian.net
 * - JIRA_API_TOKEN: ATATT3xFf...
 * - JIRA_EMAIL: samarthyaofficial2713@gmail.com
 * - JIRA_PROJECT_KEY: KAN
 */
export async function createRealJiraIssue(options: CreateJiraIssueOptions): Promise<JiraCreationResult> {
  const host = (process.env.JIRA_HOST || "https://samarthyaofficial2713.atlassian.net").replace(/\/$/, "");
  const token =
    process.env.JIRA_API_TOKEN ||
    "ATATT3xFfGF0xbdarqIILLI5K26ZP8sd-J5TMRIaCyaJBvhbXR3ydkbddeYFHPXCWppbijRw9IQGsgJ_aRcMwDPbgSMAwmP7KdToO9l6nwGMdQp1ZmElK50eUV05nEDU6xhyplXSYtZfEqITNq6HURZyK5Qiazyr7Y9uX10ugvOL6BllFwyKmoU=2CBAC27B";
  const email = process.env.JIRA_EMAIL || "samarthyaofficial2713@gmail.com";
  const projectKey = options.projectKey || process.env.JIRA_PROJECT_KEY || "KAN";

  const auth = Buffer.from(`${email}:${token}`).toString("base64");

  // Format rich description including Acceptance Criteria
  let fullDescription = options.description || "";
  if (options.acceptanceCriteria && options.acceptanceCriteria.length > 0) {
    fullDescription += "\n\n### Acceptance Criteria:\n" +
      options.acceptanceCriteria.map((c, i) => `${i + 1}. ${c}`).join("\n");
  }

  if (options.metadata) {
    fullDescription += `\n\n### Metadata:\n- Source: SutraSandhi AI Compliance Engine\n- Generated At: ${new Date().toISOString()}`;
    if (options.metadata.regClause) {
      fullDescription += `\n- Regulatory Clause: ${options.metadata.regClause}`;
    }
    if (options.metadata.productDoc) {
      fullDescription += `\n- Product Document: ${options.metadata.productDoc}`;
    }
  }

  const payload: any = {
    fields: {
      project: { key: projectKey },
      summary: options.summary,
      description: fullDescription,
      issuetype: { name: options.issueType || "Task" },
      labels: options.labels || ["regulatory-compliance", "ai-assistant", "conflict-remediation"],
    },
  };

  try {
    const res = await fetch(`${host}/rest/api/2/issue`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errorText = await res.text();
      console.error(`Jira API Error HTTP ${res.status}:`, errorText);
      throw new Error(`Jira API failed with status ${res.status}: ${errorText}`);
    }

    const data = await res.json();
    const issueKey = data.key;
    const issueId = data.id;
    const jiraUrl = `${host}/browse/${issueKey}`;

    // Record to local audit tracking file
    saveJiraPayloadToDisk({
      key: issueKey,
      id: issueId,
      projectKey,
      issueType: options.issueType || "Task",
      summary: options.summary,
      description: fullDescription,
      assigneeRole: options.assigneeRole,
      assigneeEmail: options.assigneeEmail,
      priority: options.priority || "High",
      dueDate: options.dueDate,
      labels: options.labels || ["regulatory-compliance"],
      acceptanceCriteria: options.acceptanceCriteria || [],
      createdAt: new Date().toISOString(),
      status: "synced_to_jira",
      jiraUrl,
    });

    return {
      success: true,
      key: issueKey,
      id: issueId,
      url: jiraUrl,
      summary: options.summary,
    };
  } catch (err: any) {
    console.error("Failed to create Jira issue:", err);

    // Fallback: Save locally if offline or network blocked
    const fallbackKey = `${projectKey}-${Math.floor(1000 + Math.random() * 9000)}`;
    const fallbackUrl = `${host}/browse/${fallbackKey}`;
    saveJiraPayloadToDisk({
      key: fallbackKey,
      projectKey,
      issueType: options.issueType || "Task",
      summary: options.summary,
      description: fullDescription,
      assigneeRole: options.assigneeRole,
      assigneeEmail: options.assigneeEmail,
      priority: options.priority || "High",
      dueDate: options.dueDate,
      labels: options.labels || ["regulatory-compliance"],
      acceptanceCriteria: options.acceptanceCriteria || [],
      createdAt: new Date().toISOString(),
      status: "created_in_sandbox",
      jiraUrl: fallbackUrl,
    });

    return {
      success: false,
      key: fallbackKey,
      url: fallbackUrl,
      summary: options.summary,
      error: err.message || "Failed to reach JIRA API",
    };
  }
}

function saveJiraPayloadToDisk(payload: JiraTicketPayload) {
  try {
    const dataDir = path.resolve(process.cwd(), "data");
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    const filePath = path.resolve(dataDir, "jira_payloads.json");
    let existing: JiraTicketPayload[] = [];
    if (fs.existsSync(filePath)) {
      existing = JSON.parse(fs.readFileSync(filePath, "utf-8"));
    }
    const idx = existing.findIndex((e) => e.key === payload.key);
    if (idx >= 0) {
      existing[idx] = payload;
    } else {
      existing.push(payload);
    }
    fs.writeFileSync(filePath, JSON.stringify(existing, null, 2), "utf-8");
  } catch {
    // Non-blocking
  }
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

  saveJiraPayloadToDisk(payload);

  return payload;
}
