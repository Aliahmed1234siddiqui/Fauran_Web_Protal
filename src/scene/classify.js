/** Which fixture and which pack shape a category / product gets. Data driven, by keyword. */

const CHILLER = /dairy|egg|bread|milk|yogh?urt|cheese|butter|frozen|ice ?cream|chill|cold ?cut|meat|chicken/i;
const PRODUCE = /fruit|vegetable|veggie|produce|sabzi|salad/i;
const BOTTLE = /drink|juice|beverage|water|cola|soda|squash|syrup|oil|shampoo|wash|liquid|cleaner|detergent/i;
const POUCH = /atta|flour|rice|chaawal|chawal|daal|dal\b|pulse|lentil|snack|chip|sugar|salt|spice|masala|tea|biscuit|noodle|bag/i;

/** "gondola" | "chiller" | "produce" */
export function fixtureFor(categoryName = "") {
  if (PRODUCE.test(categoryName)) return "produce";
  if (CHILLER.test(categoryName)) return "chiller";
  return "gondola";
}

/** "box" | "bottle" | "pouch" */
export function packTypeFor(categoryName = "", productName = "") {
  const text = `${categoryName} ${productName}`;
  if (PRODUCE.test(categoryName)) return "box";
  if (BOTTLE.test(text)) return "bottle";
  if (POUCH.test(text)) return "pouch";
  return "box";
}
