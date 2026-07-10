import { collectDerivedNames } from "./derived.js";
import { evaluateExpr } from "./expr.js";
import type { Block, QuestionnaireSchema, QuestionnaireState } from "./types.js";

export interface BuiltPayload {
  form: string;
  submittedAt: string;
  sessionId: string;
  /** { [partId]: { [fieldId or repeatingGroupId or derivedListId]: value } } */
  data: Record<string, Record<string, unknown>>;
  /** "partId.fieldId" -> human label, for readable downstream consumption (e.g. Make.com). */
  fieldLabels: Record<string, string>;
}

/**
 * Builds the submission payload by walking the schema itself against live state —
 * deliberately not a hand-authored field mapping. This makes the class of bug found
 * in the original app (payload reading state properties that don't match what the
 * form actually wrote) structurally impossible: every id here comes from the same
 * schema that rendered the field.
 */
export function buildPayload(schema: QuestionnaireSchema, state: QuestionnaireState, sessionId: string): BuiltPayload {
  const data: Record<string, Record<string, unknown>> = {};
  const fieldLabels: Record<string, string> = {};

  for (const part of schema.parts) {
    const container = state[part.id] ?? {};
    const partData: Record<string, unknown> = {};
    for (const page of part.pages) {
      if (page.showIf && !evaluateExpr(page.showIf, state)) continue;
      for (const block of page.blocks) {
        collectBlock(block, container, state, part.id, partData, fieldLabels);
      }
    }
    data[part.id] = partData;
  }

  return { form: schema.id, submittedAt: new Date().toISOString(), sessionId, data, fieldLabels };
}

function collectBlock(
  block: Block,
  container: Record<string, unknown>,
  state: QuestionnaireState,
  partId: string,
  out: Record<string, unknown>,
  labels: Record<string, string>,
): void {
  if ("showIf" in block && block.showIf && !evaluateExpr(block.showIf, state, container)) return;

  switch (block.type) {
    case "field": {
      out[block.id] = container[block.id] ?? null;
      labels[`${partId}.${block.id}`] = block.label;
      break;
    }
    case "repeatingGroup": {
      const countRaw = container[block.countField];
      const count = typeof countRaw === "number" ? countRaw : parseInt(String(countRaw ?? 0), 10) || 0;
      const items = Array.isArray(container[block.id]) ? (container[block.id] as Record<string, unknown>[]) : [];
      const collected: Record<string, unknown>[] = [];
      for (let i = 0; i < count; i++) {
        const item = items[i] ?? {};
        const itemOut: Record<string, unknown> = {};
        for (const sub of block.itemFields) {
          collectBlock(sub, item, state, partId, itemOut, labels);
        }
        collected.push(itemOut);
      }
      out[block.id] = collected;
      labels[`${partId}.${block.id}`] = block.itemLabel;
      break;
    }
    case "derivedList": {
      const names = collectDerivedNames(block, state);
      const storage = (container[block.storageField] as Record<string, Record<string, unknown>>) ?? {};
      out[block.id] = names.map((name) => {
        const profile = storage[name] ?? {};
        const itemOut: Record<string, unknown> = { name };
        for (const f of block.itemFields) itemOut[f.id] = profile[f.id] ?? null;
        return itemOut;
      });
      break;
    }
    case "fileUpload": {
      out[block.id] = Array.isArray(container[block.id]) ? container[block.id] : [];
      labels[`${partId}.${block.id}`] = block.label;
      break;
    }
    default:
      break; // sectionHeader/sectionLabel/infoBox/adviceBox/staticCard carry no data
  }
}
