import React, { createContext, useContext, ReactNode } from "react";

interface TooltipContextType {
  delayDuration?: number;
}

const TooltipContext = createContext<TooltipContextType>({ delayDuration: 200 });

export const TooltipProvider: React.FC<{ children: ReactNode; delayDuration?: number }> = ({
  children,
  delayDuration = 200
}) => {
  return (
    <TooltipContext.Provider value={{ delayDuration }}>
      {children}
    </TooltipContext.Provider>
  );
};

export const Tooltip: React.FC<{ children: ReactNode }> = ({ children }) => {
  return <div className="relative group inline-block">{children}</div>;
};

export const TooltipTrigger: React.FC<{ children: ReactNode; asChild?: boolean }> = ({ children }) => {
  return <>{children}</>;
};

export const TooltipContent: React.FC<{ children: ReactNode; className?: string }> = ({
  children,
  className = ""
}) => {
  return (
    <div
      className={`absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 hidden group-hover:block z-50 px-2 py-1 text-xs rounded bg-slate-900 text-white whitespace-nowrap shadow-md pointer-events-none ${className}`}
    >
      {children}
    </div>
  );
};
