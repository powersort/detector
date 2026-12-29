/* SPDX-FileCopyrightText: 1996 Institut National de Recherche en Informatique et en Automatique
 * SPDX-License-Identifier: LGPL-2.1-only WITH OCaml-LGPL-linking-exception
 *
 * Follows stdlib/list.ml and stdlib/array.ml of OCaml.
 * Translated to JavaScript for the Powersort detector in December 2026, so that it asks the same questions in the same
 * order. */
(function (root) {
  'use strict';
  const SD = (root.SD = root.SD || {}),
    M = SD.merge,
    swap = SD.heap.swap;
  const C = (SD.copyleft = SD.copyleft || {});

  /* List.sort = List.stable_sort */
  C.ocamlList = function (a, cmp) {
    const three = (x1, x2, x3, s) => {
      const le = (x, y) => (s ? cmp(x, y) <= 0 : cmp(x, y) > 0);
      return le(x1, x2)
        ? le(x2, x3)
          ? [x1, x2, x3]
          : le(x1, x3)
            ? [x1, x3, x2]
            : [x3, x1, x2]
        : le(x1, x3)
          ? [x2, x1, x3]
          : le(x2, x3)
            ? [x2, x3, x1]
            : [x3, x2, x1];
    };
    const go = (lo, n, up) => {
      // up: sort, else rev_sort
      if (n < 2) return a.slice(lo, lo + n);
      if (n === 2) {
        const x = a[lo],
          y = a[lo + 1];
        return (up ? cmp(x, y) <= 0 : cmp(x, y) > 0) ? [x, y] : [y, x];
      }
      if (n === 3) return three(a[lo], a[lo + 1], a[lo + 2], up);
      const n1 = n >> 1,
        s1 = go(lo, n1, !up),
        s2 = go(lo + n1, n - n1, !up),
        out = [];
      let i = 0,
        j = 0;
      while (i < s1.length && j < s2.length)
        out.push((up ? cmp(s1[i], s2[j]) > 0 : cmp(s1[i], s2[j]) <= 0) ? s1[i++] : s2[j++]);
      while (i < s1.length) out.push(s1[i++]);
      while (j < s2.length) out.push(s2[j++]);
      return out.reverse();
    };
    return go(0, a.length, true);
  };

  /* Array.stable_sort: the right half first */
  C.ocamlStable = function (a, cmp) {
    const ask = M.left(cmp);
    (function go(lo, hi) {
      const n = hi - lo;
      if (n <= 5) return void M.insertion(a, lo, hi, ask);
      const mid = lo + (n >> 1);
      go(mid, hi);
      go(lo, mid);
      M.merge(a, lo, mid, hi, ask);
    })(0, a.length);
  };

  /* Array.sort: a heap in which every element has three children */
  C.ocamlArray = function (a, cmp) {
    const l = a.length,
      son = (m, i) => {
        const c = 3 * i + 1;
        if (c + 2 < m) {
          let x = c;
          if (cmp(a[c], a[c + 1]) < 0) x = c + 1;
          if (cmp(a[x], a[c + 2]) < 0) x = c + 2;
          return x;
        }
        if (c + 1 < m && cmp(a[c], a[c + 1]) < 0) return c + 1;
        return c < m ? c : -1;
      };
    for (let i = Math.floor((l + 1) / 3) - 1; i >= 0; i--) {
      const e = a[i];
      let k = i;
      for (;;) {
        const j = son(l, k);
        if (j < 0) break;
        if (cmp(a[j], e) > 0) {
          a[k] = a[j];
          k = j;
        } else break;
      }
      a[k] = e;
    }
    for (let i = l - 1; i >= 2; i--) {
      const e = a[i];
      a[i] = a[0];
      let k = 0;
      for (;;) {
        const j = son(i, k);
        if (j < 0) break;
        a[k] = a[j];
        k = j;
      }
      while (k > 0) {
        const f = Math.floor((k - 1) / 3);
        if (cmp(a[f], e) < 0) {
          a[k] = a[f];
          k = f;
        } else break;
      }
      a[k] = e;
    }
    if (l > 1) swap(a, 0, 1);
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = SD;
})(typeof window !== 'undefined' ? window : globalThis);
