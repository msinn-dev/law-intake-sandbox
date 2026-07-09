import type { BuiltPayload, QuestionnaireSchema } from "@intake/engine";
import { useTheme } from "../theme/ThemeContext.js";

export interface SubmissionSummaryProps {
  schema: QuestionnaireSchema;
  payload: BuiltPayload;
  onStartOver: () => void;
}

function isEmptyVal(v: unknown): boolean {
  if (v === null || v === undefined) return true;
  if (typeof v === "string" && v.trim() === "") return true;
  if (Array.isArray(v) && v.length === 0) return true;
  return false;
}

function formatFieldValue(v: unknown): string {
  if (isEmptyVal(v)) return "—";
  if (typeof v === "boolean") return v ? "Yes" : "No";
  return String(v);
}

/** Best-effort lookup of a common field id across all parts — used to build the header strip. Falls back to nothing if the schema doesn't happen to define these ids. */
function findFirst(payload: BuiltPayload, keys: string[]): string | undefined {
  for (const part of Object.values(payload.data)) {
    for (const key of keys) {
      const v = (part as Record<string, unknown>)[key];
      if (typeof v === "string" && v.trim() !== "") return v;
    }
  }
  return undefined;
}

function ageFromDob(dob: string): number | null {
  const d = new Date(dob);
  if (Number.isNaN(d.getTime())) return null;
  const ms = Date.now() - d.getTime();
  if (ms < 0) return null;
  return Math.floor(ms / (1000 * 60 * 60 * 24 * 365.25));
}

export function SubmissionSummary({ schema, payload, onStartOver }: SubmissionSummaryProps) {
  const C = useTheme().colors;
  const F = useTheme().fonts;

  const firstName = findFirst(payload, ["firstName"]);
  const lastName = findFirst(payload, ["lastName"]);
  const dob = findFirst(payload, ["dob"]);
  const practiceArea = findFirst(payload, ["practiceArea"]);
  const urgency = findFirst(payload, ["urgency"]);
  const email = findFirst(payload, ["email"]);
  const phone = findFirst(payload, ["phone"]);

  const fullName = [firstName, lastName].filter(Boolean).join(" ") || "Client";
  const age = dob ? ageFromDob(dob) : null;

  const chip = (text: string): React.ReactNode => (
    <span
      style={{
        display: "inline-block",
        background: C.slatePale,
        color: C.tealD,
        fontFamily: F.fontBody,
        fontSize: 12,
        fontWeight: 600,
        borderRadius: 14,
        padding: "4px 12px",
        marginRight: 8,
        marginBottom: 8,
      }}
    >
      {text}
    </span>
  );

  return (
    <div style={{ padding: "32px 28px" }}>
      <div
        style={{
          background: C.warmPale,
          border: `1px solid ${C.warmL}`,
          borderRadius: 6,
          padding: "6px 14px",
          display: "inline-block",
          fontFamily: F.fontBody,
          fontSize: 11,
          fontWeight: 700,
          letterSpacing: "0.06em",
          textTransform: "uppercase",
          color: C.amber,
          marginBottom: 16,
        }}
      >
        Sandbox submission — dummy client record
      </div>

      <div style={{ fontFamily: F.fontHeading, fontSize: 24, fontWeight: 700, color: C.charcoal, marginBottom: 4 }}>{fullName}</div>
      <div style={{ fontFamily: F.fontBody, fontSize: 13, color: C.textL, marginBottom: 16 }}>
        Submitted {new Date(payload.submittedAt).toLocaleString()}
      </div>

      <div style={{ marginBottom: 24 }}>
        {age !== null ? chip(`Age ${age}`) : null}
        {practiceArea ? chip(practiceArea) : null}
        {urgency ? chip(urgency) : null}
        {email ? chip(email) : null}
        {phone ? chip(phone) : null}
      </div>

      {schema.parts.map((part) => {
        const data = payload.data[part.id] ?? {};
        const entries = Object.entries(data).filter(([, v]) => !isEmptyVal(v));
        if (entries.length === 0) return null;

        return (
          <div key={part.id} style={{ marginBottom: 20, border: `1px solid ${C.bgBorder}`, borderRadius: 8, overflow: "hidden" }}>
            <div style={{ background: C.slatePale, padding: "10px 16px", fontFamily: F.fontHeading, fontSize: 13, fontWeight: 700, color: C.tealD }}>
              {part.label}
            </div>
            <div style={{ padding: "12px 16px" }}>
              {entries.map(([key, value]) => {
                const label = payload.fieldLabels[`${part.id}.${key}`] ?? key;
                return (
                  <div key={key} style={{ display: "flex", padding: "6px 0", borderBottom: `1px solid ${C.bg}`, gap: 16 }}>
                    <div style={{ flex: "0 0 220px", fontFamily: F.fontBody, fontSize: 12, fontWeight: 600, color: C.textL }}>{label}</div>
                    <div style={{ flex: 1, fontFamily: F.fontBody, fontSize: 13, color: C.text }}>
                      {Array.isArray(value) ? (
                        value.map((item, i) => (
                          <div key={i} style={{ marginBottom: 4 }}>
                            {typeof item === "object" && item !== null
                              ? Object.entries(item as Record<string, unknown>)
                                  .filter(([, v]) => !isEmptyVal(v))
                                  .map(([k, v]) => `${k}: ${formatFieldValue(v)}`)
                                  .join(" · ")
                              : formatFieldValue(item)}
                          </div>
                        ))
                      ) : (
                        formatFieldValue(value)
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}

      <button
        onClick={onStartOver}
        style={{
          border: `1.5px solid ${C.charcoal}`,
          background: "transparent",
          color: C.charcoal,
          fontFamily: F.fontBody,
          fontSize: 13,
          fontWeight: 600,
          borderRadius: 22,
          padding: "10px 24px",
          cursor: "pointer",
        }}
      >
        Start a new sample intake
      </button>
    </div>
  );
}
