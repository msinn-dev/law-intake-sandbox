import { useState } from "react";
import {
  abnOk,
  acnOk,
  ausPhoneOk,
  dob18Ok,
  dollarOk,
  minLengthOk,
  mobileOk,
  pctInRange,
} from "@intake/engine";
import type { FieldDef, FieldOption } from "@intake/engine";
import { useTheme } from "../theme/ThemeContext.js";

const MAX_TEXT = 255;
const MAX_TEXTAREA = 1000;

function normalisePhone(raw: string): string {
  const digits = raw.replace(/[\s-]/g, "");
  if (digits.startsWith("+61")) return `+61${digits.slice(3).replace(/\D/g, "")}`;
  if (digits.startsWith("0")) return `+61${digits.slice(1).replace(/\D/g, "")}`;
  return digits;
}

function blurHintFor(format: FieldDef["format"], value: string): string | null {
  if (!value) return null;
  switch (format) {
    case "dob":
      return dob18Ok(value) ? null : "Must indicate an age of 18 or older.";
    case "mobile":
      return mobileOk(value) ? null : "Enter a valid Australian mobile number.";
    case "phone":
      return ausPhoneOk(value) ? null : "Enter a valid Australian phone number.";
    case "dollar":
      return dollarOk(value) ? null : "Enter a valid dollar amount.";
    case "address":
      return minLengthOk(value, 10) ? null : "Enter a complete address.";
    case "percent":
      return pctInRange(value) ? null : "Enter a value between 0 and 100.";
    case "abn":
      return abnOk(value) ? null : "Enter a valid 11-digit ABN.";
    case "acn":
      return acnOk(value) ? null : "Enter a valid 9-digit ACN.";
    default:
      return null;
  }
}

function optLabel(o: string | FieldOption): string {
  return typeof o === "string" ? o : o.label;
}
function optValue(o: string | FieldOption): string {
  return typeof o === "string" ? o : o.value;
}

export interface FieldRendererProps {
  field: FieldDef;
  value: unknown;
  onChange: (value: unknown) => void;
  error?: string | null;
  /** Scopes the DOM id when the same field def is rendered once per repeating-group row — otherwise every row would emit the same id. */
  idPrefix?: string;
}

export function FieldRenderer({ field, value, onChange, error, idPrefix }: FieldRendererProps) {
  const C = useTheme().colors;
  const F = useTheme().fonts;
  const [blurHint, setBlurHint] = useState<string | null>(null);
  const strValue = value == null ? "" : String(value);
  const inputId = idPrefix ? `f_${idPrefix}_${field.id}` : `f_${field.id}`;

  const labelStyle: React.CSSProperties = {
    display: "block",
    fontFamily: F.fontBody,
    fontSize: 12,
    fontWeight: 600,
    color: error ? C.red : C.charcoal,
    marginBottom: 4,
  };
  const baseInputStyle: React.CSSProperties = {
    width: "100%",
    boxSizing: "border-box",
    padding: "8px 10px",
    borderRadius: 5,
    border: `1px solid ${error ? C.red : C.bgBorder}`,
    fontFamily: F.fontBody,
    fontSize: 13,
    color: C.text,
    background: C.white,
  };

  function handleBlur() {
    if (field.format) setBlurHint(blurHintFor(field.format, strValue));
    if (field.fieldType === "tel" && strValue) onChange(normalisePhone(strValue));
  }

  const maxLen = field.fieldType === "textarea" ? MAX_TEXTAREA : field.fieldType === "text" || field.fieldType === "email" ? MAX_TEXT : undefined;

  let control: React.ReactNode;

  if (field.fieldType === "textarea") {
    control = (
      <textarea
        id={inputId}
        rows={field.rows ?? 3}
        style={{ ...baseInputStyle, resize: "vertical" as const }}
        value={strValue}
        placeholder={field.placeholder}
        maxLength={MAX_TEXTAREA}
        onChange={(e) => onChange(e.target.value.slice(0, MAX_TEXTAREA))}
        onBlur={handleBlur}
      />
    );
  } else if (field.fieldType === "select") {
    control = (
      <select id={inputId} style={baseInputStyle} value={strValue} onChange={(e) => onChange(e.target.value)} onBlur={handleBlur}>
        <option value="">— Select —</option>
        {(field.options ?? []).map((o) => (
          <option key={optValue(o)} value={optValue(o)}>
            {optLabel(o)}
          </option>
        ))}
      </select>
    );
  } else if (field.fieldType === "radio") {
    const groupName = inputId;
    control = (
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {(field.options ?? []).map((o) => {
          const ov = optValue(o);
          const selected = strValue === ov;
          return (
            <label
              key={ov}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                padding: "6px 12px",
                borderRadius: 18,
                border: `1.5px solid ${selected ? C.teal : C.bgBorder}`,
                background: selected ? C.slatePale : C.white,
                fontFamily: F.fontBody,
                fontSize: 12,
                color: selected ? C.tealD : C.text,
                cursor: "pointer",
              }}
            >
              <input type="radio" name={groupName} value={ov} checked={selected} onChange={() => onChange(ov)} style={{ margin: 0 }} />
              {optLabel(o)}
            </label>
          );
        })}
      </div>
    );
  } else {
    control = (
      <input
        id={inputId}
        type={field.fieldType}
        style={baseInputStyle}
        value={strValue}
        placeholder={field.placeholder}
        maxLength={maxLen}
        onChange={(e) => onChange(maxLen ? e.target.value.slice(0, maxLen) : e.target.value)}
        onBlur={handleBlur}
      />
    );
  }

  const showCounter = (field.fieldType === "textarea" && strValue.length >= 800) || ((field.fieldType === "text" || field.fieldType === "email") && strValue.length >= 200);
  const remaining = (maxLen ?? 0) - strValue.length;
  const displayHint = error ?? blurHint;

  return (
    <div style={{ marginBottom: 14 }}>
      <label htmlFor={inputId} style={labelStyle}>
        {field.label}
        {field.validation?.required ? <span style={{ color: C.red }}> *</span> : null}
      </label>
      {field.sub ? <div style={{ fontFamily: F.fontBody, fontSize: 11, color: C.textL, marginBottom: 4 }}>{field.sub}</div> : null}
      {field.warn ? (
        <div style={{ background: C.warmPale, border: `1px solid ${C.warmL}`, borderRadius: 5, padding: "6px 10px", fontSize: 12, color: C.amber, marginBottom: 6 }}>
          {field.warn}
        </div>
      ) : null}
      {control}
      {showCounter ? (
        <div style={{ fontSize: 10, color: remaining < 20 ? C.red : C.textL, marginTop: 2, textAlign: "right" }}>{remaining} characters remaining</div>
      ) : null}
      {displayHint ? (
        <div data-blur-hint={!error} style={{ fontFamily: F.fontBody, fontSize: 11, color: C.red, marginTop: 4 }}>
          ⚠ {displayHint}
        </div>
      ) : null}
    </div>
  );
}
