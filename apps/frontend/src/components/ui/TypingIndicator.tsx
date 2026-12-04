export default function TypingIndicator({ label }: { label: string | null }) {
  return (
    <div role="status" className={label ? 'flex items-center gap-2' : 'sr-only'}>
      {label && (
        <>
          <span
            aria-hidden="true"
            className="flex shrink-0 items-center gap-1 rounded-xl border border-primary/20 bg-card px-3 py-2"
          >
            <span className="size-1.5 rounded-full bg-primary-text motion-safe:animate-bounce [animation-delay:-0.3s]" />
            <span className="size-1.5 rounded-full bg-primary-text motion-safe:animate-bounce [animation-delay:-0.15s]" />
            <span className="size-1.5 rounded-full bg-primary-text motion-safe:animate-bounce" />
          </span>
          <span className="text-xs text-text-muted">{label}</span>
        </>
      )}
    </div>
  );
}
