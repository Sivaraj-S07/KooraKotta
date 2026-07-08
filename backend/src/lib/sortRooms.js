// Room numbers are stored as free-text strings (e.g. "101", "205"), so a
// plain database string sort ("asc") is lexicographic and breaks as soon as
// room numbers have different digit lengths (e.g. "10" would sort before
// "2", and "99" would sort after "100"). Every part of the app that lists
// rooms needs true ascending *numeric* order instead, so this helper is the
// single source of truth for that comparison.

// Pulls out the first run of digits in a room number (e.g. "12A" -> 12,
// "101" -> 101) so it can be compared numerically. Room numbers with no
// digits at all sort to the end rather than breaking the comparison.
function roomNumberSortKey(roomNumber) {
  const match = String(roomNumber ?? "").match(/\d+/);
  return match ? parseInt(match[0], 10) : Number.POSITIVE_INFINITY;
}

// Comparator for two raw room-number strings, suitable for Array#sort.
function compareRoomNumbers(a, b) {
  const numA = roomNumberSortKey(a);
  const numB = roomNumberSortKey(b);
  if (numA !== numB) return numA - numB;
  // Numeric portion ties (e.g. "12A" vs "12B") fall back to a plain string
  // comparison so ordering is still deterministic.
  return String(a ?? "").localeCompare(String(b ?? ""));
}

// Returns a new array of rooms (objects with a `roomNumber` field) sorted
// in ascending numeric room-number order. Never mutates the input array.
function sortRoomsByRoomNumber(rooms) {
  return [...rooms].sort((a, b) => compareRoomNumbers(a.roomNumber, b.roomNumber));
}

module.exports = { compareRoomNumbers, roomNumberSortKey, sortRoomsByRoomNumber };
