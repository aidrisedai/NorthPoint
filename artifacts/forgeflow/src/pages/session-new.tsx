import { useState } from "react";
import { useLocation } from "wouter";
import { useCreateSession } from "@workspace/api-client-react";
import { Compass, CheckCircle2, Loader2 } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function SessionNew() {
  const [, setLocation] = useLocation();
  const createSession = useCreateSession();
  const [creatingMode, setCreatingMode] = useState<"discovery" | "validation" | null>(null);

  const handleCreate = (mode: "discovery" | "validation") => {
    setCreatingMode(mode);
    createSession.mutate(
      { data: { mode } },
      {
        onSuccess: (session) => {
          setLocation(`/session/${session.id}`);
        },
        onError: () => {
          setCreatingMode(null);
        }
      }
    );
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 animate-in fade-in duration-500 py-12">
      <div className="space-y-2 text-center">
        <h1 className="text-3xl font-bold tracking-tight">Choose your path</h1>
        <p className="text-muted-foreground text-lg">How do you want to start building today?</p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card className="relative overflow-hidden transition-all hover:shadow-md hover:border-primary/50 cursor-pointer" onClick={() => !creatingMode && handleCreate("discovery")}>
          <CardHeader>
            <Compass className="w-10 h-10 text-primary mb-4" />
            <CardTitle className="text-2xl">Discovery</CardTitle>
            <CardDescription className="text-base">I want to explore problems and find a new idea.</CardDescription>
          </CardHeader>
          <CardContent className="text-muted-foreground">
            <ul className="space-y-2 list-disc list-inside ml-4">
              <li>Map your interests and network</li>
              <li>Set a realistic budget</li>
              <li>Input raw observations</li>
              <li>Get AI-generated ideas that fit your budget</li>
            </ul>
            <div className="mt-8">
              <Button className="w-full" disabled={creatingMode !== null}>
                {creatingMode === "discovery" ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                Start Discovery
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="relative overflow-hidden transition-all hover:shadow-md hover:border-primary/50 cursor-pointer" onClick={() => !creatingMode && handleCreate("validation")}>
          <CardHeader>
            <CheckCircle2 className="w-10 h-10 text-primary mb-4" />
            <CardTitle className="text-2xl">Validation</CardTitle>
            <CardDescription className="text-base">I already have an idea and want honest feedback.</CardDescription>
          </CardHeader>
          <CardContent className="text-muted-foreground">
            <ul className="space-y-2 list-disc list-inside ml-4">
              <li>Describe your specific idea</li>
              <li>Set your working budget</li>
              <li>Get a harsh but fair reality check</li>
              <li>See evidence backing the verdict</li>
            </ul>
            <div className="mt-8">
              <Button className="w-full" disabled={creatingMode !== null} variant="secondary">
                {creatingMode === "validation" ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                Start Validation
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
