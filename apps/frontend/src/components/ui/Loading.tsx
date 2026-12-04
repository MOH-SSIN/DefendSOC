
function Loading({ message = "Loading DefendSOC..." })
{
    const rays = Array.from({ length: 12 }, (_, i) => i * 30);

    return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#060614]">
        <div className="relative h-12 w-12 animate-spin [animation-duration:1.1s]">
            {rays.map((angle, index) => {
            const opacity = 0.15 + (index / rays.length) * 0.85;

            return (
                <div
                key={angle}
                className="absolute inset-x-0 top-0 mx-auto h-full w-[3px]"
                style={{ transform: `rotate(${angle}deg)` }}
                >
                <span
                    className="block h-3 w-full rounded-full bg-indigo-400"
                    style={{ opacity }}
                />
                </div>
            );
            })}
        </div>

        <p className="animate-pulse text-sm font-medium tracking-wide text-slate-400">
            {message}
        </p>
        </div>
    );
    }

export default Loading;
