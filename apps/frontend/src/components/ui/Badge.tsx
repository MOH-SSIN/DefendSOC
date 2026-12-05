import type { ComponentProps } from 'react';
import { twMerge } from 'tailwind-merge';

const tones = {
  neutral: 'border-border bg-white/5 text-text-muted',
  success: 'border-success/20 bg-success/10 text-success',
  owner: 'border-role-owner/20 bg-role-owner/10 text-role-owner',
  admin: 'border-role-admin/20 bg-role-admin/10 text-role-admin',
  analyst: 'border-role-analyst/20 bg-role-analyst/10 text-role-analyst',
};

export type BadgeTone = keyof typeof tones;

type Props = ComponentProps<'span'> & { tone?: BadgeTone };

export default function Badge({ className, tone = 'neutral', ...props }: Props) {
  return (
    <span
      {...props}
      className={twMerge(
        'inline-flex w-fit items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium',
        tones[tone],
        className,
      )}
    />
  );
}
