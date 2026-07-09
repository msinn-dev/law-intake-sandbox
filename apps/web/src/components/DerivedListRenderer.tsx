import { collectDerivedNames } from "@intake/engine";
import type { DerivedListBlock, QuestionnaireState } from "@intake/engine";
import { useTheme } from "../theme/ThemeContext.js";
import { FieldRenderer } from "./FieldRenderer.js";
import { InfoBox } from "./InfoBox.js";

export interface DerivedListRendererProps {
  block: DerivedListBlock;
  state: QuestionnaireState;
  container: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
}

export function DerivedListRenderer({ block, state, container, onChange }: DerivedListRendererProps) {
  const C = useTheme().colors;
  const F = useTheme().fonts;
  const names = collectDerivedNames(block, state);
  const storage = (container[block.storageField] as Record<string, Record<string, unknown>>) ?? {};

  if (names.length === 0) {
    return <InfoBox body={block.emptyMessage ?? "No entries yet — complete the earlier distribution pages first."} />;
  }

  function updateProfile(name: string, fieldId: string, value: unknown) {
    onChange({
      ...container,
      [block.storageField]: {
        ...storage,
        [name]: { ...(storage[name] ?? {}), [fieldId]: value },
      },
    });
  }

  return (
    <div style={{ margin: "10px 22px" }}>
      {names.map((name) => (
        <div key={name} style={{ border: `1px solid ${C.bgBorder}`, borderRadius: 6, padding: 14, marginBottom: 10, background: C.slatePale }}>
          <div style={{ fontFamily: F.fontHeading, fontSize: 14, fontWeight: 700, color: C.charcoal, marginBottom: 8 }}>{name}</div>
          {block.itemFields.map((f) => (
            <FieldRenderer
              key={f.id}
              field={f}
              value={storage[name]?.[f.id]}
              onChange={(v) => updateProfile(name, f.id, v)}
              idPrefix={`${block.id}_${name}`}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
