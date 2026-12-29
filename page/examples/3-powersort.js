// name: Powersort, short
function sort(a, cmp) {
  const n = a.length,
    stack = [];
  for (let start = 0; start < n;) {
    const end = endOfRun(a, start, cmp);
    if (stack.length) {
      const p = power(stack[stack.length - 1].start, start, end, n);
      while (stack.length > 1 && stack[stack.length - 2].power > p) mergeTop();
      stack[stack.length - 1].power = p;
    }
    stack.push({ start, end });
    start = end;
  }
  while (stack.length > 1) mergeTop();

  function mergeTop() {
    const r = stack.pop(),
      l = stack[stack.length - 1];
    merge(a, l.start, r.start, r.end, cmp);
    l.end = r.end;
  }
}

// The first binary digit in which the midpoints of two runs,
// as fractions of n, are different.
function power(start1, start2, end2, n) {
  let x = start1 + start2,
    y = start2 + end2,
    p = 0;
  for (;;) {
    p++;
    if (x >= n) {
      x -= n;
      y -= n;
    } else if (y >= n) return p;
    x *= 2;
    y *= 2;
  }
}

// A run goes up, or strictly down; then it is turned around.
function endOfRun(a, lo, cmp) {
  let i = lo + 1;
  if (i >= a.length) return a.length;
  if (cmp(a[i], a[i - 1]) < 0) {
    for (i++; i < a.length && cmp(a[i], a[i - 1]) < 0;) i++;
    for (let l = lo, r = i - 1; l < r; l++, r--) [a[l], a[r]] = [a[r], a[l]];
  } else {
    for (i++; i < a.length && cmp(a[i], a[i - 1]) >= 0;) i++;
  }
  return i;
}

function merge(a, lo, mid, hi, cmp) {
  const l = a.slice(lo, mid),
    r = a.slice(mid, hi);
  let i = 0,
    j = 0,
    k = lo;
  while (i < l.length && j < r.length) a[k++] = cmp(r[j], l[i]) < 0 ? r[j++] : l[i++];
  while (i < l.length) a[k++] = l[i++];
  while (j < r.length) a[k++] = r[j++];
}
