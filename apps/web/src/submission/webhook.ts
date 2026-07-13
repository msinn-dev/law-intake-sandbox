import { buildPayload } from "@intake/engine";
import type { BuiltPayload, QuestionnaireSchema, QuestionnaireState } from "@intake/engine";

const LANDLAW_DOMAIN = "landlawco.com.au";
const LANDLAW_WEBHOOK_URL = "https://hook.eu2.make.com/jy2kz43m3mh8z9i7yg1p2k6p1cqq8sx3";
const DEFAULT_WEBHOOK_URL = "https://hook.eu2.make.com/x5eukxms53gekw5j387ksjbwmbqm621u";

function webhookUrlFor(userEmail: string): string {
  const domain = userEmail.split("@")[1]?.toLowerCase();
  return domain === LANDLAW_DOMAIN ? LANDLAW_WEBHOOK_URL : DEFAULT_WEBHOOK_URL;
}

/** Routes the submission to the Make.com webhook for the logged-in user's firm. */
export async function submitQuestionnaire(schema: QuestionnaireSchema, state: QuestionnaireState, sessionId: string, userEmail: string): Promise<BuiltPayload> {
  const payload = buildPayload(schema, state, sessionId);
  const url = webhookUrlFor(userEmail);

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`Webhook responded with ${res.status}`);
  return payload;
}
