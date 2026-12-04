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

    const dimensions = size === 'md'? 'h-10 w-10 text-xs' : 'h-8 w-8 text-[11px]';

    const initials = operator.username.slice(0, 2);

    const formattedInitials = initials.charAt(0).toUpperCase() + initials.charAt(1).toLowerCase();

    if (operator.avatarUrl && !hasError) {
        return (
            <img
                src={operator.avatarUrl}
                alt={operator.username}
                onError={() => setHasError(true)}
                className={`${dimensions} shrink-0 rounded-full object-cover`}
            />
        );
    }

    return (
        <div
            className={`${dimensions} flex shrink-0 items-center justify-center rounded-full border border-primary/20 bg-primary/15 font-semibold text-primary-text`}
        >
            {formattedInitials}
        </div>
    );
}
