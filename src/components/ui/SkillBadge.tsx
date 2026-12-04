import React from "react";

export type PriorityTone = "must-have" | "preferred";
export type MatchStatusTone =
  | "Strong Match"
  | "Partial Match"
  | "Needs Verification"
  | "Missing";

export const PriorityBadge: React.FC<{
  importance: "required" | "preferred" | string;
  compact?: boolean;
}> = ({ importance, compact = false }) => {
  const isMustHave = importance === "required";
  return (
    <span
      className={`inline-flex items-center font-semibold rounded-md border ${
        compact ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-xs"
      } ${
        isMustHave
          ? "bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800/70"
          : "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800/70"
      }`}
    >
      {isMustHave ? "Must-Have" : "Preferred"}
    </span>
  );
};

export const MatchStatusBadge: React.FC<{
  status: MatchStatusTone | string;
}> = ({ status }) => {
  const styles =
    status === "Strong Match" || status === "Matched"
      ? "bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800/70"
      : status === "Partial Match" || status === "Needs Verification"
      ? "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70"
      : "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70";

  return (
    <span
      className={`inline-flex items-center text-xs font-semibold px-2.5 py-1 rounded-md border ${styles}`}
    >
      {status === "Missing" ? "Missing" : status}
    </span>
  );
};
