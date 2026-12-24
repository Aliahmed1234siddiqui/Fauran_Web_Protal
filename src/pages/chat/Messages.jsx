import { Link } from "react-router-dom";
import { Bike, Headset } from "lucide-react";
import { useChatList } from "../../hooks/useChat.js";
import { errorMessage } from "../../utils/errors.js";
import { formatDateTime } from "../../utils/format.js";
import { EmptyState, ErrorState, Spinner } from "../../components/common/States.jsx";
import PageHeader from "../../components/common/PageHeader.jsx";
import ChatButton from "../../components/chat/ChatButton.jsx";

export default function MessagesPage() {
  const { data, isLoading, isError, error, refetch } = useChatList();

  return (
    <div className="page-in mx-auto max-w-3xl">
      <PageHeader title="Messages" subtitle="Your chats with riders and Fauran Support">
        <ChatButton to="support" className="btn-primary" />
      </PageHeader>
      {isLoading ? <Spinner /> : isError && !data ? <ErrorState message={errorMessage(error)} onRetry={refetch} /> : data.length === 0 ? (
        <EmptyState title="No chats yet" text="You can chat with your rider from the tracking page, or ask Fauran Support for help." />
      ) : (
        <ul className="space-y-3">
          {data.map((c) => {
            const Icon = c.kind === "customer_support" ? Headset : Bike;
            return (
              <li key={c._id}>
                <Link to={`/messages/${c._id}`} className="card flex items-center gap-3 p-4 transition hover:shadow-pop">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand/10 text-brand"><Icon size={20} aria-hidden /></span>
                  <span className="min-w-0 flex-1 leading-tight">
                    <strong className="block truncate text-sm">{c.with.name || "Rider"}{c.order?.orderId && <span className="ml-2 text-xs font-medium text-ink-3">#{c.order.orderId}</span>}</strong>
                    <span className={`mt-1 block truncate text-[13px] ${c.unread ? "font-semibold text-ink" : "text-ink-2"}`}>{c.lastMessage?.text || "No messages yet"}</span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-1 text-xs text-ink-3">
                    {c.lastMessage?.sentAt && <span>{formatDateTime(c.lastMessage.sentAt)}</span>}
                    {c.unread > 0 ? <span className="rounded-full bg-brand-amber px-2 py-0.5 font-bold text-[#5a2410]">{c.unread}</span> : c.status === "closed" && <span className="rounded-full bg-surface3 px-2 py-0.5 font-semibold">Closed</span>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
