import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useRoute, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetSession,
  useUpdateSession,
  useValidateBudget,
  useGenerateIdeas,
  getGetSessionQueryKey,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Loader2,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ArrowUp,
  Pencil,
  Compass,
} from "lucide-react";

type FieldKey = "interests" | "problemsNoticed" | "peopleKnown" | "signals" | "validationIdea" | "budget" | "budgetReason";

type Step = {
  id: string;
  field: FieldKey | null;
  prompt: string | ((session: any) => string);
  placeholder: string;
  hint?: string;
  kind: "text" | "budget";
};

const DISCOVERY_STEPS: Step[] = [
  {
    id: "greet",
    field: null,
    kind: "text",
    prompt: "Hey! I'm your idea coach. Before I can help you build something real, I need to understand your world a little. We'll go one question at a time — no pressure, just be honest.\n\nReady when you are.",
    placeholder: "",
  },
  {
    id: "interests",
    field: "interests",
    kind: "text",
    prompt: "Let's start easy. What are you actually into right now? Hobbies, skills you've picked up, things you spend time on without anyone telling you to.",
    placeholder: "e.g., I edit videos for friends, I play guitar, I'm decent at Photoshop…",
    hint: "It's totally fine if it sounds boring — boring + useful is how a lot of real businesses start.",
  },
  {
    id: "problemsNoticed",
    field: "problemsNoticed",
    kind: "text",
    prompt: "Cool. Now think about the people around you — friends, family, classmates, your town. What's something that frustrates them or that they complain about?",
    placeholder: "e.g., My classmates can't find affordable senior portrait photographers…",
    hint: "Specific is better than big. \"My mom hates X\" beats \"climate change.\"",
  },
  {
    id: "peopleKnown",
    field: "peopleKnown",
    kind: "text",
    prompt: "Got it. Who do you actually know that could help — or who you could realistically reach out to? Think family, teachers, older siblings, friends with skills, local business owners.",
    placeholder: "e.g., My older sister runs a photo studio I could borrow gear from…",
  },
  {
    id: "budget",
    field: "budget",
    kind: "budget",
    prompt: "Now the boring-but-important part: how much money could you realistically put into this? Just the number for now — we'll talk about where it comes from next.",
    placeholder: "e.g. $50 or $200",
    hint: "I'll only suggest ideas that fit inside this number.",
  },
  {
    id: "budgetReason",
    field: "budgetReason",
    kind: "text",
    prompt: "Where's that money actually coming from? Savings, allowance, birthday cash, something you'd have to earn first? Be specific — I want to know how solid that number really is.",
    placeholder: "e.g., $80 from savings + $70 I could earn dog-walking over the next 3 weekends",
    hint: "If part of it depends on money you don't have yet, say so — it changes which ideas are realistic.",
  },
  {
    id: "signals",
    field: "signals",
    kind: "text",
    prompt: "Last one. Have you talked to anyone about this stuff yet? Drop in any quotes, screenshots-as-text, or interview notes — even if they're rough. The more real evidence, the better the ideas.",
    placeholder: "e.g., \"I'd pay $40 for portraits\" — Maya, junior. From r/photography…",
    hint: "If you don't have any yet, just say \"none yet\" and I'll work with what we have.",
  },
];

const VALIDATION_STEPS: Step[] = [
  {
    id: "greet",
    field: null,
    kind: "text",
    prompt: "Hey — so you've already got an idea you want me to look at. I'll give you an honest read, not a hype check. Sound good?",
    placeholder: "",
  },
  {
    id: "validationIdea",
    field: "validationIdea",
    kind: "text",
    prompt: "Tell me your idea like you're explaining it to a friend. What is it, who is it for, and how would it actually work?",
    placeholder: "e.g., A weekend dog-walking service for our neighborhood, $15/walk, marketed through Nextdoor…",
  },
  {
    id: "budget",
    field: "budget",
    kind: "budget",
    prompt: "How much money can you actually put into making this happen? Just the number for now.",
    placeholder: "e.g. $50 or $200",
  },
  {
    id: "budgetReason",
    field: "budgetReason",
    kind: "text",
    prompt: "Where's that money coming from? Savings, allowance, something you'd need to earn first? Be specific so I can tell how solid the budget really is.",
    placeholder: "e.g., $50 saved from my last birthday + $50 from babysitting next month",
  },
];

type ChatMessage = {
  role: "ai" | "user";
  content: string;
  stepId?: string;
  field?: FieldKey | null;
};

export function SessionBuilder() {
  const [, params] = useRoute("/session/:id");
  const id = Number(params?.id);
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  const { data: session, isLoading } = useGetSession(id, { query: { enabled: !!id } });
  const updateSession = useUpdateSession();
  const validateBudget = useValidateBudget();
  const generateIdeas = useGenerateIdeas();

  const isDiscovery = session?.mode === "discovery";
  const steps = useMemo<Step[]>(() => (isDiscovery ? DISCOVERY_STEPS : VALIDATION_STEPS), [isDiscovery]);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [stepIndex, setStepIndex] = useState(0);
  const [draft, setDraft] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [budgetMsg, setBudgetMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  const initRef = useRef<number | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const updateFnRef = useRef(updateSession.mutate);
  updateFnRef.current = updateSession.mutate;

  // Hydrate chat from saved session on first load
  useEffect(() => {
    if (!session || initRef.current === id) return;
    initRef.current = id;
    const hist: ChatMessage[] = [];
    let resumeIndex = 0;
    for (let i = 0; i < steps.length; i++) {
      const s = steps[i];
      hist.push({ role: "ai", content: typeof s.prompt === "function" ? s.prompt(session) : s.prompt, stepId: s.id });
      const value =
        s.field === "budget"
          ? session.budget != null ? `$${session.budget}` : null
          : s.field
            ? (session as any)[s.field]
            : null;
      if (s.field === null) {
        // greeting auto-acknowledged when next field has any value
        const next = steps[i + 1];
        const nextVal = next?.field === "budget"
          ? session.budget
          : next?.field
            ? (session as any)[next.field as string]
            : null;
        if (nextVal) {
          hist.push({ role: "user", content: "Let's go.", stepId: s.id });
        } else {
          resumeIndex = i;
          break;
        }
      } else if (value) {
        hist.push({ role: "user", content: String(value), stepId: s.id, field: s.field });
      } else {
        resumeIndex = i;
        break;
      }
      if (i === steps.length - 1) resumeIndex = steps.length;
    }
    setMessages(hist);
    setStepIndex(resumeIndex);
  }, [session, id, steps]);

  // Autoscroll
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isThinking]);

  // Focus input when step changes
  useEffect(() => {
    if (editingIndex === null) {
      textareaRef.current?.focus();
    }
  }, [stepIndex, editingIndex]);

  const persistField = useCallback(
    (field: FieldKey, value: string | number) => {
      setSaveStatus("saving");
      updateFnRef.current(
        { id, data: { [field]: value } as any },
        {
          onSuccess: (res) => {
            setSaveStatus("saved");
            setTimeout(() => setSaveStatus("idle"), 1500);
            queryClient.setQueryData(getGetSessionQueryKey(id), (old: any) =>
              old ? { ...old, ...res } : old,
            );
          },
          onError: () => setSaveStatus("idle"),
        },
      );
    },
    [id, queryClient],
  );

  const advanceWithThinking = useCallback(
    (nextIndex: number) => {
      if (nextIndex >= steps.length) {
        setStepIndex(nextIndex);
        // Final coach message
        setIsThinking(true);
        setTimeout(() => {
          setIsThinking(false);
          const closing = isDiscovery
            ? "Perfect — I have enough to work with. When you hit Generate, I'll give you 5 ideas that fit your budget, each with evidence and a strength score. Take a breath, this part takes about 90 seconds."
            : "Got it. When you hit Validate, I'll score your idea across 5 dimensions and tell you what's strong, what's weak, and what to test next. About 90 seconds.";
          setMessages((m) => [...m, { role: "ai", content: closing, stepId: "ready" }]);
        }, 600);
        return;
      }
      setStepIndex(nextIndex);
      const next = steps[nextIndex];
      setIsThinking(true);
      setTimeout(() => {
        setIsThinking(false);
        setMessages((m) => [
          ...m,
          { role: "ai", content: typeof next.prompt === "function" ? next.prompt(session) : next.prompt, stepId: next.id },
        ]);
      }, 700);
    },
    [steps, isDiscovery, session],
  );

  const currentStep = steps[stepIndex];
  const isReady = stepIndex >= steps.length;

  const handleSubmit = () => {
    const value = draft.trim();
    if (!currentStep) return;

    if (currentStep.field === null) {
      // Greeting — just acknowledge
      setMessages((m) => [...m, { role: "user", content: value || "Let's go.", stepId: currentStep.id }]);
      setDraft("");
      advanceWithThinking(stepIndex + 1);
      return;
    }

    if (currentStep.kind === "budget") {
      if (!value) return;
      validateBudget.mutate(
        { id, data: { rawInput: value } },
        {
          onSuccess: (res) => {
            setBudgetMsg(null);
            if (res.ok && res.parsedBudget != null) {
              setMessages((m) => [...m, { role: "user", content: `$${res.parsedBudget}`, stepId: currentStep.id, field: "budget" }]);
              persistField("budget", res.parsedBudget);
              setDraft("");
              advanceWithThinking(stepIndex + 1);
            } else {
              setBudgetMsg({ ok: false, text: res.message });
            }
          },
          onError: (err: any) => {
            setBudgetMsg({ ok: false, text: err?.clarification || err?.error || "I couldn't read that. Try a number like $100." });
          },
        },
      );
      return;
    }

    if (!value) return;
    setMessages((m) => [...m, { role: "user", content: value, stepId: currentStep.id, field: currentStep.field! }]);
    persistField(currentStep.field, value);
    setDraft("");
    advanceWithThinking(stepIndex + 1);
  };

  const handleEditMessage = (msgIndex: number) => {
    const msg = messages[msgIndex];
    if (!msg || msg.role !== "user") return;
    setEditingIndex(msgIndex);
  };

  const handleSaveEdit = (msgIndex: number, newContent: string) => {
    const msg = messages[msgIndex];
    if (!msg || !newContent.trim()) {
      setEditingIndex(null);
      return;
    }
    const trimmed = newContent.trim();
    setMessages((m) => m.map((x, i) => (i === msgIndex ? { ...x, content: trimmed } : x)));
    if (msg.field && msg.field !== "budget") {
      persistField(msg.field, trimmed);
    } else if (msg.field === "budget") {
      validateBudget.mutate(
        { id, data: { rawInput: trimmed } },
        {
          onSuccess: (res) => {
            if (res.ok && res.parsedBudget != null) {
              setMessages((m) => m.map((x, i) => (i === msgIndex ? { ...x, content: `$${res.parsedBudget}` } : x)));
              persistField("budget", res.parsedBudget);
            } else {
              setBudgetMsg({ ok: false, text: res.message });
            }
          },
        },
      );
    }
    setEditingIndex(null);
  };

  const handleGenerate = () => {
    generateIdeas.mutate(
      { id },
      { onSuccess: () => setLocation(`/session/${id}/results`) },
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  if (isLoading) {
    return (
      <div className="p-8 text-center">
        <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" />
      </div>
    );
  }
  if (!session) return <div>Session not found</div>;

  return (
    <div className="max-w-3xl mx-auto flex flex-col h-[calc(100vh-9rem)] animate-in fade-in duration-500">
      {/* Conversation header */}
      <div className="flex items-center justify-between pb-4 border-b border-border/60">
        <div className="flex items-center gap-3">
          <div className="relative h-10 w-10 rounded-full bg-gradient-to-br from-primary via-indigo-500 to-violet-500 flex items-center justify-center shadow-lg shadow-primary/20">
            <Sparkles className="w-5 h-5 text-white" />
            <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-background" />
          </div>
          <div>
            <div className="font-semibold">Northpoint Coach</div>
            <div className="text-xs text-muted-foreground flex items-center gap-1.5">
              <Compass className="w-3 h-3" />
              {isDiscovery ? "Discovery conversation" : "Validation conversation"}
            </div>
          </div>
        </div>
        <div className="text-xs text-muted-foreground h-5">
          {saveStatus === "saving" && <span className="flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin" />Saving…</span>}
          {saveStatus === "saved" && <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400"><CheckCircle2 className="w-3 h-3" />Saved</span>}
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto py-6 space-y-5 px-1">
        {messages.map((m, i) => (
          <Bubble
            key={i}
            message={m}
            editable={m.role === "user" && !!m.field}
            isEditing={editingIndex === i}
            onEdit={() => handleEditMessage(i)}
            onSaveEdit={(v) => handleSaveEdit(i, v)}
            onCancelEdit={() => setEditingIndex(null)}
          />
        ))}
        {isThinking && <ThinkingBubble />}

        {isReady && !isThinking && !generateIdeas.isPending && (
          <div className="pt-2 pl-12">
            <Button
              size="lg"
              className="h-12 px-7 shadow-lg shadow-primary/20"
              onClick={handleGenerate}
            >
              <Sparkles className="w-5 h-5 mr-2" />
              {isDiscovery ? "Generate ideas" : "Validate idea"}
            </Button>
          </div>
        )}

        {generateIdeas.isPending && (
          <div className="pl-12 pt-2 pb-4">
            <div className="rounded-2xl border border-border bg-muted/30 p-5 max-w-md">
              <div className="flex items-center gap-3">
                <Loader2 className="w-5 h-5 animate-spin text-primary" />
                <div className="text-sm">
                  <div className="font-medium">Cross-referencing your signals…</div>
                  <div className="text-muted-foreground text-xs mt-0.5">Building evidence and scoring. About 90 seconds.</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      {!isReady && !isThinking && currentStep && editingIndex === null && (
        <div className="border-t border-border/60 pt-4 pb-2 space-y-2">
          {currentStep.hint && (
            <p className="text-xs text-muted-foreground pl-1">{currentStep.hint}</p>
          )}
          <div className="relative">
            <Textarea
              ref={textareaRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={currentStep.placeholder || (currentStep.field === null ? "Type anything to continue (or press Enter)…" : "Type your answer…")}
              className="min-h-[88px] pr-14 text-base resize-none rounded-2xl border-border focus-visible:ring-primary/40"
            />
            <Button
              size="icon"
              onClick={handleSubmit}
              disabled={validateBudget.isPending || (!draft.trim() && currentStep.field !== null)}
              className="absolute right-2 bottom-2 h-9 w-9 rounded-full"
              aria-label="Send"
            >
              {validateBudget.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowUp className="w-4 h-4" />}
            </Button>
          </div>
          {budgetMsg && !budgetMsg.ok && currentStep.kind === "budget" && (
            <div className="flex items-start gap-2 text-sm text-rose-600 dark:text-rose-400 pl-1">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{budgetMsg.text}</span>
            </div>
          )}
          <div className="flex items-center justify-between text-[11px] text-muted-foreground pl-1">
            <span>Press Enter to send · Shift+Enter for new line</span>
            <span>Step {Math.min(stepIndex + 1, steps.length)} of {steps.length}</span>
          </div>
        </div>
      )}
    </div>
  );
}

function Bubble({
  message,
  editable,
  isEditing,
  onEdit,
  onSaveEdit,
  onCancelEdit,
}: {
  message: ChatMessage;
  editable: boolean;
  isEditing: boolean;
  onEdit: () => void;
  onSaveEdit: (v: string) => void;
  onCancelEdit: () => void;
}) {
  const [editValue, setEditValue] = useState(message.content);
  useEffect(() => setEditValue(message.content), [message.content, isEditing]);

  if (message.role === "ai") {
    return (
      <div className="flex items-start gap-3 animate-in fade-in slide-in-from-bottom-2 duration-300">
        <div className="shrink-0 h-9 w-9 rounded-full bg-gradient-to-br from-primary via-indigo-500 to-violet-500 flex items-center justify-center shadow-md shadow-primary/20">
          <Sparkles className="w-4 h-4 text-white" />
        </div>
        <div className="rounded-2xl rounded-tl-sm bg-muted/50 dark:bg-muted/40 px-4 py-3 max-w-[85%] text-[15px] leading-relaxed whitespace-pre-line">
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3 justify-end group animate-in fade-in slide-in-from-bottom-2 duration-300">
      {editable && !isEditing && (
        <button
          onClick={onEdit}
          className="opacity-0 group-hover:opacity-100 transition-opacity self-center text-muted-foreground hover:text-foreground"
          aria-label="Edit answer"
        >
          <Pencil className="w-3.5 h-3.5" />
        </button>
      )}
      {isEditing ? (
        <div className="max-w-[85%] w-full space-y-2">
          <Textarea
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            className="min-h-[80px] text-[15px] rounded-2xl"
            autoFocus
          />
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={onCancelEdit}>Cancel</Button>
            <Button size="sm" onClick={() => onSaveEdit(editValue)}>Save</Button>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl rounded-tr-sm bg-primary text-primary-foreground px-4 py-3 max-w-[85%] text-[15px] leading-relaxed whitespace-pre-line shadow-sm">
          {message.content}
        </div>
      )}
    </div>
  );
}

function ThinkingBubble() {
  return (
    <div className="flex items-start gap-3 animate-in fade-in duration-200">
      <div className="shrink-0 h-9 w-9 rounded-full bg-gradient-to-br from-primary via-indigo-500 to-violet-500 flex items-center justify-center shadow-md shadow-primary/20">
        <Sparkles className="w-4 h-4 text-white" />
      </div>
      <div className="rounded-2xl rounded-tl-sm bg-muted/50 dark:bg-muted/40 px-4 py-3 flex items-center gap-1.5">
        <span className="h-2 w-2 rounded-full bg-muted-foreground/60 animate-bounce" style={{ animationDelay: "0ms" }} />
        <span className="h-2 w-2 rounded-full bg-muted-foreground/60 animate-bounce" style={{ animationDelay: "150ms" }} />
        <span className="h-2 w-2 rounded-full bg-muted-foreground/60 animate-bounce" style={{ animationDelay: "300ms" }} />
      </div>
    </div>
  );
}
