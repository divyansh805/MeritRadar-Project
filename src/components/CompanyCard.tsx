import React, { memo } from "react";
import { useNavigate } from "react-router-dom";
import { MapPin, Users, TrendingUp, TrendingDown, ArrowRight } from "lucide-react";
import { useCompany } from "@/src/context/CompanyContext";
import { CompanyLogo } from "@/src/components/CompanyLogo";
import { CategoryBadge } from "@/src/components/CategoryBadge";
import { isNullishOrNA } from "@/src/lib/companyData";

export interface CompanyCardProps {
  company: {
    company_id: number;
    short_json: any;
  };
}

export const CompanyCard = memo(function CompanyCard({ company }: CompanyCardProps) {
  const navigate = useNavigate();
  const { selectCompany } = useCompany();

  const short = company.short_json || {};
  const isNegativeGrowth = typeof short.yoy_growth_rate === "string" && short.yoy_growth_rate.trim().startsWith("-");

  const handleClick = () => {
    // 1. Save selected-company to localStorage and update context
    selectCompany({
      company_id: company.company_id,
      short_json: company.short_json,
      name: short.name,
      logo_url: short.logo_url
    });
    // 2. Navigate to /company/intelligence
    navigate("/company/intelligence");
  };

  const renderValue = (val: string | undefined | null) => {
    if (!val || isNullishOrNA(val)) {
      return <span className="italic text-slate-400 dark:text-slate-500 font-normal">not publicly available</span>;
    }
    return val;
  };

  return (
    <div
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleClick();
        }
      }}
      className="group relative flex flex-col justify-between bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 hover:border-teal-600/60 dark:hover:border-teal-500/60 hover:shadow-md transition-all duration-200 cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
    >
      <div>
        <div className="flex items-start justify-between gap-3 mb-4">
          <CompanyLogo
            name={short.name || "Company"}
            logoUrl={short.logo_url}
            websiteUrl={short.website_url}
            size="md"
          />
          <CategoryBadge type={short.company_type || "Dream"} size="sm" />
        </div>

        <div className="mb-4">
          <h3 className="font-heading font-semibold text-slate-900 dark:text-white text-[17px] leading-tight group-hover:text-teal-700 dark:group-hover:text-teal-400 transition-colors line-clamp-1">
            {short.name || "Unnamed Corporation"}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
            {short.short_name || short.category || "Enterprise"}
          </p>
        </div>

        <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{renderValue(short.headquarters_address)}</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{renderValue(short.employee_size)}</span>
          </div>
          <div className="flex items-center gap-2">
            {isNegativeGrowth ? (
              <TrendingDown className="w-3.5 h-3.5 text-rose-500 shrink-0" />
            ) : (
              <TrendingUp className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
            )}
            <span className={`tabular-nums font-medium ${isNegativeGrowth ? "text-rose-600 dark:text-rose-400" : "text-teal-700 dark:text-teal-400"}`}>
              {renderValue(short.yoy_growth_rate)} YoY Growth
            </span>
          </div>
        </div>
      </div>

      <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400 group-hover:text-teal-700 dark:group-hover:text-teal-400">
        <span>View Intelligence</span>
        <div className="w-7 h-7 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 dark:text-slate-300 group-hover:bg-teal-600 group-hover:text-white group-hover:border-teal-600 transition-colors">
          <ArrowRight className="w-3.5 h-3.5" />
        </div>
      </div>
    </div>
  );
});
