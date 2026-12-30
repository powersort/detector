// name: something unusual
// A merge sort that cuts its input into thirds.
function sort(a, cmp) {
  const n = a.length;
  if (n < 2) return a;
  const third = Math.ceil(n / 3);
  const l = sort(a.slice(0, third), cmp);
  const m = sort(a.slice(third, 2 * third), cmp);
  const r = sort(a.slice(2 * third), cmp);
  return merge(l, merge(m, r, cmp), cmp);
}

function merge(l, r, cmp) {
  const out = [];
  let i = 0,
    j = 0;
  while (i < l.length && j < r.length) out.push(cmp(r[j], l[i]) < 0 ? r[j++] : l[i++]);
  return out.concat(l.slice(i), r.slice(j));
}
