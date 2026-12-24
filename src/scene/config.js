/** All store dimensions are in metres. Change here, the whole store follows. */
export const STORE_CONFIG = {
  // shelf bay
  bayWidth: 1.2,
  bayDepth: 0.55,
  bayHeight: 2.0,
  slotsPerLevel: 4, // products per shelf level in one bay
  gondolaLevels: 4,
  chillerLevels: 4,
  produceLevels: 2,
  maxBaysPerAisle: 24, // bays per aisle (both sides); more products wrap into "Name (2)"

  // floor plan
  walkway: 2.6, // clear gap between the two shelf rows of an aisle
  aisleGap: 0.4, // gap between the backs of two neighbouring aisles
  crossAisle: 3.6, // walkway between rows of aisles
  frontZone: 7.5, // depth of the entrance area (counter, promo island) before the first aisle
  backMargin: 3,
  sideMargin: 3,
  minHalfWidth: 9,
  maxAislesPerRow: 6,
  minAisleBays: 3, // shortest aisle length, in bays (room for the hanging sign)

  // walking
  eyeHeight: 1.6,
  playerRadius: 0.35,
  ceilingHeight: 3.8,

  // promo island near the entrance
  islandSlots: 6,
  islandMaxProducts: 12,
};
