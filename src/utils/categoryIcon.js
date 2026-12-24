import { Apple, Bath, Beef, Cookie, CupSoda, Milk, ShoppingBasket, SprayCan, Snowflake, Wheat } from "lucide-react";

const TONES = {
  teal: "bg-brand/10 text-brand-dark",
  peach: "bg-brand-amber/25 text-[#a9532f] dark:text-brand-amber",
  blue: "bg-[#e7f0fb] text-[#2f74c0] dark:bg-[#64a2f0]/15 dark:text-[#64a2f0]",
  violet: "bg-[#eeebfb] text-[#6a58d8] dark:bg-[#9488ea]/15 dark:text-[#9488ea]",
  rose: "bg-[#fbe9f0] text-[#cf4d80] dark:bg-[#e67fa8]/15 dark:text-[#e67fa8]",
  green: "bg-success/12 text-success",
};

const RULES = [
  [/frozen|ice ?cream/i, Snowflake, "blue"],
  [/dairy|milk|egg|bread|yogh?urt|cheese|butter/i, Milk, "blue"],
  [/atta|daal|dal\b|chaawal|chawal|rice|flour|pulse|lentil|grain/i, Wheat, "peach"],
  [/drink|juice|beverage|water|cola|soda|squash/i, CupSoda, "rose"],
  [/snack|chip|biscuit|chocolate|candy|sweet/i, Cookie, "peach"],
  [/fruit|vegetable|produce|sabzi/i, Apple, "green"],
  [/meat|chicken|beef|fish/i, Beef, "rose"],
  [/bath|body|beauty|care|soap|shampoo/i, Bath, "violet"],
  [/clean|household|laundry|detergent/i, SprayCan, "teal"],
];

/** Icon component and colour classes for a category tile. */
export function categoryStyle(name = "") {
  for (const [pattern, Icon, tone] of RULES) if (pattern.test(name)) return { Icon, tone: TONES[tone] };
  return { Icon: ShoppingBasket, tone: TONES.teal };
}
