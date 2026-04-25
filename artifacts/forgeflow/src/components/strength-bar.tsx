import React from "react";
import { Badge } from "@/components/ui/badge";

export function StrengthBar({ 
  score, 
  dimension,
  showLabel = true 
}: { 
  score: number, 
  dimension?: string,
  showLabel?: boolean 
}) {
  const isWeak = score <= 2;
  const isMixed = score === 3;
  const isStrong = score >= 4;

  const colorClass = isWeak 
    ? "bg-red-500" 
    : isMixed 
      ? "bg-yellow-500" 
      : "bg-green-500";

  const emptyClass = "bg-muted";

  const textLabel = isWeak ? "Weak" : isMixed ? "Mixed" : "Strong";
  const textColor = isWeak ? "text-red-600 dark:text-red-400" : isMixed ? "text-yellow-600 dark:text-yellow-400" : "text-green-600 dark:text-green-400";

  return (
    <div className="space-y-1.5">
      {dimension && (
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium text-foreground">{dimension}</span>
          {showLabel && <span className={`font-semibold text-xs uppercase tracking-wider ${textColor}`}>{textLabel}</span>}
        </div>
      )}
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((i) => (
          <div 
            key={i} 
            className={`h-2.5 flex-1 rounded-sm ${i <= score ? colorClass : emptyClass}`} 
            aria-hidden="true"
          />
        ))}
      </div>
      {!dimension && showLabel && (
        <div className={`text-xs font-semibold uppercase tracking-wider mt-1 ${textColor}`}>
          {textLabel}
        </div>
      )}
    </div>
  );
}

export function TotalScoreBadge({ score, label = "Total Score" }: { score: number, label?: string }) {
  const isWeak = score <= 12;
  const isMixed = score > 12 && score <= 18;
  
  const bgClass = isWeak 
    ? "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300 border-red-200 dark:border-red-800" 
    : isMixed 
      ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300 border-yellow-200 dark:border-yellow-800" 
      : "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300 border-green-200 dark:border-green-800";

  return (
    <Badge variant="outline" className={`px-3 py-1 text-sm ${bgClass}`}>
      {label}: {score}/25
    </Badge>
  );
}
