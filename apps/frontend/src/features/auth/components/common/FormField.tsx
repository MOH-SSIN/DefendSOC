
import { useState } from "react";
import type { ChangeEventHandler, InputHTMLAttributes } from "react";
import { Eye, EyeOff } from "lucide-react";

interface FormFieldProps extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    "value" | "onChange"
> {
    label: string;
    value: string;
    onChange: ChangeEventHandler<HTMLInputElement>;
    error?: string;
    showPasswordToggle?: boolean;
}

export default function FormField(
    {
        label,
        name,
        type = "text",
        value,
        onChange,
        placeholder,
        error,
        required = false,
        disabled = false,
        showPasswordToggle = false,
        ...inputProps
    }
    : FormFieldProps) 
{
    const [isPasswordVisible, setIsPasswordVisible] = useState(false);

    const isPasswordField = type === "password";
    const canTogglePassword = isPasswordField && showPasswordToggle;

    const inputType = canTogglePassword && isPasswordVisible
        ? "text"
        : type;

    return (
        <div className="flex w-full flex-col gap-1.5">
            <label
                htmlFor={name}
                className="text-sm font-medium text-text-muted"
            >
                {label}
            </label>

            <div className="relative">
                <input
                    {...inputProps}
                    id={name}
                    name={name}
                    type={inputType}
                    value={value}
                    onChange={onChange}
                    placeholder={placeholder}
                    required={required}
                    disabled={disabled}
                    aria-invalid={!!error}
                    aria-describedby={error ? `${name}-error` : undefined}
                    className={`w-full rounded-lg border bg-input p-3 text-text placeholder:text-text-faint outline-none transition-colors focus:border-primary disabled:cursor-not-allowed disabled:opacity-50 ${
                        error
                            ? "border-danger"
                            : "border-border"
                    } ${canTogglePassword ? "pr-11" : ""}`}
                />

                {canTogglePassword && (
                    <button
                        type="button"
                        onClick={() => setIsPasswordVisible((visible) => !visible)}
                        disabled={disabled}
                        aria-label={
                            isPasswordVisible
                                ? "Hide password"
                                : "Show password"
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted transition-colors hover:text-text"
                    >
                        {isPasswordVisible ? (
                            <EyeOff size={20} />
                        ) : (
                            <Eye size={20} />
                        )}
                    </button>
                )}
            </div>

            {error && (
                <p
                    id={`${name}-error`}
                    className="text-sm text-danger-text"
                    role="alert"
                >
                    {error}
                </p>
            )}
        </div>
    );
}
