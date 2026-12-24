import client, { unwrap } from "./client.js";

/** { notifications, unreadCount, pagination } */
export const getNotifications = () => client.get("/notifications", { params: { limit: 50 } }).then(unwrap);
export const getNotificationUnread = () => client.get("/notifications/unread-count").then(unwrap);
export const markNotificationRead = (id) => client.patch(`/notifications/${id}/read`).then(unwrap);
export const markAllNotificationsRead = () => client.patch("/notifications/read-all").then(unwrap);
