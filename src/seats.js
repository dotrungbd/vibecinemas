export const seatRows = ['A', 'B', 'C', 'D', 'E', 'F'];
export const seatNumbers = [1, 2, 3, 4, 5, 6, 7, 8];

export function getSeatId(row, position) {
  const rowIndex = seatRows.indexOf(row);
  if (rowIndex < 0 || !seatNumbers.includes(position)) return null;
  return `${row}${rowIndex * seatNumbers.length + position}`;
}

export function normalizeSeatId(seat) {
  if (typeof seat !== 'string') return null;
  const match = /^([A-F])(\d{1,2})$/.exec(seat);
  if (!match) return null;
  const rowIndex = seatRows.indexOf(match[1]);
  const number = Number(match[2]);
  const firstSeatNumber = rowIndex * seatNumbers.length + 1;
  const lastSeatNumber = firstSeatNumber + seatNumbers.length - 1;

  if (number >= 1 && number <= seatNumbers.length) {
    return getSeatId(match[1], number);
  }
  return number >= firstSeatNumber && number <= lastSeatNumber ? seat : null;
}

export function getSeatPosition(seat) {
  const normalizedSeat = normalizeSeatId(seat);
  if (!normalizedSeat) return null;
  const row = normalizedSeat[0];
  const rowIndex = seatRows.indexOf(row);
  const number = Number(normalizedSeat.slice(1));
  return { row, number, position: number - rowIndex * seatNumbers.length };
}

export function normalizeBookingSeats(seats) {
  return Array.isArray(seats)
    ? seats.map(normalizeSeatId).filter(Boolean)
    : [];
}
