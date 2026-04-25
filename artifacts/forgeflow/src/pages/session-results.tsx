import React from "react";
import { useRoute, Link } from "wouter";
import { useListSessionIdeas, useGetSession } from "@workspace/api-client-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, ChevronRight, AlertTriangle } from "lucide-react";
import { StrengthBar, TotalScoreBadge } from "@/components/strength-bar";

export function SessionResults() {
  const [, params] = useRoute("/session/:id/results");
  const id = Number(params?.id);

  const { data: session } = useGetSession(id, { query: { enabled: !!id } });
  const { data: ideas, isLoading } = useListSessionIdeas(id, { query: { enabled: !!id } });

  if (isLoading) {
    return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" /></div>;
  }

  if (!ideas || ideas.length === 0) {
    return (
      <div className="text-center py-12 px-4 border border-dashed border-border rounded-xl bg-muted/30">
        <h3 className="text-lg font-medium">No ideas found</h3>
        <p className="text-muted-foreground mt-1">Go back and generate some ideas.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Your Results</h1>
        <p className="text-muted-foreground text-lg">
          {session?.mode === "discovery" ? "Here are some ideas that fit your profile and budget." : "Here is the honest truth about your idea."}
        </p>
      </div>

      <div className="grid gap-6">
        {ideas.map((idea) => {
          const isWeak = idea.totalScore <= 12 || idea.verdictTier === "weak_signal";

          return (
            <Link key={idea.id} href={`/idea/${idea.id}`} className="block group">
              <Card className={`relative transition-all duration-200 hover:shadow-md hover:border-primary/40 ${isWeak ? 'border-red-200 dark:border-red-900/50' : ''}`}>
                <CardContent className="p-6">
                  <div className="flex flex-col md:flex-row gap-6">
                    <div className="flex-1 space-y-4">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-2xl font-bold text-foreground group-hover:text-primary transition-colors">
                            {idea.title}
                          </h3>
                          <TotalScoreBadge score={idea.totalScore} />
                          {idea.withinBudget ? (
                            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-300 dark:border-green-800">
                              Fits Budget (${idea.estimatedStartupCost})
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-300 dark:border-red-800">
                              Over Budget (${idea.estimatedStartupCost})
                            </Badge>
                          )}
                        </div>
                        <p className="text-lg text-muted-foreground leading-relaxed">{idea.oneLiner}</p>
                      </div>

                      {isWeak && (
                        <div className="bg-red-50 dark:bg-red-950/20 text-red-900 dark:text-red-200 p-4 rounded-lg border border-red-100 dark:border-red-900/50 flex gap-3">
                          <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
                          <div className="text-sm font-medium leading-relaxed">
                            {idea.honestVerdict}
                          </div>
                        </div>
                      )}
                    </div>
                    
                    <div className="md:w-64 space-y-3 flex-shrink-0 border-t md:border-t-0 md:border-l border-border pt-4 md:pt-0 md:pl-6">
                      <StrengthBar score={idea.scores.problemValidity} dimension="Problem Validity" />
                      <StrengthBar score={idea.scores.marketViability} dimension="Market Viability" />
                      <div className="text-right pt-2">
                        <span className="inline-flex items-center text-sm font-semibold text-primary group-hover:underline">
                          View full breakdown <ChevronRight className="w-4 h-4 ml-1" />
                        </span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
