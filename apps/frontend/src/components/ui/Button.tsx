import type { ComponentProps } from 'react';
import { twMerge } from 'tailwind-merge';

const variants = {
  primary: 'border-transparent bg-primary-hover text-white enabled:hover:bg-primary-hover/90',
  accent: 'border-primary/25 bg-primary/15 text-primary-text enabled:hover:border-primary/40 enabled:hover:bg-primary/20',
  secondary: 'border-border bg-transparent text-text-muted enabled:hover:bg-white/5 enabled:hover:text-text',
  danger: 'border-danger/20 bg-transparent text-danger-text enabled:hover:border-danger/35 enabled:hover:bg-danger/10',
};

type Props = ComponentProps<'button'> & {
  variant?: keyof typeof variants;
};

export default function Button({ className, variant = 'accent', type = 'button', ...props }: Props) {
  return (
    <button
      {...props}
      type={type}
      className={twMerge(
        'inline-flex min-h-9 items-center justify-center gap-2 rounded-[10px] border px-3 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary enabled:cursor-pointer disabled:cursor-not-allowed disabled:opacity-50',
        variants[variant],
        className,
      )}
    />
  );
}
