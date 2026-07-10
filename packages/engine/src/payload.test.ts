import assert from "node:assert/strict";
import { test } from "node:test";
import { buildPayload } from "./payload.js";
import type { QuestionnaireSchema } from "./types.js";

const schema: QuestionnaireSchema = {
  id: "test-schema",
  meta: { title: "Test", tagline: "", introHeading: "", introBody: "", contact: { phone: "", email: "" }, webhookUrl: null },
  theme: { colors: {} as never, fonts: {} as never, logoAlt: "" },
  parts: [
    {
      id: "client_intake",
      label: "Client Intake",
      sub: "",
      pages: [
        {
          id: "docs",
          title: "Documents",
          blocks: [{ type: "fileUpload", id: "supportingDocuments", label: "Supporting documents" }],
        },
      ],
    },
  ],
};

test("fileUpload blocks are included in the built payload", () => {
  const uploaded = [{ name: "contract.pdf", url: "https://r2.example/uploads/contract.pdf" }];
  const payload = buildPayload(schema, { client_intake: { supportingDocuments: uploaded } }, "session-1");

  assert.deepEqual(payload.data.client_intake.supportingDocuments, uploaded);
  assert.equal(payload.fieldLabels["client_intake.supportingDocuments"], "Supporting documents");
});

test("fileUpload blocks default to an empty array when nothing was uploaded", () => {
  const payload = buildPayload(schema, { client_intake: {} }, "session-1");
  assert.deepEqual(payload.data.client_intake.supportingDocuments, []);
});
