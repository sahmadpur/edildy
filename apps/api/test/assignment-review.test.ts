import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestApp, type TestApp } from './app';
import { completeRunOn, resubmit, startAudit } from './audit-fixtures';
import { answersBody, executionRow, executionWorld, statusOf } from './execution-fixtures';
import { FakeClock } from './fake-clock';
import { staffAt } from './notification-fixtures';
import { ownerQuery } from './owner-db';
import { MONDAY_0800 } from './scheduling-fixtures';

/** Owner feedback of 5 Dec 2026: an auditor named on the assignment (point 10) and a reviewer who confirms each run (24). */
describe('assignment auditor and reviewer', () => {
  const clock = new FakeClock(MONDAY_0800);
  let t: TestApp;
  beforeAll(async () => {
    t = await createTestApp({}, { clock });
  });
  beforeEach(() => clock.set(MONDAY_0800));
  afterAll(() => t.close());

  async function world() {
    const w = await executionWorld(t);
    await ownerQuery('update checklists set requires_audit = true where id = $1', [w.checklistId]);
    const reviewer = await staffAt(t, w.s.tenantId, w.owner, 'manager', [w.siteId], 'Təsdiqləyən');
    const auditor = await staffAt(t, w.s.tenantId, w.owner, 'auditor', [], 'Auditor A');
    const other = await staffAt(t, w.s.tenantId, w.owner, 'auditor', [], 'Auditor B');
    const revision = (await w.owner.get(`/api/v1/assignments/${w.assignmentId}`)).body.revision as number;
    const res = await w.owner.put(`/api/v1/assignments/${w.assignmentId}`, { revision, auditorUserId: auditor.id, reviewerUserId: reviewer.id });
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    return { w, reviewer, auditor, other, assignment: res.body };
  }

  it('names the auditor and reviewer on the assignment and refuses ones who may not do it', async () => {
    const { w, reviewer, auditor, assignment } = await world();
    expect(assignment).toMatchObject({ auditor: { id: auditor.id, fullName: 'Auditor A' }, reviewer: { id: reviewer.id, fullName: 'Təsdiqləyən' } });
    const bad = await w.owner.put(`/api/v1/assignments/${w.assignmentId}`, { revision: assignment.revision, auditorUserId: reviewer.id, reviewerUserId: w.workers[0].id });
    expect(bad.status).toBe(400);
    expect(bad.body.error.fields).toEqual({ auditorUserId: 'scheduling.issues.auditorNotAllowed', reviewerUserId: 'scheduling.issues.reviewerIsAssignee' });
    // Changing only them regenerates nothing.
    const before = (await ownerQuery('select count(*)::int as n from occurrences where assignment_id = $1 and status = $2', [w.assignmentId, 'cancelled'])).rows[0]!.n;
    expect((await w.owner.put(`/api/v1/assignments/${w.assignmentId}`, { revision: assignment.revision, reviewerUserId: null })).status).toBe(200);
    expect((await ownerQuery('select count(*)::int as n from occurrences where assignment_id = $1 and status = $2', [w.assignmentId, 'cancelled'])).rows[0]!.n).toBe(before);
  });

  it('holds a finished run for the reviewer: reject sends it back, the redo waits again, approve queues the audit for the named auditor', async () => {
    const { w, reviewer, auditor, other } = await world();
    const { occurrenceId, executionId } = await completeRunOn(t, clock, w, '2026-11-02');
    expect(await statusOf(occurrenceId)).toBe('completed');
    expect((await executionRow(executionId)).review_state).toBe('pending');
    expect((await w.owner.get(`/api/v1/occurrences/${occurrenceId}`)).body.execution.review).toMatchObject({ state: 'pending', reviewer: { id: reviewer.id } });

    // Nobody audits before the review, and only the reviewer may decide.
    expect((await startAudit(auditor.api, executionId)).status).toBe(409);
    expect((await w.owner.post(`/api/v1/executions/${executionId}/review/approve`)).status).toBe(404);

    clock.set('2026-11-02T05:00:00Z');
    const rejected = await reviewer.api.post(`/api/v1/executions/${executionId}/review/reject`, { items: [{ itemId: w.c.temp.id, comment: 'Yenidən ölçün' }] });
    expect(rejected.status, JSON.stringify(rejected.body)).toBe(200);
    expect(await statusOf(occurrenceId)).toBe('correction_required');

    const later = '2026-11-02T12:00:00.000Z';
    clock.set(later);
    const answers = { ...(await executionRow(executionId)).answers, [w.c.temp.id]: { number: 5, note: 'yenidən' } };
    expect((await w.workers[0].api.put(`/api/v1/executions/${executionId}/answers`, answersBody(2, answers as never, later))).status).toBe(200);
    expect((await resubmit(w.workers[0].api, executionId, later)).status).toBe(200);
    expect(await statusOf(occurrenceId)).toBe('completed');
    expect((await executionRow(executionId)).review_state).toBe('pending');

    expect((await reviewer.api.post(`/api/v1/executions/${executionId}/review/approve`)).status).toBe(204);
    expect(await statusOf(occurrenceId)).toBe('audit_pending');
    expect((await executionRow(executionId)).review_state).toBe('approved');

    // Owner and admin never audit; another auditor is not the named one; the named one is.
    expect((await startAudit(w.owner, executionId)).status).toBe(403);
    expect((await startAudit(other.api, executionId)).status).toBe(403);
    expect(((await other.api.get('/api/v1/audits?queue=waiting')).body.items as unknown[]).length).toBe(0);
    expect((await startAudit(auditor.api, executionId)).status).toBe(201);
  });

  it('owner reads the audit queue; a reviewer outside the site is refused; clearing the reviewer releases a waiting run', async () => {
    const { w, reviewer } = await world();
    expect((await w.owner.get('/api/v1/audits?queue=waiting')).status).toBe(200);
    const elsewhere = await staffAt(t, w.s.tenantId, w.owner, 'manager', [w.otherSiteId], 'Başqa filial');
    let revision = (await w.owner.get(`/api/v1/assignments/${w.assignmentId}`)).body.revision as number;
    const far = await w.owner.put(`/api/v1/assignments/${w.assignmentId}`, { revision, reviewerUserId: elsewhere.id });
    expect(far.body.error.fields).toEqual({ reviewerUserId: 'scheduling.issues.reviewerNotAtSite' });

    const { occurrenceId, executionId } = await completeRunOn(t, clock, w, '2026-11-02');
    expect((await executionRow(executionId)).review_state).toBe('pending');
    revision = (await w.owner.get(`/api/v1/assignments/${w.assignmentId}`)).body.revision as number;
    expect((await w.owner.put(`/api/v1/assignments/${w.assignmentId}`, { revision, reviewerUserId: null })).status).toBe(200);
    expect((await executionRow(executionId)).review_state).toBeNull();
    expect(await statusOf(occurrenceId)).toBe('audit_pending');
    void reviewer;
  });
});
