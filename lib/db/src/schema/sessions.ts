import { pgTable, serial, varchar, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const sessionsTable = pgTable("forgeflow_sessions", {
  id: serial("id").primaryKey(),
  mode: varchar("mode", { length: 16 }).notNull(),
  step: varchar("step", { length: 16 }).notNull().default("onboarding"),
  interests: text("interests"),
  problemsNoticed: text("problems_noticed"),
  peopleKnown: text("people_known"),
  budget: integer("budget"),
  budgetReason: text("budget_reason"),
  signals: text("signals"),
  validationIdea: text("validation_idea"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertSessionSchema = createInsertSchema(sessionsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export const selectSessionSchema = createSelectSchema(sessionsTable);
export type InsertSession = z.infer<typeof insertSessionSchema>;
export type SessionRow = typeof sessionsTable.$inferSelect;
