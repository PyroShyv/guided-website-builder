/** Chave de dia (AAAA-MM-DD) no fuso local, igual ao que o banco guarda em `completed_at`. */
export function dateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function shift(key: string, days: number): string {
  const date = new Date(`${key}T12:00:00`);
  date.setDate(date.getDate() + days);
  return dateKey(date);
}

/**
 * Dias seguidos até hoje. Se hoje ainda não foi registrado, a sequência de ontem continua
 * valendo, porque o dia ainda não acabou.
 */
export function currentStreak(days: Iterable<string>, today: string): number {
  const done = new Set(days);
  let cursor = done.has(today) ? today : shift(today, -1);
  let count = 0;
  while (done.has(cursor)) {
    count += 1;
    cursor = shift(cursor, -1);
  }
  return count;
}

/** Maior sequência já registrada. */
export function bestStreak(days: Iterable<string>): number {
  const sorted = [...new Set(days)].sort();
  let best = 0;
  let run = 0;
  let previous: string | null = null;
  for (const day of sorted) {
    run = previous && shift(previous, 1) === day ? run + 1 : 1;
    best = Math.max(best, run);
    previous = day;
  }
  return best;
}

/** Os últimos `count` dias terminando em `today`, do mais antigo ao mais novo. */
export function lastDays(today: string, count: number): string[] {
  return Array.from({ length: count }, (_, index) => shift(today, index - (count - 1)));
}
