export function souvenirs() {
  return [
    { name: "山湖明信片", price: 850, count: 0, added: 0 },
    { name: "青屿徽章", price: 1600, count: 0, added: 0 },
  ];
}
type Bag = ReturnType<typeof souvenirs>;
export function resizeBag(rows: Bag, index: number, delta: 1 | -1) {
  return rows.map((row, i) => {
    if (i !== index) return row;
    const count = Math.max(0, Math.min(9, row.count + delta));
    return { ...row, count, added: row.added + Number(count > row.count) };
  });
}
export function summary(rows: Bag) {
  return {
    count: rows.reduce((n, item) => n + item.count, 0),
    amount: rows.reduce((n, item) => n + item.count * item.price, 0) / 100,
    over: rows.some((item) => item.count > 3),
  };
}
export function checkStock(rows: Bag, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", cancel);
      if (summary(rows).over) reject(new Error("每种纪念品仅有 3 件"));
      else resolve();
    }, 1400);
    function cancel() {
      clearTimeout(timer);
      reject(signal.reason);
    }
    if (signal.aborted) cancel();
    else signal.addEventListener("abort", cancel, { once: true });
  });
}
