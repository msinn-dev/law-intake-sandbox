import { useTheme } from "../theme/ThemeContext.js";

export function RestoreBanner({ onDismiss, onClear }: { onDismiss: () => void; onClear: () => void }) {
  const C = useTheme().colors;
  const F = useTheme().fonts;
  return (
    <div
      style={{
        background: C.slatePale,
        borderBottom: `1px solid ${C.bgBorder}`,
        padding: "8px 20px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 16,
        fontFamily: F.fontBody,
        fontSize: 12,
        color: C.text,
      }}
    >
      <span>We restored your previous answers.</span>
      <button
        type="button"
        onClick={onDismiss}
        style={{ background: "none", border: "none", color: C.teal, cursor: "pointer", fontFamily: F.fontBody, fontSize: 12, textDecoration: "underline" }}
      >
        Dismiss
      </button>
      <button
        type="button"
        onClick={onClear}
        style={{ background: "none", border: "none", color: C.textL, cursor: "pointer", fontFamily: F.fontBody, fontSize: 12, textDecoration: "underline" }}
      >
        Start over instead
      </button>
    </div>
  );
}
