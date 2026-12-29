/* Sorts of programs under the GNU GPL. They are written from a description of the method, which stands above each of them,
 * and not from the source code of those programs: how a program works is free, only its text is not. Whether they ask
 * the same questions as the programs is tested like everywhere else (eval/originals.md). */
(function (root) {
  'use strict';
  const SD = (root.SD = root.SD || {}),
    M = SD.merge,
    H = SD.heap,
    F = SD.families,
    swap = H.swap;
  const D = (SD.described = {});

  /* the place of the median of a[x], a[y], a[z]. Ask about x and y first, then about z and the larger one of the two if
   * they are in order. If they are not: about z and y (algs4), or about x and z (GCC) */
  const median = (before, a, x, y, z, xz) => {
    if (before(a[x], a[y])) return before(a[y], a[z]) ? y : before(a[x], a[z]) ? z : x;
    if (xz) return before(a[x], a[z]) ? x : before(a[y], a[z]) ? z : y;
    return before(a[z], a[y]) ? y : before(a[z], a[x]) ? z : x;
  };

  /* GCC, std::sort. Introsort (Musser 1997): quicksort for parts of more than 16 elements, the right part first; heapsort
   * for a part that is 2⌊lg n⌋ levels deep; and one insertion sort of everything at the end.
   * Pivot: the median of the second, the middle and the last element. It changes places with the first one.
   * Partitioning: look for an element that is not smaller than the pivot from the second one on, and for one that is not
   * larger from the end. They change places, and so on until the two pointers meet.
   * Insertion sort: the first 16 elements ask at once whether they belong to the very front. Behind them, an element
   * cannot get there any more, and just goes to the left until it stands right. */
  D.gccSort = function (a, cmp) {
    const before = (p, q) => cmp(p, q) < 0,
      n = a.length,
      parts = [[0, n, 2 * (31 - Math.clz32(n))]];
    while (parts.length) {
      const [lo, hi, levels] = parts.pop();
      if (hi - lo <= 16) continue;
      if (!levels) {
        H.msvc(a, lo, hi, cmp);
        continue;
      }
      swap(a, lo, median(before, a, lo + 1, (lo + hi) >> 1, hi - 1, true));
      const pivot = a[lo];
      let l = lo + 1,
        r = hi - 1;
      for (;;) {
        while (before(a[l], pivot)) l++;
        while (before(pivot, a[r])) r--;
        if (l >= r) break;
        swap(a, l++, r--);
      }
      parts.push([lo, l, levels - 1], [l, hi, levels - 1]);
    }
    M.guarded(a, 0, Math.min(n, 16), cmp);
    M.insertion(a, 0, n, M.right(cmp), 16);
  };

  /* GCC, std::stable_sort, if there is memory for half of the elements. First the left half, which has one element more if
   * n is odd, then the right half: insertion sort of blocks of 7 that asks at once about the front, then merges of
   * neighbors from left to right, each time twice as long. At the end the halves are merged: from the smallest elements
   * on if the left half is not the longer one, otherwise from the largest ones on. */
  D.gccStable = function (a, cmp) {
    const n = a.length,
      mid = n - (n >> 1),
      ask = M.right(cmp);
    const half = (lo, hi) => {
      for (let at = lo; at < hi; at += 7) M.guarded(a, at, Math.min(at + 7, hi), cmp);
      for (let w = 7; w < hi - lo; w *= 2)
        for (let at = lo; at + w < hi; at += 2 * w) M.merge(a, at, at + w, Math.min(at + 2 * w, hi), ask);
    };
    half(0, mid);
    half(mid, n);
    (2 * mid <= n ? M.merge : M.mergeBack)(a, 0, mid, n, ask);
  };

  /* Linux, list_sort since 5.2. The elements come one by one and wait in sorted lists of 1, 2, 4, … elements. Two lists
   * of the same length w are merged as soon as w newer elements have come, so that no merge is more uneven than 2 : 1. At
   * the end all lists are merged, from the newest to the oldest. An element of the newer list goes first only if it is
   * smaller.
   * calls: until 7.0, the very last merge also asks about every 256th element that is left over, and itself. This lets
   * the program that sorts do something else in between */
  D.linuxList = (calls) =>
    function (a, cmp) {
      const lists = [];
      for (const x of a) {
        let i = lists.length - 1,
          newer = 1;
        while (i > 0 && !(lists[i].length === newer && lists[i - 1].length === newer)) newer += lists[i--].length;
        if (i > 0) lists.splice(i - 1, 2, M.join(cmp, lists[i - 1], lists[i]));
        lists.push([x]);
      }
      let all = lists.pop() || [];
      while (lists.length > 1) all = M.join(cmp, lists.pop(), all);
      return lists.length ? M.join(cmp, lists[0], all, calls && M.every256(cmp)) : all;
    };

  /* Linux, sort since 5.2. Heapsort from the bottom up (Wegener 1993): an element sinks to a leaf before anybody asks
   * about it, always to the larger child, to the left one if they are equal, and to an only child without a question.
   * Then it climbs up again past all elements that are not larger. The heap is made from the last parent to the root. Then
   * the largest element, the root, and the last one change places, again and again.
   * two: since 6.9, elements sink to the right one of two equal children, and the two largest elements go at once as long
   * as there are more than three: the root, and the larger one of its children, the right one if they are equal. What
   * comes to the place of the child sinks first, then what came to the root. The last two elements are compared with each
   * other. */
  D.linuxHeap = (two) =>
    function (a, cmp) {
      let n = a.length;
      const up = (i) => (i - 1) >> 1,
        right = (l) => (two ? cmp(a[l], a[l + 1]) <= 0 : cmp(a[l], a[l + 1]) < 0);
      const sink = (top) => {
        let i = top;
        for (let l = 2 * i + 1; l < n; l = 2 * i + 1) i = l + 1 < n && right(l) ? l + 1 : l;
        while (i !== top && cmp(a[top], a[i]) >= 0) i = up(i);
        let x = a[top];
        for (; i !== top; i = up(i)) [a[i], x] = [x, a[i]];
        a[top] = x;
      };
      for (let i = n >> 1; i > 0;) sink(--i);
      while (n > (two ? 3 : 1)) {
        swap(a, 0, --n);
        if (two) {
          const child = right(1) ? 2 : 1;
          swap(a, child, --n);
          sink(child);
        }
        sink(0);
      }
      if (two && n > 1) swap(a, 0, --n);
      if (two && n === 2 && cmp(a[0], a[1]) > 0) swap(a, 0, 1);
    };

  /* dietlibc, qsort. Quicksort down to single elements, the left part first. The pivot is the last element, after it
   * changed places with one of the others that is chosen by chance. Three parts (Bentley and McIlroy 1993), in the way of
   * the talk “Quicksort is optimal” (Sedgewick and Bentley 2002): look for an element that is not smaller than the pivot
   * from the left, then for one that is not larger from the right, and exchange them. Then ask about each of the two
   * whether it is equal to the pivot. If so, it waits at its end of the part. When the pointers have met, the pivot goes
   * between the parts, and the equal ones move from the ends to it, except for the last one that came to either end. */
  D.dietlibc = function (a, cmp, x) {
    (function sort(lo, hi) {
      if (lo >= hi) return;
      swap(a, F.chance(a, lo, hi - 1, x), hi);
      const pivot = a[hi];
      let l = lo,
        r = hi - 1,
        el = lo, // a[lo..el) and a(er..hi) are equal to the pivot
        er = hi - 1;
      for (;;) {
        while (l < hi && cmp(a[l], pivot) < 0) l++;
        while (cmp(pivot, a[r]) < 0 && r > lo) r--;
        if (l >= r) break;
        swap(a, l, r);
        if (cmp(a[l], pivot) === 0) swap(a, el++, l);
        if (cmp(pivot, a[r]) === 0) swap(a, er--, r);
        l++;
        r--;
      }
      swap(a, l, hi);
      r = l - 1;
      l++;
      for (let k = lo; k < el - 1; k++) swap(a, k, r--);
      for (let k = hi - 1; k > er + 1; k--) swap(a, k, l++);
      sort(lo, r);
      sort(l, hi);
    })(0, a.length - 1);
  };

  /* R, sort, order and rank of objects with a class. Shellsort with Sedgewick's gaps of 1982. An element goes to the left
   * past larger ones, and past equal ones that stood behind it in the input. At the end, all neighbors are compared once
   * more, to find equal ones. */
  D.r = function (a, cmp) {
    SD.member(F.shell, { gaps: 'sedgewick82', ask: 'q > p' })(a, (p, q) => cmp(p, q) || p - q);
    for (let i = 1; i < a.length; i++) cmp(a[i - 1], a[i]);
  };

  /* algs4 never asks about an element and itself */
  const others = (cmp) => ({ before: (p, q) => p !== q && cmp(p, q) < 0, same: (p, q) => p === q || cmp(p, q) === 0 });
  /* and sorts parts of up to 8 elements by exchanging neighbors */
  const small = (a, lo, hi, before) => {
    for (let i = lo + 1; i <= hi; i++) for (let j = i; j > lo && before(a[j], a[j - 1]); j--) swap(a, j, j - 1);
  };

  /* algs4, QuickX: the quicksort of the book with the improvements of its exercises. Median of the first, the middle and
   * the last element as the pivot, which goes to the front. Pointers from the left and from the right as in the book, but
   * they need no guards: if everything is smaller than the pivot, or nothing, the first scans show it, and the part is
   * done. After the first exchange there is always something that stops them. */
  D.quickX = function (a, cmp) {
    const { before } = others(cmp);
    (function sort(lo, hi) {
      if (hi - lo < 8) return small(a, lo, hi, before);
      swap(a, lo, median(before, a, lo, (lo + hi + 1) >> 1, hi));
      const pivot = a[lo];
      let l = lo + 1,
        r = hi;
      while (l <= hi && before(a[l], pivot)) l++;
      if (l <= hi) {
        while (r > lo && before(pivot, a[r])) r--;
        while (l < r) {
          swap(a, l, r);
          do l++;
          while (before(a[l], pivot));
          do r--;
          while (before(pivot, a[r]));
        }
      }
      swap(a, lo, r);
      sort(lo, r - 1);
      sort(r + 1, hi);
    })(0, a.length - 1);
  };

  /* algs4, QuickBentleyMcIlroy: three parts as by Bentley and McIlroy (1993), exercise 2.3.22 of the book. The pivot is
   * the median of the first, the middle and the last element for up to 40 elements. For more it is the median of three
   * medians, with a distance of ⌊n/8⌋ between their elements, at the front, in the middle and at the end (Tukey's
   * ninther). It goes to the front. Elements that are equal to the pivot wait at both ends, and the pivot is one of them.
   * If the two pointers meet at an element that is equal, it waits at the left end, too. */
  D.bentleyMcIlroy = function (a, cmp) {
    const { before, same } = others(cmp);
    (function sort(lo, hi) {
      const n = hi - lo + 1,
        mid = lo + (n >> 1),
        e = n >> 3;
      if (n <= 8) return small(a, lo, hi, before);
      const of = (x, y, z) => median(before, a, x, y, z);
      swap(
        a,
        lo,
        n <= 40
          ? of(lo, mid, hi)
          : of(of(lo, lo + e, lo + 2 * e), of(mid - e, mid, mid + e), of(hi - 2 * e, hi - e, hi))
      );
      const pivot = a[lo];
      let l = lo,
        r = hi + 1,
        el = lo + 1, // a[lo..el) and a(er..hi] are equal to the pivot
        er = hi;
      for (;;) {
        do l++;
        while (before(a[l], pivot) && l < hi);
        do r--;
        while (before(pivot, a[r]) && r > lo);
        if (l === r && same(a[l], pivot)) swap(a, el++, l);
        if (l >= r) break;
        swap(a, l, r);
        if (same(a[l], pivot)) swap(a, el++, l);
        if (same(a[r], pivot)) swap(a, er--, r);
      }
      l = r + 1;
      for (let k = lo; k < el; k++) swap(a, k, r--);
      for (let k = hi; k > er; k--) swap(a, k, l++);
      sort(lo, r);
      sort(l, hi);
    })(0, a.length - 1);
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = SD;
})(typeof window !== 'undefined' ? window : globalThis);
