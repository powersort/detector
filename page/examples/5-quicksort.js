// name: quicksort
function sort(a, cmp, lo = 0, hi = a.length - 1) {
  if (lo >= hi) return;
  const pivot = a[(lo + hi) >> 1];
  let i = lo,
    j = hi;
  while (i <= j) {
    while (cmp(a[i], pivot) < 0) i++;
    while (cmp(a[j], pivot) > 0) j--;
    if (i <= j) {
      [a[i], a[j]] = [a[j], a[i]];
      i++;
      j--;
    }
  }
  sort(a, cmp, lo, j);
  sort(a, cmp, i, hi);
}
