export type Role =
  | "Compliance Analyst"
  | "Product Owner"
  | "Admin"
  | "Compliance Officer"
  | "Auditor";

export type Action =
  | "view_corpus"
  | "view_lineage"
  | "view_products"
  | "view_audit"
  | "view_eval"
  | "confirm_impact"
  | "edit_policy_redline"
  | "hitl_approve"
  | "trigger_pipeline"
  | "auto_fix_alert"
  | "create_snapshot"
  | "restore_snapshot"
  | "close_assessment"
  | "verify_audit_chain";

const ROLE_PERMISSIONS: Record<Role, Set<Action>> = {
  "Auditor": new Set([
    "view_corpus",
    "view_lineage",
    "view_products",
    "view_audit",
    "view_eval",
    "verify_audit_chain",
  ]),

  "Compliance Analyst": new Set([
    "view_corpus",
    "view_lineage",
    "view_products",
    "view_audit",
    "view_eval",
    "confirm_impact",
    "edit_policy_redline",
    "verify_audit_chain",
  ]),

  "Product Owner": new Set([
    "view_corpus",
    "view_lineage",
    "view_products",
    "view_audit",
    "view_eval",
    "confirm_impact",
    "edit_policy_redline",
    "verify_audit_chain",
  ]),

  "Compliance Officer": new Set([
    "view_corpus",
    "view_lineage",
    "view_products",
    "view_audit",
    "view_eval",
    "confirm_impact",
    "edit_policy_redline",
    "hitl_approve",
    "auto_fix_alert",
    "close_assessment",
    "verify_audit_chain",
  ]),

  "Admin": new Set([
    "view_corpus",
    "view_lineage",
    "view_products",
    "view_audit",
    "view_eval",
    "confirm_impact",
    "edit_policy_redline",
    "hitl_approve",
    "trigger_pipeline",
    "auto_fix_alert",
    "create_snapshot",
    "restore_snapshot",
    "close_assessment",
    "verify_audit_chain",
  ]),
};

export function can(role: Role, action: Action): boolean {
  const permissions = ROLE_PERMISSIONS[role];
  if (!permissions) return false;
  return permissions.has(action);
}

export function assertPermission(role: Role, action: Action): void {
  if (!can(role, action)) {
    throw new Error(`Forbidden: Role '${role}' lacks permission for '${action}'.`);
  }
}

