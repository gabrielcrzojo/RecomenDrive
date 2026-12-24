// The RD-11 Toyota tables specify a month. Their published dates use its first day.
const monthlyPriceDates = new Map([
  ["toyota-precos-abril-2026", "2026-04-01"],
  ["toyota-precos-maio-2026", "2026-05-01"],
]);

export function formatPriceReference(date: string, sourceId: string) {
  const dateTime = monthlyPriceDates.get(sourceId) === date ? date.slice(0, 7) : date;
  return { dateTime, label: dateTime.split("-").reverse().join("/") };
}
