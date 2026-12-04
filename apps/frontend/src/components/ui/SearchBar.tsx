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
			className={`flex h-[42px] w-full items-center gap-2.5 rounded-[10px] border border-border bg-input px-3.5 transition focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/20 ${className}`}
		>
			<Search size={18} className="shrink-0 text-text-muted" aria-hidden="true" />

			<input
				type="text"
				value={value}
				onChange={(e) => onChange(e.target.value)}
				placeholder={placeholder}
				aria-label={placeholder}
				className="h-full min-w-0 flex-1 bg-transparent text-sm text-text outline-none placeholder:text-text-muted"
			/>

			{value && (
				<button
					type="button"
					onClick={() => onChange("")}
					aria-label="Clear search"
					className="shrink-0 rounded text-text-muted transition-colors hover:text-text focus-visible:outline-2 focus-visible:outline-primary"
				>
					<X size={16} />
				</button>
			)}
		</div>
	);
}

export default SearchBar;
