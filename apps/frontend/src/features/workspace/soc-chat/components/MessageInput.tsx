import { useRef } from 'react';
import { Send } from 'lucide-react';
import Button from '@/components/ui/Button';
import { MESSAGE_LIMIT } from '@/lib/chat';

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
  const canSend = !disabled && !sending && value.trim().length > 0 && value.length <= MESSAGE_LIMIT;
  const nearLimit = value.length >= MESSAGE_LIMIT - 50;
  return (
    <form
      className="shrink-0 border-t border-white/[0.06] bg-[#080c14] px-4 py-4 sm:px-7 sm:py-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (!canSend) return;
        inputRef.current?.focus({ preventScroll: true });
        onSend();
      }}
    >
      <div className="flex items-end gap-2 rounded-2xl border border-[#1c3458] bg-[#101a2b] p-2 transition-colors focus-within:border-blue-500/60 focus-within:ring-2 focus-within:ring-blue-500/10">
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
          className="max-h-[min(8rem,22dvh)] min-h-11 min-w-0 flex-1 resize-none overflow-y-auto bg-transparent px-3 py-3 text-[15px] leading-6 text-slate-100 placeholder:text-slate-500 outline-none [field-sizing:content] disabled:opacity-60"
        />
        <Button
          type="submit"
          variant="primary"
          disabled={!canSend}
          aria-label={sending ? 'Sending message' : 'Send message'}
          className="size-11 shrink-0 rounded-xl border-blue-400/20 bg-blue-600 px-0 py-0 text-white enabled:hover:bg-blue-500 disabled:border-white/[0.06] disabled:bg-white/[0.06] disabled:text-slate-500"
        >
          <Send size={18} aria-hidden="true" />
        </Button>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 px-1 text-[11px] text-slate-600">
        <p className="mx-auto mt-1.5 max-w-6xl px-1 text-[11px] text-slate-400">Press Enter to send · Never share credentials or classified secrets in chat.</p>
        {nearLimit && (
          <span className={`ml-auto tabular-nums ${value.length === MESSAGE_LIMIT ? 'text-warning' : ''}`}>
            {value.length} / {MESSAGE_LIMIT} characters
          </span>
        )}
      </div>
    </form>
  );
}
