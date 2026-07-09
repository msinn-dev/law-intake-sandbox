import type { FieldError } from "@intake/engine";
import { useTheme } from "../theme/ThemeContext.js";

export function ErrorBanner({ errors }: { errors: FieldError[] }) {
  const C = useTheme().colors;
  const F = useTheme().fonts;
  if (errors.length === 0) return null;

  return (
    <div
      style={{
        margin: "16px 22px 0",
        padding: "12px 16px",
        background: "#fbeaea",
        border: `1px solid ${C.red}`,
        borderRadius: 6,
        fontFamily: F.fontBody,
        fontSize: 13,
        color: C.red,
      }}
    >
      <div style={{ fontWeight: 700, marginBottom: 4 }}>⚠ Please fix the following before continuing:</div>
      <ul style={{ margin: 0, paddingLeft: 18 }}>
        {errors.map((e, i) => (
          <li key={`${e.field}-${i}`}>{e.message}</li>
        ))}
      </ul>
    </div>
  );
}
