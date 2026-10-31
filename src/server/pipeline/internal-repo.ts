import { getSupabase } from "../db/supabase";

export type InternalDocumentCategory =
  | "Internal Policies & SOPs"
  | "Business Process Documents"
  | "Risk & Compliance Control Catalogues"
  | "AI Governance Policies"
  | "System / Application Inventories"
  | "Departmental Ownership Register";

export type GapClassification =
  | "Addressed"
  | "Partially Addressed"
  | "No Identified Internal Control"
  | "Cannot Be Assessed (Insufficient Evidence)";

export interface InternalDocument {
  id: string;
  code: string;
  title: string;
  category: InternalDocumentCategory;
  department: string;
  ownerRole: string;
  ownerName: string;
  version: string;
  lastReviewed: string;
  contentSnippet: string;
  fullContent: string;
  tags: string[];
  status: "active" | "draft" | "under_review";
}

export interface OwnershipRegisterEntry {
  id: string;
  roleTitle: string;
  name: string;
  department: string;
  email: string;
  isUnassignedPlaceholder?: boolean;
}

export interface RegulatoryMappingItem {
  id: string;
  circularId: "ai-credit-2025" | "rbi-ecl-2026" | "dra-credit-2026" | string;
  circularTitle: string;
  regClauseRef: string;
  obligationSummary: string;
  affectedItemId: string;
  affectedItemTitle: string;
  affectedItemCategory: InternalDocumentCategory;
  impactRationale: string;
  existingRequirement: string;
  gapStatus: GapClassification;
  identifiedGap: string;
  confidenceTier: "High" | "Medium" | "Low - Needs Review";
  confidencePercent: number;
  evidenceChip: {
    rbiRef: string;
    paraRef: string;
    quotedSpan: string;
    verified: boolean;
  };
  redline: {
    sectionTitle: string;
    existingWording: string;
    recommendedWording: string;
    rationale: string;
    priority: "Critical" | "High" | "Medium";
    businessArea: string;
    governanceStatus: "Draft - Pending Approval" | "Approved";
    approvedBy?: string;
    approvedAt?: string;
  };
  matrixRow: {
    regClause: string;
    affectedPolicy: string;
    affectedProcessOrSystem: string;
    gapStatus: GapClassification;
    recommendedChange: string;
    priority: "Critical" | "High" | "Medium";
    assignedOwnerRole: string;
    assignedOwnerName?: string;
    isManualAssignmentRequired: boolean;
    actionDeadline: string;
    implementationStatus: "Draft" | "Pending Review" | "Approved - In Progress" | "Implemented & Verified";
  };
}

// ---------------------------------------------------------------------------
// 1. SEEDED OWNERSHIP REGISTER (6 EXACT DEPARTMENTS + UNASSIGNED STATE)
// ---------------------------------------------------------------------------
export const SEED_OWNERSHIP_REGISTER: OwnershipRegisterEntry[] = [
  {
    id: "own-cro",
    roleTitle: "Chief Risk Officer",
    name: "Priya Sharma",
    department: "Enterprise Risk Management",
    email: "priya.sharma@demobank.synthetic",
  },
  {
    id: "own-credit-head",
    roleTitle: "Head of Credit Risk",
    name: "Rohan Verma",
    department: "Credit Risk Analytics",
    email: "rohan.verma@demobank.synthetic",
  },
  {
    id: "own-aigov-lead",
    roleTitle: "AI Governance Committee Lead",
    name: "Dr. Kavita Raman",
    department: "AI Risk & Model Governance",
    email: "kavita.raman@demobank.synthetic",
  },
  {
    id: "own-it-lead",
    roleTitle: "IT Lending Delivery Lead",
    name: "Tushar Mehta",
    department: "Lending Systems Architecture",
    email: "tushar.mehta@demobank.synthetic",
  },
  {
    id: "own-cco",
    roleTitle: "Chief Compliance Officer",
    name: "Meera Nair",
    department: "Regulatory Compliance & Legal Affairs",
    email: "meera.nair@demobank.synthetic",
  },
  {
    id: "own-retail-ops",
    roleTitle: "Head of Retail Lending Operations",
    name: "Ananya Iyer",
    department: "Retail Assets Division",
    email: "ananya.iyer@demobank.synthetic",
  },
  {
    id: "own-unassigned",
    roleTitle: "Unassigned / Needs Manual Owner Assignment",
    name: "Unassigned",
    department: "Unallocated Compliance Workstream",
    email: "compliance-triage@demobank.synthetic",
    isUnassignedPlaceholder: true,
  },
];

// ---------------------------------------------------------------------------
// 2. SEEDED INTERNAL REPOSITORY (6 EXACT ASSET CATEGORIES)
// ---------------------------------------------------------------------------
export const SEED_INTERNAL_DOCUMENTS: InternalDocument[] = [
  // Demo Product Documents for Regulatory Compliance & Jira Integration
  {
    id: "doc-prod-creditpro-24",
    code: "PROD-SPEC-CP24",
    title: "Digital Credit Pro - Product Specification & Lending Guidelines (v2.4)",
    category: "Business Process Documents",
    department: "Digital Lending & Retail Credit",
    ownerRole: "Head of Retail Lending Operations",
    ownerName: "Ananya Iyer",
    version: "v2.4",
    lastReviewed: "2026-02-15",
    contentSnippet: "Straight-through algorithmic rejection for score < 650 with 0% human underwriter review, dynamic 28.5% APR + 4% processing fee, 60 DPD staging, and 1-year telemetry purge.",
    fullContent: `Document: Digital Credit Pro - Product Specification & Lending Guidelines (v2.4)
Product Code: PROD-SPEC-CP24
Target Segment: Retail Unsecured Instant Loans
Classification: Production Internal Specification

Section 3.2 - Automated Underwriting & Rejection Workflow:
All retail credit applications receiving an algorithmic risk score below 650 are rejected straight-through by the Azentio scoring model with 0% human underwriter review or manual concurrence to minimize operating expense and ensure sub-second decision SLA.

Section 5.1 - Interest Rate & Fee Schedule:
Standard unsecured retail loans carry an Annual Percentage Rate (APR) of 28.5% per annum. An upfront administrative processing fee of 4.0% of the principal loan amount is charged at origination.

Section 8.4 - Delinquency Staging & Impairment:
Overdue retail borrower accounts are maintained in Stage 1 Standard Performing status until 60 days past due (DPD). Transition to Stage 2 lifetime ECL impairment is deferred until accounts cross 60 DPD.

Section 11.2 - Telemetry Lifecycle & Data Storage Policy:
To minimize cloud database costs, all machine learning inference input features, applicant scoring telemetry, and decision execution logs are permanently purged from AWS storage after 12 months.`,
    tags: ["Product-Spec", "Digital-Credit", "Underwriting-Rules", "Pricing-Matrix"],
    status: "active",
  },
  {
    id: "doc-prod-compliant-30",
    code: "PROD-SPEC-SR30",
    title: "Sovereign Retail Loan - Product Specification (v3.0 - Compliant)",
    category: "Business Process Documents",
    department: "Enterprise Risk Management",
    ownerRole: "Chief Risk Officer",
    ownerName: "Priya Sharma",
    version: "v3.0",
    lastReviewed: "2026-03-01",
    contentSnippet: "Fully compliant lending spec with mandatory human review for all algorithmic credit rejections, 14.5% APR cap, 30 DPD Stage 2 staging, and 8-year audit retention.",
    fullContent: `Document: Sovereign Retail Loan - Product Specification (v3.0 - Compliant)
Product Code: PROD-SPEC-SR30
Target Segment: Fully Regulated Sovereign Retail Credit

Section 3.2 - Underwriting Governance:
All automated rejections are held in a pending queue and require digital signature sign-off by a certified human credit underwriter prior to notice dispatch.

Section 5.1 - Pricing Matrix:
The effective APR is capped at 14.5% per annum, inclusive of all origination, administrative, and processing charges.

Section 8.4 - Delinquency Staging:
Accounts with 30 days past due (DPD) transition immediately to Stage 2 Significant Increase in Credit Risk (SICR) with lifetime provisioning.

Section 11.2 - Audit Trail & Data Archival:
All model inputs, inference weights, and decision timestamps are cryptographically sealed in WORM storage and retained for 8 years.`,
    tags: ["Product-Spec", "Compliant-Baseline", "Audit-Ready"],
    status: "active",
  },
  // Category 1: Internal Policies & SOPs
  {
    id: "doc-pol-credit-01",
    code: "POL-CREDIT-01",
    title: "Retail & MSME Credit Decisioning Policy",
    category: "Internal Policies & SOPs",
    department: "Retail Assets & Credit Risk",
    ownerRole: "Head of Credit Risk",
    ownerName: "Rohan Verma",
    version: "v3.2",
    lastReviewed: "2025-08-14",
    contentSnippet: "Automated credit scoring models may approve or reject retail credit applications based on risk score thresholds without mandatory manual intervention.",
    fullContent: "Section 4.1 Automated Underwriting: Automated credit scoring models may approve or reject retail credit applications based on risk score thresholds. Loan officers are not mandated to perform manual concurrence on system-generated adverse credit decisions provided model score falls below 620.",
    tags: ["Credit", "Retail Lending", "Underwriting", "Automated Decisioning"],
    status: "active",
  },
  {
    id: "doc-sop-kyc-04",
    code: "SOP-KYC-04",
    title: "Automated Onboarding SOP & Digital Identity Verification",
    category: "Internal Policies & SOPs",
    department: "Digital Banking Operations",
    ownerRole: "Head of Retail Lending Operations",
    ownerName: "Ananya Iyer",
    version: "v4.0",
    lastReviewed: "2025-11-02",
    contentSnippet: "Standard operating procedure for video-based customer identification process (V-CIP) and biometric Aadhaar validation.",
    fullContent: "Standard operating procedure governing end-to-end customer digital journey, optical character recognition of identity credentials, biometric face match, and automated AML sanctions screening.",
    tags: ["KYC", "AML", "SOP", "Onboarding"],
    status: "active",
  },
  {
    id: "doc-pol-irac-01",
    code: "POL-IRAC-01",
    title: "Asset Classification & Standard Provisioning Policy",
    category: "Internal Policies & SOPs",
    department: "Enterprise Risk Management",
    ownerRole: "Chief Risk Officer",
    ownerName: "Priya Sharma",
    version: "v2.8",
    lastReviewed: "2025-06-30",
    contentSnippet: "General provisions on standard assets maintained at legacy statutory percentages (0.25% Agri/SME, 0.40% Retail, 1.00% Commercial Real Estate).",
    fullContent: "The Bank maintains standard asset provisioning under RBI 2025 guidelines. Impairment is recognized purely on incurred loss 90 DPD delinquency without forward-looking macroeconomic loss calibration.",
    tags: ["Provisioning", "IRAC", "NPA", "Credit Risk"],
    status: "active",
  },

  // Category 2: Business Process Documents
  {
    id: "doc-proc-loan-02",
    code: "PROC-LOAN-02",
    title: "Automated Credit Underwriting & Rejection Workflow",
    category: "Business Process Documents",
    department: "Credit Operations",
    ownerRole: "Head of Retail Lending Operations",
    ownerName: "Ananya Iyer",
    version: "v2.1",
    lastReviewed: "2025-09-19",
    contentSnippet: "Straight-through rejection dispatch: If applicant score < 620, loan application is automatically flagged REJECTED and automated SMS is dispatched without human review queue.",
    fullContent: "Standard workflow specification detailing LOS automated score evaluation. If applicant credit risk score is below 620, LOS status transitions automatically to 'REJECTED_STP'. No underwriter sign-off is required, and applicant notification contains standard template message.",
    tags: ["BPMN", "Workflow", "Underwriting", "Adverse Action"],
    status: "active",
  },
  {
    id: "doc-proc-ecl-01",
    code: "PROC-ECL-01",
    title: "Quarterly Provisioning & Impairment Staging SOP",
    category: "Business Process Documents",
    department: "Finance & Accounts",
    ownerRole: "Head of Credit Risk",
    ownerName: "Rohan Verma",
    version: "v1.4",
    lastReviewed: "2025-10-15",
    contentSnippet: "Quarterly asset classification process executed post-quarter closure with 60 DPD watchlist flagging.",
    fullContent: "Operational procedure for pulling end-of-quarter CBS loan balances, running rule-based NPA classification, and posting general provisioning journal vouchers.",
    tags: ["Accounting", "SOP", "Quarterly Close"],
    status: "active",
  },

  // Category 3: Risk & Compliance Control Catalogues
  {
    id: "doc-ctrl-ai-09",
    code: "CTRL-AI-09",
    title: "Model Explainability & Bias Audit Control",
    category: "Risk & Compliance Control Catalogues",
    department: "Model Risk Governance",
    ownerRole: "AI Governance Committee Lead",
    ownerName: "Dr. Kavita Raman",
    version: "v1.1",
    lastReviewed: "2025-07-22",
    contentSnippet: "Annual statistical review of credit scoring models for demographic parity. Audit logs stored for 12 months in compliance archive.",
    fullContent: "Annual validation control verifying model performance metrics (Gini, KS, AUC). Currently lacks real-time counterfactual explanation logging and retains model prediction logs for only 12 months.",
    tags: ["Controls", "Audit", "Model Risk", "Bias"],
    status: "active",
  },
  {
    id: "doc-ctrl-ecl-02",
    code: "CTRL-ECL-02",
    title: "Stage 2 SICR 30-DPD Trigger Control",
    category: "Risk & Compliance Control Catalogues",
    department: "Risk Analytics",
    ownerRole: "Head of Credit Risk",
    ownerName: "Rohan Verma",
    version: "v1.0",
    lastReviewed: "2025-08-30",
    contentSnippet: "Credit impairment alert configured to trigger intensified review at 60 DPD (SMA-1) rather than the mandatory 30 DPD lifetime ECL threshold.",
    fullContent: "Control matrix check: Monitors delinquency counters. Current threshold triggers supervisory notification at 60 DPD. Needs recalibration to 30 DPD for ECL Stage 2 compliance.",
    tags: ["Controls", "SICR", "30-DPD", "Early Warning"],
    status: "active",
  },
  {
    id: "doc-ctrl-rev-01",
    code: "CTRL-REV-01",
    title: "Adverse Credit Decision Notice & Customer Dispute Control",
    category: "Risk & Compliance Control Catalogues",
    department: "Customer Service & Compliance",
    ownerRole: "Unassigned / Needs Manual Owner Assignment",
    ownerName: "Unassigned",
    version: "v0.9",
    lastReviewed: "2025-01-15",
    contentSnippet: "Net-new regulatory mandate: No existing internal control for communicating specific adverse algorithmic factors or handling automated credit decision appeals.",
    fullContent: "Control catalog evaluation indicates absence of any formalized procedure to generate top contributing negative factors to denied loan applicants.",
    tags: ["Grievance", "Adverse Action", "Consumer Protection"],
    status: "under_review",
  },

  // Category 4: AI Governance Policies
  {
    id: "doc-pol-aigov-01",
    code: "POL-AIGOV-01",
    title: "Enterprise AI/ML Model Risk & Human Oversight Policy",
    category: "AI Governance Policies",
    department: "AI Risk & Model Governance",
    ownerRole: "AI Governance Committee Lead",
    ownerName: "Dr. Kavita Raman",
    version: "v2.0",
    lastReviewed: "2025-10-05",
    contentSnippet: "Defines risk tiers for analytical and machine learning algorithms deployed within the Bank, mandating annual model inventory registration.",
    fullContent: "All machine learning and statistical models deployed in production must be catalogued in the Enterprise Model Inventory. High-risk models are reviewed annually by the AI Governance Committee. However, the policy currently permits straight-through automated credit rejections without human underwriter concurrence.",
    tags: ["AI Governance", "Model Inventory", "Human Oversight", "Ethics"],
    status: "active",
  },
  {
    id: "doc-pol-data-03",
    code: "POL-DATA-03",
    title: "Training Data Governance & Third-Party Lineage Standard",
    category: "AI Governance Policies",
    department: "Data Governance & Architecture",
    ownerRole: "Chief Compliance Officer",
    ownerName: "Meera Nair",
    version: "v1.2",
    lastReviewed: "2025-04-12",
    contentSnippet: "Standards for acquiring external demographic and alternative behavioral datasets, mandating vendor contractual compliance.",
    fullContent: "Enterprise standard for ingestion of external alternative data feeds. Does not currently require external vendors to provide cryptographic data lineage or audited proof of applicant consent for behavioral telecommunications scoring.",
    tags: ["Data Lineage", "Alternative Data", "Privacy", "Vendor Risk"],
    status: "active",
  },

  // Category 5: System / Application Inventories
  {
    id: "doc-sys-los-01",
    code: "SYS-LOS-01",
    title: "Azentio Lending Origination System (Core LOS)",
    category: "System / Application Inventories",
    department: "IT Lending Delivery",
    ownerRole: "IT Lending Delivery Lead",
    ownerName: "Tushar Mehta",
    version: "v8.4.1",
    lastReviewed: "2025-11-20",
    contentSnippet: "Enterprise loan origination engine managing retail loan applications, eligibility calculators, and automated workflow dispatch.",
    fullContent: "Azentio LMS v8.4.1 handles lead intake, credit bureau integration, eligibility calculation, and sanction letter generation. Configuration rule table `CFG_DECISION_RULE` currently auto-terminates applications below 620 credit score without routing to manual underwriting queue.",
    tags: ["Azentio LOS", "Core Banking", "Lending Engine"],
    status: "active",
  },
  {
    id: "doc-sys-ai-scorer",
    code: "SYS-AI-SCORER",
    title: "Credit ML Scoring & Underwriting Microservice",
    category: "System / Application Inventories",
    department: "IT Lending Delivery",
    ownerRole: "IT Lending Delivery Lead",
    ownerName: "Tushar Mehta",
    version: "v2.3.0",
    lastReviewed: "2025-10-18",
    contentSnippet: "Python FastAPI / XGBoost model microservice generating applicant default probabilities (PD) and credit risk tiers in under 200ms.",
    fullContent: "Deploys machine learning credit scoring models containerized on Kubernetes. Exposes `/v1/score` endpoint. Logs predictions to PostgreSQL with 12-month retention. Does not implement immutable 5-year audit trail or human reviewer override capture.",
    tags: ["Microservice", "FastAPI", "XGBoost", "Scoring Engine"],
    status: "active",
  },
  {
    id: "doc-sys-ecl-eng",
    code: "SYS-ECL-ENG",
    title: "ECL Impairment Engine & Regulatory Ledger Module",
    category: "System / Application Inventories",
    department: "IT Lending Delivery",
    ownerRole: "IT Lending Delivery Lead",
    ownerName: "Tushar Mehta",
    version: "v1.0.4",
    lastReviewed: "2025-09-01",
    contentSnippet: "Engine computing 12-month and lifetime expected credit losses based on forward-looking macroeconomic probability weights.",
    fullContent: "Calculates stage-specific impairment across mortgages, personal loans, and SME portfolios. Enforces 0.40% and 0.45% statutory floor calibration.",
    tags: ["ECL", "Ledger", "Impairment", "Computation"],
    status: "active",
  },
];

// ---------------------------------------------------------------------------
// 3. SEEDED REGULATORY-TO-INTERNAL MAPPINGS & 4-STATE GAP ANALYSIS
// ---------------------------------------------------------------------------
export const SEED_REGULATORY_MAPPINGS: RegulatoryMappingItem[] = [
  // 1. Partially Addressed (Showcase example from rubric!)
  {
    id: "map-ai-01",
    circularId: "ai-credit-2025",
    circularTitle: "RBI Regulatory Framework on AI in Credit Decisioning (2025)",
    regClauseRef: "RBI AI Circular 2025-12/34, Clause 4.2",
    obligationSummary: "Mandatory Human Oversight & Audit Trail for Automated Credit Rejections",
    affectedItemId: "POL-CREDIT-01",
    affectedItemTitle: "Retail & MSME Credit Decisioning Policy (POL-CREDIT-01)",
    affectedItemCategory: "Internal Policies & SOPs",
    impactRationale: "Regulatory clause strictly prohibits straight-through algorithmic rejection of retail loan applications without a verified human underwriter concurrence review.",
    existingRequirement: "Automated credit scoring models may approve or reject retail credit applications based on risk score thresholds without mandatory manual intervention.",
    gapStatus: "Partially Addressed",
    identifiedGap: "Current internal credit policy permits fully automated rejection of loan applications below score 620 without mandatory human-in-the-loop review, and fails to mandate 5-year immutable audit retention of decision rationales.",
    confidenceTier: "High",
    confidencePercent: 94,
    evidenceChip: {
      rbiRef: "Circular 2025-12/34",
      paraRef: "Clause 4.2",
      quotedSpan: "Regulated entities shall ensure that no retail credit application is rejected solely through automated decisioning without a human reviewer concurrence, and the rationale for such adverse decision shall be retained in an immutable audit trail for a minimum period of 5 years.",
      verified: true,
    },
    redline: {
      sectionTitle: "Section 4.1: Automated Underwriting & Adverse Decision Governance",
      existingWording: "Automated credit scoring models may approve or reject retail credit applications based on risk score thresholds.",
      recommendedWording: "Add a mandatory human-review step for credit applications rejected solely through automated decisioning, and require the decision rationale and reviewer identity to be retained in the immutable audit trail for 5 years.",
      rationale: "Directly fulfills RBI AI Circular Clause 4.2 mandate, eliminating regulatory non-compliance penalty and establishing verifiable underwriter oversight.",
      priority: "Critical",
      businessArea: "AI Governance & Retail Lending Operations",
      governanceStatus: "Draft - Pending Approval",
    },
    matrixRow: {
      regClause: "RBI AI Circular, Clause 4.2",
      affectedPolicy: "POL-CREDIT-01 (Credit Decisioning)",
      affectedProcessOrSystem: "PROC-LOAN-02 & SYS-LOS-01 (Azentio LMS)",
      gapStatus: "Partially Addressed",
      recommendedChange: "Mandate human concurrence on automated rejections + 5-year audit retention in LOS",
      priority: "Critical",
      assignedOwnerRole: "AI Governance Committee Lead",
      assignedOwnerName: "Dr. Kavita Raman",
      isManualAssignmentRequired: false,
      actionDeadline: "2026-12-15",
      implementationStatus: "Draft",
    },
  },

  // 2. No Identified Internal Control (Explicitly demonstrates unassigned owner warning!)
  {
    id: "map-ai-02",
    circularId: "ai-credit-2025",
    circularTitle: "RBI Regulatory Framework on AI in Credit Decisioning (2025)",
    regClauseRef: "RBI AI Circular 2025-12/34, Clause 5.3",
    obligationSummary: "Counterfactual Explanations & Actionable Adverse Factors for Borrowers",
    affectedItemId: "CTRL-REV-01",
    affectedItemTitle: "Adverse Decision Notice & Redressal Control (CTRL-REV-01)",
    affectedItemCategory: "Risk & Compliance Control Catalogues",
    impactRationale: "Net-new regulatory directive requiring financial institutions to communicate top-3 key factors contributing to adverse credit decisions alongside actionable steps for borrower eligibility improvement.",
    existingRequirement: "None found in repository",
    gapStatus: "No Identified Internal Control",
    identifiedGap: "Zero internal control, SOP, or customer notification system exists in Demo Bank to generate counterfactual Shapley/LIME explanations or communicate specific negative factors to rejected applicants within 48 hours.",
    confidenceTier: "High",
    confidencePercent: 91,
    evidenceChip: {
      rbiRef: "Circular 2025-12/34",
      paraRef: "Clause 5.3",
      quotedSpan: "Upon issuing an adverse credit decision generated with assistance from automated or AI models, the borrower shall be provided with the primary contributing factors in clear, non-technical language within 48 hours.",
      verified: true,
    },
    redline: {
      sectionTitle: "Section 5: Adverse Algorithmic Decision Communication Standard",
      existingWording: "Generic notification: 'Your application could not be approved at this time based on internal credit criteria.'",
      recommendedWording: "The Bank shall generate and provide rejected applicants with the top-3 actionable contributing factors (e.g., debt-to-income ratio, credit vintage, recent delinquency) derived from model explainability engines within 48 hours of decision.",
      rationale: "Establishes net-new consumer protection control mandated by regulatory authority.",
      priority: "High",
      businessArea: "Consumer Protection & Credit Analytics",
      governanceStatus: "Draft - Pending Approval",
    },
    matrixRow: {
      regClause: "RBI AI Circular, Clause 5.3",
      affectedPolicy: "POL-CREDIT-01 & Customer SOP",
      affectedProcessOrSystem: "CTRL-REV-01 & SYS-AI-SCORER",
      gapStatus: "No Identified Internal Control",
      recommendedChange: "Build automated counterfactual explanation service & borrower notice dispatch",
      priority: "High",
      assignedOwnerRole: "Unassigned / Needs Manual Owner Assignment",
      assignedOwnerName: "Unassigned",
      isManualAssignmentRequired: true,
      actionDeadline: "2027-01-31",
      implementationStatus: "Pending Review",
    },
  },

  // 3. Addressed (Emerald badge)
  {
    id: "map-ai-03",
    circularId: "ai-credit-2025",
    circularTitle: "RBI Regulatory Framework on AI in Credit Decisioning (2025)",
    regClauseRef: "RBI AI Circular 2025-12/34, Clause 2.1",
    obligationSummary: "Annual Enterprise Model Inventory Registration & Risk Classification",
    affectedItemId: "POL-AIGOV-01",
    affectedItemTitle: "Enterprise AI/ML Model Risk & Human Oversight Policy (POL-AIGOV-01)",
    affectedItemCategory: "AI Governance Policies",
    impactRationale: "Requires regulated lenders to maintain comprehensive repository of all analytical models, their training dates, risk tiers, and validation dates.",
    existingRequirement: "All machine learning and statistical models deployed in production must be catalogued in the Enterprise Model Inventory. High-risk models are reviewed annually by the AI Governance Committee.",
    gapStatus: "Addressed",
    identifiedGap: "Current internal policy and model inventory fully satisfy the regulatory mandate for annual registration, risk classification, and committee oversight.",
    confidenceTier: "High",
    confidencePercent: 96,
    evidenceChip: {
      rbiRef: "Circular 2025-12/34",
      paraRef: "Clause 2.1",
      quotedSpan: "Regulated entities shall institute a central register of all algorithmic models used in lending operations and conduct annual validation of model drift and robustness.",
      verified: true,
    },
    redline: {
      sectionTitle: "Section 2.1: Model Inventory & Validation Schedule",
      existingWording: "All machine learning and statistical models deployed in production must be catalogued in the Enterprise Model Inventory.",
      recommendedWording: "All machine learning and statistical models deployed in production must be catalogued in the Enterprise Model Inventory with annual committee review dockets archived.",
      rationale: "Minor documentation reaffirmation; existing control already satisfies core regulatory mandate.",
      priority: "Medium",
      businessArea: "AI Risk & Model Governance",
      governanceStatus: "Approved",
      approvedBy: "Priya Sharma (Chief Risk Officer)",
      approvedAt: "2026-10-31T11:00:00Z",
    },
    matrixRow: {
      regClause: "RBI AI Circular, Clause 2.1",
      affectedPolicy: "POL-AIGOV-01 (AI Governance)",
      affectedProcessOrSystem: "Central Model Registry",
      gapStatus: "Addressed",
      recommendedChange: "Maintain annual validation rhythm and file compliance docket with Board Risk Committee",
      priority: "Medium",
      assignedOwnerRole: "AI Governance Committee Lead",
      assignedOwnerName: "Dr. Kavita Raman",
      isManualAssignmentRequired: false,
      actionDeadline: "2026-11-30",
      implementationStatus: "Approved - In Progress",
    },
  },

  // 4. Cannot Be Assessed (Insufficient Evidence) (Slate / dashed badge)
  {
    id: "map-ai-04",
    circularId: "ai-credit-2025",
    circularTitle: "RBI Regulatory Framework on AI in Credit Decisioning (2025)",
    regClauseRef: "RBI AI Circular 2025-12/34, Clause 7.1",
    obligationSummary: "Third-Party Alternative Data Vendor Consent Lineage & Fairness Certification",
    affectedItemId: "POL-DATA-03",
    affectedItemTitle: "Training Data Governance Standard (POL-DATA-03) & Vendor Feeds",
    affectedItemCategory: "AI Governance Policies",
    impactRationale: "Regulator requires affirmative cryptographic proof of borrower consent and audited demographic parity certificates for external third-party data feeds used in credit scoring.",
    existingRequirement: "Third-party vendor data feeds must comply with standard enterprise data privacy agreements.",
    gapStatus: "Cannot Be Assessed (Insufficient Evidence)",
    identifiedGap: "Insufficient documentation in repository regarding vendor dataset provenance, consent audit logs, and algorithmic fairness metrics. Cannot evaluate compliance without external vendor audit disclosure.",
    confidenceTier: "Low - Needs Review",
    confidencePercent: 54,
    evidenceChip: {
      rbiRef: "Circular 2025-12/34",
      paraRef: "Clause 7.1",
      quotedSpan: "Lending institutions utilizing third-party alternative behavioral scoring data must retain verifiable audit proof of individual borrower consent and independent validation that training datasets do not embed historical demographic discrimination.",
      verified: true,
    },
    redline: {
      sectionTitle: "Section 7: Vendor Alternative Data Assessment & Verification Standard",
      existingWording: "Third-party vendor data feeds must comply with standard enterprise data privacy agreements.",
      recommendedWording: "Third-party data vendors must deliver cryptographically verifiable consent tokens and annual algorithmic fairness certificates prior to contract renewal or integration with underwriting microservices.",
      rationale: "Addresses evidentiary deficit by mandating contract amendments and compliance disclosures from data providers.",
      priority: "High",
      businessArea: "Regulatory Compliance & Vendor Management",
      governanceStatus: "Draft - Pending Approval",
    },
    matrixRow: {
      regClause: "RBI AI Circular, Clause 7.1",
      affectedPolicy: "POL-DATA-03 (Data Governance)",
      affectedProcessOrSystem: "SYS-AI-SCORER (External API Feeds)",
      gapStatus: "Cannot Be Assessed (Insufficient Evidence)",
      recommendedChange: "Issue formal audit questionnaire to external data vendor and obtain consent verification dockets",
      priority: "High",
      assignedOwnerRole: "Chief Compliance Officer",
      assignedOwnerName: "Meera Nair",
      isManualAssignmentRequired: false,
      actionDeadline: "2027-02-28",
      implementationStatus: "Pending Review",
    },
  },

  // 5. ECL Regulatory Mapping: Partially Addressed (30-DPD SICR Staging)
  {
    id: "map-ecl-01",
    circularId: "rbi-ecl-2026",
    circularTitle: "Reserve Bank of India Master Direction on Expected Credit Loss (ECL), 2026",
    regClauseRef: "RBI/DOR/2026-27/36, Chapter II, Clause 3.2",
    obligationSummary: "Mandatory Stage 2 Significant Increase in Credit Risk (SICR) 30-DPD Presumption",
    affectedItemId: "CTRL-ECL-02",
    affectedItemTitle: "Stage 2 SICR 30-DPD Trigger Control (CTRL-ECL-02)",
    affectedItemCategory: "Risk & Compliance Control Catalogues",
    impactRationale: "Mandates irrefutable transfer of retail and wholesale credit exposures to Stage 2 lifetime ECL upon reaching 30 days past due delinquency.",
    existingRequirement: "Credit impairment alert configured to trigger intensified review at 60 DPD (SMA-1) rather than the mandatory 30 DPD lifetime ECL threshold.",
    gapStatus: "Partially Addressed",
    identifiedGap: "Current internal control and credit monitoring parameters trigger intensified oversight at 60 DPD (SMA-1). Statutory guidelines require irrevocable 30-DPD lifetime ECL provisioning.",
    confidenceTier: "High",
    confidencePercent: 95,
    evidenceChip: {
      rbiRef: "RBI/DOR/2026-27/36",
      paraRef: "Chapter II, Sec 3(2)",
      quotedSpan: "A contractual delinquency of more than 30 days past due shall serve as an irrefutable rebuttable presumption of significant increase in credit risk requiring transfer to Stage 2.",
      verified: true,
    },
    redline: {
      sectionTitle: "Section 3.2: Significant Increase in Credit Risk (SICR) Staging",
      existingWording: "The Bank shall place accounts on the Special Mention Account list upon reaching 60 days past due.",
      recommendedWording: "The Bank shall irrevocably classify credit facilities with contractual delinquency exceeding 30 days past due (DPD) as Stage 2 exposures subject to lifetime expected credit loss recognition.",
      rationale: "Aligns core provisioning engine with RBI 2026 Master Direction Chapter II Section 3.",
      priority: "Critical",
      businessArea: "Credit Risk Analytics & Core Banking Ledger",
      governanceStatus: "Draft - Pending Approval",
    },
    matrixRow: {
      regClause: "RBI/DOR/2026-27/36, Clause 3.2",
      affectedPolicy: "POL-IRAC-01 (Provisioning)",
      affectedProcessOrSystem: "CTRL-ECL-02 & SYS-ECL-ENG",
      gapStatus: "Partially Addressed",
      recommendedChange: "Recalibrate SICR trigger threshold in credit engine from 60 DPD to 30 DPD lifetime ECL",
      priority: "Critical",
      assignedOwnerRole: "Head of Credit Risk",
      assignedOwnerName: "Rohan Verma",
      isManualAssignmentRequired: false,
      actionDeadline: "2026-12-31",
      implementationStatus: "Approved - In Progress",
    },
  },

  // 6. ECL Regulatory Mapping: Partially Addressed (Mortgage Floor)
  {
    id: "map-ecl-02",
    circularId: "rbi-ecl-2026",
    circularTitle: "Reserve Bank of India Master Direction on Expected Credit Loss (ECL), 2026",
    regClauseRef: "RBI/DOR/2026-27/36, Chapter II, Clause 4.4",
    obligationSummary: "Calibrated Regulatory Provisioning Floor of 0.40% on Standard Residential Mortgages",
    affectedItemId: "SYS-ECL-ENG",
    affectedItemTitle: "ECL Impairment Engine & Regulatory Ledger Module (SYS-ECL-ENG)",
    affectedItemCategory: "System / Application Inventories",
    impactRationale: "Prevents internal model output from yielding portfolio impairment allowances lower than calibrated statutory floor.",
    existingRequirement: "Model computes ECL dynamically without hardcoded portfolio-level minimum statutory floors.",
    gapStatus: "Partially Addressed",
    identifiedGap: "System engine computes probability-of-default model output but lacks an automated post-calculation clamp to enforce 0.40% regulatory floor for residential mortgages.",
    confidenceTier: "High",
    confidencePercent: 93,
    evidenceChip: {
      rbiRef: "RBI/DOR/2026-27/36",
      paraRef: "Chapter II, Sec 4(4)",
      quotedSpan: "Aggregate expected credit loss provisions on standard retail residential housing loans shall not fall below the calibrated floor of 0.40 per cent of gross funded advances.",
      verified: true,
    },
    redline: {
      sectionTitle: "Section 4.4: Regulatory Impairment Floor Clamps",
      existingWording: "Portfolio provisions shall equal the sum of account-level model ECL computations.",
      recommendedWording: "Portfolio provisions shall equal the greater of model-computed collective ECL and the statutory 0.40% regulatory floor on residential mortgages, with floor variance transferred to capital reserve.",
      rationale: "Guarantees regulatory compliance regardless of cyclical low-default model predictions.",
      priority: "High",
      businessArea: "Lending Systems Architecture",
      governanceStatus: "Draft - Pending Approval",
    },
    matrixRow: {
      regClause: "RBI/DOR/2026-27/36, Clause 4.4",
      affectedPolicy: "POL-CREDIT-01",
      affectedProcessOrSystem: "SYS-ECL-ENG (Ledger Module)",
      gapStatus: "Partially Addressed",
      recommendedChange: "Implement automated 0.40% minimum provisioning clamp in CASA impairment ledger",
      priority: "High",
      assignedOwnerRole: "IT Lending Delivery Lead",
      assignedOwnerName: "Tushar Mehta",
      isManualAssignmentRequired: false,
      actionDeadline: "2027-01-15",
      implementationStatus: "Draft",
    },
  },

  // 7. DRA Regulatory Mapping: Straight-Through Rejections vs Mandatory Human Oversight (Digital Credit Pro)
  {
    id: "map-dra-01",
    circularId: "dra-credit-2026",
    circularTitle: "DRA Directive 2026-01: Mandatory Underwriting & Consumer Safeguards",
    regClauseRef: "DRA Directive 2026-01, Clause 4.1",
    obligationSummary: "Mandatory Human Oversight on Adverse Algorithmic Credit Decisions",
    affectedItemId: "PROD-SPEC-CP24",
    affectedItemTitle: "Digital Credit Pro - Product Specification & Lending Guidelines (v2.4)",
    affectedItemCategory: "Business Process Documents",
    impactRationale: "Statutory ban on straight-through automated credit rejections. Mandates certified human underwriter review prior to adverse notice dispatch.",
    existingRequirement: "Section 3.2: Applications with score < 650 are rejected straight-through by the algorithm with 0% human review to maximize throughput.",
    gapStatus: "Partially Addressed",
    identifiedGap: "Digital Credit Pro specification currently authorizes 100% automated adverse rejection with zero human underwriter concurrence, directly violating Clause 4.1.",
    confidenceTier: "High",
    confidencePercent: 98,
    evidenceChip: {
      rbiRef: "DRA Directive 2026-01",
      paraRef: "Clause 4.1",
      quotedSpan: "All adverse credit decisions and loan rejections generated by automated algorithmic or machine learning models must be reviewed and countersigned by a certified human credit underwriter prior to dispatching rejection notices to consumers.",
      verified: true,
    },
    redline: {
      sectionTitle: "Section 3.2: Algorithmic Underwriting & Rejection Workflow",
      existingWording: "All retail credit applications receiving an algorithmic risk score below 650 are rejected straight-through by the Azentio scoring model with 0% human underwriter review or manual concurrence.",
      recommendedWording: "All retail credit applications flagged for adverse rejection by algorithmic scoring must be routed into a human underwriting queue for countersignature by a certified credit underwriter prior to notice dispatch.",
      rationale: "Directly resolves compliance defect against DRA Clause 4.1.",
      priority: "Critical",
      businessArea: "Retail Lending Operations & Azentio LOS",
      governanceStatus: "Draft - Pending Approval",
    },
    matrixRow: {
      regClause: "DRA Directive 2026-01, Clause 4.1",
      affectedPolicy: "Digital Credit Pro (PROD-SPEC-CP24)",
      affectedProcessOrSystem: "Azentio LOS Decision Engine (CFG_DECISION_RULE)",
      gapStatus: "Partially Addressed",
      recommendedChange: "Implement human review queue for score < 650; disable STP auto-reject in decision table",
      priority: "Critical",
      assignedOwnerRole: "Head of Retail Lending Operations",
      assignedOwnerName: "Ananya Iyer",
      isManualAssignmentRequired: false,
      actionDeadline: "2026-04-01",
      implementationStatus: "Draft",
    },
  },

  // 8. DRA Regulatory Mapping: Statutory 18.0% APR Ceiling (Digital Credit Pro)
  {
    id: "map-dra-02",
    circularId: "dra-credit-2026",
    circularTitle: "DRA Directive 2026-01: Mandatory Underwriting & Consumer Safeguards",
    regClauseRef: "DRA Directive 2026-01, Clause 7.2",
    obligationSummary: "Statutory 18.0% APR Ceiling on Digital Retail Loans",
    affectedItemId: "PROD-SPEC-CP24",
    affectedItemTitle: "Digital Credit Pro - Product Specification & Lending Guidelines (v2.4)",
    affectedItemCategory: "Business Process Documents",
    impactRationale: "Statutory rate cap: all-in APR cannot exceed 18.0% inclusive of all origination, administrative, and processing fees.",
    existingRequirement: "Section 5.1: Digital Credit Pro charges 28.5% APR + 4% upfront administrative processing surcharge (effective 32.5% APR).",
    gapStatus: "Partially Addressed",
    identifiedGap: "Current pricing matrix yields a 32.5% effective APR, which breaches the statutory 18.0% APR limit by 14.5%.",
    confidenceTier: "High",
    confidencePercent: 99,
    evidenceChip: {
      rbiRef: "DRA Directive 2026-01",
      paraRef: "Clause 7.2",
      quotedSpan: "The maximum Annual Percentage Rate (APR) for unsecured retail digital lending products shall not exceed 18.0% per annum, inclusive of all origination, administrative, processing fees, and mandatory levies.",
      verified: true,
    },
    redline: {
      sectionTitle: "Section 5.1: Interest Rate & Fee Schedule",
      existingWording: "Standard unsecured retail loans carry an Annual Percentage Rate (APR) of 28.5% per annum. An upfront administrative processing fee of 4.0% of the principal loan amount is charged at origination.",
      recommendedWording: "Unsecured retail digital loans shall carry an all-inclusive Annual Percentage Rate (APR) capped at 18.0% per annum, inclusive of all origination, administrative, and processing charges.",
      rationale: "Brings pricing model into strict alignment with statutory 18.0% APR cap.",
      priority: "Critical",
      businessArea: "Retail Assets & Product Pricing",
      governanceStatus: "Draft - Pending Approval",
    },
    matrixRow: {
      regClause: "DRA Directive 2026-01, Clause 7.2",
      affectedPolicy: "Digital Credit Pro (PROD-SPEC-CP24)",
      affectedProcessOrSystem: "Loan Quotation & Rate Calculation Microservice",
      gapStatus: "Partially Addressed",
      recommendedChange: "Recalibrate pricing matrix to cap all-in APR at 18.0% maximum",
      priority: "Critical",
      assignedOwnerRole: "Head of Credit Risk",
      assignedOwnerName: "Rohan Verma",
      isManualAssignmentRequired: false,
      actionDeadline: "2026-04-01",
      implementationStatus: "Draft",
    },
  },

  // 9. DRA Regulatory Mapping: 30-Day DPD Stage 2 SICR Delinquency Staging (Digital Credit Pro)
  {
    id: "map-dra-03",
    circularId: "dra-credit-2026",
    circularTitle: "DRA Directive 2026-01: Mandatory Underwriting & Consumer Safeguards",
    regClauseRef: "DRA Directive 2026-01, Clause 9.1",
    obligationSummary: "Mandatory 30-Day DPD Stage 2 SICR Delinquency Staging",
    affectedItemId: "PROD-SPEC-CP24",
    affectedItemTitle: "Digital Credit Pro - Product Specification & Lending Guidelines (v2.4)",
    affectedItemCategory: "Business Process Documents",
    impactRationale: "Accounts with payments overdue by 30 days past due must transition to Stage 2 SICR with lifetime ECL provisioning.",
    existingRequirement: "Section 8.4: Overdue retail borrower accounts are maintained in Stage 1 Standard Performing status until 60 DPD.",
    gapStatus: "Partially Addressed",
    identifiedGap: "Section 8.4 defers Stage 2 credit staging until 60 DPD. Clause 9.1 mandates irrevocable 30-DPD lifetime ECL provisioning.",
    confidenceTier: "High",
    confidencePercent: 96,
    evidenceChip: {
      rbiRef: "DRA Directive 2026-01",
      paraRef: "Clause 9.1",
      quotedSpan: "Accounts exhibiting overdue repayments of 30 days past due (DPD) or more must transition immediately from Stage 1 to Stage 2 Significant Increase in Credit Risk (SICR), with mandatory lifetime expected credit loss provisioning.",
      verified: true,
    },
    redline: {
      sectionTitle: "Section 8.4: Delinquency Staging & Impairment",
      existingWording: "Overdue retail borrower accounts are maintained in Stage 1 Standard Performing status until 60 days past due (DPD).",
      recommendedWording: "Accounts reaching 30 days past due (DPD) shall transition immediately to Stage 2 Significant Increase in Credit Risk (SICR) with lifetime impairment recognized.",
      rationale: "Aligns loan accounting staging with DRA Clause 9.1.",
      priority: "High",
      businessArea: "Credit Risk Analytics & Accounting",
      governanceStatus: "Draft - Pending Approval",
    },
    matrixRow: {
      regClause: "DRA Directive 2026-01, Clause 9.1",
      affectedPolicy: "Digital Credit Pro (PROD-SPEC-CP24)",
      affectedProcessOrSystem: "Core Banking Delinquency Staging Batch Job",
      gapStatus: "Partially Addressed",
      recommendedChange: "Reconfigure delinquency staging trigger from 60 DPD to 30 DPD",
      priority: "High",
      assignedOwnerRole: "Head of Credit Risk",
      assignedOwnerName: "Rohan Verma",
      isManualAssignmentRequired: false,
      actionDeadline: "2026-04-01",
      implementationStatus: "Draft",
    },
  },

  // 10. DRA Regulatory Mapping: 7-Year Tamper-Proof Cryptographic Telemetry Archival
  {
    id: "map-dra-04",
    circularId: "dra-credit-2026",
    circularTitle: "DRA Directive 2026-01: Mandatory Underwriting & Consumer Safeguards",
    regClauseRef: "DRA Directive 2026-01, Clause 12.3",
    obligationSummary: "7-Year Tamper-Proof Cryptographic Telemetry Archival",
    affectedItemId: "PROD-SPEC-CP24",
    affectedItemTitle: "Digital Credit Pro - Product Specification & Lending Guidelines (v2.4)",
    affectedItemCategory: "Business Process Documents",
    impactRationale: "All ML model inference inputs, scoring attributes, and decision timestamps must be preserved in immutable audit storage for 7 years.",
    existingRequirement: "Section 11.2: To optimize AWS storage costs, all ML feature vectors and decision logs are purged after 12 months.",
    gapStatus: "Partially Addressed",
    identifiedGap: "Section 11.2 purges ML scoring inputs and telemetry after 12 months, violating the mandatory 7-year statutory archive period.",
    confidenceTier: "High",
    confidencePercent: 95,
    evidenceChip: {
      rbiRef: "DRA Directive 2026-01",
      paraRef: "Clause 12.3",
      quotedSpan: "All applicant scoring attributes, machine learning inference feature vectors, and automated decision timestamps must be preserved in a tamper-proof, immutable audit repository for a mandatory statutory retention period of no less than 7 years.",
      verified: true,
    },
    redline: {
      sectionTitle: "Section 11.2: Telemetry Lifecycle & Data Storage Policy",
      existingWording: "All machine learning inference input features, applicant scoring telemetry, and decision execution logs are permanently purged from AWS storage after 12 months.",
      recommendedWording: "All machine learning inference input features, applicant scoring telemetry, and decision execution logs shall be retained in AWS S3 Object Lock (WORM) storage for 7 years.",
      rationale: "Fulfills statutory 7-year audit retention mandate under DRA Clause 12.3.",
      priority: "Medium",
      businessArea: "Data Engineering & IT Lending Architecture",
      governanceStatus: "Draft - Pending Approval",
    },
    matrixRow: {
      regClause: "DRA Directive 2026-01, Clause 12.3",
      affectedPolicy: "Digital Credit Pro (PROD-SPEC-CP24)",
      affectedProcessOrSystem: "AWS S3 Compliance Telemetry Bucket",
      gapStatus: "Partially Addressed",
      recommendedChange: "Extend S3 lifecycle retention to 7 years with WORM Object Lock",
      priority: "Medium",
      assignedOwnerRole: "IT Lending Delivery Lead",
      assignedOwnerName: "Tushar Mehta",
      isManualAssignmentRequired: false,
      actionDeadline: "2026-04-01",
      implementationStatus: "Draft",
    },
  },
];

// In-memory state store with fallback so runtime modifications persist in server session
let activeDocuments: InternalDocument[] = [...SEED_INTERNAL_DOCUMENTS];
let activeMappings: RegulatoryMappingItem[] = [...SEED_REGULATORY_MAPPINGS];

export async function getInternalDocuments(category?: string): Promise<InternalDocument[]> {
  try {
    const supabase = getSupabase();
    let query = supabase.from("internal_documents").select("*");
    if (category && category !== "all") {
      query = query.eq("category", category);
    }
    const { data, error } = await query;
    if (!error && data && data.length > 0) {
      return data;
    }
  } catch {
    // Fall back to in-memory seed
  }

  if (category && category !== "all") {
    return activeDocuments.filter((d) => d.category === category);
  }
  return activeDocuments;
}

export async function addInternalDocument(doc: Partial<InternalDocument>): Promise<InternalDocument> {
  const newDoc: InternalDocument = {
    id: doc.id || `doc-custom-${Date.now()}`,
    code: doc.code || `POL-CUSTOM-${Math.floor(100 + Math.random() * 900)}`,
    title: doc.title || "Custom Internal Policy / Control Document",
    category: doc.category || "Internal Policies & SOPs",
    department: doc.department || "Compliance & Operational Risk",
    ownerRole: doc.ownerRole || "Chief Compliance Officer",
    ownerName: doc.ownerName || "Meera Nair",
    version: doc.version || "v1.0",
    lastReviewed: doc.lastReviewed || new Date().toISOString().split("T")[0],
    contentSnippet: (doc.fullContent || doc.contentSnippet || "").slice(0, 150) + "...",
    fullContent: doc.fullContent || doc.contentSnippet || "Full policy document uploaded by user.",
    tags: doc.tags || ["User-Uploaded", "Live-Demonstration"],
    status: doc.status || "active",
  };

  try {
    const supabase = getSupabase();
    await supabase.from("internal_documents").insert(newDoc);
  } catch {
    // If Supabase table isn't migrated, proceed with in-memory persistence
  }

  activeDocuments = [newDoc, ...activeDocuments];
  return newDoc;
}

export function getOwnershipRegister(): OwnershipRegisterEntry[] {
  return SEED_OWNERSHIP_REGISTER;
}

export async function getRegulatoryMappings(circularId?: string): Promise<RegulatoryMappingItem[]> {
  if (circularId && circularId !== "all") {
    return activeMappings.filter((m) => m.circularId === circularId);
  }
  return activeMappings;
}

export function updateMappingGovernance(
  mappingId: string,
  governanceStatus: "Draft - Pending Approval" | "Approved",
  approvedBy?: string
): RegulatoryMappingItem | null {
  const target = activeMappings.find((m) => m.id === mappingId);
  if (!target) return null;

  target.redline.governanceStatus = governanceStatus;
  target.redline.approvedBy = approvedBy || "Meera Nair (Head of Regulatory Compliance)";
  target.redline.approvedAt = new Date().toISOString();

  if (governanceStatus === "Approved") {
    target.matrixRow.implementationStatus = "Approved - In Progress";
  }

  return target;
}

export function updateMatrixRow(
  mappingId: string,
  updates: Partial<RegulatoryMappingItem["matrixRow"]>
): RegulatoryMappingItem | null {
  const target = activeMappings.find((m) => m.id === mappingId);
  if (!target) return null;

  target.matrixRow = {
    ...target.matrixRow,
    ...updates,
  };

  // If an owner was assigned from unassigned, clear the manual flag
  if (updates.assignedOwnerRole && updates.assignedOwnerRole !== "Unassigned / Needs Manual Owner Assignment") {
    target.matrixRow.isManualAssignmentRequired = false;
    const match = SEED_OWNERSHIP_REGISTER.find((o) => o.roleTitle === updates.assignedOwnerRole);
    if (match) {
      target.matrixRow.assignedOwnerName = match.name;
    }
  }

  return target;
}
