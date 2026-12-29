/* SPDX-FileCopyrightText: 2000 Jon Griffiths and the Wine project authors
 * SPDX-License-Identifier: LGPL-2.1-or-later
 *
 * Follows dlls/msvcrt/misc.c of Wine.
 * Translated to JavaScript for the Powersort detector in December 2026, so that it asks the same questions in the same
 * order. */
(function (root) {
  'use strict';
  const SD = (root.SD = root.SD || {}),
    swap = SD.heap.swap;
  const C = (SD.copyleft = SD.copyleft || {});

  /* qsort and qsort_s. They do what Microsoft’s C library does */
  C.msvcrt = function (a, cmp) {
    if (a.length < 2) return;
    const st = [[0, a.length - 1]],
      gt = (i, j) => cmp(a[i], a[j]) > 0;
    while (st.length) {
      const [beg, end] = st.pop();
      if (end - beg < 8) {
        for (let e = end; e > beg; e--) {
          let max = beg;
          for (let i = beg + 1; i <= e; i++) if (gt(i, max)) max = i;
          swap(a, e, max);
        }
        continue;
      }
      let lo = beg,
        hi = end,
        med = lo + ((hi - lo + 1) >> 1);
      if (gt(lo, med)) swap(a, lo, med);
      if (gt(lo, hi)) swap(a, lo, hi);
      if (gt(med, hi)) swap(a, med, hi);
      lo++;
      hi--;
      for (;;) {
        while (lo <= hi) {
          if (lo !== med && gt(lo, med)) break;
          lo++;
        }
        while (med !== hi) {
          if (cmp(a[hi], a[med]) <= 0) break;
          hi--;
        }
        if (hi < lo) break;
        swap(a, lo, hi);
        if (hi === med) med = lo;
        lo++;
        hi--;
      }
      while (hi > beg) {
        if (hi !== med && cmp(a[hi], a[med]) !== 0) break;
        hi--;
      }
      if (hi - beg >= end - lo) {
        st.push([beg, hi]);
        if (lo < end) st.push([lo, end]);
      } else {
        if (lo < end) st.push([lo, end]);
        st.push([beg, hi]);
      }
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = SD;
})(typeof window !== 'undefined' ? window : globalThis);
