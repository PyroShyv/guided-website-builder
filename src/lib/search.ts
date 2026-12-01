/** Compara textos ignorando maiúsculas e acentos ("lembranca" encontra "Lembrança"). */
export function matches(text: string, query: string): boolean {
  const normalize = (value: string) => value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  return normalize(text).includes(normalize(query.trim()));
}
