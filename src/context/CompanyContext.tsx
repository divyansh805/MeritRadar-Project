import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { CompanySummary, normalizeCompanySummary } from "@/src/lib/companyData";

export interface StoredCompanyMeta {
  companyId: number;
  companyName: string;
  logoUrl?: string;
}

const STORAGE_KEY = "selected-company";
const DEFAULT_COMPANY_META: StoredCompanyMeta = {
  companyId: 1,
  companyName: "Company #1"
};

interface CompanyContextType {
  selectedCompanyId: number;
  selectedCompanyMeta: StoredCompanyMeta | null;
  selectedSummary: CompanySummary | null;
  selectCompany: (company: { company_id: number; short_json?: any; name?: string; logo_url?: string }) => void;
  selectCompanyById: (id: number, name?: string, logoUrl?: string) => void;
  clearCompany: () => void;
  isInitialized: boolean;
}

const CompanyContext = createContext<CompanyContextType | undefined>(undefined);

export const CompanyProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [selectedCompanyMeta, setSelectedCompanyMeta] = useState<StoredCompanyMeta | null>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed: StoredCompanyMeta = JSON.parse(stored);
        if (parsed && typeof parsed.companyId === "number" && parsed.companyId > 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn("Failed to read selected-company from localStorage", e);
    }
    return DEFAULT_COMPANY_META;
  });

  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed: StoredCompanyMeta = JSON.parse(stored);
        if (parsed && typeof parsed.companyId === "number" && parsed.companyId > 0) {
          setSelectedCompanyMeta(parsed);
        }
      }
    } catch (e) {
      console.warn("Error initializing CompanyContext", e);
    } finally {
      setIsInitialized(true);
    }
  }, []);

  const selectCompany = (company: { company_id: number; short_json?: any; name?: string; logo_url?: string }) => {
    const name = company.name || company.short_json?.name || "Company";
    const logoUrl = company.logo_url || company.short_json?.logo_url || "";
    const meta: StoredCompanyMeta = {
      companyId: company.company_id,
      companyName: name,
      logoUrl
    };
    setSelectedCompanyMeta(meta);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(meta));
    } catch (e) {
      console.error("Failed to save selected-company to localStorage", e);
    }
  };

  const selectCompanyById = (id: number, name?: string, logoUrl?: string) => {
    const meta: StoredCompanyMeta = {
      companyId: id,
      companyName: name || selectedCompanyMeta?.companyName || "Company",
      logoUrl: logoUrl || selectedCompanyMeta?.logoUrl || ""
    };
    setSelectedCompanyMeta(meta);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(meta));
    } catch (e) {
      console.error("Failed to save selected-company to localStorage", e);
    }
  };

  const clearCompany = () => {
    setSelectedCompanyMeta(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      console.error("Failed to clear selected-company", e);
    }
  };

  const selectedCompanyId = selectedCompanyMeta?.companyId ?? 1;

  // Lightweight summary for header/sidebar lockup
  const selectedSummary = selectedCompanyMeta
    ? normalizeCompanySummary(
        {
          name: selectedCompanyMeta.companyName,
          short_name: selectedCompanyMeta.companyName,
          logo_url: selectedCompanyMeta.logoUrl
        },
        selectedCompanyMeta.companyId
      )
    : null;

  return (
    <CompanyContext.Provider
      value={{
        selectedCompanyId,
        selectedCompanyMeta,
        selectedSummary,
        selectCompany,
        selectCompanyById,
        clearCompany,
        isInitialized
      }}
    >
      {children}
    </CompanyContext.Provider>
  );
};

export function useCompany(): CompanyContextType {
  const context = useContext(CompanyContext);
  if (!context) {
    throw new Error("useCompany must be used within a CompanyProvider");
  }
  return context;
}
