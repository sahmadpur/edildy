import type { PermissionKey, RoleDto, UserDto } from '@edildy/contracts';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Field } from '@/components/field';
import { NativeSelect } from '@/components/native-select';
import { useRoles } from '@/features/roles/queries';
import { api } from '@/lib/session';

/** Active staff whose role holds `key`, by name. */
function holders(users: UserDto[], roles: RoleDto[], key: PermissionKey): UserDto[] {
  const allowed = new Set(roles.filter((r) => r.active && r.permissions.includes(key)).map((r) => r.id));
  return users.filter((u) => u.kind === 'staff' && u.status === 'active' && allowed.has(u.role.id)).sort((a, b) => a.fullName.localeCompare(b.fullName));
}

/**
 * The assignment's auditor and reviewer (owner feedback of 5 Dec 2026, points 10 and 24). Owner and admin pick them; they
 * themselves never audit, so the auditor list only holds roles with audits.perform. Assignees are left out of reviewers.
 */
export function ReviewPickers(props: {
  auditorId: string | null;
  reviewerId: string | null;
  assigneeIds: string[];
  onAuditor: (id: string | null) => void;
  onReviewer: (id: string | null) => void;
  /** Kept selectable when no longer eligible, so an old choice still shows. */
  current?: { auditor?: { id: string; fullName: string } | null; reviewer?: { id: string; fullName: string } | null };
}) {
  const { t } = useTranslation();
  const roles = useRoles();
  const users = useQuery({ queryKey: ['users', 'staff-active'], queryFn: () => api.users.list({ kind: 'staff', status: 'active', limit: 200 }) });
  const all = users.data?.items ?? [];
  const auditors = holders(all, roles.data ?? [], 'audits.perform');
  const reviewers = holders(all, roles.data ?? [], 'assignments.view').filter((u) => !props.assigneeIds.includes(u.id));
  const withCurrent = (list: { id: string; fullName: string }[], cur?: { id: string; fullName: string } | null) => (cur && !list.some((u) => u.id === cur.id) ? [...list, cur] : list);
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field id="assignment-auditor" label={t('scheduling.assignments.auditor')}>
        <NativeSelect id="assignment-auditor" value={props.auditorId ?? ''} onChange={(e) => props.onAuditor(e.target.value || null)}>
          <option value="">{t('scheduling.assignments.anyAuditor')}</option>
          {withCurrent(auditors, props.current?.auditor).map((u) => (
            <option key={u.id} value={u.id}>
              {u.fullName}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <Field id="assignment-reviewer" label={t('scheduling.assignments.reviewer')}>
        <NativeSelect id="assignment-reviewer" value={props.reviewerId ?? ''} onChange={(e) => props.onReviewer(e.target.value || null)}>
          <option value="">{t('scheduling.assignments.noReviewer')}</option>
          {withCurrent(reviewers, props.current?.reviewer).map((u) => (
            <option key={u.id} value={u.id}>
              {u.fullName}
            </option>
          ))}
        </NativeSelect>
      </Field>
    </div>
  );
}
