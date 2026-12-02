/** Gabungkan nama kelas; nilai kosong dilewati. */
export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}
