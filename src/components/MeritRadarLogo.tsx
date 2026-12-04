import React from "react";

export const MERITRADAR_LOGO_SRC =
  "/assets/aistudio/Education_Radar_Gradient_Logo_c2f3e4fb.png";
export const MERITRADAR_WORDMARK_SRC =
  "/assets/aistudio/MeritRadar_Futuristic_Logo_Lockup_d20e61af.png";

interface MeritRadarLogoProps {
  subtitle?: string;
  collapsed?: boolean;
  forceLight?: boolean;
  size?: "sm" | "md" | "lg";
}

export const MeritRadarLogo: React.FC<MeritRadarLogoProps> = ({
  collapsed = false,
  size = "md"
}) => {
  if (collapsed) {
    return (
      <img
        src={MERITRADAR_LOGO_SRC}
        alt="MeritRadar"
        width={1536}
        height={1024}
        className="h-7 max-w-[36px] w-auto object-contain select-none shrink-0"
        draggable={false}
      />
    );
  }

  const iconHeightClass =
    size === "sm"
      ? "h-6 sm:h-7"
      : size === "lg"
        ? "h-10 sm:h-12"
        : "h-7 sm:h-9";
  const wordmarkHeightClass =
    size === "sm"
      ? "h-9 sm:h-11"
      : size === "lg"
        ? "h-16 sm:h-[76px]"
        : "h-[42px] sm:h-14";
  const gapClass = size === "lg" ? "gap-1" : "gap-0.5";

  return (
    <span className={`inline-flex items-center ${gapClass} max-w-full select-none shrink-0`}>
      <img
        src={MERITRADAR_LOGO_SRC}
        alt="MeritRadar icon"
        width={1536}
        height={1024}
        className={`${iconHeightClass} w-auto object-contain select-none shrink-0`}
        draggable={false}
      />
      <img
        src={MERITRADAR_WORDMARK_SRC}
        alt="MeritRadar"
        width={1573}
        height={724}
        className={`${wordmarkHeightClass} w-auto object-contain select-none shrink-0`}
        draggable={false}
      />
    </span>
  );
};
