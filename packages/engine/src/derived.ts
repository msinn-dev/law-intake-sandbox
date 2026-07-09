import { resolveRef } from "./expr.js";
import type { DerivedListBlock, QuestionnaireState } from "./types.js";

/**
 * Resolves a derivedList block's item keys by scanning the referenced repeating
 * groups elsewhere in the questionnaire and deduping by a name built from
 * `nameFields` (e.g. beneficiaries pulled from gift + residuary-estate lists).
 */
export function collectDerivedNames(block: DerivedListBlock, state: QuestionnaireState): string[] {
  const seen = new Set<string>();
  for (const source of block.collect) {
    const arr = resolveRef(source.ref, state);
    if (!Array.isArray(arr)) continue;
    for (const item of arr) {
      if (!item || typeof item !== "object") continue;
      const name = source.nameFields
        .map((f) => String((item as Record<string, unknown>)[f] ?? "").trim())
        .filter(Boolean)
        .join(" ")
        .trim();
      if (name) seen.add(name);
    }
  }
  return Array.from(seen);
}
