// Core schema types for the law-practice-agnostic questionnaire engine.
// A "schema" fully describes one questionnaire: branding, parts, pages, fields,
// conditional logic and validation. Nothing about a specific practice area is
// hardcoded in the engine — swapping verticals means swapping this JSON.

export type Json = string | number | boolean | null | JsonObject | Json[];
export type JsonObject = { [key: string]: Json | undefined };

// ─── State ──────────────────────────────────────────────────────────────────
// One object per part, keyed by part id. Each part's object is a flat bag of
// field-id -> value, where repeating-group values are arrays of item objects.
export type QuestionnaireState = Record<string, Record<string, unknown>>;

// ─── Conditional expression DSL ────────────────────────────────────────────
// Field refs are fully-qualified strings: "$part_a.engType" reads state.part_a.engType.
// Nested paths are supported: "$part_a.c1.dob". Inside a `some.where` predicate,
// "$$.field" refers to the current item being tested.
export type FieldRef = string;

export type Expr =
  | { eq: [FieldRef, Json] }
  | { neq: [FieldRef, Json] }
  | { startsWith: [FieldRef, string] }
  | { truthy: FieldRef }
  | { falsy: FieldRef }
  | { gt: [FieldRef, number] }
  | { gte: [FieldRef, number] }
  | { lt: [FieldRef, number] }
  | { lte: [FieldRef, number] }
  | { ageLessThan: [FieldRef, number] }
  | { and: Expr[] }
  | { or: Expr[] }
  | { not: Expr }
  | { some: { in: FieldRef; where: Expr } };

// ─── Validation ─────────────────────────────────────────────────────────────
export type ValidationRuleType =
  | "email"
  | "phone" // mode: mobile | landline | any (AU formats)
  | "date" // mode: notFuture | dob18
  | "dollar"
  | "percentRange"
  | "minLength" // needs `value`
  | "abn"
  | "acn";

export interface ValidationRule {
  type: ValidationRuleType;
  mode?: string;
  value?: number;
  message?: string;
  /** "hard" fails even if empty; "ifSet" (default) only checks format when a value is present. */
  when?: "hard" | "ifSet";
}

export interface FieldValidation {
  required?: boolean;
  rules?: ValidationRule[];
}

// ─── Fields ─────────────────────────────────────────────────────────────────
export type FieldType =
  | "text"
  | "email"
  | "tel"
  | "number"
  | "date"
  | "textarea"
  | "select"
  | "radio";

export interface FieldOption {
  value: string;
  label: string;
}

export type FieldFormat = "dob" | "mobile" | "phone" | "dollar" | "address" | "percent" | "abn" | "acn";

export interface FieldDef {
  type: "field";
  id: string;
  label: string;
  fieldType: FieldType;
  options?: (string | FieldOption)[];
  placeholder?: string;
  sub?: string;
  warn?: string;
  rows?: number;
  /** Drives blur-time-only semantic hints (e.g. "must be 18+"), separate from `validation` which blocks "Next". */
  format?: FieldFormat;
  showIf?: Expr;
  validation?: FieldValidation;
}

// ─── Blocks ─────────────────────────────────────────────────────────────────
export interface SectionHeaderBlock {
  type: "sectionHeader";
  text: string;
  icon?: string;
  showIf?: Expr;
}

export interface SectionLabelBlock {
  type: "sectionLabel";
  text: string;
  showIf?: Expr;
}

export interface InfoBoxBlock {
  type: "infoBox";
  title?: string;
  body: string;
  showIf?: Expr;
}

export interface AdviceBoxBlock {
  type: "adviceBox";
  title: string;
  body: string;
  collapsible?: boolean;
  showIf?: Expr;
}

export interface StaticCardBlock {
  type: "staticCard";
  icon?: string;
  title: string;
  body?: string;
  showIf?: Expr;
}

export interface FileUploadBlock {
  type: "fileUpload";
  id: string;
  label: string;
  accept?: string;
  showIf?: Expr;
}

// A repeating group is recursive: itemFields may themselves contain another
// repeatingGroup (e.g. SMSF -> members[]), covering nested repeats without a
// special-cased component.
export interface RepeatingGroupBlock {
  type: "repeatingGroup";
  id: string;
  itemLabel: string;
  countField: string; // sibling field id (in the same part) that drives count
  /** Overrides the auto-generated "Number of {itemLabel}s" count-field label (needed wherever naive pluralization is wrong, e.g. "Property" -> "Properties"). */
  countLabel?: string;
  min?: number;
  max?: number;
  itemFields: (FieldDef | RepeatingGroupBlock)[];
  /** Optional aggregate rule across all items, e.g. percentages must total 100. */
  aggregate?: {
    type: "sumEquals";
    field: string; // itemField id to sum
    target: number;
    onlyIfAllSet?: boolean;
  };
  showIf?: Expr;
}

// The "beneficiary profiles" pattern: a list whose items are *derived* by
// scanning other repeating groups elsewhere in the questionnaire (rather than
// directly authored), deduped by a name built from nameFields.
export interface DerivedListBlock {
  type: "derivedList";
  id: string;
  storageField: string; // part-state field: { [derivedKey]: { ...itemField values } }
  collect: { ref: FieldRef; nameFields: string[] }[];
  itemFields: FieldDef[];
  emptyMessage?: string;
  showIf?: Expr;
}

export type Block =
  | FieldDef
  | SectionHeaderBlock
  | SectionLabelBlock
  | InfoBoxBlock
  | AdviceBoxBlock
  | StaticCardBlock
  | FileUploadBlock
  | RepeatingGroupBlock
  | DerivedListBlock;

// ─── Pages / Parts / Schema ─────────────────────────────────────────────────
export interface PageDef {
  id: string;
  title: string;
  showIf?: Expr;
  blocks: Block[];
}

export interface PartDef {
  id: string;
  label: string;
  sub: string;
  pages: PageDef[];
}

export interface ThemeTokens {
  colors: Record<string, string>;
  fonts: Record<string, string>;
  sizes?: Record<string, string>;
  logoUrl?: string;
  logoAlt?: string;
  heroUrl?: string;
}

export interface QuestionnaireMeta {
  title: string;
  tagline?: string;
  introHeading: string;
  introBody: string;
  contact?: { phone?: string; email?: string };
  webhookUrl?: string | null;
}

export interface QuestionnaireSchema {
  id: string;
  meta: QuestionnaireMeta;
  theme: ThemeTokens;
  parts: PartDef[];
}

export interface FieldError {
  field: string; // e.g. "engType" or "c1Props.2.addr"
  message: string;
}
