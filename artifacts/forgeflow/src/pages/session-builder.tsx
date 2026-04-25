import React, { useState, useEffect, useRef, useCallback } from "react";
import { useRoute, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { 
  useGetSession, 
  useUpdateSession, 
  useValidateBudget, 
  useGenerateIdeas,
  getGetSessionQueryKey
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

function AutoSaveTextarea({ 
  label, 
  value, 
  onChange, 
  placeholder, 
  status 
}: { 
  label: string, 
  value: string, 
  onChange: (val: string) => void, 
  placeholder?: string,
  status: "saving" | "saved" | "idle" 
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label className="text-base font-semibold">{label}</Label>
        {status === "saving" && <span className="text-xs text-muted-foreground flex items-center"><Loader2 className="w-3 h-3 mr-1 animate-spin"/> Saving...</span>}
        {status === "saved" && <span className="text-xs text-green-600 flex items-center"><CheckCircle2 className="w-3 h-3 mr-1"/> Saved</span>}
      </div>
      <Textarea 
        className="min-h-[120px] text-base resize-y" 
        value={value} 
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </div>
  );
}

export function SessionBuilder() {
  const [, params] = useRoute("/session/:id");
  const id = Number(params?.id);
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  const { data: session, isLoading } = useGetSession(id, { query: { enabled: !!id } });
  const updateSession = useUpdateSession();
  const validateBudget = useValidateBudget();
  const generateIdeas = useGenerateIdeas();

  // Local state for debounced inputs
  const [localData, setLocalData] = useState({
    interests: "",
    problemsNoticed: "",
    peopleKnown: "",
    signals: "",
    validationIdea: "",
    budgetInput: ""
  });
  
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [budgetMsg, setBudgetMsg] = useState<{ ok: boolean, text: string } | null>(null);

  const initRef = useRef<number | null>(null);
  const lastSavedRef = useRef<any>({});
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const updateFnRef = useRef(updateSession.mutate);
  updateFnRef.current = updateSession.mutate;

  useEffect(() => {
    if (session && initRef.current !== id) {
      initRef.current = id;
      const initial = {
        interests: session.interests || "",
        problemsNoticed: session.problemsNoticed || "",
        peopleKnown: session.peopleKnown || "",
        signals: session.signals || "",
        validationIdea: session.validationIdea || "",
        budgetInput: session.budget ? session.budget.toString() : ""
      };
      setLocalData(initial);
      lastSavedRef.current = { ...initial, budget: session.budget };
    }
  }, [session, id]);

  const saveToApi = useCallback((dataToSave: any) => {
    setSaveStatus("saving");
    updateFnRef.current({
      id,
      data: dataToSave
    }, {
      onSuccess: (res) => {
        setSaveStatus("saved");
        setTimeout(() => setSaveStatus("idle"), 2000);
        queryClient.setQueryData(getGetSessionQueryKey(id), (old: any) => old ? { ...old, ...res } : old);
      }
    });
  }, [id, queryClient]);

  useEffect(() => {
    if (initRef.current !== id) return;

    if (timeoutRef.current) clearTimeout(timeoutRef.current);

    timeoutRef.current = setTimeout(() => {
      const updates: any = {};
      let hasChanges = false;

      ["interests", "problemsNoticed", "peopleKnown", "signals", "validationIdea"].forEach(key => {
        if (localData[key as keyof typeof localData] !== lastSavedRef.current[key]) {
          updates[key] = localData[key as keyof typeof localData];
          lastSavedRef.current[key] = localData[key as keyof typeof localData];
          hasChanges = true;
        }
      });

      if (hasChanges) {
        saveToApi(updates);
      }
    }, 1000);

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [localData, id, saveToApi]);

  const handleBudgetCheck = () => {
    validateBudget.mutate({ id, data: { rawInput: localData.budgetInput } }, {
      onSuccess: (res) => {
        setBudgetMsg({ ok: res.ok, text: res.message });
        if (res.ok && res.parsedBudget !== undefined && res.parsedBudget !== null) {
          lastSavedRef.current.budget = res.parsedBudget;
          saveToApi({ budget: res.parsedBudget });
        }
      },
      onError: (err: any) => {
        const msg = err?.clarification || err?.error || "Invalid budget";
        setBudgetMsg({ ok: false, text: msg });
      }
    });
  };

  const handleGenerate = () => {
    generateIdeas.mutate({ id }, {
      onSuccess: () => {
        setLocation(`/session/${id}/results`);
      }
    });
  };

  if (isLoading) {
    return <div className="p-8 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" /></div>;
  }

  if (!session) return <div>Session not found</div>;

  const isDiscovery = session.mode === "discovery";

  return (
    <div className="max-w-2xl mx-auto space-y-12 pb-24 animate-in fade-in duration-500">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">
          {isDiscovery ? "Discovery Mode" : "Validation Mode"}
        </h1>
        <p className="text-muted-foreground text-lg">
          {isDiscovery ? "Let's figure out what to build based on your world." : "Let's see if this idea holds up to reality."}
        </p>
      </div>

      {isDiscovery && (
        <div className="space-y-10 border-l-2 border-border/50 pl-6 py-2">
          <AutoSaveTextarea 
            label="1. What are your interests and strengths?" 
            placeholder="e.g., I'm good at coding, I like music, I know how to edit videos..."
            value={localData.interests} 
            onChange={(val) => setLocalData(prev => ({...prev, interests: val}))} 
            status={saveStatus}
          />
          <AutoSaveTextarea 
            label="2. What problems have you noticed around you?" 
            placeholder="e.g., The school cafeteria line is too slow, local bands can't find venues..."
            value={localData.problemsNoticed} 
            onChange={(val) => setLocalData(prev => ({...prev, problemsNoticed: val}))} 
            status={saveStatus}
          />
          <AutoSaveTextarea 
            label="3. Who do you know?" 
            placeholder="e.g., My uncle owns a restaurant, I know the basketball coach, my friends are all gamers..."
            value={localData.peopleKnown} 
            onChange={(val) => setLocalData(prev => ({...prev, peopleKnown: val}))} 
            status={saveStatus}
          />
          <AutoSaveTextarea 
            label="4. Paste any signals or interview notes" 
            placeholder="Quotes from people you talked to, observations..."
            value={localData.signals} 
            onChange={(val) => setLocalData(prev => ({...prev, signals: val}))} 
            status={saveStatus}
          />
        </div>
      )}

      {!isDiscovery && (
        <div className="space-y-10 border-l-2 border-border/50 pl-6 py-2">
          <AutoSaveTextarea 
            label="Describe your idea" 
            placeholder="What is it? Who is it for? How does it work?"
            value={localData.validationIdea} 
            onChange={(val) => setLocalData(prev => ({...prev, validationIdea: val}))} 
            status={saveStatus}
          />
        </div>
      )}

      <div className="space-y-4 border-l-2 border-border/50 pl-6 py-2">
        <Label className="text-base font-semibold">Working Budget</Label>
        <p className="text-sm text-muted-foreground">What's a realistic amount of money you could raise or spend this semester?</p>
        <div className="flex gap-2 max-w-sm">
          <Input 
            value={localData.budgetInput} 
            onChange={(e) => setLocalData(prev => ({...prev, budgetInput: e.target.value}))} 
            placeholder="e.g. $50, $200"
            className="text-base h-12"
          />
          <Button variant="secondary" onClick={handleBudgetCheck} disabled={validateBudget.isPending} className="h-12 px-6">
            {validateBudget.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Check"}
          </Button>
        </div>
        {budgetMsg && (
          <Alert variant={budgetMsg.ok ? "default" : "destructive"} className={budgetMsg.ok ? "bg-green-50/50 text-green-900 border-green-200 dark:bg-green-900/20 dark:text-green-100 dark:border-green-800" : ""}>
            {budgetMsg.ok ? <CheckCircle2 className="w-4 h-4 text-green-600 dark:text-green-400" /> : <AlertCircle className="w-4 h-4" />}
            <AlertTitle>{budgetMsg.ok ? "Budget accepted" : "Wait a second"}</AlertTitle>
            <AlertDescription>{budgetMsg.text}</AlertDescription>
          </Alert>
        )}
      </div>

      <div className="pt-8 flex justify-end">
        {generateIdeas.isPending ? (
          <div className="text-center space-y-4 w-full p-8 border rounded-xl bg-muted/20">
            <Loader2 className="w-10 h-10 animate-spin text-primary mx-auto" />
            <div className="space-y-1">
              <h3 className="font-semibold text-lg">Synthesizing signals & scoring...</h3>
              <p className="text-muted-foreground">The AI is cross-referencing your inputs, checking market data, and building evidence. This takes about 10-20 seconds.</p>
            </div>
          </div>
        ) : (
          <Button size="lg" className="h-14 px-10 text-lg w-full sm:w-auto" onClick={handleGenerate}>
            {isDiscovery ? "Generate Ideas" : "Validate Idea"}
          </Button>
        )}
      </div>

    </div>
  );
}
