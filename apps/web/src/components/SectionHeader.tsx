import { useTheme } from "../theme/ThemeContext.js";

export function SectionHeader({ text, icon }: { text: string; icon?: string }) {
  const C = useTheme().colors;
  const F = useTheme().fonts;
  return (
    <div style={{ padding: "18px 22px 12px", borderBottom: `1px solid ${C.bgBorder}` }}>
      <h2 style={{ margin: 0, fontFamily: F.fontHeading, fontSize: 20, fontWeight: 600, color: C.charcoal }}>
        {icon ? <span style={{ marginRight: 8 }}>{icon}</span> : null}
        {text}
      </h2>
    </div>
  );
}
