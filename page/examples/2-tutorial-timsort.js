// name: “Timsort” as in many tutorials
// Sorts blocks of 32 elements and merges them in pairs.
function sort(a) {
  const RUN = 32,
    n = a.length;
  for (let i = 0; i < n; i += RUN) insertionSort(a, i, Math.min(i + RUN, n));
  for (let w = RUN; w < n; w *= 2)
    for (let lo = 0; lo + w < n; lo += 2 * w) merge(a, lo, lo + w, Math.min(lo + 2 * w, n));
}

function insertionSort(a, lo, hi) {
  for (let i = lo + 1; i < hi; i++) {
    const x = a[i];
    let j = i - 1;
    while (j >= lo && a[j] > x) {
      a[j + 1] = a[j];
      j--;
    }
    a[j + 1] = x;
  }
}

function merge(a, lo, mid, hi) {
  const l = a.slice(lo, mid),
    r = a.slice(mid, hi);
  let i = 0,
    j = 0,
    k = lo;
  while (i < l.length && j < r.length) a[k++] = l[i] <= r[j] ? l[i++] : r[j++];
  while (i < l.length) a[k++] = l[i++];
  while (j < r.length) a[k++] = r[j++];
}
