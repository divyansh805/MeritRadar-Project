import React, { useState } from "react";

interface CompanyLogoProps {
  name: string;
  logoUrl?: string;
  websiteUrl?: string;
  className?: string;
  size?: "sm" | "md" | "lg" | "xl";
}

export const CompanyLogo: React.FC<CompanyLogoProps> = ({
  name,
  logoUrl,
  websiteUrl,
  className = "",
  size = "md"
}) => {
  const [hasError, setHasError] = useState(false);

  // Logo.dev optional integration
  const logoDevKey = (import.meta as any).env?.VITE_LOGO_DEV_PUBLISHABLE_KEY;
  let resolvedUrl = logoUrl;

  if (logoDevKey && websiteUrl) {
    try {
      const domain = new URL(websiteUrl).hostname.replace(/^www\./, "");
      if (domain) {
        resolvedUrl = `https://img.logo.dev/${domain}?token=${logoDevKey}&size=128&format=png`;
      }
    } catch {
      // fallback to logoUrl
    }
  }

  const initial = (name || "C").trim().charAt(0).toUpperCase();

  const sizeClasses = {
    sm: "w-8 h-8 text-xs font-semibold",
    md: "w-11 h-11 text-base font-semibold",
    lg: "w-14 h-14 text-xl font-bold",
    xl: "w-18 h-18 text-2xl font-bold"
  }[size];

  if (!resolvedUrl || hasError) {
    return (
      <div
        className={`${sizeClasses} rounded-xl bg-slate-100 border border-slate-200 text-slate-700 flex items-center justify-center shrink-0 select-none shadow-xs ${className}`}
        aria-label={`${name} logo`}
      >
        <span>{initial}</span>
      </div>
    );
  }

  return (
    <div
      className={`${sizeClasses} rounded-xl bg-white border border-slate-200 p-1.5 flex items-center justify-center shrink-0 overflow-hidden shadow-xs ${className}`}
    >
      <img
        src={resolvedUrl}
        alt={`${name} corporate logo`}
        className="w-full h-full object-contain"
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
      />
    </div>
  );
};
