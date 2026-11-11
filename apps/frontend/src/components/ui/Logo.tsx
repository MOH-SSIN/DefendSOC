interface LogoProps {
  className?: string;
  showName?: boolean;
}

export default function Logo({
  className = "",
  showName = true,
}: LogoProps) {
  return (
    <div className={`inline-flex items-center gap-2.5 select-none px-2.5 ${className}`}>
        <img
        src="Shield.png"
        alt="DefendSOC"
        className="h-9 w-9 shrink-0 object-contain"
        />

        {showName && (
        <span className="text-2xl font-bold tracking-tight max-[860px]:hidden">
            <span className="text-white">Defend</span>
            <span className="text-[#356bc0]">SOC</span>
        </span>
        )}
    </div>
  );
}
