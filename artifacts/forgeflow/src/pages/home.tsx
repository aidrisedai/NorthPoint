import React from "react";
import { useListSessions, useGetSessionsOverview } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Plus, Compass, CheckCircle2, ChevronRight, Activity, Zap, TrendingUp, AlertTriangle } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

export function Home() {
  const { data: sessions, isLoading: sessionsLoading } = useListSessions();
  const { data: overview, isLoading: overviewLoading } = useGetSessionsOverview();

  return (
    <div className="space-y-12 animate-in fade-in duration-500">
      
      {/* Hero Section */}
      <section className="space-y-6 pt-4 pb-8 md:pt-12 md:pb-16 border-b border-border/40">
        <div className="space-y-2">
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-foreground">
            Let's build something real.
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl">
            Skip the shark tank pitch. Find out if your idea actually works in your town, with your budget, for real people.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-4">
          <Button asChild size="lg" className="h-12 px-8 text-base">
            <Link href="/session/new">
              <Plus className="w-5 h-5 mr-2" />
              Start New Project
            </Link>
          </Button>
        </div>
      </section>

      {/* Dashboard Overview */}
      <section className="space-y-6">
        <div className="flex items-center gap-2">
          <Activity className="w-5 h-5 text-muted-foreground" />
          <h2 className="text-xl font-semibold">Your Forge</h2>
        </div>
        
        {overviewLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-24 w-full rounded-xl" />)}
          </div>
        ) : overview ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="shadow-sm">
              <CardHeader className="pb-2">
                <CardDescription>Total Projects</CardDescription>
                <CardTitle className="text-3xl">{overview.totalSessions}</CardTitle>
              </CardHeader>
            </Card>
            <Card className="shadow-sm">
              <CardHeader className="pb-2">
                <CardDescription>Ideas Generated</CardDescription>
                <CardTitle className="text-3xl">{overview.totalIdeas}</CardTitle>
              </CardHeader>
            </Card>
            <Card className="shadow-sm border-l-4 border-l-green-500">
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center gap-1"><TrendingUp className="w-3 h-3"/> Strong Signals</CardDescription>
                <CardTitle className="text-3xl">{overview.strongSignalCount}</CardTitle>
              </CardHeader>
            </Card>
            <Card className="shadow-sm border-l-4 border-l-red-500">
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center gap-1"><AlertTriangle className="w-3 h-3"/> Weak Signals</CardDescription>
                <CardTitle className="text-3xl">{overview.weakSignalCount}</CardTitle>
              </CardHeader>
            </Card>
          </div>
        ) : null}
      </section>

      {/* Recent Sessions */}
      <section className="space-y-6">
        <h2 className="text-xl font-semibold">Continue your story</h2>
        {sessionsLoading ? (
          <div className="grid gap-4 md:grid-cols-2">
            {[1, 2].map(i => <Skeleton key={i} className="h-32 w-full rounded-xl" />)}
          </div>
        ) : sessions && sessions.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2">
            {sessions.map(session => (
              <Link key={session.id} href={`/session/${session.id}`} className="block group">
                <Card className="h-full transition-all duration-200 hover:shadow-md hover:border-primary/30 group-hover:-translate-y-0.5">
                  <CardContent className="p-6 flex flex-col justify-between h-full space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Badge variant="secondary" className="font-medium">
                          {session.mode === "discovery" ? (
                            <span className="flex items-center gap-1"><Compass className="w-3 h-3" /> Discovery</span>
                          ) : (
                            <span className="flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> Validation</span>
                          )}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {new Date(session.updatedAt).toLocaleDateString()}
                        </span>
                      </div>
                      <h3 className="font-semibold text-lg line-clamp-2">{session.title || "Untitled Project"}</h3>
                    </div>
                    <div className="flex items-center justify-between text-sm text-muted-foreground pt-4 border-t border-border/50">
                      <span>{session.ideaCount} ideas</span>
                      <span className="flex items-center gap-1 text-primary font-medium group-hover:underline">
                        Open <ChevronRight className="w-4 h-4" />
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 px-4 border border-dashed border-border rounded-xl bg-muted/30">
            <h3 className="text-lg font-medium">No projects yet</h3>
            <p className="text-muted-foreground mt-1 mb-4">Start a discovery session to find your first idea.</p>
            <Button asChild variant="outline">
              <Link href="/session/new">Start Discovery</Link>
            </Button>
          </div>
        )}
      </section>

    </div>
  );
}
