export function top1Accuracy(retrieved, relevant) {
  if (!retrieved.length) return 0;
  return relevant.has(retrieved[0].replace(/\/$/, "")) ? 1 : 0;
}

export function precisionAtK(retrieved, relevant, k) {
  if (k <= 0) return 0;
  const top = take(retrieved, k);
  const hit = top.filter((uri) => relevant.has(uri)).length;
  return hit / k;
}

export function recallAtK(retrieved, relevant, k) {
  if (!relevant.size || k <= 0) return 0;
  const top = new Set(take(retrieved, k));
  let hit = 0;
  for (const uri of relevant) if (top.has(uri)) hit += 1;
  return hit / relevant.size;
}

export function highRelHitAtK(retrieved, highRelevant, k) {
  if (!highRelevant.size || k <= 0) return 0;
  const top = new Set(take(retrieved, k));
  for (const uri of highRelevant) if (top.has(uri)) return 1;
  return 0;
}

export function summarize(rows, k) {
  if (!rows.length) return { queries: 0, k, accuracy: 0, precision: 0, recall: 0, high_rel_hit: 0 };
  const total = rows.length;
  const average = (key) => rows.reduce((sum, row) => sum + row[key], 0) / total;
  return {
    queries: total,
    k,
    accuracy: average("accuracy"),
    precision: average("precision"),
    recall: average("recall"),
    high_rel_hit: average("high_rel_hit"),
  };
}

function take(retrieved, k) {
  const chosen = [];
  for (const uri of retrieved) {
    const normalized = uri.replace(/\/$/, "");
    if (chosen.includes(normalized)) continue;
    chosen.push(normalized);
    if (chosen.length >= k) break;
  }
  return chosen;
}
