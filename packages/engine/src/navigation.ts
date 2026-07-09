import { evaluateExpr } from "./expr.js";
import type { PageDef, PartDef, QuestionnaireState } from "./types.js";

/** The page list for a part is derived fresh from state on every call — pages are not fixed. */
export function getVisiblePages(part: PartDef, state: QuestionnaireState): PageDef[] {
  return part.pages.filter((page) => !page.showIf || evaluateExpr(page.showIf, state));
}
