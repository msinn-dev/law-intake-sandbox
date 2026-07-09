import { evaluateExpr } from "@intake/engine";
import type { FieldError, PageDef, PartDef, QuestionnaireState } from "@intake/engine";
import { findError } from "../util/findError.js";
import { AdviceBox } from "./AdviceBox.js";
import { DerivedListRenderer } from "./DerivedListRenderer.js";
import { FieldRenderer } from "./FieldRenderer.js";
import { FileUploadRenderer } from "./FileUploadRenderer.js";
import { InfoBox } from "./InfoBox.js";
import { RepeatingGroupRenderer } from "./RepeatingGroupRenderer.js";
import { SectionHeader } from "./SectionHeader.js";
import { SectionLabel } from "./SectionLabel.js";
import { StaticCard } from "./StaticCard.js";

export interface PageRendererProps {
  part: PartDef;
  page: PageDef;
  state: QuestionnaireState;
  onChangePart: (next: Record<string, unknown>) => void;
  errors: FieldError[];
}

export function PageRenderer({ part, page, state, onChangePart, errors }: PageRendererProps) {
  const container = state[part.id] ?? {};

  return (
    <div style={{ paddingBottom: 20 }}>
      {page.blocks.map((block, i) => {
        if ("showIf" in block && block.showIf && !evaluateExpr(block.showIf, state, container)) return null;

        switch (block.type) {
          case "field":
            return (
              <div style={{ margin: "10px 22px" }} key={block.id}>
                <FieldRenderer
                  field={block}
                  value={container[block.id]}
                  onChange={(v) => onChangePart({ ...container, [block.id]: v })}
                  error={findError(errors, block.id)}
                />
              </div>
            );
          case "sectionHeader":
            return <SectionHeader key={i} text={block.text} icon={block.icon} />;
          case "sectionLabel":
            return <SectionLabel key={i} text={block.text} />;
          case "infoBox":
            return <InfoBox key={i} title={block.title} body={block.body} />;
          case "adviceBox":
            return <AdviceBox key={i} title={block.title} body={block.body} collapsible={block.collapsible} />;
          case "staticCard":
            return <StaticCard key={i} icon={block.icon} title={block.title} body={block.body} />;
          case "fileUpload":
            return <FileUploadRenderer key={block.id} block={block} container={container} onChange={onChangePart} />;
          case "repeatingGroup":
            return <RepeatingGroupRenderer key={block.id} block={block} container={container} onChange={onChangePart} errors={errors} state={state} />;
          case "derivedList":
            return <DerivedListRenderer key={block.id} block={block} state={state} container={container} onChange={onChangePart} />;
          default:
            return null;
        }
      })}
    </div>
  );
}
