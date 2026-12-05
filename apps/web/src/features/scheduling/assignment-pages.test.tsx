import type { AssignmentDetail } from '@edildy/contracts';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithRouter } from '@/test/router';
import { AssignmentDetailPage, AssignmentsPage, NewAssignmentPage } from './assignment-pages';

const mocks = vi.hoisted(() => ({
  api: {
    assignments: { list: vi.fn(), get: vi.fn(), pause: vi.fn(), resume: vi.fn(), end: vi.fn(), preview: vi.fn(), update: vi.fn(), create: vi.fn() },
    checklists: { list: vi.fn() },
    sites: { list: vi.fn() },
    siteTypes: { list: vi.fn().mockResolvedValue([]) },
    users: { list: vi.fn() },
    roles: { list: vi.fn().mockResolvedValue([]) },
    shifts: { list: vi.fn() },
  },
}));
vi.mock('@/lib/session', () => ({
  useFeature: () => true,
  useFeatureOrStaff: () => true,
  api: mocks.api,
  useCan: () => true,
  useMe: () => ({ tenant: { timezone: 'Asia/Baku', locale: 'az' } }),
}));

const detail = (over: Partial<AssignmentDetail> = {}) =>
  ({
    id: 'a1', name: 'Səhər', checklistId: 'c1', checklistName: 'Açılış', siteId: 'site1', siteName: 'Anbar',
    schedule: { kind: 'daily', every: 1, startDate: '2026-11-02', endDate: null, skipDates: [] },
    timing: { mode: 'fixed', startTime: '08:00', dueAfterMinutes: 120, graceMinutes: 60 },
    shiftName: null, status: 'active', revision: 1, assignees: [{ id: 'u1', fullName: 'Elvin' }],
    createdAt: '2026-11-01T00:00:00.000Z', updatedAt: '2026-11-01T00:00:00.000Z',
    upcoming: [
      { id: 'o1', assignmentId: 'a1', assignmentName: 'Səhər', checklistId: 'c1', checklistName: 'Açılış', siteId: 'site1', siteName: 'Anbar', shiftId: null, shiftName: null,
        localDate: '2026-11-02', startsAt: '2026-11-02T04:00:00.000Z', dueAt: '2026-11-02T06:00:00.000Z', closesAt: '2026-11-02T07:00:00.000Z', status: 'pending',
        statusChangedAt: '2026-11-02T04:00:00.000Z', cancelReason: null, assigneeIds: ['u1'], unassigned: false, executionBrief: null },
    ],
    ...over,
  }) as AssignmentDetail;

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  vi.resetAllMocks();
  mocks.api.siteTypes.list.mockResolvedValue([]);
  mocks.api.assignments.list.mockResolvedValue({ items: [detail()], nextCursor: null });
  mocks.api.assignments.get.mockResolvedValue(detail());
  mocks.api.assignments.preview.mockResolvedValue({ slots: [], warnings: [] });
  mocks.api.checklists.list.mockResolvedValue({ items: [{ id: 'c1', name: 'Açılış', currentVersionNumber: 1 }], nextCursor: null });
  mocks.api.sites.list.mockResolvedValue([{ id: 'site1', name: 'Anbar', active: true }]);
  mocks.api.users.list.mockResolvedValue({ items: [{ id: 'u1', fullName: 'Elvin' }], nextCursor: null });
  mocks.api.shifts.list.mockResolvedValue([]);
});

describe('AssignmentsPage', () => {
  it('lists assignments with their summary and filters by search', async () => {
    renderWithRouter(<AssignmentsPage />);
    expect(await screen.findByRole('link', { name: 'Səhər' })).toHaveAttribute('href', '/assignments/a1');
    const table = screen.getByRole('table');
    expect(within(table).getByText('Hər gün, 08:00–10:00')).toBeInTheDocument();
    expect(within(table).getByText('1 icraçı')).toBeInTheDocument();
    expect(within(table).getByText('Aktiv')).toBeInTheDocument();
    expect(mocks.api.assignments.list).toHaveBeenCalledWith(expect.objectContaining({ status: 'active', limit: 200 }));
    await userEvent.type(screen.getByRole('searchbox'), 'səh');
    await waitFor(() => expect(mocks.api.assignments.list).toHaveBeenLastCalledWith(expect.objectContaining({ q: 'səh' })));
  });

  it('has Redaktə et, Dayandır and Ləğv et in each row (feedback 2026-11-08)', async () => {
    mocks.api.assignments.pause.mockResolvedValue(detail({ status: 'paused' }));
    mocks.api.assignments.end.mockResolvedValue(detail({ status: 'ended' }));
    renderWithRouter(<AssignmentsPage />);
    await screen.findByRole('link', { name: 'Səhər' });
    const row = screen.getAllByRole('row')[1]!;
    expect(within(row).getByRole('link', { name: 'Redaktə et' })).toHaveAttribute('href', '/assignments/a1');
    await userEvent.click(within(row).getByRole('button', { name: 'Dayandır' }));
    await waitFor(() => expect(mocks.api.assignments.pause).toHaveBeenCalledWith('a1'));
    await userEvent.click(within(row).getByRole('button', { name: 'Ləğv et' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Təsdiqlə' }));
    await waitFor(() => expect(mocks.api.assignments.end).toHaveBeenCalledWith('a1'));
  });

  it('offers Davam etdir for a paused assignment and no actions for a cancelled one', async () => {
    mocks.api.assignments.list.mockResolvedValue({ items: [detail({ status: 'paused' }), detail({ id: 'a2', name: 'Axşam', status: 'ended' })], nextCursor: null });
    renderWithRouter(<AssignmentsPage />);
    await screen.findByRole('link', { name: 'Axşam' });
    const [, paused, ended] = screen.getAllByRole('row');
    expect(within(paused!).getByRole('button', { name: 'Davam etdir' })).toBeInTheDocument();
    expect(within(ended!).queryByRole('button')).not.toBeInTheDocument();
    expect(within(ended!).queryByRole('link', { name: 'Redaktə et' })).not.toBeInTheDocument();
  });
});

describe('AssignmentDetailPage', () => {
  it('shows the next checks as a calendar (no Yaxın icralar box) and pauses, cancels and copies the assignment', async () => {
    mocks.api.assignments.pause.mockResolvedValue(detail({ status: 'paused' }));
    mocks.api.assignments.end.mockResolvedValue(detail({ status: 'ended' }));
    const router = renderWithRouter(<AssignmentDetailPage assignmentId="a1" />, '/assignments/a1');
    expect(await screen.findByRole('heading', { name: 'Səhər' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Yaxın icralar' })).not.toBeInTheDocument();
    const calendar = within(screen.getByRole('group', { name: 'Növbəti icralar' }));
    // A daily rule puts one check on every day from the start date on.
    expect(calendar.getAllByRole('button', { name: /, 1 icra$/ }).length).toBeGreaterThan(0);
    await userEvent.click(screen.getByRole('button', { name: 'Dayandır' }));
    await waitFor(() => expect(mocks.api.assignments.pause).toHaveBeenCalledWith('a1'));
    await userEvent.click(screen.getByRole('button', { name: 'Ləğv et' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Təsdiqlə' }));
    await waitFor(() => expect(mocks.api.assignments.end).toHaveBeenCalledWith('a1'));
    await userEvent.click(screen.getByRole('button', { name: 'Digər filiallara köçür' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/assignments/new'));
    expect(router.state.location.search).toMatchObject({ copyFrom: 'a1' });
  });
});

describe('NewAssignmentPage', () => {
  it('preselects the checklist from the link', async () => {
    renderWithRouter(<NewAssignmentPage checklistId="c1" />, '/assignments/new');
    await waitFor(() => expect(screen.getByLabelText('İcra vərəqi')).toHaveValue('c1'));
  });
});
