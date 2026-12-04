
interface TwoFactorToggleProps
{
    isEnabled: boolean;
    onEnable: () => void;
    onDisable: () => void;
    disabled?: boolean;
}

export default function TwoFactorToggle({
    isEnabled,
    onEnable,
    onDisable,
    disabled = false,
}: TwoFactorToggleProps)
{

    const handleToggle = () => {
        if (isEnabled)
            onDisable();
        else
            onEnable();
    };

    return (
        <div className="flex items-center gap-3">
            {/* Status */}
            <div className="flex flex-col gap-1">
                <span className="text-sm font-medium text-text">
                    Two-factor authentication
                </span>

                <span
                    className={`text-xs font-medium ${
                        isEnabled ? "text-green-400" : "text-text-muted"
                    }`}
                >
                    {isEnabled ? "Enabled" : "Disabled"}
                </span>
            </div>

            {/* Toggle */}
            <button
                type="button"
                role="switch"
                aria-checked={isEnabled}
                aria-label="Two-factor authentication"
                onClick={handleToggle}
                disabled={disabled}
                className={`relative inline-flex h-6 w-11 shrink-0
                    items-center rounded-full transition-colors duration-200
                    disabled:cursor-not-allowed disabled:opacity-50
                    ${isEnabled ? "bg-green-500" : "bg-gray-600"}`}
            >
                <span
                    className={`inline-block h-4 w-4 transform rounded-full
                        bg-white shadow transition-transform duration-200
                        ${isEnabled ? "translate-x-6" : "translate-x-1"}`}
                />
            </button>
        </div>
    );
}