import { Router, type IRouter } from "express";
import { eq, desc, sql } from "drizzle-orm";
import { db, sessionsTable, ideasTable } from "@workspace/db";
import {
  ListSessionsResponse,
  CreateSessionBody,
  GetSessionParams,
  GetSessionResponse,
  UpdateSessionParams,
  UpdateSessionBody,
  UpdateSessionResponse,
  ValidateBudgetParams,
  ValidateBudgetBody,
  ValidateBudgetResponse,
  GetSessionsOverviewResponse,
} from "@workspace/api-zod";
import { parseBudget } from "../lib/budget-validator";

const router: IRouter = Router();

function deriveTitle(s: {
  mode: string;
  interests: string | null;
  validationIdea: string | null;
  topIdeaTitle?: string | null;
}): string {
  if (s.topIdeaTitle && s.topIdeaTitle.length > 0) return s.topIdeaTitle;
  if (s.mode === "validation" && s.validationIdea && s.validationIdea.trim().length > 0) {
    const trimmed = s.validationIdea.trim();
    return trimmed.length > 60 ? trimmed.slice(0, 57) + "..." : trimmed;
  }
  if (s.interests && s.interests.trim().length > 0) {
    const trimmed = s.interests.trim();
    return trimmed.length > 60 ? trimmed.slice(0, 57) + "..." : trimmed;
  }
  return s.mode === "validation" ? "Untitled validation" : "Untitled discovery";
}

router.get("/sessions", async (req, res): Promise<void> => {
  const rows = await db
    .select({
      id: sessionsTable.id,
      mode: sessionsTable.mode,
      step: sessionsTable.step,
      interests: sessionsTable.interests,
      validationIdea: sessionsTable.validationIdea,
      budget: sessionsTable.budget,
      updatedAt: sessionsTable.updatedAt,
      ideaCount: sql<number>`(select count(*)::int from ${ideasTable} where ${ideasTable.sessionId} = ${sessionsTable.id})`,
      topScore: sql<number | null>`(select max(${ideasTable.totalScore}) from ${ideasTable} where ${ideasTable.sessionId} = ${sessionsTable.id})`,
      topIdeaTitle: sql<string | null>`(
        select ${ideasTable.title}
        from ${ideasTable}
        where ${ideasTable.sessionId} = ${sessionsTable.id}
        order by ${ideasTable.totalScore} desc
        limit 1
      )`,
    })
    .from(sessionsTable)
    .orderBy(desc(sessionsTable.updatedAt))
    .limit(20);

  const summaries = rows.map((r) => ({
    id: r.id,
    mode: r.mode,
    step: r.step,
    title: deriveTitle(r),
    ideaCount: Number(r.ideaCount ?? 0),
    topScore: r.topScore,
    budget: r.budget,
    updatedAt: r.updatedAt,
  }));

  res.json(ListSessionsResponse.parse(summaries));
});

router.post("/sessions", async (req, res): Promise<void> => {
  const parsed = CreateSessionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [row] = await db
    .insert(sessionsTable)
    .values({ mode: parsed.data.mode, step: "onboarding" })
    .returning();
  res.status(201).json(GetSessionResponse.parse(row));
});

router.get("/sessions/summary", async (req, res): Promise<void> => {
  const [counts] = await db
    .select({
      totalSessions: sql<number>`(select count(*)::int from ${sessionsTable})`,
      totalIdeas: sql<number>`(select count(*)::int from ${ideasTable})`,
      strongSignalCount: sql<number>`(select count(*)::int from ${ideasTable} where ${ideasTable.verdictTier} = 'strong_signal')`,
      mixedSignalCount: sql<number>`(select count(*)::int from ${ideasTable} where ${ideasTable.verdictTier} = 'mixed_signal')`,
      weakSignalCount: sql<number>`(select count(*)::int from ${ideasTable} where ${ideasTable.verdictTier} = 'weak_signal')`,
    })
    .from(sql`(select 1) _`);

  const topIdeasRaw = await db
    .select({
      id: ideasTable.id,
      title: ideasTable.title,
      totalScore: ideasTable.totalScore,
      verdictTier: ideasTable.verdictTier,
      sessionId: ideasTable.sessionId,
    })
    .from(ideasTable)
    .orderBy(desc(ideasTable.totalScore), desc(ideasTable.createdAt))
    .limit(5);

  const recentRows = await db
    .select({
      id: sessionsTable.id,
      mode: sessionsTable.mode,
      step: sessionsTable.step,
      interests: sessionsTable.interests,
      validationIdea: sessionsTable.validationIdea,
      budget: sessionsTable.budget,
      updatedAt: sessionsTable.updatedAt,
      ideaCount: sql<number>`(select count(*)::int from ${ideasTable} where ${ideasTable.sessionId} = ${sessionsTable.id})`,
      topScore: sql<number | null>`(select max(${ideasTable.totalScore}) from ${ideasTable} where ${ideasTable.sessionId} = ${sessionsTable.id})`,
      topIdeaTitle: sql<string | null>`(
        select ${ideasTable.title}
        from ${ideasTable}
        where ${ideasTable.sessionId} = ${sessionsTable.id}
        order by ${ideasTable.totalScore} desc
        limit 1
      )`,
    })
    .from(sessionsTable)
    .orderBy(desc(sessionsTable.updatedAt))
    .limit(5);

  const recentSessions = recentRows.map((r) => ({
    id: r.id,
    mode: r.mode,
    step: r.step,
    title: deriveTitle(r),
    ideaCount: Number(r.ideaCount ?? 0),
    topScore: r.topScore,
    budget: r.budget,
    updatedAt: r.updatedAt,
  }));

  res.json(
    GetSessionsOverviewResponse.parse({
      totalSessions: Number(counts?.totalSessions ?? 0),
      totalIdeas: Number(counts?.totalIdeas ?? 0),
      strongSignalCount: Number(counts?.strongSignalCount ?? 0),
      mixedSignalCount: Number(counts?.mixedSignalCount ?? 0),
      weakSignalCount: Number(counts?.weakSignalCount ?? 0),
      topIdeas: topIdeasRaw,
      recentSessions,
    }),
  );
});

router.get("/sessions/:id", async (req, res): Promise<void> => {
  const params = GetSessionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [row] = await db
    .select()
    .from(sessionsTable)
    .where(eq(sessionsTable.id, params.data.id));
  if (!row) {
    res.status(404).json({ error: "Session not found" });
    return;
  }
  res.json(GetSessionResponse.parse(row));
});

router.patch("/sessions/:id", async (req, res): Promise<void> => {
  const params = UpdateSessionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateSessionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const data = parsed.data;
  if (Object.keys(data).length === 0) {
    res.status(400).json({ error: "No fields to update" });
    return;
  }

  if (typeof data.budget === "number") {
    const check = parseBudget(String(data.budget));
    if (!check.ok && check.parsedBudget != null && check.parsedBudget > 100000) {
      res.status(400).json({
        error: "Budget rejected",
        clarification: check.message,
      });
      return;
    }
  }

  const [row] = await db
    .update(sessionsTable)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(sessionsTable.id, params.data.id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Session not found" });
    return;
  }
  res.json(UpdateSessionResponse.parse(row));
});

router.post("/sessions/:id/validate-budget", async (req, res): Promise<void> => {
  const params = ValidateBudgetParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = ValidateBudgetBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const result = parseBudget(parsed.data.rawInput);
  res.json(ValidateBudgetResponse.parse(result));
});

export default router;
