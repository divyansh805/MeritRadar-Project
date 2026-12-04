import React, { useState, useEffect } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import {
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Building2
} from "lucide-react";
import { useAuth } from "@/src/context/AuthContext";
import { useCandidate } from "@/src/context/CandidateContext";
import { MeritRadarLogo } from "@/src/components/MeritRadarLogo";
import { ThemeToggle } from "@/src/components/ui/ThemeToggle";
import { BackToHomeButton } from "@/src/components/ui/BackToHomeButton";
import { toast } from "sonner";

type StudentAuthMode = "login" | "signup";

function resolveInitialMode(pathname: string, search: string): StudentAuthMode {
  const modeParam = new URLSearchParams(search).get("mode");
  if (modeParam === "signup" || modeParam === "register") return "signup";
  if (modeParam === "login" || modeParam === "signin") return "login";
  if (pathname === "/login") return "login";
  return "login";
}

export const Auth: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    user,
    role,
    isAuthenticated,
    isLoading,
    signIn,
    signUp
  } = useAuth();
  const { isDemoMode, exitDemoMode } = useCandidate();

  const [mode, setMode] = useState<StudentAuthMode>(() =>
    resolveInitialMode(location.pathname, location.search)
  );
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const targetDestination =
    (location.state as { from?: string } | null)?.from || "/candidate/dashboard";

  useEffect(() => {
    setMode(resolveInitialMode(location.pathname, location.search));
    setErrorMsg(null);
    setSuccessMsg(null);
  }, [location.pathname, location.search]);

  // Restore active student login session directly into the Student Workspace
  useEffect(() => {
    if (!isLoading && isAuthenticated && user && !user.isDemoUser && role === "candidate") {
      if (isDemoMode) {
        exitDemoMode(true);
      }
      navigate(targetDestination, { replace: true });
    }
  }, [isLoading, isAuthenticated, user, role, isDemoMode, exitDemoMode, navigate, targetDestination]);

  const switchMode = (nextMode: StudentAuthMode) => {
    setMode(nextMode);
    setErrorMsg(null);
    setSuccessMsg(null);
    setPassword("");
    setConfirmPassword("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (mode === "signup") {
      const res = await signUp(email, password, name, "candidate", confirmPassword);
      if (!res.success) {
        setErrorMsg(res.error || "Unable to create account.");
        return;
      }

      setMode("login");
      setPassword("");
      setConfirmPassword("");
      setSuccessMsg("Account created. Please log in with your email and password.");
      toast.success("Account created. Please log in.");
      return;
    }

    const res = await signIn(email, password, "candidate");
    if (!res.success) {
      setErrorMsg(res.error || "Invalid email or password");
      return;
    }

    if (isDemoMode) {
      exitDemoMode(true);
    }
    toast.success("Welcome to MeritRadar.");
    navigate(targetDestination, { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-body">
      <header className="w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 flex items-center justify-between">
        <BackToHomeButton />
        <ThemeToggle compact />
      </header>

      <div className="flex-1 flex flex-col justify-center py-8 px-4 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md space-y-6">
          <div className="text-center space-y-3">
            <div className="flex justify-center">
              <MeritRadarLogo size="lg" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white font-heading">
              Student Career Workspace
            </h1>
            <p className="text-[15px] text-slate-600 dark:text-slate-300">
              {mode === "login"
                ? "Log in with your email and password to open your Student Workspace."
                : "Create a student account to access your Student Workspace."}
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xs space-y-5">
            {errorMsg && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div
                role="status"
                className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs flex items-start gap-2.5"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                <span>{successMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {mode === "signup" && (
                <div>
                  <label
                    htmlFor="student-auth-name"
                    className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Name
                  </label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                    <input
                      id="student-auth-name"
                      type="text"
                      required
                      autoComplete="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full pl-10 pr-3.5 py-2.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-[15px] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="student-auth-email"
                  className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                  <input
                    id="student-auth-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@university.edu"
                    className="w-full pl-10 pr-3.5 py-2.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-[15px] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="student-auth-password"
                  className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                  <input
                    id="student-auth-password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete={mode === "signup" ? "new-password" : "current-password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-10 py-2.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-[15px] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-2.5 p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {mode === "signup" && (
                <div>
                  <label
                    htmlFor="student-auth-confirm-password"
                    className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                    <input
                      id="student-auth-confirm-password"
                      type={showConfirmPassword ? "text" : "password"}
                      required
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter your password"
                      className="w-full pl-10 pr-10 py-2.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-[15px] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      className="absolute right-3 top-2.5 p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                      aria-label={
                        showConfirmPassword
                          ? "Hide password confirmation"
                          : "Show password confirmation"
                      }
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3 px-4 bg-slate-900 hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-700 text-white rounded-xl text-[15px] font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{mode === "login" ? "Login" : "Create Account"}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-center text-sm text-slate-600 dark:text-slate-300">
              {mode === "login" ? (
                <>
                  <span>Don't have an account? </span>
                  <button
                    type="button"
                    onClick={() => switchMode("signup")}
                    className="font-semibold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                  >
                    Sign Up
                  </button>
                </>
              ) : (
                <>
                  <span>Already have an account? </span>
                  <button
                    type="button"
                    onClick={() => switchMode("login")}
                    className="font-semibold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                  >
                    Login
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 px-1">
            <span>Temporary local browser login</span>
            <Link
              to="/company/login"
              className="inline-flex items-center gap-1 hover:text-teal-700 dark:hover:text-teal-400 transition-colors font-semibold"
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Company Portal →</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
