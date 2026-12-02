export function localDateValue(date = new Date()): string {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

export function shiftDate(date: string, days: number): string {
  const value = new Date(`${date}T12:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

export function recentDates(count: number, today = localDateValue()): string[] {
  return Array.from({ length: count }, (_, index) => shiftDate(today, index - count + 1));
}

/** Uma sequência continua válida até ontem quando o hábito de hoje ainda não foi marcado. */
export function habitStreak(logDates: Iterable<string>, today = localDateValue()): number {
  const completed = new Set(logDates);
  let cursor = completed.has(today) ? today : shiftDate(today, -1);
  let streak = 0;
  while (completed.has(cursor)) {
    streak += 1;
    cursor = shiftDate(cursor, -1);
  }
  return streak;
}
