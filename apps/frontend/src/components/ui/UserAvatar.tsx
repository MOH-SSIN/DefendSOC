import { useEffect, useState } from 'react';
import type { OperatorProfile } from '@/features/global/dm/types/friends-dms.types';

export default function UserAvatar({
    operator,
    size = 'sm',
}: {
    operator: OperatorProfile;
    size?: 'sm' | 'md';
}) {
    const [hasError, setHasError] = useState(false);

    useEffect(() => {
        setHasError(false);
    }, [operator.avatarUrl]);

    const dimensions = size === 'md' ? 'h-10 w-10 text-xs' : 'h-8 w-8 text-[11px]';
    const initials = operator.username.slice(0, 2).toUpperCase();

    if (operator.avatarUrl && !hasError) {
        return (
            <img
                src={operator.avatarUrl}
                alt={operator.username}
                onError={() => setHasError(true)}
                className={`${dimensions} shrink-0 rounded-lg border border-slate-700 object-cover`}
            />
        );
    }

    return (
        <div
            className={`${dimensions} flex shrink-0 items-center justify-center rounded-lg border border-cyan-500/30 bg-cyan-500/10 font-mono font-bold text-cyan-400`}
        >
            {initials}
        </div>
    );
}