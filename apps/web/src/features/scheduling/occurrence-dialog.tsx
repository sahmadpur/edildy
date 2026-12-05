import { X } from 'lucide-react';
import { isOpenEnded, type OccurrenceHistoryEntry } from '@edildy/contracts';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Field } from '@/components/field';
import { FormError } from '@/components/form-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { RunAuditTab } from '@/features/audits/run-audit-tab';
import { CorrectionsTab } from '@/features/corrections/corrections-tab';
import { ExecutionTab } from '@/features/executions/execution-tab';
import { errorText } from '@/lib/errors';
import { useFormatDateTime } from '@/lib/format';
import { api, useCan, useFeature } from '@/lib/session';
import { cancelReasonText, occurrenceVariant } from './labels';
import { useOccurrence } from './queries';

/** The run dialog's tabs, in order (decision 14). */
export const OCCURRENCE_TABS = ['overview', 'execution', 'audit', 'corrections'] as const;
export type OccurrenceTab = (typeof OCCURRENCE_TABS)[number];

export function OccurrenceDialog({ id, onClose, initialTab }: { id: string; onClose: () => void; initialTab?: OccurrenceTab }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const canManage = useCan('assignments.manage');
  // Audit and corrections are the plan's audits feature (BR-01.03).
  const hasAudits = useFeature('audits');
  const formatDateTime = useFormatDateTime();
  const occurrence = useOccurrence(id);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const o = occurrence.data;

  const actor = (h: OccurrenceHistoryEntry) =>
    h.actor.kind === 'user' ? (h.actor.name ?? '—') : h.actor.kind === 'platform' ? t('scheduling.schedule.actorPlatform') : t('scheduling.schedule.actorSystem');

  const cancel = async () => {
    setBusy(true);
    setError(null);
    try {
      await api.occurrences.cancel(id, { reason: reason.trim() });
      await qc.invalidateQueries({ queryKey: ['occurrences'] });
      await qc.invalidateQueries({ queryKey: ['assignments'] });
      toast.success(t('scheduling.schedule.cancelled'));
      onClose();
    } catch (e) {
      setError(errorText(t, e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{o?.checklistName ?? (occurrence.isError ? t('scheduling.schedule.title') : t('common.loading'))}</DialogTitle>
          {o && <DialogDescription>{[o.assignmentName, o.siteName, o.shiftName].filter(Boolean).join(' · ')}</DialogDescription>}
        </DialogHeader>
        {occurrence.isError && <p className="text-destructive text-sm">{errorText(t, occurrence.error)}</p>}
        {o && (
          <Tabs defaultValue={hasAudits || (initialTab !== 'audit' && initialTab !== 'corrections') ? (initialTab ?? 'overview') : 'overview'}>
            <TabsList>
              <TabsTrigger value="overview">{t('executions.tabs.overview')}</TabsTrigger>
              <TabsTrigger value="execution">{t('executions.tabs.execution')}</TabsTrigger>
              {hasAudits && <TabsTrigger value="audit">{t('audits.audit')}</TabsTrigger>}
              {hasAudits && <TabsTrigger value="corrections">{t('corrections.title')}</TabsTrigger>}
            </TabsList>
            <TabsContent value="overview">
              <div className="grid gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <Badge variant={occurrenceVariant(o.status)}>{t(`scheduling.statuses.${o.status}`)}</Badge>
                  {o.unassigned && <Badge variant="destructive">{t('scheduling.schedule.unassigned')}</Badge>}
                </div>
                <p>
                  {isOpenEnded(o.dueAt)
                    ? t('scheduling.summary.openEnded', { time: formatDateTime(o.startsAt) })
                    : t('scheduling.schedule.window', {
                        start: formatDateTime(o.startsAt),
                        due: formatDateTime(o.dueAt),
                        close: formatDateTime(o.closesAt),
                      })}
                </p>
                <div>
                  <h3 className="font-medium">{t('scheduling.schedule.assignees')}</h3>
                  {o.assignees.length ? (
                    <ul>
                      {o.assignees.map((u) => (
                        <li key={u.id}>{u.fullName}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-muted-foreground">{t('scheduling.schedule.unassigned')}</p>
                  )}
                </div>
                <div>
                  <h3 className="font-medium">{t('scheduling.schedule.history')}</h3>
                  <ol className="grid gap-1">
                    {o.history.map((h, i) => (
                      <li key={i}>
                        {formatDateTime(h.at)} · {h.fromStatus ? `${t(`scheduling.statuses.${h.fromStatus}`)} → ` : ''}
                        {t(`scheduling.statuses.${h.toStatus}`)} · {actor(h)}
                        {h.reason ? ` · ${cancelReasonText(t, h.reason)}` : ''}
                      </li>
                    ))}
                  </ol>
                </div>
                {canManage && (o.status === 'pending' || o.status === 'overdue') && (
                  <div className="grid gap-2">
                    <Field id="cancel-reason" label={t('scheduling.schedule.cancelReason')} required empty={!reason.trim()}>
                      <Textarea id="cancel-reason" value={reason} maxLength={500} aria-required onChange={(e) => setReason(e.target.value)} />
                    </Field>
                    <FormError message={error} />
                    <Button variant="destructive" disabled={!reason.trim() || busy} onClick={() => void cancel()}>
                      <X className="size-4" aria-hidden /> {t('scheduling.schedule.cancel')}
                    </Button>
                  </div>
                )}
              </div>
            </TabsContent>
            <TabsContent value="execution">
              {/* Radix unmounts inactive tabs, so the execution is only fetched when this tab is opened. */}
              <ExecutionTab occurrence={o} />
            </TabsContent>
            {hasAudits && (
              <TabsContent value="audit">
                <RunAuditTab occurrence={o} />
              </TabsContent>
            )}
            {hasAudits && (
              <TabsContent value="corrections">
                <CorrectionsTab occurrence={o} />
              </TabsContent>
            )}
          </Tabs>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            <X className="size-4" aria-hidden /> {t('common.close')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
