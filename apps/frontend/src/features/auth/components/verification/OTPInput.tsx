
import { useRef } from "react";

interface OTPInputProps
{
    value: string;
    onChange: (value: string) => void;
    disabled?: boolean;
}

function OTPInput(
    {
        value,
        onChange,
        disabled = false,
}: OTPInputProps)
{
    const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

    const digits = Array.from(
        { length: 6 },
        (_, index) => value[index] ?? ""
    );

    const handleChange = (index: number, inputValue: string) =>
        {
            const digit = inputValue.replace(/\D/g, "").slice(-1);

            const newDigits = [...digits];
            newDigits[index] = digit;

            onChange(newDigits.join(""));

            if (digit && index < 5)
            inputRefs.current[index + 1]?.focus();
        };

    const handleKeyDown = (
        index: number,
        event: React.KeyboardEvent<HTMLInputElement> ) =>
        {
            if (
                event.key === "Backspace" &&
                !digits[index] &&
                index > 0
            )
            {
                inputRefs.current[index - 1]?.focus();
            }

            if (event.key === "ArrowLeft" && index > 0)
            {
                inputRefs.current[index - 1]?.focus();
            }

            if (event.key === "ArrowRight" && index < 5)
            {
                inputRefs.current[index + 1]?.focus();
            }
    };

    const handlePaste = (
        event: React.ClipboardEvent<HTMLInputElement>
    ) =>
        {
            event.preventDefault();

            const pastedDigits = event.clipboardData
                .getData("text")
                .replace(/\D/g, "")
                .slice(0, 6);

            if (!pastedDigits) return;

            onChange(pastedDigits);

            const nextIndex = Math.min(pastedDigits.length, 5);
            inputRefs.current[nextIndex]?.focus();
    };

    return (
        <div className="flex justify-center gap-2">
            {digits.map((digit, index) => (
                <input
                    key={index}
                    ref={(element) => {
                        inputRefs.current[index] = element;
                    }}
                    type="text"
                    inputMode="numeric"
                    autoComplete={index === 0 ? "one-time-code" : "off"}
                    maxLength={1}
                    value={digit}
                    disabled={disabled}
                    onChange={(event) =>
                        handleChange(index, event.target.value)
                    }
                    onKeyDown={(event) =>
                        handleKeyDown(index, event)
                    }
                    onPaste={handlePaste}
                    aria-label={`Verification digit ${index + 1}`}
                    className="h-12 w-11 min-w-0 rounded-lg border border-gray-700 bg-gray-900 text-center text-xl font-semibold text-text outline-none transition-colors focus:border-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                />
            ))}
        </div>
    );
}

export default OTPInput;