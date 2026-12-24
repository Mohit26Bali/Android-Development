// Small text helpers.

/** "City Food Bank" -> "CF" (first letters of the first two words, at most two). "?" when empty. */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  const letters = words.slice(0, 2).map((word) => Array.from(word)[0]); // Array.from keeps accented letters whole
  return letters.join("").toUpperCase();
}
