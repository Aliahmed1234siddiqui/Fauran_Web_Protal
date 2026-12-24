import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { ArrowLeft, Send } from "lucide-react";
import { getMessages, markChatRead, sendMessage } from "../../api/chat.js";
import { getSocket } from "../../lib/socket.js";
import { useChatList } from "../../hooks/useChat.js";
import { applyLatestPage, closesChat, MAX_MESSAGE, mergeMessages, readOnlyReason } from "../../utils/chat.js";
import { errorMessage } from "../../utils/errors.js";
import { formatDateTime } from "../../utils/format.js";
import { EmptyState, ErrorState, Spinner } from "../../components/common/States.jsx";
import PageHeader from "../../components/common/PageHeader.jsx";
import ChatButton from "../../components/chat/ChatButton.jsx";

const notFound = (error) => error?.response?.status === 404;

function Thread({ id }) {
  const qc = useQueryClient();
  const key = ["chat", "messages", id];
  const list = useChatList();
  const opened = qc.getQueryData(["chat", "conversation", id]);
  const conversation = list.data?.find((c) => c._id === id) || opened;

  // Loading a page marks it read, so this only runs while the chat is on screen (polling stops in a hidden tab).
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: key,
    queryFn: async () => {
      const page = await getMessages(id);
      return applyLatestPage(qc.getQueryData(key), page);
    },
    refetchInterval: (query) => (notFound(query.state.error) ? false : 5000),
    retry: (count, err) => !notFound(err) && count < 1,
    staleTime: 0,
  });

  const append = (message) => qc.setQueryData(key, (old) => old && { ...old, messages: mergeMessages(old.messages, [message]) });

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return undefined;
    const onMessage = (p) => {
      if (String(p.conversationId) !== id) return;
      // in a hidden tab the message stays unread; coming back reloads the chat and marks it
      if (document.hidden) return;
      append(p.message);
      markChatRead(id).then(() => qc.invalidateQueries({ queryKey: ["chat", "unread"] })).catch(() => {});
    };
    socket.on("chat:message", onMessage);
    return () => socket.off("chat:message", onMessage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const gone = notFound(error);
  useEffect(() => {
    if (gone) qc.setQueryData(["chat", "list"], (old) => old?.filter((c) => c._id !== id));
  }, [gone, id, qc]);

  const messages = data?.messages || [];
  const lastId = messages[messages.length - 1]?._id;
  const firstId = messages[0]?._id;

  // new messages mean the badges and the list are out of date, and the view follows them
  const box = useRef(null);
  const fromBottom = useRef(0);
  useLayoutEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight;
    qc.invalidateQueries({ queryKey: ["chat", "unread"] });
    qc.invalidateQueries({ queryKey: ["chat", "list"] });
  }, [lastId, qc]);
  // older messages are added above: stay on the same message
  useLayoutEffect(() => {
    if (box.current && fromBottom.current) box.current.scrollTop = box.current.scrollHeight - fromBottom.current;
    fromBottom.current = 0;
  }, [firstId]);

  const earlier = useMutation({
    mutationFn: () => getMessages(id, messages[0].createdAt),
    onSuccess: (page) => {
      fromBottom.current = box.current ? box.current.scrollHeight - box.current.scrollTop : 0;
      qc.setQueryData(key, (old) => old && { ...old, hasMore: page.hasMore, messages: mergeMessages(old.messages, page.messages) });
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  const [text, setText] = useState("");
  const [blocked, setBlocked] = useState(null);
  const send = useMutation({
    mutationFn: (body) => sendMessage(id, body),
    onSuccess: (message) => {
      append(message);
      setText("");
    },
    onError: (err) => {
      const reason = errorMessage(err);
      if (closesChat(reason)) setBlocked(reason);
      if (notFound(err)) refetch();
      toast.error(reason);
    },
  });
  const submit = (e) => {
    e?.preventDefault();
    if (text.trim() && !send.isPending) send.mutate(text.trim());
  };

  if (gone) return <EmptyState title="Chat not found" text="This chat is no longer available." action={<Link to="/messages" className="btn-primary">All messages</Link>} />;
  if (isLoading) return <Spinner />;
  if (!data) return <ErrorState message={errorMessage(error)} onRetry={refetch} />;

  const readOnly = blocked || readOnlyReason(conversation, data.status);
  const support = conversation?.kind === "customer_support";

  return (
    <div className="page-in mx-auto max-w-3xl">
      <PageHeader title={conversation?.with?.name || "Chat"} subtitle={conversation?.order?.orderId ? `Order #${conversation.order.orderId}` : support ? "We are here to help" : undefined}>
        <Link to="/messages" className="btn-ghost"><ArrowLeft className="h-4 w-4" aria-hidden /> All messages</Link>
      </PageHeader>

      <div className="card flex h-[min(68dvh,640px)] flex-col overflow-hidden">
        <div ref={box} className="flex-1 space-y-2 overflow-y-auto p-4" role="log" aria-label="Messages">
          {data.hasMore && (
            <div className="text-center"><button type="button" className="btn-ghost" disabled={earlier.isPending} onClick={() => earlier.mutate()}>Load earlier messages</button></div>
          )}
          {messages.length === 0 && <p className="py-10 text-center text-sm text-ink-2">No messages yet. Say hello.</p>}
          {messages.map((m) => {
            const mine = m.senderRole === "customer";
            return (
              <div key={m._id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm ${mine ? "rounded-br-md bg-brand-solid text-white" : "rounded-bl-md bg-surface3 text-ink"}`}>
                  <p className="whitespace-pre-wrap break-words">{m.text}</p>
                  <p className={`mt-1 text-right text-[11px] ${mine ? "text-white/70" : "text-ink-3"}`}>{formatDateTime(m.createdAt)}</p>
                </div>
              </div>
            );
          })}
        </div>

        {readOnly ? (
          <div className="flex flex-wrap items-center justify-center gap-3 border-t border-line bg-surface2 p-3 text-sm text-ink-2">
            <span role="status">{readOnly}</span>
            {support && <ChatButton to="support" className="btn-primary" />}
          </div>
        ) : (
          <form onSubmit={submit} className="border-t border-line p-3">
            <div className="flex items-end gap-2">
              <textarea
                className="input !h-auto min-h-[42px] flex-1 resize-none py-2.5"
                rows={Math.min(4, text.split("\n").length)}
                maxLength={MAX_MESSAGE}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && submit(e)}
                placeholder="Write a message"
                aria-label="Message"
              />
              <button className="btn-primary" disabled={!text.trim() || send.isPending} aria-label="Send message"><Send className="h-4 w-4" aria-hidden /></button>
            </div>
            <p className={`mt-1 text-right text-[11px] ${text.length >= MAX_MESSAGE ? "text-danger" : "text-ink-3"}`}>{text.length}/{MAX_MESSAGE}</p>
          </form>
        )}
      </div>
    </div>
  );
}

export default function ChatPage() {
  const { id } = useParams();
  return <Thread key={id} id={id} />;
}
