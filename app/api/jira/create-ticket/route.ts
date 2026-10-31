import { NextResponse } from "next/server";
import { createRealJiraIssue } from "@/src/server/mcp/jira";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      summary,
      description,
      acceptanceCriteria = [],
      issueType = "Task",
      priority = "High",
      labels = ["regulatory-compliance", "conflict-remediation"],
      metadata = {},
    } = body;

    if (!summary) {
      return NextResponse.json({ error: "Summary is required to create a Jira ticket." }, { status: 400 });
    }

    const result = await createRealJiraIssue({
      summary,
      description: description || "Regulatory policy conflict identified during automated compliance audit.",
      acceptanceCriteria,
      issueType,
      priority,
      labels,
      metadata,
    });

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          error: result.error || "Failed to create issue in Jira Cloud",
          key: result.key,
          url: result.url,
          summary: result.summary,
        },
        { status: 502 }
      );
    }

    return NextResponse.json(result, { status: 201 });
  } catch (err: any) {
    console.error("API /api/jira/create-ticket error:", err);
    return NextResponse.json(
      { success: false, error: err.message || "Internal server error creating Jira ticket" },
      { status: 500 }
    );
  }
}

