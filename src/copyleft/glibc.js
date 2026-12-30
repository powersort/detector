/* SPDX-FileCopyrightText: 1991-2022 Free Software Foundation, Inc.
 * SPDX-License-Identifier: LGPL-2.1-or-later
 *
 * Follows stdlib/qsort.c of glibc 2.36, written by Douglas C. Schmidt.
 * Translated to JavaScript for the Powersort detector in December 2026, so that it asks the same questions in the same
 * order. */
(function (root) {
  'use strict';
  const SD = (root.SD = root.SD || {}),
    swap = SD.heap.swap;
  const C = (SD.copyleft = SD.copyleft || {});

  /* _quicksort, for arrays that are too large for the merge sort. Many programs have a copy of it */
  C.glibcQuick = function (a, cmp) {
    const n = a.length,
      lt = (i, j) => cmp(a[i], a[j]) < 0;
    if (!n) return;
    if (n > 4) {
      let lo = 0,
        hi = n - 1;
      const st = [[0, -1]];
      while (st.length) {
        let mid = lo + ((hi - lo) >> 1);
        if (lt(mid, lo)) swap(a, mid, lo);
        if (lt(hi, mid)) {
          swap(a, mid, hi);
          if (lt(mid, lo)) swap(a, mid, lo);
        }
        let l = lo + 1,
          r = hi - 1;
        do {
          while (lt(l, mid)) l++;
          while (lt(mid, r)) r--;
          if (l < r) {
            swap(a, l, r);
            if (mid === l) mid = r;
            else if (mid === r) mid = l;
            l++;
            r--;
          } else if (l === r) {
            l++;
            r--;
            break;
          }
        } while (l <= r);
        const small = (x) => x >= 0 && x <= 4,
          L = r - lo,
          R = hi - l,
          sl = small(L),
          sr = small(R); // sizes are unsigned: a negative one counts as large
        if (sl) {
          if (sr) [lo, hi] = st.pop();
          else lo = l;
        } else if (sr) hi = r;
        else if (L > R) {
          st.push([lo, r]);
          lo = l;
        } else {
          st.push([l, hi]);
          hi = r;
        }
      }
    }
    let m = 0;
    for (let i = 1; i <= Math.min(n - 1, 4); i++) if (lt(i, m)) m = i;
    if (m) swap(a, m, 0);
    for (let i = 2; i < n; i++) {
      const v = a[i];
      let j = i - 1;
      while (cmp(v, a[j]) < 0) {
        a[j + 1] = a[j];
        j--;
      }
      a[j + 1] = v;
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = SD;
})(typeof window !== 'undefined' ? window : globalThis);
