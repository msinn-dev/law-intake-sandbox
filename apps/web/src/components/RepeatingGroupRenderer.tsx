import { evaluateExpr } from "@intake/engine";
import type { FieldError, QuestionnaireState, RepeatingGroupBlock } from "@intake/engine";
import { useTheme } from "../theme/ThemeContext.js";
import { findError } from "../util/findError.js";
import { FieldRenderer } from "./FieldRenderer.js";

function generateKey(): string {
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function blankItem(itemFields: RepeatingGroupBlock["itemFields"]): Record<string, unknown> {
  const item: Record<string, unknown> = { __key: generateKey() };
  for (const sub of itemFields) {
    item[sub.id] = sub.type === "repeatingGroup" ? [] : "";
    if (sub.type === "repeatingGroup") item[sub.countField] = 0;
  }
  return item;
}

export interface RepeatingGroupRendererProps {
  block: RepeatingGroupBlock;
  container: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
  errors: FieldError[];
  /** Full questionnaire state — needed so item-level `showIf` (e.g. "$$.hasDebt") can also read other parts/pages. */
  state: QuestionnaireState;
  pathPrefix?: string;
}

export function RepeatingGroupRenderer({ block, container, onChange, errors, state, pathPrefix = "" }: RepeatingGroupRendererProps) {
  const C = useTheme().colors;
  const F = useTheme().fonts;

  const countRaw = container[block.countField];
  const count = typeof countRaw === "number" ? countRaw : parseInt(String(countRaw ?? 0), 10) || 0;
  const items = (Array.isArray(container[block.id]) ? container[block.id] : []) as Record<string, unknown>[];
  const groupPath = pathPrefix ? `${pathPrefix}.${block.id}` : block.id;
  const min = block.min ?? 0;
  const max = block.max ?? 20;

  function setCount(next: number) {
    const clamped = Math.max(min, Math.min(max, Number.isFinite(next) ? next : min));
    let nextItems = items.slice();
    if (clamped > nextItems.length) {
      while (nextItems.length < clamped) nextItems.push(blankItem(block.itemFields));
    } else {
      nextItems = nextItems.slice(0, clamped);
    }
    onChange({ ...container, [block.countField]: next, [block.id]: nextItems });
  }

  function updateItem(idx: number, nextItem: Record<string, unknown>) {
    onChange({ ...container, [block.id]: items.map((it, i) => (i === idx ? nextItem : it)) });
  }

  return (
    <div style={{ margin: "10px 22px" }}>
      <FieldRenderer
        field={{ type: "field", id: block.countField, label: block.countLabel ?? `Number of ${block.itemLabel.toLowerCase()}s`, fieldType: "number", validation: { required: true } }}
        value={countRaw}
        onChange={(v) => setCount(typeof v === "number" ? v : parseInt(String(v), 10) || 0)}
        error={findError(errors, groupPath) ?? findError(errors, block.countField)}
        idPrefix={groupPath}
      />
      {items.slice(0, count).map((item, idx) => (
        <div
          key={String(item.__key ?? idx)}
          style={{
            border: `1px solid ${C.bgBorder}`,
            borderRadius: 6,
            padding: 14,
            marginBottom: 10,
            background: C.slatePale,
          }}
        >
          <div style={{ fontFamily: F.fontBody, fontSize: 11, fontWeight: 700, color: C.textL, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8 }}>
            {block.itemLabel} {idx + 1}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "0 14px" }}>
            {block.itemFields
              .filter((sub): sub is Extract<typeof sub, { type: "field" }> => sub.type === "field")
              .filter((sub) => !sub.showIf || evaluateExpr(sub.showIf, state, item))
              .map((sub) => (
                <FieldRenderer
                  key={sub.id}
                  field={sub}
                  value={item[sub.id]}
                  onChange={(v) => updateItem(idx, { ...item, [sub.id]: v })}
                  error={findError(errors, `${groupPath}.${idx}.${sub.id}`)}
                  idPrefix={`${groupPath}_${idx}`}
                />
              ))}
          </div>
          {block.itemFields
            .filter((sub) => sub.type === "repeatingGroup")
            .map((sub) => (
              <RepeatingGroupRenderer
                key={sub.id}
                block={sub}
                container={item}
                onChange={(nextItem) => updateItem(idx, nextItem)}
                errors={errors}
                state={state}
                pathPrefix={`${groupPath}.${idx}`}
              />
            ))}
        </div>
      ))}
      {block.aggregate?.type === "sumEquals" ? <AggregateSumBanner block={block} items={items.slice(0, count)} /> : null}
    </div>
  );
}

function AggregateSumBanner({ block, items }: { block: RepeatingGroupBlock; items: Record<string, unknown>[] }) {
  const C = useTheme().colors;
  const F = useTheme().fonts;
  if (!block.aggregate || block.aggregate.type !== "sumEquals" || items.length === 0) return null;
  const { field, target } = block.aggregate;
  const sum = items.reduce((acc, it) => acc + (Number(it[field]) || 0), 0);
  const ok = Math.abs(sum - target) < 0.01;
  return (
    <div
      style={{
        fontFamily: F.fontBody,
        fontSize: 12,
        fontWeight: 600,
        color: ok ? C.green : C.red,
        padding: "6px 10px",
        borderRadius: 5,
        background: ok ? C.greenL : "#fbeaea",
        marginTop: 4,
      }}
    >
      {ok ? `✓ Percentages total ${target}%` : `⚠ Percentages total ${Math.round(sum * 100) / 100}% — must equal ${target}%`}
    </div>
  );
}
