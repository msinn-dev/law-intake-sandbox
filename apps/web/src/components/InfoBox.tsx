import { useTheme } from "../theme/ThemeContext.js";

export function InfoBox({ title, body }: { title?: string; body: string }) {
  const C = useTheme().colors;
  const F = useTheme().fonts;
  return (
    <div
      style={{
        margin: "10px 22px",
        padding: "12px 16px",
        background: C.slatePale,
        border: `1px solid ${C.bgBorder}`,
        borderRadius: 6,
        fontFamily: F.fontBody,
        fontSize: 13,
        color: C.text,
      }}
    >
      {title ? <div style={{ fontWeight: 700, marginBottom: 4, color: C.tealD }}>{title}</div> : null}
      <div style={{ whiteSpace: "pre-wrap", lineHeight: 1.5 }}>{body}</div>
    </div>
  );
}
