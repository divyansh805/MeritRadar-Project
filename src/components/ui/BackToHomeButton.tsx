import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

interface BackToHomeButtonProps {
  className?: string;
}

export const BackToHomeButton: React.FC<BackToHomeButtonProps> = ({ className = "" }) => {
  return (
    <Link
      to="/"
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-teal-50/60 dark:hover:bg-slate-800 hover:border-teal-500/50 dark:hover:border-teal-600 text-xs sm:text-[13px] font-semibold text-slate-800 dark:text-slate-200 hover:text-teal-700 dark:hover:text-teal-300 transition-colors whitespace-nowrap shrink-0 shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${className}`}
      aria-label="Back to Home"
    >
      <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
      <span>Back to Home</span>
    </Link>
  );
};
