import { useState } from "react";
import { useTheme } from "../theme/ThemeContext.js";

export function AdviceBox({ title, body, collapsible = true }: { title: string; body: string; collapsible?: boolean }) {
  const C = useTheme().colors;
  const F = useTheme().fonts;
  const [open, setOpen] = useState(!collapsible);

  return (
    <div
      style={{
        margin: "10px 22px",
        border: `1px solid ${C.warmL}`,
        borderRadius: 6,
        background: C.warmPale,
        overflow: "hidden",
      }}
    >
      <button
        type="button"
        onClick={() => collapsible && setOpen((o) => !o)}
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "10px 16px",
          background: "transparent",
          border: "none",
          cursor: collapsible ? "pointer" : "default",
          fontFamily: F.fontBody,
          fontSize: 13,
          fontWeight: 700,
          color: C.amber,
          textAlign: "left",
        }}
      >
        <span>⚠ {title}</span>
        {collapsible ? <span>{open ? "−" : "+"}</span> : null}
      </button>
      {open ? (
        <div style={{ padding: "0 16px 14px", fontFamily: F.fontBody, fontSize: 13, color: C.text, whiteSpace: "pre-wrap", lineHeight: 1.5 }}>
          {body}
        </div>
      ) : null}
    </div>
  );
}
