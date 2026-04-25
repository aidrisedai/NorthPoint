export type BudgetParseResult = {
  ok: boolean;
  parsedBudget: number | null;
  message: string;
};

export function parseBudget(rawInput: string): BudgetParseResult {
  const trimmed = rawInput.trim();
  if (trimmed.length === 0) {
    return {
      ok: false,
      parsedBudget: null,
      message: "Type a number — even a rough one. \"$50\" or \"$300\" works.",
    };
  }

  const lower = trimmed.toLowerCase();
  const vagueWords = ["a lot", "lots", "some", "much", "many", "tons", "loads", "idk", "?"];
  if (vagueWords.some((w) => lower === w || lower.includes(w))) {
    return {
      ok: false,
      parsedBudget: null,
      message:
        "\"" +
        trimmed +
        "\" isn't specific enough. What dollar number could you actually save up or raise this semester?",
    };
  }

  const cleaned = trimmed.replace(/[$,\s]/g, "");
  const num = Number(cleaned);
  if (!Number.isFinite(num)) {
    return {
      ok: false,
      parsedBudget: null,
      message: "That doesn't look like a dollar amount. Try a number like 100 or 500.",
    };
  }

  const rounded = Math.round(num);

  if (rounded < 0) {
    return {
      ok: false,
      parsedBudget: null,
      message: "Budget can't be negative. Try a positive number you could actually raise.",
    };
  }

  if (rounded === 0) {
    return {
      ok: false,
      parsedBudget: 0,
      message:
        "$0 means you can't buy anything to start. Even $25 unlocks more options — what's the smallest realistic amount you could save up?",
    };
  }

  if (rounded < 10) {
    return {
      ok: true,
      parsedBudget: rounded,
      message:
        "$" +
        rounded +
        " is workable but tight — you'll be limited to service or zero-cost ideas. Want to try a slightly higher number?",
    };
  }

  if (rounded > 100000) {
    return {
      ok: false,
      parsedBudget: rounded,
      message:
        "$" +
        rounded.toLocaleString() +
        " isn't a realistic starter budget for a high school project. What could you actually raise this semester?",
    };
  }

  if (rounded > 10000) {
    return {
      ok: true,
      parsedBudget: rounded,
      message:
        "$" +
        rounded.toLocaleString() +
        " is on the high end for a student project — make sure that's a number you can actually access.",
    };
  }

  return {
    ok: true,
    parsedBudget: rounded,
    message:
      "$" +
      rounded.toLocaleString() +
      " — that's a realistic working budget. Locked in.",
  };
}
