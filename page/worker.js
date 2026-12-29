/* Runs in a Web Worker behind the modules of src/: lets a sort work on the battery, and finds out which one it is. */
(function () {
  'use strict';
  const SD = self.SD,
    TOO_MANY = { tooMany: true };
  const tell = (share, what) => self.postMessage({ type: 'progress', share: share, what: what });

  /* the browser's own sort, exactly like adapters/javascript_sort.js */
  function own(keys, typed) {
    const n = keys.length,
      cap = 2 * SD.CAP * n,
      log = [],
      a = typed ? new Float64Array(n) : [];
    for (let i = 0; i < n; i++) a[i] = i;
    a.sort((x, y) => {
      if (log.length < cap) log.push(x, y);
      return keys[x] - keys[y];
    });
    return { q: Int32Array.from(log), out: Array.from(a) };
  }

  /* somebody's code. The elements are objects, so that also x < y without a comparison function is noticed: JavaScript
   * then asks both for their values */
  function compile(code) {
    let f = null,
      error = null;
    try {
      f = new Function('"use strict";' + code + '\n;return typeof sort === "function" ? sort : null;')();
    } catch (e) {
      error = e;
    }
    if (typeof f !== 'function')
      try {
        f = new Function('return (' + code.replace(/;\s*$/, '') + '\n)')();
      } catch (e) {
        error = error || e;
      }
    if (typeof f !== 'function')
      throw new Error(
        error
          ? String(error.name === 'SyntaxError' ? 'The code has a syntax error: ' + error.message : error.message)
          : 'There is no function with the name sort in the code.'
      );
    return f;
  }
  function theirs(sort, keys) {
    const n = keys.length,
      cap = 2 * SD.CAP * n,
      most = 50 * n * n + 10000,
      log = [];
    let asked = 0,
      half = -1,
      strange = 0;
    const note = (x, y) => {
      if (log.length < cap) log.push(x, y);
      if (++asked > most) throw TOO_MANY;
    };
    class Element {
      constructor(i) {
        this.i = i;
        this.key = keys[i];
      }
      valueOf() {
        if (half < 0) half = this.i;
        else {
          const h = half;
          half = -1;
          note(h, this.i);
        }
        return this.key;
      }
    }
    const cmp = (x, y) => {
      if (!(x instanceof Element) || !(y instanceof Element)) {
        strange++;
        return NaN;
      }
      note(x.i, y.i);
      return x.key - y.key;
    };
    const a = Array.from({ length: n }, (_, i) => new Element(i));
    let r;
    try {
      r = sort(a, cmp);
    } catch (e) {
      if (e === TOO_MANY) throw new Error('On an input of ' + n + ' elements it does not come to an end.');
      throw new Error('On an input of ' + n + ' elements it stops with an error: ' + ((e && e.message) || e));
    }
    const b = Array.isArray(r) ? r : a;
    if (b.length !== n || !b.every((e) => e instanceof Element))
      throw new Error('On an input of ' + n + ' elements it does not return these elements.');
    return { q: Int32Array.from(log), out: b.map((e) => e.i), strange: strange + (half >= 0 ? 1 : 0) };
  }

  const entry = (s) => ({
    id: s.entry.id,
    name: s.entry.name,
    same: s.same,
    share: s.share,
    small: s.small,
    loose: !!s.loose,
    early: !!s.early,
    turned: !!s.turned,
    first: s.first,
    miss: s.miss
  });
  function pack(R, V) {
    const P = R.policy,
      b = V.policy;
    return {
      level: R.level,
      title: V.title,
      lead: V.lead,
      points: V.points,
      exact: R.exact.map(entry),
      near: R.near.map(entry),
      facts: R.facts,
      kind: R.kind ? R.kind.kind : null,
      families: R.families.map((f) => ({
        id: f.id,
        picks: f.best.picks,
        least: f.best.least,
        most: f.best.most,
        open: f.open.length,
        text: f.text
      })),
      best: b ? b.policy.id : null,
      policies: P
        ? {
            probes: P.probes,
            runs: P.natural >= 0.5 * P.probes && P.wide <= 0.15 * P.all,
            list: P.list.map((x) => ({ id: x.id, name: x.name, order: x.order, tree: x.tree }))
          }
        : null
    };
  }
  function run(m) {
    let B,
      T,
      extra = null;
    const each = (f) =>
      B.probes.map((p, i) => {
        if (i % 12 === 0) tell((0.35 * i) / B.probes.length, 'input ' + (i + 1) + ' of ' + B.probes.length);
        return f(p.keys);
      });
    if (m.source === 'traces') {
      T = SD.parseTraces(m.text);
      if (!T.name)
        throw new Error(
          'The file does not say which battery it belongs to. Its first line should be the first line of probes.txt.'
        );
      B = SD.batteryByName(T.name);
      if (!B) throw new Error('There is no battery ' + T.name + '.');
    } else {
      B = SD.battery(m.seed);
      let list;
      if (m.source === 'browser') list = each((k) => own(k, m.typed));
      else if (m.source === 'library') {
        const e = SD.libraryById(m.id),
          rnd = SD.rng(Date.now());
        list = each((k) => SD.record(e.sort, k, { rnd: rnd }));
      } else {
        const f = compile(m.code);
        list = each((k) => theirs(f, k));
        const s = list.reduce((a, t) => a + t.strange, 0);
        if (s)
          extra =
            'It compared elements with something that is not an element, ' +
            s +
            ' times. This often comes from reading beyond the end of the array.';
      }
      T = { name: B.name, checksum: SD.checksum(B), traces: list };
    }
    const R = SD.detect(B, T, {
        progress: (share, what) =>
          tell(
            0.35 + 0.65 * share,
            {
              facts: 'reading the questions',
              library: 'comparing with the known sorts',
              families: 'trying the families of textbook sorts',
              structure: 'looking at its merges',
              done: 'done'
            }[what]
          )
      }),
      V = SD.verdict(R);
    if (extra) V.points.push(extra);
    const traces = T.traces.map((t) => ({ q: t.q, out: t.out }));
    self.postMessage(
      { type: 'done', seed: B.seed, result: pack(R, V), traces: traces },
      traces.map((t) => t.q.buffer)
    );
  }
  self.onmessage = (ev) => {
    try {
      run(ev.data);
    } catch (e) {
      self.postMessage({ type: 'failed', text: String((e && e.message) || e) });
    }
  };
})();
