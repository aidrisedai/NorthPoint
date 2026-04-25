import React from "react";
import { useRoute, Link } from "wouter";
import { useGetIdea } from "@workspace/api-client-react";
import { ArrowLeft, Loader2, AlertTriangle, ShieldCheck, ShieldAlert, CheckCircle, ExternalLink } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StrengthBar, TotalScoreBadge } from "@/components/strength-bar";

export function IdeaDetail() {
  const [, params] = useRoute("/idea/:ideaId");
  const ideaId = Number(params?.ideaId);

  const { data: idea, isLoading } = useGetIdea(ideaId, { query: { enabled: !!ideaId } });

  if (isLoading) {
    return <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" /></div>;
  }

  if (!idea) return <div>Idea not found</div>;

  const isWeak = idea.totalScore <= 12 || idea.verdictTier === "weak_signal";

  return (
    <div className="max-w-4xl mx-auto space-y-10 pb-24 animate-in fade-in duration-500">
      <div>
        <Link href={`/session/${idea.sessionId}/results`} className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-foreground mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to results
        </Link>
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-4xl font-bold tracking-tight">{idea.title}</h1>
            <TotalScoreBadge score={idea.totalScore} />
          </div>
          <p className="text-xl text-muted-foreground leading-relaxed">{idea.description}</p>
        </div>
      </div>

      <div className={`p-6 md:p-8 rounded-xl border ${isWeak ? 'bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-900 text-red-900 dark:text-red-100' : 'bg-muted/30 border-border text-foreground'}`}>
        <div className="flex gap-4">
          {isWeak ? <AlertTriangle className="w-6 h-6 flex-shrink-0 text-red-600 dark:text-red-400 mt-1" /> : <CheckCircle className="w-6 h-6 flex-shrink-0 text-primary mt-1" />}
          <div>
            <h3 className="font-bold text-lg mb-2">Honest Verdict</h3>
            <p className="text-base leading-relaxed">{idea.honestVerdict}</p>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        <div className="space-y-6">
          <h2 className="text-2xl font-semibold border-b pb-2">Strength Breakdown</h2>
          <div className="space-y-6">
            {idea.scoreReasons.map((reason, idx) => {
              const displayMap: Record<string, string> = {
                marketExistence: "Market Existence",
                studentFeasibility: "Student Feasibility",
                problemValidity: "Problem Validity",
                uniqueness: "Uniqueness",
                marketViability: "Market Viability"
              };
              
              return (
                <div key={idx} className="space-y-2">
                  <StrengthBar score={reason.score} dimension={displayMap[reason.dimension] || reason.dimension} />
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {reason.explanation}
                  </p>
                  {reason.evidenceIndexes.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {reason.evidenceIndexes.map(eIdx => (
                        <Badge key={eIdx} variant="secondary" className="text-[10px] font-mono">
                          Evidence [{eIdx + 1}]
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-6">
          <h2 className="text-2xl font-semibold border-b pb-2">Evidence Trail</h2>
          <div className="space-y-4">
            {idea.evidence.map((ev, idx) => (
              <Card key={idx} className="shadow-sm">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <Badge variant="outline" className="font-mono text-[10px] uppercase text-muted-foreground">[{idx + 1}] {ev.tag.replace('_', ' ')}</Badge>
                    <TrustBadge tier={ev.trustTier} />
                  </div>
                  <blockquote className="border-l-2 border-primary pl-4 text-sm font-medium italic text-foreground">
                    "{ev.quote}"
                  </blockquote>
                  <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                    <span className="font-semibold">{ev.sourceLabel}</span>
                    {ev.sourceUrl && (
                      <a href={ev.sourceUrl} target="_blank" rel="noreferrer" className="text-primary hover:underline inline-flex items-center">
                        <ExternalLink className="w-3 h-3 ml-0.5" />
                      </a>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          {idea.sourceTrustNotes && idea.sourceTrustNotes.length > 0 && (
            <div className="text-xs text-muted-foreground space-y-1 pt-4 border-t">
              <p className="font-semibold uppercase tracking-wider mb-2">Source Trust Notes</p>
              {idea.sourceTrustNotes.map((note, i) => (
                <p key={i} className="flex items-start gap-1.5">
                  <span className="w-1 h-1 rounded-full bg-muted-foreground mt-1.5 flex-shrink-0" />
                  {note}
                </p>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function TrustBadge({ tier }: { tier: string }) {
  if (tier === "auto_cleared") {
    return <Badge variant="secondary" className="bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800 flex items-center gap-1 text-[10px]"><ShieldCheck className="w-3 h-3"/> Auto-Cleared (.org/.edu)</Badge>;
  }
  if (tier === "bias_checked") {
    return <Badge variant="secondary" className="bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-900/30 dark:text-purple-300 dark:border-purple-800 flex items-center gap-1 text-[10px]"><ShieldCheck className="w-3 h-3"/> Bias Checked (.gov)</Badge>;
  }
  if (tier === "verified") {
    return <Badge variant="secondary" className="bg-green-50 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800 flex items-center gap-1 text-[10px]"><CheckCircle className="w-3 h-3"/> Verified</Badge>;
  }
  return <Badge variant="secondary" className="bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-900/30 dark:text-orange-300 dark:border-orange-800 flex items-center gap-1 text-[10px]"><ShieldAlert className="w-3 h-3"/> Under Review</Badge>;
}
