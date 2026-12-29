/* Heapsorts, alone and as the way out of the introsorts. All of them sort a[lo..hi). */
(function (root) {
  'use strict';
  const SD = (root.SD = root.SD || {});
  const H = (SD.heap = {});
  const swap = (H.swap = (a, i, j) => {
    const t = a[i];
    a[i] = a[j];
    a[j] = t;
  });
  const whole = (f) => (a, cmp) => f(a, 0, a.length, cmp);

  /* the usual one: find the larger child, stop if the element is not smaller. Go, .NET, NumPy */
  H.usual = function (a, lo, hi, cmp) {
    const n = hi - lo,
      sift = (i, m) => {
        const x = a[lo + i];
        for (;;) {
          let c = 2 * i + 1;
          if (c >= m) break;
          if (c + 1 < m && cmp(a[lo + c], a[lo + c + 1]) < 0) c++;
          if (!(cmp(x, a[lo + c]) < 0)) break;
          a[lo + i] = a[lo + c];
          i = c;
        }
        a[lo + i] = x;
      };
    for (let i = (n >> 1) - 1; i >= 0; i--) sift(i, n);
    for (let m = n - 1; m > 0; m--) {
      swap(a, lo, lo + m);
      sift(0, m);
    }
  };
  /* 4.4BSD heapsort(3): FreeBSD, OpenBSD, NetBSD, macOS */
  H.bsd = function (a, lo, hi, cmp) {
    let n = hi - lo;
    const b = lo - 1;
    if (n < 2) return;
    const son = (i) => (2 * i < n && cmp(a[b + 2 * i], a[b + 2 * i + 1]) < 0 ? 2 * i + 1 : 2 * i);
    for (let l = n >> 1; l > 0; l--)
      for (let i = l; 2 * i <= n;) {
        const c = son(i);
        if (cmp(a[b + c], a[b + i]) <= 0) break;
        swap(a, b + i, b + c);
        i = c;
      }
    while (n > 1) {
      const k = a[b + n];
      a[b + n] = a[b + 1];
      n--;
      let i = 1;
      while (2 * i <= n) {
        const c = son(i);
        a[b + i] = a[b + c];
        i = c;
      }
      while (i > 1 && !(cmp(k, a[b + (i >> 1)]) < 0)) {
        a[b + i] = a[b + (i >> 1)];
        i >>= 1;
      }
      a[b + i] = k;
    }
  };
  /* Microsoft STL, std::make_heap and std::sort_heap: a hole sinks to a leaf, and the larger child comes up into it, the
   * right one if they are equal. Then the element climbs up from there, as long as its parent is smaller. GCC asks the
   * same */
  H.msvc = function (a, lo, hi, cmp) {
    const sink = (top, n, x) => {
      let hole = top;
      for (let c = 2 * hole + 2; c <= n; c = 2 * hole + 2) {
        if (c === n || cmp(a[lo + c], a[lo + c - 1]) < 0) c--; // c = n: an only child
        a[lo + hole] = a[lo + c];
        hole = c;
      }
      while (hole > top) {
        const parent = (hole - 1) >> 1;
        if (!(cmp(a[lo + parent], x) < 0)) break;
        a[lo + hole] = a[lo + parent];
        hole = parent;
      }
      a[lo + hole] = x;
    };
    const n = hi - lo;
    for (let p = (n >> 1) - 1; p >= 0; p--) sink(p, n, a[lo + p]);
    for (let m = n - 1; m > 0; m--) {
      const x = a[lo + m];
      a[lo + m] = a[lo];
      sink(0, m, x);
    }
  };
  /* libc++: goes on sinking also past an equal child. Taken down in the same way until LLVM 14, since 15 with Floyd's
   * trick */
  H.llvmSift = function (a, lo, n, s, cmp) {
    if (n < 2 || (n - 2) >> 1 < s) return;
    let i = s,
      c = 2 * i + 1;
    if (c + 1 < n && cmp(a[lo + c], a[lo + c + 1]) < 0) c++;
    if (cmp(a[lo + c], a[lo + i]) < 0) return;
    const x = a[lo + i];
    do {
      a[lo + i] = a[lo + c];
      i = c;
      if ((n - 2) >> 1 < c) break;
      c = 2 * c + 1;
      if (c + 1 < n && cmp(a[lo + c], a[lo + c + 1]) < 0) c++;
    } while (!(cmp(a[lo + c], x) < 0));
    a[lo + i] = x;
  };
  H.llvm = function (a, lo, hi, cmp) {
    const n = hi - lo;
    if (n < 2) return;
    for (let s = (n - 2) >> 1; s >= 0; s--) H.llvmSift(a, lo, n, s, cmp);
    H.llvmDown(a, lo, n, cmp);
  };
  H.llvm14 = function (a, lo, hi, cmp) {
    const n = hi - lo;
    if (n < 2) return;
    for (let s = (n - 2) >> 1; s >= 0; s--) H.llvmSift(a, lo, n, s, cmp);
    for (let m = n - 1; m > 0; m--) {
      swap(a, lo, lo + m);
      H.llvmSift(a, lo, m, 0, cmp);
    }
  };
  H.llvmDown = function (a, lo, n, cmp) {
    for (; n > 1; n--) {
      const x = a[lo];
      let hole = 0,
        c = 0;
      for (;;) {
        c = 2 * hole + 1;
        if (c + 1 < n && cmp(a[lo + c], a[lo + c + 1]) < 0) c++;
        a[lo + hole] = a[lo + c];
        hole = c;
        if (c > (n - 2) >> 1) break;
      }
      if (hole === n - 1) {
        a[lo + hole] = x;
        continue;
      }
      const y = a[lo + n - 1];
      a[lo + hole] = y;
      a[lo + n - 1] = x;
      if (hole > 0) {
        let p = (hole - 1) >> 1;
        if (cmp(a[lo + p], y) < 0) {
          do {
            a[lo + hole] = a[lo + p];
            hole = p;
            if (!hole) break;
            p = (p - 1) >> 1;
          } while (cmp(a[lo + p], y) < 0);
          a[lo + hole] = y;
        }
      }
    }
  };
  /* musl: Smoothsort (Dijkstra 1981), after Lynn Ochs */
  H.musl = function (a, lo0, hi0, cmp) {
    const size = hi0 - lo0;
    if (size < 2) return;
    const lp = [1, 1];
    for (let i = 2; (lp[i] = lp[i - 2] + lp[i - 1] + 1) < size; i++);
    while (lp.length < 60) lp.push(lp[lp.length - 1] + lp[lp.length - 2] + 1);
    let p = 1n,
      shift = 1;
    const at = (i) => a[lo0 + i],
      ntz = (x) => {
        let k = 0;
        if (x === 0n) return 0;
        while (!(x & 1n)) {
          x >>= 1n;
          k++;
        }
        return k;
      };
    const cycle = (ar) => {
      if (ar.length < 2) return;
      const t = at(ar[0]);
      for (let i = 0; i + 1 < ar.length; i++) a[lo0 + ar[i]] = at(ar[i + 1]);
      a[lo0 + ar[ar.length - 1]] = t;
    };
    const sift = (head, s) => {
      const ar = [head];
      while (s > 1) {
        const rt = head - 1,
          lf = head - 1 - lp[s - 2];
        if (cmp(at(ar[0]), at(lf)) >= 0 && cmp(at(ar[0]), at(rt)) >= 0) break;
        if (cmp(at(lf), at(rt)) >= 0) {
          ar.push(lf);
          head = lf;
          s -= 1;
        } else {
          ar.push(rt);
          head = rt;
          s -= 2;
        }
      }
      cycle(ar);
    };
    const trinkle = (head, q, s, trusty) => {
      const ar = [head];
      while (q !== 1n) {
        const st = head - lp[s];
        if (cmp(at(st), at(ar[0])) <= 0) break;
        if (!trusty && s > 1) {
          const rt = head - 1,
            lf = head - 1 - lp[s - 2];
          if (cmp(at(rt), at(st)) >= 0 || cmp(at(lf), at(st)) >= 0) break;
        }
        ar.push(st);
        head = st;
        const k = ntz(q - 1n);
        q >>= BigInt(k);
        s += k;
        trusty = false;
      }
      if (!trusty) {
        cycle(ar);
        sift(head, s);
      }
    };
    let head = 0;
    const high = size - 1;
    while (head < high) {
      if ((p & 3n) === 3n) {
        sift(head, shift);
        p >>= 2n;
        shift += 2;
      } else {
        if (lp[shift - 1] >= high - head) trinkle(head, p, shift, false);
        else sift(head, shift);
        if (shift === 1) {
          p <<= 1n;
          shift = 0;
        } else {
          p <<= BigInt(shift - 1);
          shift = 1;
        }
      }
      p |= 1n;
      head++;
    }
    trinkle(head, p, shift, false);
    while (shift !== 1 || p !== 1n) {
      if (shift <= 1) {
        const k = ntz(p - 1n);
        p >>= BigInt(k);
        shift += k;
      } else {
        p <<= 2n;
        shift -= 2;
        p ^= 7n;
        p >>= 1n;
        trinkle(head - lp[shift] - 1, p, shift + 1, true);
        p <<= 1n;
        p |= 1n;
        trinkle(head - 1, p, shift, true);
      }
      head--;
    }
  };
  H.all = {
    usual: whole(H.usual),
    bsd: whole(H.bsd),
    msvc: whole(H.msvc),
    llvm: whole(H.llvm),
    llvm14: whole(H.llvm14),
    musl: whole(H.musl)
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = SD;
})(typeof window !== 'undefined' ? window : globalThis);
