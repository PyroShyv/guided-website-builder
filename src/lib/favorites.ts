/**
 * Escolhe a frase favorita do dia: troca uma vez por dia e repete ao recarregar.
 * Sem frases favoritas, devolve o texto reserva (a frase do dia padrão).
 */
export function favoritePhrase(phrases: string[], fallback: string, date = new Date()): string {
  const usable = phrases.map((phrase) => phrase.trim()).filter(Boolean);
  if (usable.length === 0) return fallback;
  const start = new Date(date.getFullYear(), 0, 0);
  const day = Math.floor((date.getTime() - start.getTime()) / 86_400_000);
  return usable[day % usable.length]!;
}
