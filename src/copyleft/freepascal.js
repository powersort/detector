/* SPDX-FileCopyrightText: 1999-2019 by the Free Pascal development team
 * SPDX-License-Identifier: LGPL-2.0-or-later WITH Independent-modules-exception
 *
 * Follows rtl/inc/sortbase.pp of Free Pascal.
 * Translated to JavaScript for the Powersort detector in December 2026, so that it asks the same questions in the same
 * order. */
(function (root) {
  'use strict';
  const SD = (root.SD = root.SD || {}),
    swap = SD.heap.swap;
  const C = (SD.copyleft = SD.copyleft || {});

  /* TList.Sort, TStringList.CustomSort. The pivot is always the first one in a question */
  C.freepascal = function (a, cmp) {
    if (a.length < 2) return;
    (function go(l, r) {
      do {
        let i = l,
          j = r;
        const p = a[l + ((r - l) >> 1)];
        do {
          while (cmp(p, a[i]) > 0) i++;
          while (cmp(p, a[j]) < 0) j--;
          if (i <= j) swap(a, i++, j--);
        } while (i <= j);
        if (j >= l && j - l < r - i) {
          if (l < j) go(l, j);
          l = i;
        } else {
          if (i < r) go(i, r);
          r = j;
        }
      } while (l < r);
    })(0, a.length - 1);
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = SD;
})(typeof window !== 'undefined' ? window : globalThis);
