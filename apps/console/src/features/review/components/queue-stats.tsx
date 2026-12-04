import { Card, Skeleton } from "@student-union/ui";
import type { ReactElement } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";

interface StatsProps {
  metrics: readonly (readonly [string, number | undefined])[];
  error: unknown;
  onRetry: () => void;
}
export function QueueStats({ metrics, error, onRetry }: StatsProps): ReactElement {
  if (error) return <ProblemNotice error={error} onRetry={onRetry} />;
  return (
    <dl className="grid grid-cols-2 gap-2 xl:auto-cols-fr xl:grid-flow-col">
      {metrics.map(([label, count]) => (
        <Card key={label}>
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums">
            {count ?? <Skeleton className="h-8 w-12" />}
          </dd>
        </Card>
      ))}
    </dl>
  );
}
