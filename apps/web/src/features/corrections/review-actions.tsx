import type { ExecutionDetail } from '@edildy/contracts';
import { useQueryClient } from '@tanstack/react-query';
import { Check, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { ConfirmButton } from '@/components/confirm-button';
import { Button } from '@/components/ui/button';
import { refreshRunViews } from '@/features/executions/queries';
import { errorText } from '@/lib/errors';
import { api, useMe } from '@/lib/session';
import { SendBackDialog } from './send-back-dialog';

/**
 * The assignment reviewer's step (owner feedback of 5 Dec 2026, point 24): while the run waits for them, they confirm it
 * ("Təsdiqlə") or send it back with the questions to redo ("Rədd et"). Everyone else only sees that it waits.
 */
export function ReviewActions({ detail }: { detail: ExecutionDetail }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const me = useMe();
  const [rejecting, setRejecting] = useState(false);
  const review = detail.review;
  if (!review || review.state !== 'pending' || review.reviewer.id !== me.user.id) return null;

  const approve = async () => {
    try {
      await api.corrections.reviewApprove(detail.id);
      toast.success(t('corrections.review.approved'));
      await refreshRunViews(qc);
    } catch (e) {
      toast.error(errorText(t, e));
    }
  };

  return (
    <div className="flex flex-wrap gap-2">
      <ConfirmButton
        leadingIcon={<Check className="size-4" />}
        label={t('corrections.review.approve')}
        title={t('corrections.review.approve')}
        description={t('corrections.review.approveDescription')}
        onConfirm={approve}
      />
      <Button variant="outline" onClick={() => setRejecting(true)}>
        <Undo2 className="size-4" /> {t('corrections.review.reject')}
      </Button>
      {rejecting && <SendBackDialog detail={detail} onClose={() => setRejecting(false)} onSubmit={(body) => api.corrections.reviewReject(detail.id, body)} />}
    </div>
  );
}
