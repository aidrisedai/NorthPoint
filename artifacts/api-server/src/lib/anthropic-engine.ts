import { anthropic } from "@workspace/integrations-anthropic-ai";
import type {
  EvidenceItem,
  StrengthScores,
  ScoreReason,
} from "@workspace/db";
import { logger } from "./logger";

const MODEL = "claude-sonnet-4-5";

export type SessionInput = {
  mode: "discovery" | "validation";
  interests: string | null;
  problemsNoticed: string | null;
  peopleKnown: string | null;
  budget: number | null;
  budgetReason: string | null;
  signals: string | null;
  validationIdea: string | null;
};

export type GeneratedIdea = {
  title: string;
  oneLiner: string;
  description: string;
  targetCustomer: string;
  estimatedStartupCost: number;
  scores: StrengthScores;
  scoreReasons: ScoreReason[];
  honestVerdict: string;
  verdictTier: "strong_signal" | "mixed_signal" | "weak_signal";
  evidence: EvidenceItem[];
  sourceTrustNotes: string[];
};

export type EngineResult = {
  ideas: GeneratedIdea[];
  honestNote?: string;
};

const TRUST_TIER_RULES = `
SOURCE TRUST RULES (must be applied honestly):
- "auto_cleared": .org or .edu domains (Pew Research, university research, established nonprofits) — accept as evidence.
- "bias_checked": .gov domains — usable but note the source clearly so the student can judge for themselves.
- "verified": commercial sources (.com, etc.) ONLY when they are widely cited and cross-validated (Statista, Nielsen, McKinsey, Gartner, Forbes, NYT, BBC, etc.).
- "rejected": anonymous blogs, single-vendor whitepapers, or low-review sources — DO NOT INCLUDE these as evidence at all.
- A student's own pasted signals/interview notes are tagged sourceLabel "Your interview notes" with trustTier "verified" and tag "problem_signal".
`;

const SCORE_DEFINITIONS = `
STRENGTH BAR — five scores from 1 (very weak) to 5 (very strong):
- marketExistence: Is there real evidence the target customer exists in reachable numbers?
- studentFeasibility: Can a 14-17 year old student actually build/run this with the time, skills, and budget they have?
- problemValidity: Is the underlying problem real and painful (cited from signals or trusted sources)?
- uniqueness: Does this differ from already-saturated obvious competitors?
- marketViability: Could this realistically generate revenue at the student's scale?
Total = sum of the five (5..25).
verdictTier:
- "strong_signal" if total >= 19
- "mixed_signal" if total 13..18
- "weak_signal" if total <= 12
`;

const HONEST_VERDICT_RULES = `
HONEST VERDICT RULES:
- Plain English, 2-4 sentences. No marketing speak. No "Great job!" — talk to the student like a respected co-founder.
- If the idea is weak (total <= 12), say so directly. Name the weakest dimension. Suggest what would have to change for it to work, OR suggest pivoting.
- If mixed, name the strongest and weakest dimension honestly.
- If strong, still name one realistic risk — never silently celebrate.
- NEVER skip a verdict. Every idea gets one.
`;

function buildPrompt(input: SessionInput): string {
  const budget = input.budget ?? 0;

  if (input.mode === "validation") {
    return `You are ForgeFlow's validation engine for a 14-17 year old high school entrepreneurship student.

The student wants you to honestly validate this existing idea. Do not generate alternative ideas. Score and explain THIS idea only, with full transparency.

STUDENT BUDGET: $${budget}
WHERE THE BUDGET COMES FROM (use this to judge realism — if the budget depends on uncertain future earnings, weight studentFeasibility down):
${input.budgetReason ?? "(not specified)"}

STUDENT'S IDEA:
"""
${input.validationIdea ?? "(no idea provided)"}
"""

ADDITIONAL CONTEXT THE STUDENT PROVIDED:
- Interests: ${input.interests ?? "(none)"}
- Problems they have noticed: ${input.problemsNoticed ?? "(none)"}
- People they know: ${input.peopleKnown ?? "(none)"}
- Signals / interview notes they pasted: ${input.signals ?? "(none)"}

${SCORE_DEFINITIONS}
${TRUST_TIER_RULES}
${HONEST_VERDICT_RULES}

Return EXACTLY this JSON shape (no markdown, no commentary, JSON only):
{
  "ideas": [
    {
      "title": string,
      "oneLiner": string,
      "description": string (2-4 sentences),
      "targetCustomer": string,
      "estimatedStartupCost": integer (USD, must be <= ${budget} when realistically possible),
      "scores": { "marketExistence": int 1-5, "studentFeasibility": int 1-5, "problemValidity": int 1-5, "uniqueness": int 1-5, "marketViability": int 1-5 },
      "scoreReasons": [
        { "dimension": "marketExistence"|"studentFeasibility"|"problemValidity"|"uniqueness"|"marketViability", "score": int, "explanation": string referencing specific evidence, "evidenceIndexes": [int] }
      ],
      "honestVerdict": string (plain English),
      "verdictTier": "strong_signal" | "mixed_signal" | "weak_signal",
      "evidence": [
        { "quote": string, "sourceLabel": string, "sourceUrl": string|null, "sourceDomain": string|null, "trustTier": "auto_cleared"|"bias_checked"|"verified"|"rejected", "tag": "problem_signal"|"opportunity"|"market_data" }
      ],
      "sourceTrustNotes": [string]
    }
  ]
}

Return EXACTLY ONE idea object inside the "ideas" array — the student's own idea, scored honestly. Include 4-7 evidence items with at least one cited from the student's pasted signals when present. Reference real, well-known sources by name when citing market data — do not fabricate URLs you are unsure about (set sourceUrl: null if uncertain).`;
  }

  return `You are ForgeFlow's discovery engine for a 14-17 year old high school entrepreneurship student.

Generate 3-5 budget-realistic, evidence-backed business ideas this specific student could plausibly start. Every idea must fit the budget and be grounded in their real signals.

STUDENT BUDGET: $${budget}
WHERE THE BUDGET COMES FROM (use this to judge realism — if the budget depends on uncertain future earnings, prefer ideas that need less upfront cash):
${input.budgetReason ?? "(not specified)"}

STUDENT CONTEXT:
- Interests: ${input.interests ?? "(none)"}
- Problems they have noticed in their world: ${input.problemsNoticed ?? "(none)"}
- People they know who could be customers or advisors: ${input.peopleKnown ?? "(none)"}
- Signals / interview notes they pasted: ${input.signals ?? "(none)"}

HARD RULES:
- estimatedStartupCost MUST be <= $${budget} for every idea returned.
- If you genuinely cannot find ANY idea that fits the budget AND the signals, return an empty "ideas" array AND set "honestNote" explaining why and asking whether the student can adjust the budget. Do NOT silently return ideas that don't fit.
- Each idea must cite at least one piece of evidence drawn from the student's own signals when signals are present (tag: "problem_signal", sourceLabel: "Your interview notes", trustTier: "verified").

${SCORE_DEFINITIONS}
${TRUST_TIER_RULES}
${HONEST_VERDICT_RULES}

Return EXACTLY this JSON shape (no markdown, no commentary, JSON only):
{
  "ideas": [
    {
      "title": string,
      "oneLiner": string,
      "description": string (2-4 sentences),
      "targetCustomer": string,
      "estimatedStartupCost": integer (USD, <= ${budget}),
      "scores": { "marketExistence": int 1-5, "studentFeasibility": int 1-5, "problemValidity": int 1-5, "uniqueness": int 1-5, "marketViability": int 1-5 },
      "scoreReasons": [
        { "dimension": "marketExistence"|"studentFeasibility"|"problemValidity"|"uniqueness"|"marketViability", "score": int, "explanation": string referencing specific evidence, "evidenceIndexes": [int] }
      ],
      "honestVerdict": string,
      "verdictTier": "strong_signal" | "mixed_signal" | "weak_signal",
      "evidence": [
        { "quote": string, "sourceLabel": string, "sourceUrl": string|null, "sourceDomain": string|null, "trustTier": "auto_cleared"|"bias_checked"|"verified"|"rejected", "tag": "problem_signal"|"opportunity"|"market_data" }
      ],
      "sourceTrustNotes": [string]
    }
  ],
  "honestNote": string|null
}

3-5 ideas. Reference real, well-known sources by name. Set sourceUrl: null if uncertain — do not fabricate URLs.`;
}

function clampScore(n: unknown): number {
  const v = typeof n === "number" ? n : parseInt(String(n), 10);
  if (Number.isNaN(v)) return 1;
  return Math.max(1, Math.min(5, Math.round(v)));
}

function normalizeIdea(raw: unknown, budget: number): GeneratedIdea | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const scoresRaw = (r.scores ?? {}) as Record<string, unknown>;
  const scores: StrengthScores = {
    marketExistence: clampScore(scoresRaw.marketExistence),
    studentFeasibility: clampScore(scoresRaw.studentFeasibility),
    problemValidity: clampScore(scoresRaw.problemValidity),
    uniqueness: clampScore(scoresRaw.uniqueness),
    marketViability: clampScore(scoresRaw.marketViability),
  };
  const total =
    scores.marketExistence +
    scores.studentFeasibility +
    scores.problemValidity +
    scores.uniqueness +
    scores.marketViability;
  let verdictTier: "strong_signal" | "mixed_signal" | "weak_signal";
  if (total >= 19) verdictTier = "strong_signal";
  else if (total >= 13) verdictTier = "mixed_signal";
  else verdictTier = "weak_signal";
  const claimedTier = r.verdictTier as string | undefined;
  if (
    claimedTier === "strong_signal" ||
    claimedTier === "mixed_signal" ||
    claimedTier === "weak_signal"
  ) {
    verdictTier = claimedTier;
  }

  const evidenceRaw = Array.isArray(r.evidence) ? r.evidence : [];
  const evidence: EvidenceItem[] = evidenceRaw
    .map((e): EvidenceItem | null => {
      if (!e || typeof e !== "object") return null;
      const ev = e as Record<string, unknown>;
      const trust = ev.trustTier;
      if (
        trust !== "auto_cleared" &&
        trust !== "bias_checked" &&
        trust !== "verified" &&
        trust !== "rejected"
      ) {
        return null;
      }
      if (trust === "rejected") return null;
      const tag = ev.tag;
      if (
        tag !== "problem_signal" &&
        tag !== "opportunity" &&
        tag !== "market_data"
      ) {
        return null;
      }
      return {
        quote: String(ev.quote ?? ""),
        sourceLabel: String(ev.sourceLabel ?? "Source"),
        sourceUrl: ev.sourceUrl == null ? null : String(ev.sourceUrl),
        sourceDomain: ev.sourceDomain == null ? null : String(ev.sourceDomain),
        trustTier: trust,
        tag,
      };
    })
    .filter((e): e is EvidenceItem => e != null);

  const reasonsRaw = Array.isArray(r.scoreReasons) ? r.scoreReasons : [];
  const scoreReasons: ScoreReason[] = reasonsRaw
    .map((sr): ScoreReason | null => {
      if (!sr || typeof sr !== "object") return null;
      const s = sr as Record<string, unknown>;
      const dim = s.dimension;
      if (
        dim !== "marketExistence" &&
        dim !== "studentFeasibility" &&
        dim !== "problemValidity" &&
        dim !== "uniqueness" &&
        dim !== "marketViability"
      ) {
        return null;
      }
      const evidenceIndexes = Array.isArray(s.evidenceIndexes)
        ? s.evidenceIndexes
            .map((n) => parseInt(String(n), 10))
            .filter((n) => Number.isFinite(n) && n >= 0 && n < evidence.length)
        : [];
      return {
        dimension: dim,
        score: clampScore(s.score ?? scores[dim]),
        explanation: String(s.explanation ?? ""),
        evidenceIndexes,
      };
    })
    .filter((sr): sr is ScoreReason => sr != null);

  const cost = Number.isFinite(r.estimatedStartupCost as number)
    ? Math.max(0, Math.floor(r.estimatedStartupCost as number))
    : 0;

  return {
    title: String(r.title ?? "Untitled idea"),
    oneLiner: String(r.oneLiner ?? ""),
    description: String(r.description ?? ""),
    targetCustomer: String(r.targetCustomer ?? ""),
    estimatedStartupCost: cost,
    scores,
    scoreReasons,
    honestVerdict: String(r.honestVerdict ?? ""),
    verdictTier,
    evidence,
    sourceTrustNotes: Array.isArray(r.sourceTrustNotes)
      ? r.sourceTrustNotes.map((n) => String(n))
      : [],
  };
}

function extractJson(text: string): unknown {
  const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = fenceMatch ? fenceMatch[1] : text;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1) {
    throw new Error("No JSON object found in model response");
  }
  return JSON.parse(candidate.slice(start, end + 1));
}

export async function runEngine(input: SessionInput): Promise<EngineResult> {
  const budget = input.budget ?? 0;
  const prompt = buildPrompt(input);

  const message = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 8192,
    messages: [{ role: "user", content: prompt }],
  });

  const block = message.content[0];
  const text = block && block.type === "text" ? block.text : "";

  let parsed: { ideas?: unknown[]; honestNote?: string | null };
  try {
    parsed = extractJson(text) as {
      ideas?: unknown[];
      honestNote?: string | null;
    };
  } catch (err) {
    logger.error({ err, sample: text.slice(0, 400) }, "Failed to parse engine JSON");
    throw new Error("Engine returned unparseable JSON");
  }

  const rawIdeas = Array.isArray(parsed.ideas) ? parsed.ideas : [];
  const ideas = rawIdeas
    .map((i) => normalizeIdea(i, budget))
    .filter((i): i is GeneratedIdea => i != null);

  let honestNote: string | undefined =
    typeof parsed.honestNote === "string" && parsed.honestNote.trim().length > 0
      ? parsed.honestNote
      : undefined;

  if (input.mode === "discovery" && ideas.length > 0 && budget > 0) {
    const overBudget = ideas.filter((i) => i.estimatedStartupCost > budget);
    if (overBudget.length === ideas.length) {
      honestNote = `None of the ideas the engine produced fit a $${budget} budget honestly. Try raising the budget to a number you could actually save up, or share more specific signals so we can find leaner ideas.`;
      return { ideas: [], honestNote };
    }
  }

  return { ideas, honestNote };
}
