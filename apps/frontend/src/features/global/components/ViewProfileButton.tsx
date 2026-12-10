import { useState, type ReactNode } from 'react';
import UserProfileDrawer, { type ProfileTarget } from './UserProfileDrawer';

export default function ViewProfileButton({ profile, workspace, className, children }: ProfileTarget & {
  className?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const label = `View ${profile.username}'s profile`;

  return (
    <>
      <button
        type="button"
        aria-label={label}
        title={label}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className={`cursor-pointer rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${className ?? ''}`}
      >
        {children}
      </button>
      {open && <UserProfileDrawer profile={profile} workspace={workspace} onClose={() => setOpen(false)} />}
    </>
  );
}
