import { eq } from "drizzle-orm";
import { Router } from "express";
import { db } from "../db/client.js";
import { sessions } from "../db/schema.js";

export const sessionRouter = Router();

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

sessionRouter.get("/session/:id", async (req, res) => {
  if (!db) return res.status(404).json({ state: null });
  try {
    const [row] = await db.select().from(sessions).where(eq(sessions.id, req.params.id)).limit(1);
    if (!row) return res.status(404).json({ state: null });
    if (row.expiresAt.getTime() < Date.now()) {
      await db.delete(sessions).where(eq(sessions.id, req.params.id));
      return res.status(404).json({ state: null });
    }
    res.json({ state: row.state });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ state: null });
  }
});

sessionRouter.put("/session/:id", async (req, res) => {
  if (!db) return res.json({ ok: false });
  try {
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
    const state = req.body?.state ?? {};
    await db
      .insert(sessions)
      .values({ id: req.params.id, state, expiresAt })
      .onConflictDoUpdate({ target: sessions.id, set: { state, expiresAt, updatedAt: new Date() } });
    res.json({ ok: true });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ ok: false });
  }
});

sessionRouter.delete("/session/:id", async (req, res) => {
  if (!db) return res.json({ ok: true });
  try {
    await db.delete(sessions).where(eq(sessions.id, req.params.id));
    res.json({ ok: true });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ ok: false });
  }
});
