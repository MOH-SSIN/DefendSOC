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
        src="https://cdn.discordapp.com/attachments/1304409318334140437/1569435084639965394/logo.png?ex=6af371d2&is=6af22052&hm=07ad9f1849ab2f4672dad1140b1ae93f3ebd915a7b6f8e5e3126c2eed238deb2&"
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
