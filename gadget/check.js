/* Does this sort merge like Powersort? A quick check that needs no library of known sorts.
 *
 * The sort gets three inputs that consist of sorted runs, and we watch in which order it merges them. A merge begins
 * with the first question about elements of two different runs. Questions about neighbors in the input do not count, they
 * belong to the search for runs. Each of the three inputs alone tells Powersort and Timsort from each other, from all
 * other merge policies in src/policies.js and from all other known sorts; test/selftest.js checks this. Found by
 * eval/card.js. All runs have more than 64 elements, so that no library makes them longer before it merges them. */
(function () {
  'use strict';
  /* the lengths of the runs, and the order in which the gaps between them are closed */
  const INPUTS = [
    { runs: [68, 76, 68, 308, 72, 66, 67], powersort: '1 0 4 5 3 2', timsort: '0 1 2 5 4 3' },
    { runs: [69, 71, 66, 285, 80, 66, 67], powersort: '1 0 2 4 5 3', timsort: '0 1 2 5 4 3' },
    { runs: [85, 276, 263, 66, 71, 71, 307, 71, 72], powersort: '0 1 4 3 7 6 5 2', timsort: '0 3 2 1 5 7 6 4' }
  ];

  /* the keys of an input: 0, 1, 2, ... well mixed, then every run in order */
  function keysOf(runs) {
    const n = runs.reduce((a, b) => a + b),
      keys = [];
    for (const length of runs) {
      const run = [];
      for (let i = 0; i < length; i++) run.push(((keys.length + i) * 617) % n);
      keys.push(...Int32Array.from(run).sort());
    }
    return keys;
  }

  /* lets sort(array, cmp) sort such an input. Returns the gaps in the order in which they are closed, for instance
   * '1 0 2'; '?' stands for elements that are compared although their runs are no neighbors */
  function merges(sort, runs) {
    const keys = keysOf(runs),
      group = [], // of every element: the group of runs to which it belongs by now
      order = [];
    runs.forEach((length, r) => {
      const g = { first: r, last: r };
      for (let i = 0; i < length; i++) group.push(g);
    });
    const a = sort(
      keys.map((_, i) => i),
      (x, y) => {
        let g = group[x],
          h = group[y];
        if (g !== h && x - y !== 1 && y - x !== 1) {
          if (g.first > h.first) [g, h] = [h, g];
          order.push(g.last + 1 === h.first ? g.last : '?');
          g.last = Math.max(g.last, h.last);
          group.forEach((k, i) => {
            if (k === h) group[i] = g;
          });
        }
        return keys[x] - keys[y];
      }
    );
    for (let i = 1; i < a.length; i++) if (keys[a[i - 1]] >= keys[a[i]]) throw new Error('This sort does not sort.');
    return order.join(' ');
  }

  /* verdict: 'powersort', 'timsort' or 'other' */
  function check(sort) {
    const seen = INPUTS.map((input) => merges(sort, input.runs)),
      like = (name) => INPUTS.every((input, i) => input[name] === seen[i]);
    return {
      verdict: like('powersort') ? 'powersort' : like('timsort') ? 'timsort' : 'other',
      runs: INPUTS[0].runs,
      order: seen[0],
      inputs: INPUTS.length
    };
  }

  const api = { check: check, merges: merges, keysOf: keysOf, INPUTS: INPUTS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else window.powersortCheck = api;
})();
