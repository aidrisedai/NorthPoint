import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, sessionsTable, ideasTable } from "@workspace/db";
import {
  GenerateIdeasParams,
  GenerateIdeasResponse,
  ListSessionIdeasParams,
  ListSessionIdeasResponse,
  GetIdeaParams,
  GetIdeaResponse,
} from "@workspace/api-zod";
import { runEngine } from "../lib/anthropic-engine";

const router: IRouter = Router();

function ideaRowToResponse(row: typeof ideasTable.$inferSelect) {
  return {
    id: row.id,
    sessionId: row.sessionId,
    title: row.title,
    oneLiner: row.oneLiner,
    description: row.description,
    targetCustomer: row.targetCustomer,
    estimatedStartupCost: row.estimatedStartupCost,
    withinBudget: row.withinBudget === 1,
    scores: row.scores,
    totalScore: row.totalScore,
    scoreReasons: row.scoreReasons,
    honestVerdict: row.honestVerdict,
    verdictTier: row.verdictTier,
    evidence: row.evidence,
    sourceTrustNotes: row.sourceTrustNotes,
    createdAt: row.createdAt,
  };
}

router.post("/sessions/:id/generate", async (req, res): Promise<void> => {
  const params = GenerateIdeasParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [session] = await db
    .select()
    .from(sessionsTable)
    .where(eq(sessionsTable.id, params.data.id));
  if (!session) {
    res.status(404).json({ error: "Session not found" });
    return;
  }

  const mode = session.mode as "discovery" | "validation";

  if (session.budget == null || session.budget < 0) {
    res.status(400).json({
      error: "A realistic budget is required before generating ideas.",
    });
    return;
  }

  if (mode === "validation") {
    if (!session.validationIdea || session.validationIdea.trim().length < 10) {
      res.status(400).json({
        error: "Add the idea you want to validate (at least a sentence) first.",
      });
      return;
    }
  } else {
    const hasContext =
      (session.interests && session.interests.trim().length > 0) ||
      (session.problemsNoticed && session.problemsNoticed.trim().length > 0) ||
      (session.signals && session.signals.trim().length > 0);
    if (!hasContext) {
      res.status(400).json({
        error:
          "Tell us a bit about your interests, problems noticed, or paste real signals so the engine has something to work with.",
      });
      return;
    }
  }

  // Wipe previous ideas so the user sees a fresh result
  await db.delete(ideasTable).where(eq(ideasTable.sessionId, session.id));

  let result;
  try {
    result = await runEngine({
      mode,
      interests: session.interests,
      problemsNoticed: session.problemsNoticed,
      peopleKnown: session.peopleKnown,
      budget: session.budget,
      budgetReason: session.budgetReason,
      signals: session.signals,
      validationIdea: session.validationIdea,
    });
  } catch (err) {
    req.log.error({ err }, "Idea engine failed");
    res.status(500).json({
      error:
        "The engine couldn't finish that run. Try again — usually a second attempt works.",
    });
    return;
  }

  const inserted: (typeof ideasTable.$inferSelect)[] = [];
  for (const idea of result.ideas) {
    const total =
      idea.scores.marketExistence +
      idea.scores.studentFeasibility +
      idea.scores.problemValidity +
      idea.scores.uniqueness +
      idea.scores.marketViability;
    const within = idea.estimatedStartupCost <= session.budget;
    const [row] = await db
      .insert(ideasTable)
      .values({
        sessionId: session.id,
        title: idea.title,
        oneLiner: idea.oneLiner,
        description: idea.description,
        targetCustomer: idea.targetCustomer,
        estimatedStartupCost: idea.estimatedStartupCost,
        withinBudget: within ? 1 : 0,
        scores: idea.scores,
        totalScore: total,
        scoreReasons: idea.scoreReasons,
        honestVerdict: idea.honestVerdict,
        verdictTier: idea.verdictTier,
        evidence: idea.evidence,
        sourceTrustNotes: idea.sourceTrustNotes,
      })
      .returning();
    inserted.push(row);
  }

  await db
    .update(sessionsTable)
    .set({ step: "done", updatedAt: new Date() })
    .where(eq(sessionsTable.id, session.id));

  res.json(
    GenerateIdeasResponse.parse({
      ideas: inserted.map(ideaRowToResponse),
      honestNote: result.honestNote ?? null,
    }),
  );
});

router.get("/sessions/:id/ideas", async (req, res): Promise<void> => {
  const params = ListSessionIdeasParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const rows = await db
    .select()
    .from(ideasTable)
    .where(eq(ideasTable.sessionId, params.data.id))
    .orderBy(desc(ideasTable.totalScore), desc(ideasTable.createdAt));
  res.json(ListSessionIdeasResponse.parse(rows.map(ideaRowToResponse)));
});

router.get("/ideas/:ideaId", async (req, res): Promise<void> => {
  const params = GetIdeaParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [row] = await db
    .select()
    .from(ideasTable)
    .where(eq(ideasTable.id, params.data.ideaId));
  if (!row) {
    res.status(404).json({ error: "Idea not found" });
    return;
  }
  res.json(GetIdeaResponse.parse(ideaRowToResponse(row)));
});

export default router;
