/* SPDX-FileCopyrightText: 1991-2008 by Larry Wall and others
 * SPDX-License-Identifier: Artistic-1.0-Perl OR GPL-1.0-or-later
 *
 * Follows pp_sort.c of Perl. The merge sort is by Peter M. McIlroy, its integration into Perl by John P. Linderman.
 * Translated to JavaScript for the Powersort detector in December 2026, so that it asks the same questions in the same
 * order. */
(function (root) {
  'use strict';
  const SD = (root.SD = root.SD || {}),
    T = SD.tim;
  const C = (SD.copyleft = SD.copyleft || {});

  /* finds runs that go up or down (dynprep), and merges them in halves by their number, with galloping */
  C.perl = function (a, cmp) {
    const n = a.length,
      runs = [];
    if (n < 2) return;
    let b = 0,
      sense = cmp(a[0], a[1]) > 0;
    const same = (p) => cmp(a[p - 1], a[p]) > 0 === sense;
    while (b < n) {
      let p = b + 2,
        t = p,
        r;
      while (++p < n) {
        if (cmp(a[t], a[p]) > 0 !== sense) break;
        t = ++p;
      }
      let q = b;
      do {
        p = r = b + 16;
        if (r >= t) p = r = t;
        else {
          while (same(p) && (p -= 2) > q);
          if (p <= q) {
            p = q = r;
            while ((p += 2) < t && same(p)) q = p;
            r = p = q + 2;
          }
        }
        if (q > b) {
          let keep = p;
          p = q += 2;
          if (p === t && t + 1 === n && same(p)) keep = r = p = q = n;
          runs.push([b, p]);
          if (sense) T.reverse(a, b, p);
          p = keep;
        }
        while (q < p) {
          runs.push([q, q + 2]);
          if (sense) {
            const c = a[q];
            a[q] = a[q + 1];
            a[q + 1] = c;
          }
          q += 2;
        }
        b = p;
        if (b === t && t + 1 === n) {
          runs.push([b, b + 1]);
          b++;
        }
        q = r;
      } while (b < t);
      sense = !sense;
    }
    const merge = (lo, mid, hi) => {
      let f1 = lo,
        f2 = mid;
      const out = [];
      while (f1 < mid && f2 < hi) {
        let q, bb, t, s;
        const second = cmp(a[f1], a[f2]) <= 0;
        if (second) {
          q = a[f2];
          bb = f1;
          t = mid;
          s = -1;
        } else {
          q = a[f1];
          bb = f2;
          t = hi;
          s = 0;
        }
        for (let i = 1, run = 0; ;) {
          let p = bb + i;
          if (p >= t) {
            p = t - 1;
            if (p > bb && cmp(q, a[p]) <= s) t = p;
            else bb = p;
            break;
          }
          if (cmp(q, a[p]) <= s) {
            t = p;
            break;
          }
          bb = p;
          if (++run >= 6) i += i;
        }
        bb++;
        while (bb < t) {
          const p = bb + ((t - bb - 1) >> 1);
          if (cmp(q, a[p]) <= s) t = p;
          else bb = p + 1;
        }
        if (second) {
          while (f1 < t) out.push(a[f1++]);
          out.push(a[f2++]);
        } else {
          while (f2 < t) out.push(a[f2++]);
          out.push(a[f1++]);
        }
      }
      while (f1 < mid) out.push(a[f1++]);
      while (f2 < hi) out.push(a[f2++]);
      for (let i = 0; i < out.length; i++) a[lo + i] = out[i];
    };
    (function go(i, j) {
      if (j - i < 2) return;
      const k = j - ((j - i) >> 1);
      go(i, k);
      go(k, j);
      merge(runs[i][0], runs[k][0], runs[j - 1][1]);
    })(0, runs.length);
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = SD;
})(typeof window !== 'undefined' ? window : globalThis);
