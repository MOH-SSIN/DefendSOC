
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Filter } from "lucide-react";

interface FilterOption {
  label: string;
  value: string;
}

interface FilterDropdownProps {
  label: string;
  value: string;
  options: FilterOption[];
  onChange: (value: string) => void;
}

function FilterDropdown({
  label,
  value,
  options,
  onChange,
}: FilterDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const selectedLabel =
    options.find((option) => option.value === value)?.label ?? "All";

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <div ref={dropdownRef} className="relative inline-block">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        className={`
          flex h-[42px] items-center gap-2.5
          rounded-[10px] border bg-[#050514] px-3.5
          text-sm text-[#9aa0c3] outline-none transition-all
          ${
            isOpen
              ? "border-[#3b82f6] ring-4 ring-[#3b82f6]/20"
              : "border-white/[0.08] hover:border-white/25"
          }
        `}
      >
        <Filter size={16} />

        <span>
          {label}: <span className="font-semibold text-white">{selectedLabel}</span>
        </span>

        <ChevronDown
          size={16}
          className={`transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label={`Filter by ${label}`}
          className="
            absolute right-0 top-[calc(100%+8px)] z-20
            w-44 overflow-hidden rounded-xl
            border border-white/[0.12] bg-[#0d0f2b] p-1.5
            shadow-[0_24px_60px_rgba(2,3,15,0.8)]
          "
        >
          {options.map((option) => {
            const isSelected = value === option.value;

            return (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(option.value);
                  setIsOpen(false);
                }}
                className={`
                  w-full rounded-lg px-3 py-2.5
                  text-left text-sm transition-colors
                  ${
                    isSelected
                      ? "bg-[#3b82f6]/15 font-medium text-white"
                      : "text-[#c4c9ec] hover:bg-white/5 hover:text-white"
                  }
                `}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default FilterDropdown;
