import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  ClipboardCheck,
  Sparkles,
  AlertTriangle,
  ArrowRight,
  RotateCcw
} from "lucide-react";
import {
  CandidateSkill,
  RADIX_CATEGORIES,
  RadixSkillCategory,
  SkillAssessmentRecord,
  SkillAssessmentTarget,
  getRadixCategoryMeta
} from "@/src/types/talentMatch";
import {
  extractAssessableSkills,
  findAssessedRecord
} from "@/src/lib/skillAssessmentQuestions";
import { InteractiveChip } from "@/src/components/ui/WorkspacePrimitives";

interface YourSkillsAssessmentCardProps {
  skills: CandidateSkill[];
  assessedSkills: SkillAssessmentRecord[];
  onStartAssessment: (selectedTargets: SkillAssessmentTarget[]) => void;
  contextLabel?: string;
}

export const YourSkillsAssessmentCard: React.FC<YourSkillsAssessmentCardProps> = ({
  skills,
  assessedSkills,
  onStartAssessment,
  contextLabel
}) => {
  const targets = useMemo(() => extractAssessableSkills(skills), [skills]);

  const [selectedKeys, setSelectedKeys] = useState<string[]>(() =>
    targets.map((t) => t.key)
  );

  useEffect(() => {
    setSelectedKeys((prev) => {
      const targetKeySet = new Set(targets.map((t) => t.key));
      if (prev.length === 0) return targets.map((t) => t.key);
      const retained = prev.filter((k) => targetKeySet.has(k));
      const newAdditions = targets
        .filter((t) => !prev.includes(t.key))
        .map((t) => t.key);
      return retained.length > 0 ? [...retained, ...newAdditions] : targets.map((t) => t.key);
    });
  }, [targets]);

  const groupedByCategory = useMemo(() => {
    const groups = new Map<RadixSkillCategory, SkillAssessmentTarget[]>();
    targets.forEach((t) => {
      const arr = groups.get(t.category) || [];
      arr.push(t);
      groups.set(t.category, arr);
    });
    return RADIX_CATEGORIES.filter((c) => groups.has(c.code)).map((cat) => ({
      meta: cat,
      items: groups.get(cat.code)!
    }));
  }, [targets]);

  const assessedSummaries = useMemo(() => {
    const items: Array<{ target: SkillAssessmentTarget; record: SkillAssessmentRecord }> = [];
    for (const target of targets) {
      const rec = findAssessedRecord(assessedSkills, target.key);
      if (rec) items.push({ target, record: rec });
    }
    return items;
  }, [targets, assessedSkills]);

  const selectedTargets = useMemo(
    () => targets.filter((t) => selectedKeys.includes(t.key)),
    [targets, selectedKeys]
  );

  const toggleKey = (key: string) => {
    setSelectedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  if (targets.length === 0) {
    return (
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 space-y-2">
        <div className="flex items-center gap-2 text-[13px] font-semibold text-teal-700 dark:text-teal-400">
          <ClipboardCheck className="w-4 h-4" />
          <span>Skills Assessment</span>
        </div>
        <h3 className="font-heading text-[18px] font-bold text-slate-900 dark:text-white">
          Your Skills Assessment
        </h3>
        <p className="text-[14px] text-slate-600 dark:text-slate-300 leading-relaxed">
          Want to check your skills? Let&apos;s assess what you already know. Add skills or upload a resume with technical competencies first to start a verified assessment.
        </p>
      </section>
    );
  }

  return (
    <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 sm:p-7 space-y-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-teal-700 dark:text-teal-400">
            <ClipboardCheck className="w-4 h-4" />
            <span>{contextLabel || "Resume & Profile Verification"}</span>
          </div>
          <h3 className="font-heading text-[20px] font-bold text-slate-900 dark:text-white tracking-tight">
            Your Skills Assessment
          </h3>
          <p className="text-[14px] text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
            Want to check your skills? Let&apos;s assess what you already know. Review the extracted skills below and deselect any incorrectly detected items before starting.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSelectedKeys(targets.map((t) => t.key))}
            className="h-9 px-3.5 text-[13px] font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer transition-colors"
          >
            Select All ({targets.length})
          </button>
          {selectedKeys.length > 0 && selectedKeys.length < targets.length ? (
            <button
              type="button"
              onClick={() => setSelectedKeys(targets.map((t) => t.key))}
              className="h-9 px-3 text-[13px] font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setSelectedKeys([])}
              className="h-9 px-3 text-[13px] font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Category-Grouped Selectable Skill Chips */}
      <div className="space-y-4">
        {groupedByCategory.map(({ meta, items }) => (
          <div key={meta.code} className="space-y-2">
            <div className="flex items-center gap-2 text-[13px] font-semibold text-slate-700 dark:text-slate-300">
              <span
                style={{ backgroundColor: meta.bgLight, color: meta.color }}
                className="px-2 py-0.5 rounded-md font-mono text-[11px] font-bold"
              >
                {meta.code}
              </span>
              <span>{meta.name}</span>
            </div>

            <div className="flex flex-wrap gap-2">
              {items.map((target) => {
                const isSelected = selectedKeys.includes(target.key);
                const assessed = findAssessedRecord(assessedSkills, target.key);
                return (
                  <InteractiveChip
                    key={target.key}
                    selected={isSelected}
                    onClick={() => toggleKey(target.key)}
                    strikeUnselected
                    trailing={
                      assessed ? (
                        <span
                          className={`px-1.5 py-0.5 rounded text-[11px] font-mono font-semibold ${
                            isSelected
                              ? "bg-white/20 text-white"
                              : assessed.status === "strong"
                              ? "bg-teal-100 dark:bg-teal-950/80 text-teal-800 dark:text-teal-300"
                              : "bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300"
                          }`}
                        >
                          L{assessed.assessedLevel} · {assessed.scorePercent}%
                        </span>
                      ) : (
                        <span
                          className={`px-1.5 py-0.5 rounded text-[11px] ${
                            isSelected
                              ? "bg-white/15 text-teal-50"
                              : "bg-slate-200/70 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                          }`}
                        >
                          Resume
                        </span>
                      )
                    }
                  >
                    {target.label}
                  </InteractiveChip>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Distinction Summary when Assessed Results Exist */}
      {assessedSummaries.length > 0 && (
        <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-[13px] font-bold text-slate-900 dark:text-white">
              Resume-Mentioned vs. Assessed Skills ({assessedSummaries.length}/{targets.length} verified)
            </div>
            <span className="text-[12px] text-slate-500 dark:text-slate-400">
              Practical check results stay distinct from self-reported resume mentions
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {assessedSummaries.map(({ target, record }) => {
              const cat = getRadixCategoryMeta(target.category);
              const strong = record.status === "strong";
              return (
                <div
                  key={target.key}
                  className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-[14px] font-semibold text-slate-900 dark:text-white truncate">
                      {target.label}
                    </div>
                    <div className="text-[12px] text-slate-500 dark:text-slate-400">
                      {cat.shortLabel} · {record.correctCount}/{record.totalQuestions} checks passed
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-mono font-semibold text-xs shrink-0 ${
                      strong
                        ? "bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300"
                        : "bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300"
                    }`}
                  >
                    {strong ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5" />
                    )}
                    L{record.assessedLevel}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Footer CTA */}
      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-[13px] text-slate-600 dark:text-slate-300">
          Selected for verification:{" "}
          <strong className="text-slate-900 dark:text-white tabular-nums">
            {selectedTargets.length}
          </strong>{" "}
          of {targets.length} extracted skill{targets.length === 1 ? "" : "s"}
        </div>

        <button
          type="button"
          disabled={selectedTargets.length === 0}
          onClick={() => onStartAssessment(selectedTargets)}
          className="h-11 px-5 bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white rounded-xl text-[14px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed shadow-xs"
        >
          <Sparkles className="w-4 h-4" />
          <span>Assess My Skills</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
};
