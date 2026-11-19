import { Search, X } from "lucide-react";

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string; // pass width here, e.g. "max-w-md" or "flex-1"
}

function SearchBar({
  value,
  onChange,
  placeholder = "Search...",
  className = "",
}: SearchBarProps) {
  return (
    <div
      className={`flex h-[42px] w-full items-center gap-2.5 rounded-[10px] border border-white/[0.08] bg-[#050514] px-3.5 transition focus-within:border-[#3b82f6] focus-within:ring-4 focus-within:ring-[#3b82f6]/20 ${className}`}
    >
      <Search size={18} className="shrink-0 text-[#6b73a8]" />

      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-full min-w-0 flex-1 bg-transparent text-sm text-[#e9ecff] outline-none placeholder:text-[#5d6390]"
      />

      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="shrink-0 text-[#6b73a8] transition-colors hover:text-white"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}

export default SearchBar;