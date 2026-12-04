import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, FileQuestion } from "lucide-react";
import { BackToHomeButton } from "@/src/components/ui/BackToHomeButton";

export const NotFound: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#fafaf8] dark:bg-slate-950 flex flex-col font-body">
      <header className="w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 flex justify-start">
        <BackToHomeButton />
      </header>
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
      <div className="w-14 h-14 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center mb-6">
        <FileQuestion className="w-7 h-7 text-blue-600 dark:text-blue-400" />
      </div>

      <div className="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider mb-2">
        404 · Page Not Found
      </div>

      <h1 className="font-heading text-3xl font-bold text-slate-900 dark:text-white mb-2">
        Requested Page Not Found
      </h1>

      <p className="text-slate-600 dark:text-slate-300 max-w-md text-sm mb-8 leading-relaxed">
        The link you followed is not part of MeritRadar. Return to the platform home or open the student workspace.
      </p>

      <div className="flex items-center gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700 text-xs font-semibold transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return Home</span>
        </Link>
        <Link
          to="/candidate/dashboard"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors"
        >
          <span>Student Portal</span>
        </Link>
      </div>
      </div>
    </div>
  );
};
