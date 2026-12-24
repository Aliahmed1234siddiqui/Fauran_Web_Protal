export const STEPS = [
  ["placed", "Order placed"],
  ["accepted", "Accepted by store"],
  ["preparing", "Preparing"],
  ["ready", "Ready for pickup"],
  ["rider_assigned", "Rider assigned"],
  ["picked_up", "Picked up"],
  ["on_the_way", "On the way"],
  ["delivered", "Delivered"],
];
const STORE_STAGES = ["placed", "accepted", "preparing", "ready"];

/**
 * Which steps are done. A rider can be assigned before the store has finished, so while the order is
 * "rider_assigned" the store steps follow prepStatus.
 */
export function doneSteps({ status, prepStatus }) {
  const at = STEPS.findIndex(([key]) => key === status);
  if (status !== "rider_assigned") return STEPS.map((_, i) => i <= at);
  const store = Math.max(0, STORE_STAGES.indexOf(prepStatus));
  return STEPS.map(([key], i) => i <= store || key === "rider_assigned");
}

/** One line under the timeline while the customer is waiting, or null. */
export function waitingNote({ status, rider }) {
  if (status === "placed") return "Waiting for the store to accept";
  if (!rider && ["accepted", "preparing", "ready"].includes(status)) return "Finding a rider";
  return null;
}
