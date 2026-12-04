import { useRef } from 'react';
import { Send } from 'lucide-react';
import Button from '@/components/ui/Button';

const MESSAGE_LIMIT = 4000;

export default function MessageInput({
  recipientLabel,
  value,
  disabled,
  sending,
  onChange,
  onSend,
  onBlur,
}: {
  recipientLabel: string;
  value: string;
  disabled: boolean;
  sending: boolean;
  onChange: (value: string) => void;
  onSend: () => void;
  onBlur: () => void;
}) {
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const canSend = !disabled && !sending && value.trim().length > 0;
  const nearLimit = value.length >= MESSAGE_LIMIT - 400;
  return (
    <form
      className="shrink-0 border-t border-border bg-card px-3 py-3 sm:px-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (!canSend) return;
        inputRef.current?.focus({ preventScroll: true });
        onSend();
      }}
    >
      <div className="flex items-end gap-2 rounded-xl border border-border bg-input p-1.5 transition-colors focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/15">
        <textarea
          ref={inputRef}
          aria-label={`Message ${recipientLabel}`}
          placeholder={`Message ${recipientLabel}`}
          rows={1}
          maxLength={MESSAGE_LIMIT}
          value={value}
          disabled={disabled}
          readOnly={sending}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              if (canSend) onSend();
            }
          }}
          className="max-h-[min(7rem,20dvh)] min-h-10 min-w-0 flex-1 resize-none overflow-y-auto px-2.5 py-2.5 text-base leading-5 text-text placeholder:text-text-muted outline-none [field-sizing:content] disabled:opacity-60 sm:text-sm"
        />
        <Button
          type="submit"
          disabled={!canSend}
          aria-label={sending ? 'Sending message' : 'Send message'}
          className="min-h-10 shrink-0 rounded-lg"
        >
          <Send size={15} aria-hidden="true" />
          <span className="hidden sm:inline">{sending ? 'Sending…' : 'Send'}</span>
        </Button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-3 px-1 text-xs text-text-muted sm:mt-2">
        <p className="hidden sm:block">Enter to send · Shift+Enter for a new line</p>
        {nearLimit && (
          <span className={`ml-auto pt-1 tabular-nums sm:pt-0 ${value.length === MESSAGE_LIMIT ? 'text-warning' : ''}`}>
            {value.length} / {MESSAGE_LIMIT} characters
          </span>
        )}
      </div>
    </form>
  );
}
