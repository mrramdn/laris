/** Weight loss roasting dalam persen: bagian berat green beans yang hilang (air dan zat yang menguap). */
export function lossPercent(greenGram: number, roastedGram: number): number | null {
  if (!(greenGram > 0) || !(roastedGram > 0)) return null;
  return ((greenGram - roastedGram) / greenGram) * 100;
}

/** 14.03 -> "14,0%" */
export const formatPercent = (n: number) => `${n.toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;

/** 38500 -> "38,5 kg"; di bawah 1 kg tetap gram. */
export function formatWeight(gram: number): string {
  if (gram < 1000) return `${gram.toLocaleString("id-ID")} g`;
  return `${(gram / 1000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} kg`;
}
