/* SPDX-FileCopyrightText: Hare authors <https://harelang.org>
 * SPDX-License-Identifier: MPL-2.0
 *
 * Follows sort/sort.ha of the standard library of Hare.
 * Translated to JavaScript for the Powersort detector in December 2026, so that it asks the same questions in the same
 * order. */
(function (root) {
  'use strict';
  const SD = (root.SD = root.SD || {}),
    T = SD.tim,
    W = SD.power;
  const C = (SD.copyleft = SD.copyleft || {});

  /* sort::sort. The merge asks whether the left element is smaller, and takes the right one if it is not */
  C.hare = function (a, cmp) {
    const n = a.length,
      ins = (lo, hi) => T.binaryInsertion(a, lo, hi, lo, cmp);
    if (n < 256) return void ins(0, n);
    const merge = (lo, mid, hi) => {
      const b = a.slice(lo, mid),
        m = mid - lo;
      let i = 0,
        j = mid,
        k = lo;
      while (i < m && j < hi) a[k++] = cmp(b[i], a[j]) < 0 ? b[i++] : a[j++];
      while (i < m) a[k++] = b[i++];
    };
    const S = W.stack('powersort', n, merge);
    for (let lo = 0; lo < n;) {
      let len = W.runLR(a, lo, n, cmp);
      if (len < 24) {
        len = Math.min(24, n - lo);
        ins(lo, lo + len);
      }
      S.found(lo, lo + len);
      lo += len;
    }
    S.finish();
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = SD;
})(typeof window !== 'undefined' ? window : globalThis);
