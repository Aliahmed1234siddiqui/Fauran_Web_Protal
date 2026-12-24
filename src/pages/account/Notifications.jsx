import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Bell, MessageCircle } from "lucide-react";
import { getNotifications, markAllNotificationsRead, markNotificationRead } from "../../api/notifications.js";
import { errorMessage } from "../../utils/errors.js";
import { formatDateTime } from "../../utils/format.js";
import { EmptyState, ErrorState, Spinner } from "../../components/common/States.jsx";
import PageHeader from "../../components/common/PageHeader.jsx";

/** Where tapping a notification goes: its chat, else its order, else nowhere. */
function target({ type, meta }) {
  if (type === "chat" && meta?.conversationId) return `/messages/${meta.conversationId}`;
  return meta?.orderId ? `/orders/${meta.orderId}` : null;
}

export default function NotificationsPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data, isLoading, isError, error, refetch } = useQuery({ queryKey: ["notifications", "list"], queryFn: getNotifications, refetchInterval: 30_000 });
  const refresh = () => qc.invalidateQueries({ queryKey: ["notifications"] });
  const read = useMutation({ mutationFn: markNotificationRead, onSuccess: refresh });
  const readAll = useMutation({ mutationFn: markAllNotificationsRead, onSuccess: refresh, onError: (e) => toast.error(errorMessage(e)) });

  const open = (n) => {
    if (!n.isRead) read.mutate(n._id);
    const to = target(n);
    if (to) navigate(to);
  };

  return (
    <div className="page-in mx-auto max-w-3xl">
      <PageHeader title="Notifications" subtitle="Order updates and messages">
        {data?.unreadCount > 0 && <button className="btn-ghost" disabled={readAll.isPending} onClick={() => readAll.mutate()}>Mark all read</button>}
      </PageHeader>
      {isLoading ? <Spinner /> : isError && !data ? <ErrorState message={errorMessage(error)} onRetry={refetch} /> : data.notifications.length === 0 ? (
        <EmptyState title="No notifications yet" />
      ) : (
        <ul className="space-y-2.5">
          {data.notifications.map((n) => {
            const Icon = n.type === "chat" ? MessageCircle : Bell;
            return (
              <li key={n._id}>
                <button type="button" onClick={() => open(n)} className={`card flex w-full items-start gap-3 p-4 text-left transition hover:shadow-pop ${n.isRead ? "" : "!border-brand/60"}`}>
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-brand/10 text-brand"><Icon size={18} aria-hidden /></span>
                  <span className="min-w-0 flex-1 leading-tight">
                    <strong className="block text-sm">{n.title}</strong>
                    <span className="mt-1 block break-words text-[13px] text-ink-2">{n.message}</span>
                    <span className="mt-1 block text-xs text-ink-3">{formatDateTime(n.createdAt)}</span>
                  </span>
                  {!n.isRead && <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-brand-amber" aria-label="Unread" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
