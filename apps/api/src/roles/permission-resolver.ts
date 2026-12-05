import { ALL_PERMISSIONS, allowedFor, type PermissionKey, type SystemRoleKey } from '@edildy/contracts';
import { eq } from 'drizzle-orm';
import type { Executor } from '../db/db.service';
import { rolePermissions } from '../db/schema';

const KNOWN = new Set<string>(ALL_PERMISSIONS);

export async function loadRolePermissions(
  tx: Executor,
  role: { id: string; systemKey: SystemRoleKey | null },
): Promise<PermissionKey[]> {
  // Owner and admin never hold audits.perform (point 10, 5 Dec 2026): they assign auditors.
  if (role.systemKey === 'owner') return allowedFor('owner', ALL_PERMISSIONS);
  const rows = await tx.select({ key: rolePermissions.permissionKey }).from(rolePermissions).where(eq(rolePermissions.roleId, role.id));
  return allowedFor(role.systemKey, rows.map((r) => r.key).filter((k): k is PermissionKey => KNOWN.has(k)));
}
