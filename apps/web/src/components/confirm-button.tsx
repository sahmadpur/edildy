import { Ban, Check, X } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface Props {
  label: string;
  title: string;
  description: string;
  onConfirm: () => Promise<void> | void;
  variant?: 'default' | 'destructive' | 'outline' | 'ghost';
  size?: 'default' | 'sm' | 'xs' | 'icon';
  disabled?: boolean;
  /** With an icon the button shows only the icon; `label` becomes its accessible name and tooltip. */
  icon?: ReactNode;
  /** An icon shown before the label, which stays visible (feedback 2026-11-27). */
  leadingIcon?: ReactNode;
}

export function ConfirmButton({
  label,
  title,
  description,
  onConfirm,
  variant = 'outline',
  size,
  disabled,
  icon,
  leadingIcon,
}: Props) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <>
      <Button
        variant={variant}
        size={size}
        className={icon ? 'size-7' : undefined}
        disabled={disabled}
        aria-label={icon ? label : undefined}
        title={icon ? label : undefined}
        onClick={() => setOpen(true)}
      >
        {icon ?? (
          <>
            {/* Every button shows an icon (point 14, 5 Dec 2026): a destructive one without its own gets a ban sign. */}
            {leadingIcon ?? (variant === 'destructive' ? <Ban className="size-4" aria-hidden /> : null)}
            {label}
          </>
        )}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              <X className="size-4" aria-hidden /> {t('common.cancel')}
            </Button>
            <Button
              variant={variant === 'destructive' ? 'destructive' : 'default'}
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await onConfirm();
                  setOpen(false);
                } finally {
                  setBusy(false);
                }
              }}
            >
              <Check className="size-4" aria-hidden /> {t('common.confirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
