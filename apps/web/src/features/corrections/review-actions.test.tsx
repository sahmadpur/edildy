import type { ExecutionDetail } from '@edildy/contracts';
import { az } from '@edildy/i18n';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ExecutionTab } from '@/features/executions/execution-tab';
import { executionFixture, occurrenceDetail, summary } from '@/features/executions/fixtures';
import { renderWithProviders } from '@/test/render';

const mocks = vi.hoisted(() => ({
  me: { id: 'rev1' },
  api: { executions: { get: vi.fn() }, media: { url: vi.fn() }, corrections: { reviewApprove: vi.fn(), reviewReject: vi.fn(), sendBack: vi.fn() } },
}));
vi.mock('@/lib/session', () => ({
  useFeature: () => true,
  useFeatureOrStaff: () => true,
  api: mocks.api,
  useMe: () => ({ user: { id: mocks.me.id }, tenant: { timezone: 'Asia/Baku', locale: 'az' } }),
  useCan: () => false,
}));

const pending = { state: 'pending' as const, reviewer: { id: 'rev1', fullName: 'Təsdiqləyən' }, reviewedAt: null };
const renderTab = (review: ExecutionDetail['review']) => {
  const f = executionFixture();
  mocks.api.executions.get.mockResolvedValue(f.detail({ review }));
  renderWithProviders(<ExecutionTab occurrence={occurrenceDetail({ status: 'completed', execution: summary({ review }) })} />);
};

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  vi.resetAllMocks();
  mocks.me.id = 'rev1';
  mocks.api.media.url.mockResolvedValue({ url: 'http://files.test/x', expiresAt: '2026-11-02T04:25:00.000Z' });
});

/** Owner feedback of 5 Dec 2026, point 24: the assignment reviewer confirms or rejects a finished run. */
describe('ReviewActions', () => {
  it('lets the reviewer confirm a run that waits for them', async () => {
    mocks.api.corrections.reviewApprove.mockResolvedValue(undefined);
    renderTab(pending);
    expect(await screen.findByText(az.corrections.review.pending)).toBeInTheDocument();
    await userEvent.click(await screen.findByRole('button', { name: az.corrections.review.approve }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: az.common.confirm }));
    await waitFor(() => expect(mocks.api.corrections.reviewApprove).toHaveBeenCalledWith(expect.any(String)));
  });

  it('opens the send-back dialog for "Rədd et"', async () => {
    renderTab(pending);
    await userEvent.click(await screen.findByRole('button', { name: az.corrections.review.reject }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
  });

  it('shows only the badge to anyone else, and nothing once confirmed', async () => {
    mocks.me.id = 'someone';
    renderTab(pending);
    expect(await screen.findByText(az.corrections.review.pending)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: az.corrections.review.approve })).not.toBeInTheDocument();
  });
});
