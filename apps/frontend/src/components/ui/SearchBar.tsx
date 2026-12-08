import { Search, X } from "lucide-react";
import type { ComponentPropsWithoutRef } from "react";

interface SearchBarProps {
	value: string;
	onChange: (value: string) => void;
	placeholder?: string;
	className?: string; // pass width here, e.g. "max-w-md" or "flex-1"
	compact?: boolean;
	inputProps?: Omit<ComponentPropsWithoutRef<"input">, "className" | "onChange" | "placeholder" | "type" | "value">;
}

function SearchBar({
	value,
	onChange,
	placeholder = "Search...",
	className = "",
	compact = false,
	inputProps,
}: SearchBarProps) {
	if (compact) {
		return (
			<div className={`relative w-full ${className}`}>
				<Search
					size={14}
					className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-slate-500"
					aria-hidden="true"
				/>
				<input
					type="text"
					value={value}
					onChange={(e) => onChange(e.target.value)}
					placeholder={placeholder}
					aria-label={placeholder}
					{...inputProps}
					className={`h-8 w-full rounded-lg border border-white/[0.07] bg-[#080C14] pl-8 ${value ? "pr-8" : "pr-2.5"} text-xs text-slate-200 outline-none transition-colors placeholder:text-slate-500 focus:border-cyan-500/40`}
				/>
				{value && (
					<button
						type="button"
						onClick={() => onChange("")}
						aria-label="Clear search"
						className="absolute top-1/2 right-2 -translate-y-1/2 rounded text-slate-500 transition-colors hover:text-slate-200 focus-visible:outline-2 focus-visible:outline-cyan-400"
					>
						<X size={14} />
					</button>
				)}
			</div>
		);
	}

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
				{...inputProps}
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
