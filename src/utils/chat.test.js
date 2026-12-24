import { describe, expect, it } from "vitest";
import { applyLatestPage, closesChat, mergeMessages, readOnlyReason } from "./chat.js";

const msg = (n) => ({ _id: `m${n}`, createdAt: new Date(2026, 0, 1, 0, n).toISOString() });
const ids = (rows) => rows.map((m) => m._id);

describe("mergeMessages", () => {
  it("keeps one copy of each message, oldest first", () => {
    expect(ids(mergeMessages([msg(2), msg(3)], [msg(3), msg(1)]))).toEqual(["m1", "m2", "m3"]);
  });
});

describe("applyLatestPage", () => {
  it("adds new messages and keeps the older ones already loaded", () => {
    const next = applyLatestPage({ messages: [msg(1), msg(2)], hasMore: false }, { messages: [msg(2), msg(3)], hasMore: true });
    expect(ids(next.messages)).toEqual(["m1", "m2", "m3"]);
    expect(next.hasMore).toBe(false);
  });
  it("starts again when messages are missing in between", () => {
    const page = { messages: [msg(80)], hasMore: true };
    expect(applyLatestPage({ messages: [msg(1)], hasMore: false }, page)).toBe(page);
  });
});

describe("readOnlyReason", () => {
  it("closes a rider chat when the order is finished, not a support chat", () => {
    expect(readOnlyReason({ kind: "rider_customer", status: "open", order: { status: "delivered" } })).toMatch(/finished/);
    expect(readOnlyReason({ kind: "customer_support", status: "open", order: { status: "delivered" } })).toBeNull();
    expect(readOnlyReason({ kind: "customer_support", status: "open" }, "closed")).toMatch(/closed/);
  });
});

describe("closesChat", () => {
  it("knows which send errors are final", () => {
    expect(closesChat("This chat is no longer for the people on this order")).toBe(true);
    expect(closesChat("This order is finished, so the chat is closed")).toBe(true);
    expect(closesChat("Write a message first")).toBe(false);
  });
});
