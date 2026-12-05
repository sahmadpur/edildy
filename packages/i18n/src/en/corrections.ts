import web from './corrections-web.js';

export default {
  /** The assignment reviewer's step (owner feedback of 5 Dec 2026, point 24). */
  review: {
    pending: 'Awaiting review',
    approvedBadge: 'Confirmed',
    by: 'Reviewer: {{name}}',
    approve: 'Confirm',
    approveDescription: 'Confirm this run? If it needs an audit, it moves to the audit queue.',
    approved: 'Run confirmed.',
    reject: 'Reject',
  },
  title: 'Corrections',
  kinds: { manual: 'Staff correction', rework: 'Worker correction' },
  original: 'Original',
  current: 'Current',
  corrected: 'Corrected',
  cleared: 'Cleared by a correction',
  round: 'Round {{round}}',
  /** FR-19.15. */
  reworkBanner: 'Correction required',
  dueAt: 'Due: {{date}}',
  noCorrections: 'No corrections',
  emptyAnswer: 'No answer',
  actions: { correct: 'Correct answers', sendBack: 'Send back', withdraw: 'Withdraw send-back', resubmit: 'Resubmit' },
  fields: { reason: 'Reason', itemComment: 'Comment on the item', dueAt: 'Due date', items: 'Items to correct' },
  issues: {
    dueInPast: 'The due date cannot be in the past.',
    duplicateItem: 'This item is already selected.',
  },
  web,
} as const;
