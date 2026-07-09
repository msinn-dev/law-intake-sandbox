import { buildPayload } from "@intake/engine";
import type { BuiltPayload, QuestionnaireSchema, QuestionnaireState } from "@intake/engine";

/**
 * Submits the built payload to the configured webhook. If no webhook is configured
 * (no VITE_WEBHOOK_URL and no schema.meta.webhookUrl), logs the payload instead of
 * throwing — a safe no-op for a demo pointed at no real endpoint yet.
 */
export async function submitQuestionnaire(schema: QuestionnaireSchema, state: QuestionnaireState, sessionId: string): Promise<BuiltPayload> {
  const payload = buildPayload(schema, state, sessionId);
  const url = (import.meta.env.VITE_WEBHOOK_URL as string | undefined) || schema.meta.webhookUrl || null;

  if (!url) {
    console.info("[questionnaire] No webhook configured — submission payload:", payload);
    return payload;
  }

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`Webhook responded with ${res.status}`);
  return payload;
}
