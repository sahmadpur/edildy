import web from './corrections-web.js';

export default {
  /** The assignment reviewer's step (owner feedback of 5 Dec 2026, point 24). */
  review: {
    pending: 'Ожидает проверки',
    approvedBadge: 'Подтверждено',
    by: 'Проверяющий: {{name}}',
    approve: 'Подтвердить',
    approveDescription: 'Подтвердить выполнение? Если нужен аудит, оно попадёт в очередь аудита.',
    approved: 'Выполнение подтверждено.',
    reject: 'Отклонить',
  },
  title: 'Исправления',
  kinds: { manual: 'Исправление руководителя', rework: 'Исправление сотрудника' },
  original: 'Исходный',
  current: 'Текущий',
  corrected: 'Исправлено',
  cleared: 'Снято исправлением',
  round: 'Раунд {{round}}',
  /** FR-19.15. */
  reworkBanner: 'Требуется исправление',
  dueAt: 'Срок: {{date}}',
  noCorrections: 'Исправлений нет',
  emptyAnswer: 'Нет ответа',
  actions: { correct: 'Исправить ответы', sendBack: 'Вернуть на доработку', withdraw: 'Отозвать возврат', resubmit: 'Отправить повторно' },
  fields: { reason: 'Причина', itemComment: 'Комментарий к пункту', dueAt: 'Срок', items: 'Пункты для исправления' },
  issues: {
    dueInPast: 'Срок не может быть в прошлом.',
    duplicateItem: 'Этот пункт уже выбран.',
  },
  web,
} as const;
