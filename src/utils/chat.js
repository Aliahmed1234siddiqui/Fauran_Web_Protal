export const MAX_MESSAGE = 1000;
export const FINISHED = ["delivered", "cancelled", "returned"];

const byTime = (a, b) => new Date(a.createdAt) - new Date(b.createdAt);

/** Old and new messages as one list, oldest first, without doubles (matched by _id). */
export function mergeMessages(current = [], incoming = []) {
  const all = new Map(current.map((m) => [m._id, m]));
  for (const m of incoming) all.set(m._id, m);
  return [...all.values()].sort(byTime);
}

/**
 * The open chat after loading the latest page. There is no "after" filter, so the page is merged in.
 * If a full page shares nothing with what we have, messages are missing in between: start again from the page.
 */
export function applyLatestPage(current, page) {
  if (!current) return page;
  const known = new Set(current.messages.map((m) => m._id));
  if (page.hasMore && !page.messages.some((m) => known.has(m._id))) return page;
  return { ...page, hasMore: current.hasMore, messages: mergeMessages(current.messages, page.messages) };
}

/** Why the chat takes no more messages, or null when it is open. */
export function readOnlyReason(conversation, status) {
  if ((status || conversation?.status) === "closed") return "This chat is closed.";
  if (conversation?.kind !== "customer_support" && FINISHED.includes(conversation?.order?.status)) return "This order is finished, so the chat is closed.";
  return null;
}

/** A send error that means this chat will never take messages again (not a typing mistake). */
export const closesChat = (message = "") => /chat is closed|chat is no longer/i.test(message);
