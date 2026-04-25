# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.

## Artifacts

- **api-server** (`artifacts/api-server`) — Express 5 API for ForgeFlow. Routes in `src/routes/{sessions,ideas}.ts`. Idea generation engine in `src/lib/anthropic-engine.ts` (uses Anthropic via Replit AI Integrations proxy, claude-sonnet-4-5, ~90s per generation). Body schemas come from Orval as `CreateSessionBody`/`UpdateSessionBody`/`ValidateBudgetBody` (named after operationId).
- **forgeflow** (`artifacts/forgeflow`) — React + Vite web app for the ForgeFlow product. Wouter routing, TanStack Query, shadcn/ui. Pages: `home`, `session-new`, `session-builder` (auto-save Story Builder), `session-results` (Idea Cards with Strength Bars), `idea-detail` (Honest Verdict + Strength Breakdown + Evidence Trail).
- **mockup-sandbox** (`artifacts/mockup-sandbox`) — design canvas sandbox.

## ForgeFlow Domain

AI-powered idea validation app for 14–17 year old entrepreneurship students. Two modes:
- **Discovery**: onboarding → budget → signals → AI generates 5 budget-fit ideas with evidence.
- **Validation**: test an existing idea against the same scoring rubric.

Scoring: 5 dimensions × 1–5 (marketExistence, studentFeasibility, problemValidity, uniqueness, marketViability) → totalScore (5–25) → verdictTier (`weak_signal` ≤14 / `mixed_signal` 15–19 / `strong_signal` ≥20). Every score has `scoreReasons[]` referencing `evidenceIndexes`. Source trust tiers: `.org`/`.edu` → `auto_cleared`, `.gov` → `bias_checked`, others → `verified`. Budget gate validated server-side; ideas exceeding budget are flagged but never silently dropped — the model produces an `honestNote` instead.
