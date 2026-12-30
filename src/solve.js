/* Finding the choices of a family of sorts (families.js) from traces.
 * An assignment says which choices are made so far: { picks: { name: option }, least: { name: v }, most: { name: v } },
 * the last two for thresholds: least <= threshold < most. A replay that needs a choice that has not been made stops
 * there, and goes on once with every option. Wrong options are refuted within a few questions, so hardly more than one
 * assignment is ever alive. */
(function (root) {
  'use strict';
  const SD = (root.SD = root.SD || {});
  /* chance: may the sort use chance? That is tried last, since chance can imitate any rule */
  function Choices(A, chance) {
    this.A = A;
    this.chance = !!chance;
  }
  Choices.prototype.pick = function (name, ids) {
    const v = this.A.picks[name];
    if (v !== undefined) return v;
    throw { fork: true, name: name, ids: ids };
  };
  Choices.prototype.upTo = function (name, v) {
    const l = this.A.least[name],
      m = this.A.most[name];
    if (l !== undefined && v <= l) return true;
    if (m !== undefined && v >= m) return false;
    throw { fork: true, name: name, value: v };
  };
  SD.Choices = Choices;
  const copy = (A) => ({
    picks: Object.assign({}, A.picks),
    least: Object.assign({}, A.least),
    most: Object.assign({}, A.most)
  });
  const key = (A) => JSON.stringify([A.picks, A.least, A.most]);
  SD.choices = (picks, thresholds) => {
    const A = { picks: picks || {}, least: {}, most: {} };
    for (const k in thresholds || {}) {
      A.least[k] = thresholds[k];
      A.most[k] = thresholds[k] + 1;
    }
    return new Choices(A, true);
  };
  /* one member of a family as an ordinary sort */
  SD.member = (family, picks, thresholds) => (a, cmp, x) => {
    const c = SD.choices(picks, thresholds);
    if (x) {
      c.random = x.random;
      c.see = x.see;
      c.threw = x.threw;
      c.shuffle = x.shuffle;
    }
    return family.sort(a, cmp, c);
  };

  /* all assignments from `open` that write exactly this trace. best: how far the others came */
  SD.step = function (family, open, keys, trace, o) {
    const done = [],
      seen = new Set(),
      max = (o && o.max) || 5000;
    let best = 0,
      left = (o && o.budget) || 200000;
    const loose = !!(o && o.loose);
    for (const A0 of open) {
      const stack = [A0];
      while (stack.length) {
        const A = stack.pop();
        if (left-- <= 0) return { open: done, best: best, gaveUp: true };
        const r = SD.replay(family.sort, keys, trace, { x: new Choices(A, o && o.chance), loose: loose });
        if (r.same > best) best = r.same;
        if (r.fork) {
          const f = r.fork;
          if (f.ids)
            for (let i = f.ids.length - 1; i >= 0; i--) {
              const B = copy(A);
              B.picks[f.name] = f.ids[i];
              stack.push(B);
            }
          else {
            const B = copy(A),
              C = copy(A);
            B.most[f.name] = f.value;
            C.least[f.name] = f.value;
            stack.push(B, C);
          }
        } else if (r.all) {
          const k = key(A);
          if (!seen.has(k)) {
            seen.add(k);
            done.push(A);
            if (done.length >= max) return { open: done, best: best };
          }
        }
      }
    }
    return { open: done, best: best };
  };
  /* all assignments that write all traces. Gives { open, at: the first probe that refuted the last ones } */
  SD.solve = function (family, probes, traces, o) {
    const r = solve(family, probes, traces, o);
    if (r.open.length || !family.chance || (o && o.chance === false)) return r;
    const c = solve(family, probes, traces, Object.assign({}, o, { chance: true }));
    c.chance = true;
    return c.open.length || c.at > r.at ? c : r;
  };
  const solve = function (family, probes, traces, o) {
    let open = [{ picks: {}, least: {}, most: {} }];
    let best = null;
    for (let i = 0; i < probes.length; i++) {
      const r = SD.step(family, open, probes[i].keys, traces[i], o);
      if (!r.open.length) return { open: [], at: i, best: best || (i ? open[0] : null), same: r.best };
      open = r.open;
      best = open[0];
    }
    return { open: open, at: -1, best: open[0] };
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = SD;
})(typeof window !== 'undefined' ? window : globalThis);
