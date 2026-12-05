import { type DeviceInfo, type ExecutionMediaDto, type ExecutionProblem, type ExecutionProgress, type ExecutionSummary, type ScoreResult, type TaskStatus, problemResolutionOf } from '@edildy/contracts';
import { getTableColumns, sql } from 'drizzle-orm';
import { executionMedia, executionProblems, executions, users } from '../db/schema';

/** Media of the execution in the current row not yet confirmed as uploaded (spec §6.7 `mediaPending`). */
export const mediaPendingSql = sql<number>`(select count(*)::int from execution_media m where m.execution_id = "executions"."id" and m.status = 'pending')`;
/** Active problems only: a correction's cleared problems no longer count (SP8 spec §4.1). */
export const problemCountSql = sql<number>`(select count(*)::int from execution_problems pr where pr.execution_id = "executions"."id" and pr.cleared_at is null)`;

/** The reviewer of the run's assignment (owner feedback of 5 Dec 2026, point 24), as { id, fullName } or null. */
export const reviewerSql = sql<{ id: string; fullName: string } | null>`(select json_build_object('id', u.id, 'fullName', u.full_name)
  from occurrences o join assignments a on a.id = o.assignment_id join users u on u.id = a.reviewer_user_id where o.id = "executions"."occurrence_id")`;

/** Select shape for summaries: `from(executions).innerJoin(users, executor)`. */
export const executionSummaryColumns = {
  x: getTableColumns(executions),
  executorName: users.fullName,
  problemCount: problemCountSql,
  mediaPending: mediaPendingSql,
  reviewer: reviewerSql,
};

export interface ExecutionSummaryRow {
  x: typeof executions.$inferSelect;
  executorName: string;
  problemCount: number;
  mediaPending: number;
  reviewer?: { id: string; fullName: string } | null;
}

export const toExecutionSummary = (r: ExecutionSummaryRow): ExecutionSummary => ({
  id: r.x.id,
  executor: { id: r.x.executorUserId, fullName: r.executorName },
  state: r.x.state,
  rejectedReason: r.x.rejectedReason,
  startedAt: r.x.startedAt.toISOString(),
  startedReceivedAt: r.x.startedReceivedAt.toISOString(),
  completedAt: r.x.completedAt?.toISOString() ?? null,
  completedReceivedAt: r.x.completedReceivedAt?.toISOString() ?? null,
  late: r.x.late,
  clockSuspect: r.x.clockSuspect,
  progress: r.x.progress as ExecutionProgress,
  scorePercent: (r.x.score as ScoreResult | null)?.percent ?? null,
  problemCount: r.problemCount,
  mediaPending: r.mediaPending,
  // Only runs with a reviewer carry `review`, so every other payload stays as it was.
  ...(r.x.reviewState && r.reviewer ? { review: { state: r.x.reviewState, reviewer: r.reviewer, reviewedAt: r.x.reviewedAt?.toISOString() ?? null } } : {}),
});

export const toMediaDto = (r: { m: typeof executionMedia.$inferSelect; capturedByName: string }): ExecutionMediaDto => ({
  id: r.m.id,
  itemId: r.m.itemId,
  kind: r.m.kind,
  source: r.m.source,
  mime: r.m.mime,
  bytes: r.m.bytes,
  width: r.m.width,
  height: r.m.height,
  durationMs: r.m.durationMs,
  capturedAt: r.m.capturedAt.toISOString(),
  capturedBy: { id: r.m.capturedByUserId, fullName: r.capturedByName },
  status: r.m.status,
  uploadedAt: r.m.uploadedAt?.toISOString() ?? null,
});

export const toProblemEntry = (p: typeof executionProblems.$inferSelect, taskId: string | null, taskStatus: TaskStatus | null): ExecutionProblem => ({
  id: p.id,
  itemId: p.itemId,
  source: p.source,
  severity: p.severity,
  note: p.note,
  mediaIds: p.mediaIds,
  createdAt: p.createdAt.toISOString(),
  resolution: problemResolutionOf(taskStatus),
  taskId,
  clearedAt: p.clearedAt?.toISOString() ?? null,
});

export const asDevice = (v: unknown): DeviceInfo => v as DeviceInfo;
