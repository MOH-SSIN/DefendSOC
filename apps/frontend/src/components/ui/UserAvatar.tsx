import { AvatarImage } from './Avatar';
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
    const dimensions = size === 'lg'
        ? 'h-16 w-16 text-lg'
        : size === 'md'
            ? 'h-10 w-10 text-xs'
            : size === 'xs'
                ? 'h-7 w-7 text-[10px]'
                : 'h-8 w-8 text-[11px]';

    const shapeClass = shape === 'rounded' ? 'rounded-2xl' : 'rounded-full';

    return (
        <AvatarImage
            src={operator.avatarUrl}
            alt={`${operator.username}'s avatar`}
            referrerPolicy="no-referrer"
            className={`${dimensions} ${shapeClass} shrink-0 object-cover`}
        />
    );
}
