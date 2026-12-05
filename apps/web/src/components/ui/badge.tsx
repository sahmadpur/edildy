import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';
import { Slot } from 'radix-ui';

/**
 * Status chips. The semantic variants map onto the brand's status set: default = completed/positive (green),
 * secondary = in progress (blue), warning = late/partial/rework (amber), destructive = missed/failed/critical (red),
 * audit = audit pending/in progress (violet), outline = neutral/inactive. Text is always present, colour never alone. Since 5 Dec 2026 every chip is outlined: a white fill, the colour on the
 * border and the text.
 */
const badgeVariants = cva(
  "group/badge inline-flex h-6 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-sm border border-transparent px-2 text-xs font-medium whitespace-nowrap transition-colors focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&>svg]:pointer-events-none [&>svg]:size-3!",
  {
    variants: {
      variant: {
        // Outlined on white (owner feedback of 5 Dec 2026, point 15): the status colour is the border and the text.
        default: 'border-status-ok-text bg-card text-status-ok-text [a]:hover:bg-status-ok-soft/60',
        secondary: 'border-status-active-text bg-card text-status-active-text [a]:hover:bg-status-active-soft/60',
        warning: 'border-status-late-text bg-card text-status-late-text [a]:hover:bg-status-late-soft/60',
        destructive: 'border-status-bad-text bg-card text-status-bad-text [a]:hover:bg-status-bad-soft/60',
        audit: 'border-status-audit-text bg-card text-status-audit-text [a]:hover:bg-status-audit-soft/60',
        outline: 'border-border bg-card text-muted-foreground [a]:hover:bg-muted',
        ghost: 'hover:bg-muted hover:text-muted-foreground',
        link: 'text-primary underline-offset-4 hover:underline',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

function Badge({ className, variant = 'default', asChild = false, ...props }: React.ComponentProps<'span'> & VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : 'span';
  return <Comp data-slot="badge" data-variant={variant} className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
