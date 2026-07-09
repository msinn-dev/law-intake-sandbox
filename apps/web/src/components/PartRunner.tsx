import type { PartDef, QuestionnaireState } from "@intake/engine";
import type { QuestionnaireEngine } from "../engine/useQuestionnaireEngine.js";
import { useTheme } from "../theme/ThemeContext.js";
import { ErrorBanner } from "./ErrorBanner.js";
import { PageRenderer } from "./PageRenderer.js";

export interface PartRunnerProps {
  part: PartDef;
  state: QuestionnaireState;
  engine: QuestionnaireEngine;
  onAdvance: () => void;
  onBack: () => void;
  isLastPart: boolean;
  isFirstPart: boolean;
}

export function PartRunner({ part, state, engine, onAdvance, onBack, isLastPart, isFirstPart }: PartRunnerProps) {
  const C = useTheme().colors;
  const F = useTheme().fonts;
  const isLastPage = engine.pg === engine.total - 1;
  const isFirstPage = engine.pg === 0;

  function handleNextClick() {
    const ok = engine.handleNext();
    if (ok && isLastPage) onAdvance();
  }

  function handleBackClick() {
    engine.clearErrors();
    if (isFirstPage) {
      onBack();
    } else {
      engine.setPg(Math.max(engine.pg - 1, 0));
    }
  }

  const btnBase: React.CSSProperties = {
    padding: "10px 28px",
    borderRadius: 22,
    border: "none",
    cursor: "pointer",
    fontFamily: F.fontBody,
    fontSize: 13,
    fontWeight: 600,
    letterSpacing: "0.03em",
    transition: "opacity 0.15s, background 0.15s",
  };

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
      <div style={{ marginBottom: 10 }}>
        <div style={{ height: 5, borderRadius: 3, background: C.bgBorder, overflow: "hidden", marginBottom: 6 }}>
          <div style={{ height: "100%", width: `${engine.pct}%`, background: C.teal, transition: "width 0.3s ease", borderRadius: 3 }} />
        </div>
        <div style={{ fontFamily: F.fontBody, fontSize: 11, color: C.textL }}>
          Page {engine.pg + 1} of {engine.total} &nbsp;·&nbsp; {engine.pct}% complete
        </div>
      </div>

      <div
        id="main-content"
        style={{
          background: C.white,
          border: `1px solid ${C.bgBorder}`,
          borderRadius: 8,
          flex: 1,
          minHeight: 0,
          overflowY: "auto",
          overflowX: "hidden",
          boxShadow: "0 1px 6px rgba(0,0,0,0.07)",
        }}
      >
        <ErrorBanner errors={engine.errors} />
        {engine.currentPage ? (
          <PageRenderer part={part} page={engine.currentPage} state={state} onChangePart={engine.onChangePart} errors={engine.errors} />
        ) : null}
      </div>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 16, flexWrap: "wrap", gap: 8 }}>
        <button
          onClick={handleBackClick}
          disabled={isFirstPage && isFirstPart}
          style={{
            ...btnBase,
            background: "transparent",
            border: `1.5px solid ${isFirstPage && isFirstPart ? C.bgBorder : C.charcoal}`,
            color: isFirstPage && isFirstPart ? C.textL : C.charcoal,
            opacity: isFirstPage && isFirstPart ? 0.45 : 1,
          }}
        >
          ← Back
        </button>
        <div style={{ fontFamily: F.fontBody, fontSize: 12, color: C.textL, textAlign: "center", flex: 1, padding: "0 10px" }}>{engine.title}</div>
        <button
          onClick={handleNextClick}
          style={{ ...btnBase, background: isLastPage ? C.green : C.teal, color: C.white }}
        >
          {isLastPage ? (isLastPart ? "Submit Questionnaire" : "Proceed →") : "Next →"}
        </button>
      </div>
    </div>
  );
}
