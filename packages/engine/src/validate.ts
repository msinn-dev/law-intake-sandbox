import { evaluateExpr } from "./expr.js";
import type {
  FieldDef,
  FieldError,
  PageDef,
  PartDef,
  QuestionnaireState,
  RepeatingGroupBlock,
  ValidationRule,
} from "./types.js";
import {
  abnOk,
  acnOk,
  ausPhoneOk,
  dateNotFuture,
  dob18Ok,
  dollarOk,
  emailOk,
  minLengthOk,
  mobileOk,
  pctInRange,
} from "./validators.js";

function isEmptyValue(v: unknown): boolean {
  return v === null || v === undefined || v === "";
}

function checkRule(rule: ValidationRule, value: unknown): boolean {
  const s = String(value);
  switch (rule.type) {
    case "email":
      return emailOk(s);
    case "phone":
      return rule.mode === "mobile" ? mobileOk(s) : ausPhoneOk(s);
    case "date":
      return rule.mode === "dob18" ? dob18Ok(s) : dateNotFuture(s);
    case "dollar":
      return dollarOk(s);
    case "percentRange":
      return pctInRange(value);
    case "minLength":
      return minLengthOk(s, rule.value ?? 0);
    case "abn":
      return abnOk(s);
    case "acn":
      return acnOk(s);
    default:
      return true;
  }
}

function defaultRuleMessage(rule: ValidationRule, label: string): string {
  switch (rule.type) {
    case "email":
      return `${label} must be a valid email address.`;
    case "phone":
      return `${label} must be a valid Australian ${rule.mode === "mobile" ? "mobile" : "phone"} number.`;
    case "date":
      return rule.mode === "dob18" ? `${label} must indicate an age of 18 or older.` : `${label} cannot be in the future.`;
    case "dollar":
      return `${label} must be a valid dollar amount.`;
    case "percentRange":
      return `${label} must be between 0 and 100.`;
    case "minLength":
      return `${label} must be at least ${rule.value} characters.`;
    case "abn":
      return `${label} must be a valid 11-digit ABN.`;
    case "acn":
      return `${label} must be a valid 9-digit ACN.`;
    default:
      return `${label} is invalid.`;
  }
}

function validateField(
  field: FieldDef,
  container: Record<string, unknown>,
  state: QuestionnaireState,
  idPrefix: string,
  errors: FieldError[],
): void {
  if (field.showIf && !evaluateExpr(field.showIf, state, container)) return;

  const value = container[field.id];
  const fieldPath = idPrefix ? `${idPrefix}.${field.id}` : field.id;

  if (field.validation?.required && isEmptyValue(value)) {
    errors.push({ field: fieldPath, message: `${field.label} is required.` });
    return;
  }

  for (const rule of field.validation?.rules ?? []) {
    const when = rule.when ?? "ifSet";
    if (isEmptyValue(value)) {
      if (when === "hard") errors.push({ field: fieldPath, message: rule.message ?? `${field.label} is required.` });
      continue;
    }
    if (!checkRule(rule, value)) {
      errors.push({ field: fieldPath, message: rule.message ?? defaultRuleMessage(rule, field.label) });
    }
  }
}

function validateRepeatingGroup(
  block: RepeatingGroupBlock,
  container: Record<string, unknown>,
  state: QuestionnaireState,
  idPrefix: string,
  errors: FieldError[],
): void {
  if (block.showIf && !evaluateExpr(block.showIf, state, container)) return;

  const countRaw = container[block.countField];
  const count = typeof countRaw === "number" ? countRaw : parseInt(String(countRaw ?? 0), 10) || 0;
  const items = Array.isArray(container[block.id]) ? (container[block.id] as Record<string, unknown>[]) : [];
  const groupPath = idPrefix ? `${idPrefix}.${block.id}` : block.id;

  for (let i = 0; i < count; i++) {
    const item = items[i] ?? {};
    const itemPath = `${groupPath}.${i}`;
    for (const sub of block.itemFields) {
      if (sub.type === "repeatingGroup") {
        validateRepeatingGroup(sub, item, state, itemPath, errors);
      } else {
        validateField(sub, item, state, itemPath, errors);
      }
    }
  }

  if (block.aggregate?.type === "sumEquals") {
    const { field, target, onlyIfAllSet } = block.aggregate;
    const relevant = items.slice(0, count);
    const allSet = relevant.every((it) => !isEmptyValue(it[field]));
    const shouldCheck = relevant.length > 0 && (onlyIfAllSet === false || allSet);
    if (shouldCheck) {
      const sum = relevant.reduce((acc, it) => acc + (Number(it[field]) || 0), 0);
      if (Math.abs(sum - target) > 0.01) {
        errors.push({
          field: groupPath,
          message: `${block.itemLabel} percentages must total ${target}% (currently ${Math.round(sum * 100) / 100}%).`,
        });
      }
    }
  }
}

export function validatePage(part: PartDef, page: PageDef, state: QuestionnaireState): FieldError[] {
  const errors: FieldError[] = [];
  if (page.showIf && !evaluateExpr(page.showIf, state)) return errors;

  const container = state[part.id] ?? {};
  for (const block of page.blocks) {
    if (block.type === "field") {
      validateField(block, container, state, "", errors);
    } else if (block.type === "repeatingGroup") {
      validateRepeatingGroup(block, container, state, "", errors);
    }
    // sectionHeader/sectionLabel/infoBox/adviceBox/staticCard/fileUpload/derivedList:
    // no blocking validation, matching the original app's behavior.
  }
  return errors;
}
