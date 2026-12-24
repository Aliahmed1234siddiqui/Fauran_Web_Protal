import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { getConversations, getChatUnread, openConversation } from "../api/chat.js";
import { getNotificationUnread } from "../api/notifications.js";
import { getSocket } from "../lib/socket.js";
import { useAuth } from "../store/auth.js";
import { errorMessage } from "../utils/errors.js";
import { useLoggedIn } from "./useShop.js";

// Without a socket (Vercel) polling is the only way new things arrive.
const POLL = 30_000;

export const useChatList = () => useQuery({ queryKey: ["chat", "list"], queryFn: getConversations, enabled: useLoggedIn(), refetchInterval: POLL });

export function useUnread() {
  const enabled = useLoggedIn();
  const chat = useQuery({ queryKey: ["chat", "unread"], queryFn: getChatUnread, enabled, refetchInterval: POLL });
  const notes = useQuery({ queryKey: ["notifications", "unread"], queryFn: getNotificationUnread, enabled, refetchInterval: POLL });
  return { chats: chat.data?.unread || 0, notifications: notes.data?.unreadCount || 0 };
}

/** Finds or starts a chat ({ with, orderId? }), then shows it. */
export function useOpenChat() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: openConversation,
    onSuccess: (conversation) => {
      qc.setQueryData(["chat", "conversation", conversation._id], conversation);
      qc.invalidateQueries({ queryKey: ["chat", "list"] });
      navigate(`/messages/${conversation._id}`);
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
}

/** Refreshes badges and lists the moment the server says something arrived (always-on server only). */
export function useLiveUpdates() {
  const qc = useQueryClient();
  const token = useAuth((s) => s.token);
  useEffect(() => {
    const socket = token && getSocket();
    if (!socket) return undefined;
    const onMessage = () => {
      qc.invalidateQueries({ queryKey: ["chat", "list"] });
      qc.invalidateQueries({ queryKey: ["chat", "unread"] });
    };
    const onNotification = () => qc.invalidateQueries({ queryKey: ["notifications"] });
    socket.on("chat:message", onMessage);
    socket.on("notification:new", onNotification);
    return () => {
      socket.off("chat:message", onMessage);
      socket.off("notification:new", onNotification);
    };
  }, [token, qc]);
}
