import React, { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";

export const HERO_TYPEWRITER_PHRASES = [
  "Your Potential Deserves the Right Opportunities.",
  "Turn Your Skills Into Career Opportunities.",
  "Discover Opportunities Beyond One Job.",
  "Know Where Your Resume Stands."
] as const;

const HIGHLIGHT_TARGETS = [
  "Right Opportunities",
  "Career Opportunities",
  "Opportunities Beyond One Job",
  "Resume Stands"
] as const;

function renderHighlightedText(text: string): React.ReactNode {
  for (const target of HIGHLIGHT_TARGETS) {
    const idx = text.indexOf(target);
    if (idx !== -1) {
      const before = text.slice(0, idx);
      const match = text.slice(idx, idx + target.length);
      const after = text.slice(idx + target.length);
      return (
        <>
          {before}
          <span className="text-teal-700 dark:text-teal-400">{match}</span>
          {after}
        </>
      );
    }
  }
  return text;
}

interface HeroTypewriterProps {
  phrases?: readonly string[];
  className?: string;
  as?: "h1" | "p" | "div";
  typingSpeedMs?: number;
  deletingSpeedMs?: number;
  pauseMs?: number;
}

export const HeroTypewriter: React.FC<HeroTypewriterProps> = ({
  phrases = HERO_TYPEWRITER_PHRASES,
  className = "",
  as: Component = "h1",
  typingSpeedMs = 42,
  deletingSpeedMs = 22,
  pauseMs = 2400
}) => {
  const shouldReduceMotion = useReducedMotion();
  const safePhrases = phrases.length > 0 ? phrases : HERO_TYPEWRITER_PHRASES;

  const [phraseIndex, setPhraseIndex] = useState(0);
  const [visibleChars, setVisibleChars] = useState(() => safePhrases[0].length);
  const [isDeleting, setIsDeleting] = useState(false);

  const activePhrase = safePhrases[phraseIndex % safePhrases.length];

  useEffect(() => {
    if (shouldReduceMotion) {
      return;
    }

    let timeoutId: ReturnType<typeof setTimeout>;

    if (!isDeleting && visibleChars < activePhrase.length) {
      timeoutId = setTimeout(() => {
        setVisibleChars((prev) => prev + 1);
      }, typingSpeedMs);
    } else if (!isDeleting && visibleChars >= activePhrase.length) {
      timeoutId = setTimeout(() => {
        setIsDeleting(true);
      }, pauseMs);
    } else if (isDeleting && visibleChars > 0) {
      timeoutId = setTimeout(() => {
        setVisibleChars((prev) => prev - 1);
      }, deletingSpeedMs);
    } else {
      timeoutId = setTimeout(() => {
        setIsDeleting(false);
        setPhraseIndex((prev) => (prev + 1) % safePhrases.length);
      }, 280);
    }

    return () => clearTimeout(timeoutId);
  }, [
    activePhrase.length,
    deletingSpeedMs,
    isDeleting,
    pauseMs,
    safePhrases.length,
    shouldReduceMotion,
    typingSpeedMs,
    visibleChars
  ]);

  const displayText = shouldReduceMotion
    ? safePhrases[0]
    : activePhrase.slice(0, visibleChars);

  return (
    <div
      className={`min-h-[7rem] sm:min-h-[8.25rem] lg:min-h-[10rem] flex items-start ${className}`}
      aria-label={activePhrase}
    >
      <Component className="text-[32px] sm:text-[40px] lg:text-[48px] font-bold text-[#0F172A] dark:text-white tracking-tight leading-[1.12] font-heading text-balance">
        <span>{renderHighlightedText(displayText)}</span>
        {!shouldReduceMotion && (
          <span aria-hidden="true" className="meritradar-typewriter-cursor" />
        )}
      </Component>
    </div>
  );
};
