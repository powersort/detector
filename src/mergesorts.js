/* Merge sorts that do not decide by run lengths: general ones with a few settings, which already are the merge sorts of
 * many standard libraries, and then ports of the more special ones, with the questions of the originals, in their
 * order. */
(function (root) {
  'use strict';
  const SD = (root.SD = root.SD || {}),
    T = SD.tim;
  const M = (SD.merge = {});

  /* insertion sort of a[lo..hi), a[lo..start) being sorted: from the right, one after the other. ask(p, q): is p < q
   * for p on the right of q? */
  const right = (M.right = (cmp) => (p, q) => cmp(p, q) < 0),
    left = (M.left = (cmp) => (p, q) => cmp(q, p) > 0); // cmp(right, left) < 0, or cmp(left, right) > 0
  M.insertion = function (a, lo, hi, ask, start) {
    for (let i = start === undefined ? lo + 1 : start; i < hi; i++) {
      const p = a[i];
      let j = i;
      while (j > lo && ask(p, a[j - 1])) {
        a[j] = a[j - 1];
        j--;
      }
      a[j] = p;
    }
  };
  /* merge a[lo..mid) and a[mid..hi): the right element goes first only if ask(right, left) */
  M.merge = function (a, lo, mid, hi, ask) {
    const b = a.slice(lo, hi),
      m = mid - lo,
      e = hi - lo;
    let i = 0,
      j = m,
      k = lo;
    while (i < m && j < e) a[k++] = ask(b[j], b[i]) ? b[j++] : b[i++];
    while (i < m) a[k++] = b[i++];
    while (j < e) a[k++] = b[j++];
  };
  M.mergeBack = function (a, lo, mid, hi, ask) {
    const b = a.slice(lo, hi),
      m = mid - lo;
    let i = m - 1,
      j = hi - lo - 1,
      k = hi - 1;
    while (i >= 0 && j >= m) a[k--] = ask(b[j], b[i]) ? b[i--] : b[j--];
    while (i >= 0) a[k--] = b[i--];
    while (j >= m) a[k--] = b[j--];
  };

  /* two sorted lists into one: an element of r goes first only if it is smaller. left(x, k): x is the k-th element that
   * is left over once the other list is used up */
  M.join = (cmp, l, r, left) => {
    const out = [];
    let i = 0,
      j = 0;
    while (i < l.length && j < r.length) out.push(cmp(l[i], r[j]) > 0 ? r[j++] : l[i++]);
    const rest = i < l.length ? l.slice(i) : r.slice(j);
    if (left) rest.forEach((x, k) => left(x, k + 1));
    return out.concat(rest);
  };
  /* for that: every 256th of them is compared with itself */
  M.every256 = (cmp) => (x, k) => k % 256 || cmp(x, x);

  /* from the bottom up, starting with sorted blocks of w. sorted: look first whether there is anything to merge */
  M.bottomUp = (block, side, sorted) =>
    function (a, cmp) {
      const n = a.length,
        ask = side(cmp);
      let w = block;
      if (w > 1) for (let i = 0; i < n; i += w) M.insertion(a, i, Math.min(n, i + w), ask);
      for (; w < n; w *= 2)
        for (let lo = 0; lo + w < n; lo += 2 * w)
          if (!sorted || ask(a[lo + w], a[lo + w - 1])) M.merge(a, lo, lo + w, Math.min(n, lo + 2 * w), ask);
    };
  /* from the top down. small: up to this length insertion sort */
  M.topDown = (small, side, sorted) =>
    function (a, cmp) {
      const ask = side(cmp);
      (function go(lo, hi) {
        const n = hi - lo;
        if (n <= small) return void M.insertion(a, lo, hi, ask);
        if (n < 2) return;
        const mid = lo + (n >> 1);
        go(lo, mid);
        go(mid, hi);
        if (!sorted || ask(a[mid], a[mid - 1])) M.merge(a, lo, mid, hi, ask);
      })(0, a.length);
    };

  M.glibc = M.topDown(1, left); // glibc qsort (msort.c); V8 TypedArray.prototype.sort; Ruby on glibc
  M.javaLegacy = M.topDown(6, left, true); // java.util.Arrays.legacyMergeSort, before Java 7
  M.coreJs = M.topDown(7, left); // core-js internals/array-sort.js
  M.webkitOld = M.bottomUp(1, right); // JavaScriptCore until 2023
  M.webkit2024 = M.bottomUp(4, right, true); // JavaScriptCore 2024
  /* Firefox. small: 8, or 23 for arrays until version 115, 7 for typed arrays until then */
  M.spiderMonkey = (small) => (a, cmp) =>
    a.length <= small ? M.insertion(a, 0, a.length, left(cmp)) : M.bottomUp(4, left, true)(a, cmp);
  M.nim = function (a, cmp) {
    const n = a.length,
      ask = left(cmp);
    for (let s = 1; s < n; s *= 2)
      for (let m = n - 1 - s; m >= 0; m -= 2 * s) {
        const lo = Math.max(m - s + 1, 0);
        if (ask(a[m + 1], a[m])) M.merge(a, lo, m + 1, m + s + 1, ask);
      }
  };

  /* Microsoft STL, _Insertion_sort_unchecked: asks first whether the element belongs to the very front, and needs no guard
   * then. GCC asks the same */
  M.guarded = function (a, lo, hi, cmp) {
    for (let i = lo + 1; i < hi; i++) {
      const p = a[i];
      let j = i;
      if (cmp(p, a[lo]) < 0) j = lo;
      else while (cmp(p, a[j - 1]) < 0) j--;
      for (let k = i; k > j; k--) a[k] = a[k - 1];
      a[j] = p;
    }
  };
  /* libc++. small: 128 for types that can simply be copied, else 0 */
  M.libcxxStable = (small) =>
    function (a, cmp) {
      const ask = right(cmp);
      (function go(lo, hi, moving) {
        const n = hi - lo;
        if (n < 2) return;
        if (n === 2 || n <= (moving ? 8 : small)) return void M.insertion(a, lo, hi, ask);
        const mid = lo + (n >> 1);
        go(lo, mid, !moving);
        go(mid, hi, !moving);
        M.merge(a, lo, mid, hi, ask);
      })(0, a.length, false);
    };

  /* Go: sort.Stable, slices.SortStableFunc: blocks of 20 and SymMerge (Kim and Kutzner) */
  M.go = function (a, cmp) {
    const n = a.length,
      ask = right(cmp),
      swap = (i, j) => {
        const t = a[i];
        a[i] = a[j];
        a[j] = t;
      };
    const rotate = (lo, mid, hi) => {
      const b = a.slice(mid, hi).concat(a.slice(lo, mid));
      for (let i = 0; i < b.length; i++) a[lo + i] = b[i];
    };
    const sym = (lo, m, hi) => {
      if (m - lo === 1) {
        let i = m,
          j = hi;
        while (i < j) {
          const h = (i + j) >> 1;
          if (cmp(a[h], a[lo]) < 0) i = h + 1;
          else j = h;
        }
        for (let k = lo; k < i - 1; k++) swap(k, k + 1);
        return;
      }
      if (hi - m === 1) {
        let i = lo,
          j = m;
        while (i < j) {
          const h = (i + j) >> 1;
          if (!(cmp(a[m], a[h]) < 0)) i = h + 1;
          else j = h;
        }
        for (let k = m; k > i; k--) swap(k, k - 1);
        return;
      }
      const mid = (lo + hi) >> 1,
        nn = mid + m;
      let s, r;
      if (m > mid) {
        s = nn - hi;
        r = mid;
      } else {
        s = lo;
        r = m;
      }
      const p = nn - 1;
      while (s < r) {
        const c = (s + r) >> 1;
        if (!(cmp(a[p - c], a[c]) < 0)) s = c + 1;
        else r = c;
      }
      const e = nn - s;
      if (s < m && m < e) rotate(s, m, e);
      if (lo < s && s < mid) sym(lo, s, mid);
      if (mid < e && e < hi) sym(mid, e, hi);
    };
    let w = 20;
    for (let i = 0; i < n; i += w) M.insertion(a, i, Math.min(n, i + w), ask);
    for (; w < n; w *= 2) for (let i = 0; i + w < n; i += 2 * w) sym(i, i + w, Math.min(n, i + 2 * w));
  };

  /* Tcl's lsort: lists that come one by one and are merged like the carries of a binary counter.
   * left: as in M.join, for the last merge. With M.every256 it is Linux's list_sort until 5.1 */
  M.tcl = (left) =>
    function (a, cmp) {
      const sub = [];
      for (const x of a) {
        let e = [x],
          j = 0;
        for (; sub[j]; j++) {
          e = M.join(cmp, sub[j], e);
          sub[j] = null;
        }
        sub[j] = e;
      }
      let e = [];
      sub.forEach((s, j) => {
        if (s) e = M.join(cmp, s, e, j === sub.length - 1 && left && left(cmp));
      });
      return e;
    };

  /* Haskell: Data.List.sortBy. The lists are lazy: a merge asks only when somebody wants to see its next element.
   * A lazy list is a function that gives null or [head, tail], and works only once. */
  const lazy = (f) => {
      let v,
        done = false;
      return () => {
        if (!done) {
          v = f();
          f = null;
          done = true;
        }
        return v;
      };
    },
    NIL = () => null,
    list = (xs, i) => lazy(() => (i < xs.length ? [xs[i], list(xs, i + 1)] : null)),
    cons = (x, t) => () => [x, t];
  M.haskell = (version) =>
    function (a, cmp) {
      const n = a.length,
        gt = (x, y) => cmp(x, y) > 0;
      const merge = (as, bs) => () => {
        const x = as();
        if (!x) return bs();
        const y = bs();
        if (!y) return x;
        return gt(x[0], y[0]) ? [y[0], lazy(merge(as, y[1]))] : [x[0], lazy(merge(x[1], bs))];
      };
      const merge3 = (as, bs, cs) => () => {
        const x = as();
        if (!x) return merge(bs, cs)();
        const y = bs();
        if (!y) return merge(as, cs)();
        return (gt(x[0], y[0]) ? merge3X(y[0], as, y[1], cs) : merge3X(x[0], x[1], bs, cs))();
      };
      const merge3X = (x, as, bs, cs) => () => {
        const c = cs();
        if (!c) return [x, lazy(merge(as, bs))];
        return gt(x, c[0]) ? [c[0], lazy(merge3X(x, as, bs, c[1]))] : [x, lazy(merge3(as, bs, cs))];
      };
      const merge3Y = (as, y, bs, cs) => () => {
        const x = as();
        if (!x) return [y, lazy(merge(bs, cs))];
        return gt(x[0], y) ? [y, lazy(merge3(as, bs, cs))] : [x[0], lazy(merge3Y(x[1], y, bs, cs))];
      };
      const merge4 = (as, bs, cs, ds) => () => {
        const x = as();
        if (!x) return merge3(bs, cs, ds)();
        const y = bs();
        if (!y) return merge3(as, cs, ds)();
        return (gt(x[0], y[0]) ? merge4X(y[0], as, y[1], cs, ds) : merge4X(x[0], x[1], bs, cs, ds))();
      };
      const merge4X = (x, as, bs, cs, ds) => () => {
        const c = cs();
        if (!c) return merge3X(x, as, bs, ds)();
        const d = ds();
        if (!d) return merge3X(x, as, bs, cs)();
        return (gt(c[0], d[0]) ? merge4XY(x, as, bs, d[0], cs, d[1]) : merge4XY(x, as, bs, c[0], c[1], ds))();
      };
      const merge4Y = (as, bs, y, cs, ds) => () => {
        const p = as();
        if (!p) return merge3Y(bs, y, cs, ds)();
        const q = bs();
        if (!q) return merge3Y(as, y, cs, ds)();
        return (gt(p[0], q[0]) ? merge4XY(q[0], as, q[1], y, cs, ds) : merge4XY(p[0], p[1], bs, y, cs, ds))();
      };
      const merge4XY = (x, as, bs, y, cs, ds) => () =>
        gt(x, y) ? [y, lazy(merge4X(x, as, bs, cs, ds))] : [x, lazy(merge4Y(as, bs, y, cs, ds))];
      const now = (l) => {
        l = lazy(l);
        l();
        return l;
      }; // the bang patterns: a merge asks its first question at once
      const runs = (i) =>
        lazy(() => {
          if (i >= n) return [NIL, NIL];
          if (i + 1 >= n) return [list([a[i]], 0), NIL];
          const r = [a[i], a[i + 1]];
          let j = i + 2;
          if (gt(a[i], a[i + 1])) {
            while (j < n && gt(a[j - 1], a[j])) r.push(a[j++]);
            r.reverse();
          } else while (j < n && !gt(a[j - 1], a[j])) r.push(a[j++]);
          return [list(r, 0), runs(j)];
        });
      const pairs = (xs) =>
        lazy(() => {
          const x = xs();
          if (!x) return null;
          const y = x[1]();
          if (!y) return x;
          return [now(merge(x[0], y[0])), pairs(y[1])];
        });
      const fours = (xs) =>
        lazy(() => {
          const L = [];
          let t = xs;
          while (L.length < 7) {
            const c = t();
            if (!c) break;
            L.push(c);
            t = c[1];
          }
          const h = L.map((c) => c[0]),
            one = (l) => [lazy(l), NIL];
          switch (L.length) {
            case 0:
              return null;
            case 1:
              return [h[0], NIL];
            case 2:
              return one(merge(h[0], h[1]));
            case 3:
              return one(merge3(h[0], h[1], h[2]));
            case 5:
              return [lazy(merge(h[0], h[1])), () => one(merge3(h[2], h[3], h[4]))];
            case 6:
              return [lazy(merge3(h[0], h[1], h[2])), () => one(merge3(h[3], h[4], h[5]))];
            default:
              return [now(merge4(h[0], h[1], h[2], h[3])), fours(L[3][1])];
          }
        });
      let l;
      if (version === 'new' && n <= 4) {
        const e = a.map((x) => list([x], 0));
        l =
          n < 2
            ? list(a, 0)
            : n === 2
              ? merge(e[0], e[1])
              : n === 3
                ? merge3(e[0], e[1], e[2])
                : merge4(e[0], e[1], e[2], e[3]);
      } else {
        let xs = runs(0);
        for (;;) {
          const x = xs();
          if (!x[1]()) {
            l = x[0];
            break;
          }
          xs = version === 'new' ? fours(xs) : pairs(xs);
        }
      }
      const out = [];
      for (let c = l(); c; c = c[1]()) out.push(c[0]);
      return out;
    };

  if (typeof module !== 'undefined' && module.exports) module.exports = SD;
})(typeof window !== 'undefined' ? window : globalThis);
