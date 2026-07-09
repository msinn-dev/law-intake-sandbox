import assert from "node:assert/strict";
import { test } from "node:test";
import { evaluateExpr } from "./expr.js";
import type { Expr, QuestionnaireState } from "./types.js";

test("startsWith on a qualified field ref", () => {
  const state: QuestionnaireState = { part_a: { engType: "Couple (Joint Matter)" } };
  assert.equal(evaluateExpr({ startsWith: ["$part_a.engType", "Couple"] }, state), true);
  assert.equal(evaluateExpr({ startsWith: ["$part_a.engType", "Single"] }, state), false);
});

test("cross-part read", () => {
  const state: QuestionnaireState = { part_a: { engType: "Single Client" }, part_c: {} };
  assert.equal(evaluateExpr({ eq: ["$part_a.engType", "Single Client"] }, state), true);
});

test("and/or/not composition", () => {
  const state: QuestionnaireState = { part_a: { capacity: "Some concerns" } };
  const expr: Expr = {
    and: [{ truthy: "$part_a.capacity" }, { neq: ["$part_a.capacity", "No — full capacity"] }],
  };
  assert.equal(evaluateExpr(expr, state), true);
  assert.equal(
    evaluateExpr({ not: { eq: ["$part_a.capacity", "No — full capacity"] } }, state),
    true,
  );
});

test("some/where replicates the 'any minor child' predicate", () => {
  const today = new Date();
  const tenYearsAgo = new Date(today);
  tenYearsAgo.setFullYear(today.getFullYear() - 10);
  const twentyYearsAgo = new Date(today);
  twentyYearsAgo.setFullYear(today.getFullYear() - 20);

  const state: QuestionnaireState = {
    part_a: {
      childJoint: [
        { dob: twentyYearsAgo.toISOString().slice(0, 10) },
        { dob: tenYearsAgo.toISOString().slice(0, 10) },
      ],
    },
  };

  const hasMinor: Expr = { some: { in: "$part_a.childJoint", where: { ageLessThan: ["$$.dob", 18] } } };
  assert.equal(evaluateExpr(hasMinor, state), true);

  const state2: QuestionnaireState = {
    part_a: { childJoint: [{ dob: twentyYearsAgo.toISOString().slice(0, 10) }] },
  };
  assert.equal(evaluateExpr(hasMinor, state2), false);
});

test("truthy treats empty arrays as falsy, non-empty as truthy", () => {
  assert.equal(evaluateExpr({ truthy: "$part_a.list" }, { part_a: { list: [] } }), false);
  assert.equal(evaluateExpr({ truthy: "$part_a.list" }, { part_a: { list: [1] } }), true);
});

test("null/undefined expr means always show", () => {
  assert.equal(evaluateExpr(null, { part_a: {} }), true);
  assert.equal(evaluateExpr(undefined, { part_a: {} }), true);
});
