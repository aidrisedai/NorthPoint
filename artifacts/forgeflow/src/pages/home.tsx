import { useState } from "react";
import { useListSessions, useGetSessionsOverview, useCreateSession } from "@workspace/api-client-react";
import { Link, useLocation } from "wouter";
import {
  Plus,
  Compass,
  CheckCircle2,
  ChevronRight,
  Activity,
  TrendingUp,
  AlertTriangle,
  Lightbulb,
  ShieldCheck,
  Search,
  Sparkles,
  ArrowRight,
  Quote,
  Loader2,
  Hammer,
  GraduationCap,
  Globe,
  Building2,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

export function Home() {
  const [, setLocation] = useLocation();
  const { data: sessions, isLoading: sessionsLoading } = useListSessions();
  const { data: overview, isLoading: overviewLoading } = useGetSessionsOverview();
  const createSession = useCreateSession();
  const [creatingMode, setCreatingMode] = useState<"discovery" | "validation" | null>(null);

  const startSession = (mode: "discovery" | "validation") => {
    if (creatingMode) return;
    setCreatingMode(mode);
    createSession.mutate(
      { data: { mode } },
      {
        onSuccess: (session) => setLocation(`/session/${session.id}`),
        onError: () => setCreatingMode(null),
      },
    );
  };

  return (
    <div className="space-y-20 animate-in fade-in duration-500">

      {/* Hero with decorative background */}
      <section className="relative -mx-4 px-4 pt-10 pb-16 md:pt-20 md:pb-24 overflow-hidden">
        <div className="absolute inset-0 -z-10 overflow-hidden pointer-events-none">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 h-[420px] w-[820px] rounded-full bg-primary/10 blur-3xl opacity-60" />
          <div className="absolute -bottom-20 right-0 h-[300px] w-[420px] rounded-full bg-amber-400/10 blur-3xl opacity-60" />
          <div
            className="absolute inset-0 opacity-[0.04] dark:opacity-[0.06]"
            style={{
              backgroundImage:
                "linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)",
              backgroundSize: "32px 32px",
              maskImage: "radial-gradient(ellipse at center, black 40%, transparent 75%)",
            }}
          />
        </div>

        <div className="max-w-3xl">
          <Badge variant="secondary" className="mb-6 px-3 py-1.5 text-xs font-medium gap-1.5 bg-primary/10 text-primary border border-primary/20 hover:bg-primary/15">
            <Sparkles className="w-3 h-3" />
            Honest AI feedback for student founders
          </Badge>
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-foreground leading-[1.05]">
            Let's build something{" "}
            <span className="relative inline-block">
              <span className="relative z-10 bg-gradient-to-r from-primary via-indigo-500 to-violet-500 bg-clip-text text-transparent">
                real
              </span>
              <svg className="absolute -bottom-1 left-0 w-full h-3 text-primary/30" viewBox="0 0 200 12" preserveAspectRatio="none">
                <path d="M2 9 Q50 2 100 6 T198 4" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" />
              </svg>
            </span>
            .
          </h1>
          <p className="mt-6 text-lg md:text-xl text-muted-foreground max-w-2xl leading-relaxed">
            Skip the shark-tank pitch. Find out if your idea actually works in your town,
            with your budget, for the people you can already reach.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row gap-3">
            <Button
              size="lg"
              className="h-12 px-7 text-base shadow-lg shadow-primary/20"
              disabled={!!creatingMode}
              onClick={() => startSession("discovery")}
            >
              {creatingMode === "discovery" ? (
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
              ) : (
                <Plus className="w-5 h-5 mr-2" />
              )}
              Start a new project
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="h-12 px-7 text-base"
              disabled={!!creatingMode}
              onClick={() => startSession("validation")}
            >
              {creatingMode === "validation" ? (
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
              ) : (
                <CheckCircle2 className="w-5 h-5 mr-2" />
              )}
              Validate an idea I already have
            </Button>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              Evidence-backed scoring
            </span>
            <span className="flex items-center gap-1.5">
              <Hammer className="w-4 h-4 text-primary" />
              Ideas that fit your budget
            </span>
            <span className="flex items-center gap-1.5">
              <GraduationCap className="w-4 h-4 text-amber-500" />
              Built for ages 14–17
            </span>
          </div>
        </div>
      </section>

      {/* Mode picker cards */}
      <section className="space-y-6">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Choose your path</h2>
          <p className="text-muted-foreground mt-1">Two ways to start. Pick whichever fits where you are right now.</p>
        </div>
        <div className="grid md:grid-cols-2 gap-5">
          <button
            onClick={() => startSession("discovery")}
            disabled={!!creatingMode}
            className="group relative text-left rounded-2xl border border-border bg-card p-7 transition-all hover:border-primary/40 hover:shadow-xl hover:-translate-y-0.5 disabled:opacity-60 disabled:cursor-not-allowed overflow-hidden"
          >
            <div className="absolute -top-12 -right-12 h-40 w-40 rounded-full bg-primary/10 blur-2xl group-hover:bg-primary/20 transition-colors" />
            <div className="relative space-y-4">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 ring-1 ring-primary/20 text-primary">
                <Compass className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-xl font-semibold flex items-center gap-2">
                  Discovery
                  <Badge variant="secondary" className="text-[10px] uppercase tracking-wide">Most popular</Badge>
                </h3>
                <p className="text-muted-foreground mt-1">I want to explore problems and find a new idea.</p>
              </div>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex gap-2"><span className="text-primary">•</span> Map your interests and network</li>
                <li className="flex gap-2"><span className="text-primary">•</span> Set a realistic budget</li>
                <li className="flex gap-2"><span className="text-primary">•</span> Drop in raw observations and quotes</li>
                <li className="flex gap-2"><span className="text-primary">•</span> Get 5 AI ideas that fit your budget, with evidence</li>
              </ul>
              <div className="flex items-center text-primary font-medium pt-2">
                {creatingMode === "discovery" ? "Starting…" : "Start Discovery"}
                <ArrowRight className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          </button>

          <button
            onClick={() => startSession("validation")}
            disabled={!!creatingMode}
            className="group relative text-left rounded-2xl border border-border bg-card p-7 transition-all hover:border-amber-500/40 hover:shadow-xl hover:-translate-y-0.5 disabled:opacity-60 disabled:cursor-not-allowed overflow-hidden"
          >
            <div className="absolute -top-12 -right-12 h-40 w-40 rounded-full bg-amber-400/10 blur-2xl group-hover:bg-amber-400/20 transition-colors" />
            <div className="relative space-y-4">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-amber-400/10 ring-1 ring-amber-400/30 text-amber-600 dark:text-amber-400">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-xl font-semibold">Validation</h3>
                <p className="text-muted-foreground mt-1">I already have an idea and want honest feedback.</p>
              </div>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex gap-2"><span className="text-amber-500">•</span> Describe your specific idea</li>
                <li className="flex gap-2"><span className="text-amber-500">•</span> Set your working budget</li>
                <li className="flex gap-2"><span className="text-amber-500">•</span> Get a harsh-but-fair reality check</li>
                <li className="flex gap-2"><span className="text-amber-500">•</span> See the evidence behind every score</li>
              </ul>
              <div className="flex items-center text-amber-600 dark:text-amber-400 font-medium pt-2">
                {creatingMode === "validation" ? "Starting…" : "Start Validation"}
                <ArrowRight className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          </button>
        </div>
      </section>

      {/* How it works */}
      <section className="space-y-6">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">How Northpoint works</h2>
          <p className="text-muted-foreground mt-1">Three steps from a vague hunch to a verdict you can act on.</p>
        </div>
        <div className="grid md:grid-cols-3 gap-5">
          {[
            {
              step: "01",
              icon: Search,
              title: "Tell your story",
              body: "Auto-saving builder captures your interests, the problems you've noticed, and people you can actually reach.",
              accent: "text-primary",
              bg: "bg-primary/10 ring-primary/20",
            },
            {
              step: "02",
              icon: Lightbulb,
              title: "Generate ideas",
              body: "AI returns 5 ideas that fit your budget with a Strength Bar across 5 dimensions — never silently dropped.",
              accent: "text-violet-500",
              bg: "bg-violet-500/10 ring-violet-500/20",
            },
            {
              step: "03",
              icon: ShieldCheck,
              title: "Trace the evidence",
              body: "Every score links to tagged sources with a trust tier so you know what's verified vs. just opinion.",
              accent: "text-emerald-500",
              bg: "bg-emerald-500/10 ring-emerald-500/20",
            },
          ].map((step) => (
            <div key={step.step} className="relative rounded-2xl border border-border bg-card p-6 hover:border-border/80 transition-colors">
              <div className="flex items-center justify-between mb-4">
                <div className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ring-1 ${step.bg}`}>
                  <step.icon className={`w-5 h-5 ${step.accent}`} />
                </div>
                <span className="text-xs font-mono text-muted-foreground/60">{step.step}</span>
              </div>
              <h3 className="font-semibold text-lg mb-1.5">{step.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Source trust showcase */}
      <section className="rounded-3xl border border-border bg-gradient-to-br from-muted/30 via-background to-background p-8 md:p-10">
        <div className="grid md:grid-cols-3 gap-8 items-start">
          <div className="md:col-span-1 space-y-3">
            <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20">
              Source Trust
            </Badge>
            <h3 className="text-2xl font-semibold tracking-tight">Not all evidence is equal.</h3>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Every quote in your evidence trail gets a trust tier so you know whether to lean on it
              or double-check it.
            </p>
          </div>
          <div className="md:col-span-2 space-y-3">
            {[
              {
                icon: Building2,
                domain: ".org / .edu",
                tier: "Auto-cleared",
                desc: "Universities and nonprofits — generally reliable, used as-is.",
                pillClass: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
                iconClass: "text-emerald-500",
              },
              {
                icon: Globe,
                domain: ".gov",
                tier: "Bias-checked",
                desc: "Government data is rigorous but sometimes politically slanted — flagged so you read carefully.",
                pillClass: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
                iconClass: "text-amber-500",
              },
              {
                icon: Quote,
                domain: "Other sources",
                tier: "Verified",
                desc: "Reddit threads, friend interviews, news articles — included only when the quote is real and traceable.",
                pillClass: "bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30",
                iconClass: "text-blue-500",
              },
            ].map((row) => (
              <div key={row.domain} className="flex items-start gap-4 p-4 rounded-xl border border-border bg-background/60 hover:bg-background transition-colors">
                <div className={`flex-shrink-0 h-10 w-10 rounded-lg bg-muted/60 flex items-center justify-center ${row.iconClass}`}>
                  <row.icon className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-0.5">
                    <span className="font-mono text-sm font-medium">{row.domain}</span>
                    <Badge variant="outline" className={`text-[10px] px-1.5 py-0 h-5 font-medium border ${row.pillClass}`}>
                      {row.tier}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">{row.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Dashboard Overview */}
      <section className="space-y-5">
        <div className="flex items-center gap-2">
          <Activity className="w-5 h-5 text-muted-foreground" />
          <h2 className="text-2xl font-semibold tracking-tight">Your forge</h2>
        </div>

        {overviewLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-28 w-full rounded-xl" />)}
          </div>
        ) : overview ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard label="Total projects" value={overview.totalSessions} />
            <StatCard label="Ideas generated" value={overview.totalIdeas} />
            <StatCard
              label="Strong signals"
              value={overview.strongSignalCount}
              icon={<TrendingUp className="w-3.5 h-3.5 text-emerald-500" />}
              accent="from-emerald-500/10 to-transparent ring-emerald-500/20"
            />
            <StatCard
              label="Weak signals"
              value={overview.weakSignalCount}
              icon={<AlertTriangle className="w-3.5 h-3.5 text-rose-500" />}
              accent="from-rose-500/10 to-transparent ring-rose-500/20"
            />
          </div>
        ) : null}
      </section>

      {/* Recent Sessions */}
      <section className="space-y-5 pb-8">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-semibold tracking-tight">Continue your story</h2>
          {sessions && sessions.length > 0 && (
            <span className="text-sm text-muted-foreground">{sessions.length} project{sessions.length === 1 ? "" : "s"}</span>
          )}
        </div>
        {sessionsLoading ? (
          <div className="grid gap-4 md:grid-cols-2">
            {[1, 2].map((i) => <Skeleton key={i} className="h-36 w-full rounded-xl" />)}
          </div>
        ) : sessions && sessions.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2">
            {sessions.map((session) => (
              <Link key={session.id} href={`/session/${session.id}`} className="block group">
                <Card className="h-full transition-all duration-200 hover:shadow-lg hover:border-primary/30 group-hover:-translate-y-0.5">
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
                      <span>{session.ideaCount} {session.ideaCount === 1 ? "idea" : "ideas"}</span>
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
          <div className="relative overflow-hidden rounded-2xl border border-dashed border-border bg-gradient-to-br from-muted/40 to-background p-10 text-center">
            <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 ring-1 ring-primary/20 mb-4">
              <Lightbulb className="w-7 h-7 text-primary" />
            </div>
            <h3 className="text-lg font-semibold">No projects yet</h3>
            <p className="text-muted-foreground mt-1 mb-5 max-w-md mx-auto">
              Your first session takes about 5 minutes. Start with whatever you've been thinking about.
            </p>
            <Button onClick={() => startSession("discovery")} disabled={!!creatingMode}>
              {creatingMode === "discovery" ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Plus className="w-4 h-4 mr-2" />}
              Start your first project
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
  accent,
}: {
  label: string;
  value: number;
  icon?: React.ReactNode;
  accent?: string;
}) {
  return (
    <div className={`relative overflow-hidden rounded-xl border border-border bg-card p-5 ring-1 ring-transparent ${accent ? `bg-gradient-to-br ${accent}` : ""}`}>
      <div className="text-xs font-medium text-muted-foreground flex items-center gap-1.5 mb-2">
        {icon}
        {label}
      </div>
      <div className="text-3xl font-bold tracking-tight tabular-nums">{value}</div>
    </div>
  );
}
