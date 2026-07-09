import { useState } from "react";
import { getVisiblePages, validatePage } from "@intake/engine";
import type { Dispatch, SetStateAction } from "react";
import type { FieldError, PageDef, PartDef, QuestionnaireState } from "@intake/engine";

export interface QuestionnaireEngine {
  pages: PageDef[];
  currentPage: PageDef | undefined;
  pg: number;
  setPg: (idx: number) => void;
  total: number;
  pct: number;
  title: string;
  visited: Set<number>;
  errors: FieldError[];
  clearErrors: () => void;
  handleNext: () => boolean;
  onChangePart: (next: Record<string, unknown>) => void;
}

interface PartNavState {
  pg: number;
  visited: Set<number>;
  errors: FieldError[];
}

const DEFAULT_NAV: PartNavState = { pg: 0, visited: new Set([0]), errors: [] };

/**
 * Generalizes the original app's usePartA/B/C/D hooks into one hook whose per-part
 * navigation state (page index, visited set, errors) lives in a single `useState`
 * keyed by part id — the number of parts comes from the loaded schema at runtime,
 * so this can't call a hook once per part (that would violate the rules of hooks
 * once the schema's part count is only known after an async load).
 */
export function useQuestionnaireRunner(state: QuestionnaireState, setState: Dispatch<SetStateAction<QuestionnaireState>>) {
  const [navByPart, setNavByPart] = useState<Record<string, PartNavState>>({});

  function getNav(partId: string): PartNavState {
    return navByPart[partId] ?? DEFAULT_NAV;
  }

  function updateNav(partId: string, patch: Partial<PartNavState>) {
    setNavByPart((prev) => ({ ...prev, [partId]: { ...(prev[partId] ?? DEFAULT_NAV), ...patch } }));
  }

  function engineFor(part: PartDef): QuestionnaireEngine {
    const nav = getNav(part.id);
    const pages = getVisiblePages(part, state);
    const total = pages.length;
    const safePg = Math.min(nav.pg, Math.max(total - 1, 0));
    const pct = total > 0 ? Math.round(((safePg + 1) / total) * 100) : 0;
    const currentPage = pages[safePg];

    function setPg(idx: number) {
      const nextVisited = new Set(nav.visited);
      nextVisited.add(idx);
      updateNav(part.id, { pg: idx, errors: [], visited: nextVisited });
    }

    function clearErrors() {
      updateNav(part.id, { errors: [] });
    }

    function handleNext(): boolean {
      if (!currentPage) return true;
      const pageErrors = validatePage(part, currentPage, state);
      if (pageErrors.length > 0) {
        updateNav(part.id, { errors: pageErrors });
        document.getElementById("main-content")?.scrollTo({ top: 0, behavior: "smooth" });
        return false;
      }
      setPg(safePg + 1);
      return true;
    }

    function onChangePart(next: Record<string, unknown>) {
      setState((prev) => ({ ...prev, [part.id]: next }));
    }

    return {
      pages,
      currentPage,
      pg: safePg,
      setPg,
      total,
      pct,
      title: currentPage?.title ?? "",
      visited: nav.visited,
      errors: nav.errors,
      clearErrors,
      handleNext,
      onChangePart,
    };
  }

  return { engineFor };
}
