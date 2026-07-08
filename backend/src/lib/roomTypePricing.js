/**
 * Fixed default price (₹ per night) for each of the built-in room types.
 * These are enforced server-side on every room create/update — regardless
 * of what price a client sends — so "every room of the same type always
 * uses this price" holds true everywhere in the project, not just in one
 * form. Custom room types created later via the Room Types module aren't
 * in this map, so their price stays admin-editable as usual.
 */
const DEFAULT_ROOM_TYPE_PRICING = {
  Standard: 1000,
  "Family Room": 1200,
  Deluxe: 1500,
  "Executive Suite": 1800,
  "Presidential Suite": 2000,
};

function getDefaultPriceForRoomType(name) {
  if (!name) return null;
  return Object.prototype.hasOwnProperty.call(DEFAULT_ROOM_TYPE_PRICING, name)
    ? DEFAULT_ROOM_TYPE_PRICING[name]
    : null;
}

module.exports = { DEFAULT_ROOM_TYPE_PRICING, getDefaultPriceForRoomType };
