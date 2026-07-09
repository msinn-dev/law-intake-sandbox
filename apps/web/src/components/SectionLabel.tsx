import { useTheme } from "../theme/ThemeContext.js";

export function SectionLabel({ text }: { text: string }) {
  const C = useTheme().colors;
  const F = useTheme().fonts;
  return (
    <div
      style={{
        background: C.teal,
        color: C.white,
        fontFamily: F.fontBody,
        fontSize: 11,
        fontWeight: 700,
        letterSpacing: "0.08em",
        textTransform: "uppercase",
        padding: "6px 14px",
        borderRadius: 4,
        display: "inline-block",
        margin: "14px 22px 8px",
      }}
    >
      {text}
    </div>
  );
}
