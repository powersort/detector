// name: merge sort from the top down
function sort(a, cmp) {
  if (a.length < 2) return a;
  const mid = a.length >> 1;
  const l = sort(a.slice(0, mid), cmp);
  const r = sort(a.slice(mid), cmp);
  const out = [];
  let i = 0,
    j = 0;
  while (i < l.length && j < r.length) out.push(cmp(l[i], r[j]) <= 0 ? l[i++] : r[j++]);
  return out.concat(l.slice(i), r.slice(j));
}
