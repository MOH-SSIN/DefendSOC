import { showToast } from '@/components/ui/toast';

export type MarkNotificationAsRead = (id: string) => Promise<boolean>;

export async function markNotificationsAsRead(
  ids: string[],
  markAsRead: MarkNotificationAsRead,
) {
  const results = await Promise.allSettled([...new Set(ids)].map((id) => markAsRead(id)));
  const total = results.length;
  const marked = results.filter((result) => result.status === 'fulfilled' && result.value).length;
  return { marked, total };
}

export async function markAllWithFeedback(ids: string[], markAsRead: MarkNotificationAsRead) {
  const { marked, total } = await markNotificationsAsRead(ids, markAsRead);
  if (marked === total) showToast.success('All notifications marked as read.');
  else if (marked === 0) showToast.error('Could not mark notifications as read.');
  else showToast.error(`Marked ${marked} of ${total} notifications as read. Try again for the rest.`);
}
