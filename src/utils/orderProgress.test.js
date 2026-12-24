import { describe, expect, it } from "vitest";
import { doneSteps, waitingNote } from "./orderProgress.js";

describe("doneSteps", () => {
  it("does not mark the store ready just because a rider is assigned", () => {
    expect(doneSteps({ status: "rider_assigned", prepStatus: "accepted" })).toEqual([true, true, false, false, true, false, false, false]);
  });
  it("marks every earlier step once picked up", () => {
    expect(doneSteps({ status: "picked_up" }).filter(Boolean)).toHaveLength(6);
  });
});

describe("waitingNote", () => {
  it("follows the order and rider", () => {
    expect(waitingNote({ status: "placed" })).toMatch(/store to accept/);
    expect(waitingNote({ status: "preparing" })).toBe("Finding a rider");
    expect(waitingNote({ status: "preparing", rider: {} })).toBeNull();
  });
});
