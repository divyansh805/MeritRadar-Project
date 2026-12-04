import React from "react";

export type CompanyCategoryType = "Super Dream" | "Dream" | "Standard" | "Regular" | string;

export const CATEGORY_COLORS: Record<string, { text: string; bg: string; border: string; hex: string; cls: string }> = {
  "Super Dream": {
    text: "#7c3aed",
    bg: "#f5f3ff",
    border: "#ddd6fe",
    hex: "#7c3aed",
    cls: "text-violet-700 bg-violet-50 border-violet-200 dark:text-violet-300 dark:bg-violet-950/60 dark:border-violet-800/70"
  },
  "Dream": {
    text: "#2563eb",
    bg: "#eff6ff",
    border: "#bfdbfe",
    hex: "#2563eb",
    cls: "text-blue-700 bg-blue-50 border-blue-200 dark:text-blue-300 dark:bg-blue-950/60 dark:border-blue-800/70"
  },
  "Standard": {
    text: "#16a34a",
    bg: "#f0fdf4",
    border: "#bbf7d0",
    hex: "#16a34a",
    cls: "text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-300 dark:bg-emerald-950/60 dark:border-emerald-800/70"
  },
  "Regular": {
    text: "#d97706",
    bg: "#fffbeb",
    border: "#fde68a",
    hex: "#d97706",
    cls: "text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-300 dark:bg-amber-950/60 dark:border-amber-800/70"
  }
};

interface CategoryBadgeProps {
  type: CompanyCategoryType;
  className?: string;
  size?: "sm" | "md";
}

export const CategoryBadge: React.FC<CategoryBadgeProps> = ({
  type,
  className = "",
  size = "md"
}) => {
  const normalized = type || "Dream";
  const theme = CATEGORY_COLORS[normalized];
  const colorCls =
    theme?.cls ||
    "text-slate-600 bg-slate-50 border-slate-200 dark:text-slate-300 dark:bg-slate-800 dark:border-slate-700";

  const sizeCls = size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-xs font-semibold";

  return (
    <span
      className={`inline-flex items-center font-medium rounded-md border tracking-tight ${colorCls} ${sizeCls} ${className}`}
    >
      {normalized}
    </span>
  );
};
