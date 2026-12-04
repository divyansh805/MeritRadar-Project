import React, { useState } from "react";
import { Link } from "react-router-dom";
import { X, Mail, CheckCircle2, ShieldCheck } from "lucide-react";
import { useCandidate } from "@/src/context/CandidateContext";
import { useAuth } from "@/src/context/AuthContext";
import { ModalSurface } from "@/src/components/ui/MotionPrimitives";
import { FormField, INPUT_CLASS } from "@/src/components/ui/WorkspacePrimitives";

interface SaveProgressModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  title?: string;
  subtitle?: string;
}

export const SaveProgressModal: React.FC<SaveProgressModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  title = "Save Your Profile & Reports",
  subtitle = "Optionally attach your email address to label your saved profile, job intelligence reports, and match history in this browser."
}) => {
  const { isAuthenticated } = useAuth();
  const { candidate, updateCandidate, saveProfileToCloud } = useCandidate();
  const [email, setEmail] = useState(() => candidate.email || "");
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    if (email.trim() && email.trim() !== candidate.email) {
      updateCandidate({ email: email.trim() });
    }
    await saveProfileToCloud();
    setIsSaving(false);
    onClose();
    if (onSuccess) onSuccess();
  };

  return (
    <ModalSurface open={isOpen} onClose={onClose} maxWidthClass="max-w-md">
      <div
        className="p-6 space-y-5 relative"
        role="dialog"
        aria-modal="true"
        aria-labelledby="save-progress-modal-title"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          aria-label="Close modal"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="space-y-1.5 pr-6">
          <div className="flex items-center gap-2 text-teal-700 dark:text-teal-400 text-xs font-semibold">
            <ShieldCheck className="w-4 h-4" />
            <span>Workspace Persistence</span>
          </div>
          <h2
            id="save-progress-modal-title"
            className="text-lg font-bold text-slate-900 dark:text-white font-heading"
          >
            {title}
          </h2>
          <p className="text-[14px] text-slate-600 dark:text-slate-400 leading-relaxed">{subtitle}</p>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <FormField label="Email Address (optional)" htmlFor="modal-workspace-email">
            <div className="relative">
              <Mail className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400 pointer-events-none" />
              <input
                id="modal-workspace-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@domain.com"
                className={`${INPUT_CLASS} pl-10`}
              />
            </div>
          </FormField>

          <div className="pt-1 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="h-10 px-4 bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 disabled:bg-slate-400 text-white rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4 text-teal-100" />
              <span>{isSaving ? "Saving..." : "Save Workspace Progress"}</span>
            </button>
          </div>
        </form>

        {!isAuthenticated && (
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 text-center">
            <Link
              to="/get-started"
              onClick={onClose}
              className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline"
            >
              Log in or create a student account →
            </Link>
          </div>
        )}
      </div>
    </ModalSurface>
  );
};
