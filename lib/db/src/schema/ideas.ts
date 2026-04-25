import { pgTable, serial, integer, varchar, text, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { sessionsTable } from "./sessions";

export type EvidenceItem = {
  quote: string;
  sourceLabel: string;
  sourceUrl?: string | null;
  sourceDomain?: string | null;
  trustTier: "auto_cleared" | "bias_checked" | "verified" | "rejected";
  tag: "problem_signal" | "opportunity" | "market_data";
};

export type StrengthScores = {
  marketExistence: number;
  studentFeasibility: number;
  problemValidity: number;
  uniqueness: number;
  marketViability: number;
};

export type ScoreReason = {
  dimension:
    | "marketExistence"
    | "studentFeasibility"
    | "problemValidity"
    | "uniqueness"
    | "marketViability";
  score: number;
  explanation: string;
  evidenceIndexes: number[];
};

export const ideasTable = pgTable("forgeflow_ideas", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id")
    .notNull()
    .references(() => sessionsTable.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  oneLiner: text("one_liner").notNull(),
  description: text("description").notNull(),
  targetCustomer: text("target_customer").notNull(),
  estimatedStartupCost: integer("estimated_startup_cost").notNull(),
  withinBudget: integer("within_budget").notNull(),
  scores: jsonb("scores").$type<StrengthScores>().notNull(),
  totalScore: integer("total_score").notNull(),
  scoreReasons: jsonb("score_reasons").$type<ScoreReason[]>().notNull(),
  honestVerdict: text("honest_verdict").notNull(),
  verdictTier: varchar("verdict_tier", { length: 24 }).notNull(),
  evidence: jsonb("evidence").$type<EvidenceItem[]>().notNull(),
  sourceTrustNotes: jsonb("source_trust_notes").$type<string[]>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertIdeaSchema = createInsertSchema(ideasTable).omit({
  id: true,
  createdAt: true,
});
export const selectIdeaSchema = createSelectSchema(ideasTable);
export type InsertIdea = z.infer<typeof insertIdeaSchema>;
export type IdeaRow = typeof ideasTable.$inferSelect;
