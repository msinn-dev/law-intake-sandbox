import { useTheme } from "../theme/ThemeContext.js";

export function StaticCard({ icon, title, body }: { icon?: string; title: string; body?: string }) {
  const C = useTheme().colors;
  const F = useTheme().fonts;
  return (
    <div style={{ padding: "48px 24px", textAlign: "center" }}>
      {icon ? <div style={{ fontSize: 40, marginBottom: 12 }}>{icon}</div> : null}
      <div style={{ fontFamily: F.fontHeading, fontSize: 20, fontWeight: 600, color: C.charcoal, marginBottom: 8 }}>{title}</div>
      {body ? <div style={{ fontFamily: F.fontBody, fontSize: 14, color: C.textL, maxWidth: 480, margin: "0 auto" }}>{body}</div> : null}
    </div>
  );
}
