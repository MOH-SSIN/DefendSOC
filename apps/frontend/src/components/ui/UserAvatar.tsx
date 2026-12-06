import { useEffect, useState } from 'react';
import type { OperatorProfile } from '@/features/global/dm/types/friends-dms.types';

export default function UserAvatar({
    operator,
    size = 'sm',
    shape = 'circle',
}: {
    operator: OperatorProfile;
    size?: 'xs' | 'sm' | 'md' | 'lg';
    shape?: 'circle' | 'rounded';
}) {
    const [hasError, setHasError] = useState(false);

    useEffect(() => {
        setHasError(false);
    }, [operator.avatarUrl]);

    const dimensions = size === 'lg'
        ? 'h-16 w-16 text-lg'
        : size === 'md'
            ? 'h-10 w-10 text-xs'
            : size === 'xs'
                ? 'h-7 w-7 text-[10px]'
                : 'h-8 w-8 text-[11px]';

    const initials = operator.username.slice(0, 2);
    const shapeClass = shape === 'rounded' ? 'rounded-2xl' : 'rounded-full';

    const formattedInitials = initials.charAt(0).toUpperCase() + initials.charAt(1).toLowerCase();

    if (operator.avatarUrl && !hasError) {
        return (
            <img
                src={operator.avatarUrl}
                alt={operator.username}
                onError={() => setHasError(true)}
                className={`${dimensions} ${shapeClass} shrink-0 object-cover`}
            />
        );
    }

    return (
        <div
            className={`${dimensions} ${shapeClass} flex shrink-0 items-center justify-center border border-primary/20 bg-primary/15 font-semibold text-primary-text`}
        >
            {formattedInitials}
        </div>
    );
}
