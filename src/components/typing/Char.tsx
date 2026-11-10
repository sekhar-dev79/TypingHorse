import { memo } from "react";
import type { CharState } from "../../core/TypingEngine";

interface CharProps {
  char: CharState;
  isActive: boolean;
  blindMode?: boolean;
  flipColors?: boolean;
  indicateTypos?: "off" | "below" | "replace";
}

function CharComponent({
  char,
  blindMode,
  flipColors,
  indicateTypos = "off",
}: CharProps) {
  let displayChar = char.char;
  let belowChar: string | null = null;

  if (indicateTypos !== "off" && char.status === "incorrect" && char.typed) {
    if (indicateTypos === "replace") displayChar = char.typed;
    if (indicateTypos === "below") belowChar = char.typed;
  }

  const getStyle = () => {
    // Blind Mode: Hide errors, typed text is primary, pending is muted
    if (blindMode) {
      return char.status === "pending"
        ? "text-(--th-text-muted)"
        : "text-(--th-text-primary)";
    }

    // Flip Colors: Typed text is muted, pending text is bright
    if (flipColors) {
      if (char.status === "correct") return "text-(--th-text-muted)";
      if (char.status === "incorrect")
        return "text-(--th-incorrect) underline decoration-(--th-incorrect)/40 decoration-2 underline-offset-2";
      if (char.status === "extra") return "text-(--th-extra) opacity-80";
      return "text-(--th-text-primary)";
    }

    // Default Mode: Typed text uses theme colors, pending stays completely muted
    if (char.status === "correct") return "text-(--th-correct)";
    if (char.status === "incorrect")
      return "text-(--th-incorrect) underline decoration-(--th-incorrect)/40 decoration-2 underline-offset-2";
    if (char.status === "extra") return "text-(--th-extra) opacity-80";

    // 🛡️ THE FIX: Pending characters are always muted until typed
    return "text-(--th-text-muted)";
  };

  return (
    <span className={`relative inline-block ${getStyle()}`}>
      {displayChar}
      {belowChar && (
        <span className="absolute left-0 -bottom-4 text-[0.6em] font-bold text-(--th-incorrect) opacity-80 leading-none">
          {belowChar}
        </span>
      )}
    </span>
  );
}

export const Char = memo(CharComponent, (prev, next) => {
  return (
    prev.char.char === next.char.char &&
    prev.char.status === next.char.status &&
    prev.char.typed === next.char.typed &&
    prev.blindMode === next.blindMode &&
    prev.flipColors === next.flipColors &&
    prev.indicateTypos === next.indicateTypos
  );
});
