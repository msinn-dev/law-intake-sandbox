import type { Expr, FieldRef, Json, QuestionnaireState } from "./types.js";

function getPath(obj: unknown, path: string[]): unknown {
  let cur: unknown = obj;
  for (const key of path) {
    if (cur == null || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[key];
  }
  return cur;
}

/**
 * Resolves a field ref against either the full questionnaire state ("$part.path.to.field")
 * or, inside a `some.where` predicate, the current array item ("$$.field").
 */
export function resolveRef(ref: FieldRef, state: QuestionnaireState, item?: unknown): unknown {
  if (ref.startsWith("$$")) {
    const rest = ref.slice(2).replace(/^\./, "");
    return rest ? getPath(item, rest.split(".")) : item;
  }
  if (ref.startsWith("$")) {
    const path = ref.slice(1).split(".");
    return getPath(state, path);
  }
  throw new Error(`Invalid field ref "${ref}" — must start with "$" or "$$"`);
}

function isTruthy(v: unknown): boolean {
  if (Array.isArray(v)) return v.length > 0;
  return Boolean(v);
}

/** Age in whole years using the 365.25-day-year approximation (matches the original app). */
function ageInYears(dateStr: unknown): number | null {
  if (typeof dateStr !== "string" || !dateStr) return null;
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return null;
  const ms = Date.now() - d.getTime();
  if (ms < 0) return null;
  return ms / (1000 * 60 * 60 * 24 * 365.25);
}

export function evaluateExpr(expr: Expr | null | undefined, state: QuestionnaireState, item?: unknown): boolean {
  if (!expr) return true;

  if ("eq" in expr) return resolveRef(expr.eq[0], state, item) === expr.eq[1];
  if ("neq" in expr) return resolveRef(expr.neq[0], state, item) !== expr.neq[1];
  if ("startsWith" in expr) {
    const v = resolveRef(expr.startsWith[0], state, item);
    return typeof v === "string" && v.startsWith(expr.startsWith[1]);
  }
  if ("truthy" in expr) return isTruthy(resolveRef(expr.truthy, state, item));
  if ("falsy" in expr) return !isTruthy(resolveRef(expr.falsy, state, item));
  if ("gt" in expr) return Number(resolveRef(expr.gt[0], state, item)) > expr.gt[1];
  if ("gte" in expr) return Number(resolveRef(expr.gte[0], state, item)) >= expr.gte[1];
  if ("lt" in expr) return Number(resolveRef(expr.lt[0], state, item)) < expr.lt[1];
  if ("lte" in expr) return Number(resolveRef(expr.lte[0], state, item)) <= expr.lte[1];
  if ("ageLessThan" in expr) {
    const age = ageInYears(resolveRef(expr.ageLessThan[0], state, item));
    return age !== null && age < expr.ageLessThan[1];
  }
  if ("and" in expr) return expr.and.every((e) => evaluateExpr(e, state, item));
  if ("or" in expr) return expr.or.some((e) => evaluateExpr(e, state, item));
  if ("not" in expr) return !evaluateExpr(expr.not, state, item);
  if ("some" in expr) {
    const arr = resolveRef(expr.some.in, state, item);
    if (!Array.isArray(arr)) return false;
    return arr.some((entry) => evaluateExpr(expr.some.where, state, entry));
  }

  throw new Error(`Unrecognized expression: ${JSON.stringify(expr)}`);
}

export type { Json };
