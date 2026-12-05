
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
					rounded-[10px] border bg-input px-3.5
					text-sm text-text-muted transition-colors
					focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary
					${
						isOpen
							? "border-primary ring-4 ring-primary/20"
							: "border-border hover:border-primary/30"
					}
				`}
			>
				<Filter size={16} />

				<span>
					{label}: <span className="font-semibold text-text">{selectedLabel}</span>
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
						border border-border bg-modal p-1.5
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
											? "bg-primary/15 font-medium text-primary-text"
											: "text-text-muted hover:bg-white/5 hover:text-text"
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
