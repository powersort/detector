// name: a merge policy of your own
// Merges the last two runs as long as this says so. Which known policy is it?
const mergeNow = (stack) => {
  const y = stack[stack.length - 2],
    z = stack[stack.length - 1];
  return length(y) < 2 * length(z);
};
const length = (run) => run.end - run.start;

function sort(a, cmp) {
  const stack = [];
  for (let start = 0; start < a.length;) {
    const end = endOfRun(a, start, cmp);
    stack.push({ start, end });
    while (stack.length > 1 && mergeNow(stack)) mergeTop();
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

function endOfRun(a, lo, cmp) {
  let i = lo + 1;
  while (i < a.length && cmp(a[i], a[i - 1]) >= 0) i++;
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
