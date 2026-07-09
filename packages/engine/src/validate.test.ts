import assert from "node:assert/strict";
import { test } from "node:test";
import { validatePage } from "./validate.js";
import type { PageDef, PartDef, QuestionnaireState, RepeatingGroupBlock } from "./types.js";

const part: PartDef = { id: "part_a", label: "Part A", sub: "", pages: [] };

test("hard-required field blocks when empty", () => {
  const page: PageDef = {
    id: "welcome",
    title: "Welcome",
    blocks: [
      { type: "field", id: "engType", label: "Engagement Type", fieldType: "radio", validation: { required: true } },
    ],
  };
  const errors = validatePage(part, page, { part_a: { engType: "" } });
  assert.equal(errors.length, 1);
  assert.equal(errors[0].field, "engType");

  const ok = validatePage(part, page, { part_a: { engType: "Single Client" } });
  assert.equal(ok.length, 0);
});

test("ifSet format rule only fires when a value is present", () => {
  const page: PageDef = {
    id: "p",
    title: "p",
    blocks: [
      {
        type: "field",
        id: "email",
        label: "Email",
        fieldType: "email",
        validation: { rules: [{ type: "email" }] },
      },
    ],
  };
  assert.equal(validatePage(part, page, { part_a: { email: "" } }).length, 0);
  assert.equal(validatePage(part, page, { part_a: { email: "not-an-email" } }).length, 1);
  assert.equal(validatePage(part, page, { part_a: { email: "a@b.com" } }).length, 0);
});

test("field showIf suppresses validation when hidden", () => {
  const page: PageDef = {
    id: "p",
    title: "p",
    blocks: [
      {
        type: "field",
        id: "postal",
        label: "Postal Address",
        fieldType: "text",
        showIf: { eq: ["$part_a.postalSame", "No"] },
        validation: { required: true },
      },
    ],
  };
  // postalSame is "Yes" -> postal field hidden -> no error even though empty+required
  assert.equal(validatePage(part, page, { part_a: { postalSame: "Yes", postal: "" } }).length, 0);
  assert.equal(validatePage(part, page, { part_a: { postalSame: "No", postal: "" } }).length, 1);
});

test("repeatingGroup sumEquals only fires once all rows are populated", () => {
  const group: RepeatingGroupBlock = {
    type: "repeatingGroup",
    id: "resBenes",
    itemLabel: "Residuary Beneficiary",
    countField: "resBeneCount",
    itemFields: [{ type: "field", id: "pct", label: "% of Residue", fieldType: "number" }],
    aggregate: { type: "sumEquals", field: "pct", target: 100 },
  };
  const page: PageDef = { id: "p", title: "p", blocks: [group] };

  // Not all rows populated -> aggregate check silently skipped (matches original app's soft gap).
  const partial: QuestionnaireState = {
    part_a: { resBeneCount: 2, resBenes: [{ pct: 50 }, { pct: "" }] },
  };
  assert.equal(validatePage(part, page, partial).length, 0);

  // All rows populated, sums to 90 -> error.
  const bad: QuestionnaireState = {
    part_a: { resBeneCount: 2, resBenes: [{ pct: 50 }, { pct: 40 }] },
  };
  const errors = validatePage(part, page, bad);
  assert.equal(errors.length, 1);
  assert.match(errors[0].message, /100/);

  // All rows populated, sums to 100 -> ok.
  const good: QuestionnaireState = {
    part_a: { resBeneCount: 2, resBenes: [{ pct: 60 }, { pct: 40 }] },
  };
  assert.equal(validatePage(part, page, good).length, 0);
});

test("nested repeatingGroup (SMSF members pattern) validates recursively", () => {
  const nested: RepeatingGroupBlock = {
    type: "repeatingGroup",
    id: "smsfList",
    itemLabel: "SMSF",
    countField: "smsfCount",
    itemFields: [
      { type: "field", id: "name", label: "Fund Name", fieldType: "text", validation: { required: true } },
      {
        type: "repeatingGroup",
        id: "members",
        itemLabel: "Member",
        countField: "memberCount",
        itemFields: [{ type: "field", id: "name", label: "Member Name", fieldType: "text", validation: { required: true } }],
      },
    ],
  };
  const page: PageDef = { id: "p", title: "p", blocks: [nested] };
  const state: QuestionnaireState = {
    part_a: {
      smsfCount: 1,
      smsfList: [{ name: "My Fund", memberCount: 2, members: [{ name: "Alice" }, { name: "" }] }],
    },
  };
  const errors = validatePage(part, page, state);
  assert.equal(errors.length, 1);
  assert.equal(errors[0].field, "smsfList.0.members.1.name");
});
