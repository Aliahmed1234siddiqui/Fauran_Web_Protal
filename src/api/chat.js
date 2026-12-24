import client, { unwrap } from "./client.js";

/** Chats I am part of, newest message first (up to 100). */
export const getConversations = () => client.get("/chat/conversations").then(unwrap);
/** Finds the chat, or starts it. with: "rider" (orderId needed) | "support" (orderId optional). */
export const openConversation = (body) => client.post("/chat/conversations", body).then(unwrap);
/** { messages (oldest first), hasMore, status }. Also marks them read, so call it only while the chat is on screen. */
export const getMessages = (id, before) => client.get(`/chat/conversations/${id}/messages`, { params: { limit: 50, before } }).then(unwrap);
export const sendMessage = (id, text) => client.post(`/chat/conversations/${id}/messages`, { text }).then(unwrap);
export const markChatRead = (id) => client.patch(`/chat/conversations/${id}/read`).then(unwrap);
/** { unread, chats } */
export const getChatUnread = () => client.get("/chat/unread-count").then(unwrap);
