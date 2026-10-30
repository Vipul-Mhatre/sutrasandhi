"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

export type UserRole =
  | "Compliance Analyst"
  | "Product Owner"
  | "Admin"
  | "Compliance Officer"
  | "Auditor";

export interface AsOfPreset {
  label: string;
  date: string;
  description: string;
}

export const AS_OF_PRESETS: AsOfPreset[] = [
  { label: "Today (Drafting/Pre-Effective)", date: "2026-04-28", description: "All 2026 circulars issued; 2025 IRAC remains in force." },
  { label: "1 July 2026 (Relief Repeal)", date: "2026-07-01", description: "2018 Relief Measures repealed; IRAC amended." },
  { label: "31 March 2027 (Pre-ECL)", date: "2027-03-31", description: "Last day 2025 IRAC is in force before ECL transition." },
  { label: "1 April 2027 (ECL In Force)", date: "2027-04-01", description: "2026 Directions in force; 2025 Directions repealed." },
];

interface AppContextType {
  asOfDate: string;
  setAsOfDate: (date: string) => void;
  role: UserRole;
  setRole: (role: UserRole) => void;
  snapshotId: string;
  setSnapshotId: (id: string) => void;
  institutionName: string;
  setInstitutionName: (name: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [asOfDate, setAsOfDate] = useState<string>("2027-04-01");
  const [role, setRole] = useState<UserRole>("Compliance Analyst");
  const [snapshotId, setSnapshotId] = useState<string>("snap_baseline_stable");
  const [institutionName, setInstitutionName] = useState<string>("Demo Bank (synthetic)");

  useEffect(() => {
    // Optionally fetch health or snapshot info on mount
    fetch("/api/health")
      .then((r) => r.json())
      .then((data) => {
        if (data.latestSnapshotId) {
          setSnapshotId(data.latestSnapshotId);
        }
        if (data.entity) {
          setInstitutionName(data.entity);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <AppContext.Provider
      value={{
        asOfDate,
        setAsOfDate,
        role,
        setRole,
        snapshotId,
        setSnapshotId,
        institutionName,
        setInstitutionName,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return context;
}

