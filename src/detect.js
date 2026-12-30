/* From traces to a verdict.
 *
 * A comparison sort sees nothing of its input but the answers to its questions. If it is deterministic, its questions
 * therefore follow from the probe and the method. A known sort that would ask another question at any point is ruled
 * out for certain. What asks the same questions on all probes is what we call it, or something that behaves the same on
 * all of them. */
(function (root) {
  'use strict';
  const SD = (root.SD = root.SD || {}),
    F = SD.families,
    PO = SD.policies;
  const FAMILIES = ['adaptive', 'topDown', 'bottomUp', 'quick', 'heap', 'shell', 'simple'];
  const say = (O, id) => (O.of[id] ? O.of[id].say : ''),
    upTo = (A, name) => {
      const l = A.least[name],
        m = A.most[name];
      if (l === undefined) return null;
      return m === undefined || m - l === 1 ? '' + l : l + ' (or up to ' + (m - 1) + ')';
    };

  /* a member of a family in words */
  SD.describe = function (id, A, loaded) {
    const p = A.picks,
      out = [],
      ins = p.insert ? say(F.INSERT, p.insert) : 'insertion sort';
    let head = '';
    if (id === 'adaptive' && !p.runs) {
      head = p.insert ? ins.replace(/^./, (c) => c.toUpperCase()) + ', for every length that was tried' : 'Merge sort';
    } else if (id === 'adaptive') {
      const P = p.policy && PO.byId(p.policy);
      head = P
        ? 'Merge sort that takes runs from the input and merges them ' + PO.how(P)
        : 'Merge sort that takes runs from the input';
      if (p.when === 'offline' && P && P.online) out.push('it finds all runs first');
      if (p.runs) out.push('takes ' + say(F.RUNS, p.runs));
      if (p.minrun && p.minrun !== 'none')
        out.push('makes short runs longer by ' + ins + ', up to ' + say(F.MINRUN, p.minrun) + ' elements');
      const a = upTo(A, 'all');
      if (a) out.push('sorts up to ' + a + ' elements by ' + ins + ' only');
      if (p.merge)
        out.push(
          'merges ' + say(F.MERGE, p.merge) + (p.before && p.before !== 'nothing' ? ', ' + say(F.BEFORE, p.before) : '')
        );
    } else if (id === 'topDown' || id === 'bottomUp') {
      head =
        id === 'topDown'
          ? 'Merge sort from the top down'
          : 'Merge sort from the bottom up' + (p.order === 'from the right end' ? ', from the right end' : '');
      if (p.split === 'larger half left') out.push('the left half is the larger one');
      if (id === 'topDown' && p.order === 'right half first') out.push('sorts the right half first');
      if (p.block && p.block !== '1') out.push('begins with blocks of ' + p.block + ', sorted by ' + ins);
      const c = upTo(A, 'cutoff') || upTo(A, 'all');
      if (c && c !== '1') out.push(ins + ' up to ' + c + ' elements');
      if (p.merge)
        out.push(
          'merges ' + say(F.MERGE, p.merge) + (p.before && p.before !== 'nothing' ? ', ' + say(F.BEFORE, p.before) : '')
        );
    } else if (id === 'quick') {
      head =
        'Quicksort' +
        (p['at first'] === 'a random shuffle'
          ? loaded
            ? ' after a shuffle that is always the same'
            : ' after a random shuffle'
          : '');
      if (p.pivot)
        out.push(
          'the pivot is ' +
            (p.pivot === 'random' && loaded
              ? 'chosen by a rule that is not known here, but not by chance'
              : say(F.PIVOT, p.pivot))
        );
      if (p.partition) out.push(say(F.PARTITION, p.partition));
      const c = upTo(A, 'cutoff');
      if (c && c !== '1')
        out.push(
          ins + ' up to ' + c + ' elements' + (p.small && p.small !== 'at once' ? ', in one pass at the end' : '')
        );
      if (p.order) out.push(p.order);
    } else if (id === 'heap') {
      head = 'Heapsort';
      if (p.children && p.children !== '2') out.push(p.children + ' children per node');
      if (p.build) out.push('the heap is built ' + p.build);
      if (p.sink)
        out.push(
          'sinks an element by ' +
            {
              'larger child first': 'comparing its larger child with it',
              'largest of the family': 'looking for the largest among it and its children',
              'to the bottom and up again': 'going down to a leaf and up again'
            }[p.sink]
        );
    } else if (id === 'shell') {
      head = 'Shellsort';
      if (p.gaps) out.push('with the gaps ' + say(F.GAPS, p.gaps));
    } else if (p.kind) {
      head = say(F.KIND, p.kind);
      head = head[0].toUpperCase() + head.slice(1);
    }
    if (p.ask === 'not q < p' || p.ask === 'p <= q') out.push('it lets equal elements change places');
    return { head: head, points: out };
  };

  /* the simplest of several assignments that ask the same: few choices, and short inputs sorted like the others */
  const weight = (A) =>
    Object.keys(A.picks).reduce(
      (w, k) => w + (/^(nothing|none|1|at once|left half first|from the left)$/.test(A.picks[k]) ? 0.5 : 1),
      0
    ) + Object.keys(A.least).reduce((w, k) => w + (A.least[k] > 1 ? (k === 'all' ? 2 : 1) : 0), 0);
  SD.simplest = (open) => open.reduce((a, b) => (weight(b) < weight(a) ? b : a));
  /* an insertion sort is also a merge sort that never comes to merging. That is true, but no good description */
  const idle = (id, picks) =>
    id === 'adaptive'
      ? picks.runs
        ? 0
        : 5
      : id === 'topDown' || id === 'bottomUp'
        ? picks.merge
          ? 0
          : 9
        : id === 'quick'
          ? picks.pivot || picks.partition
            ? 0
            : 9
          : 0;

  /* does this known sort ask these questions? For short inputs some have a second way. small: which one it was */
  const match = (e, p, t, o) => {
    const r = SD.replay(e.sort, p.keys, t, o);
    if (r.all || !e.small) return r;
    for (const v of e.small)
      if (p.keys.length <= v.most) {
        const s = SD.replay(v.sort, p.keys, t, o);
        if (s.all) {
          s.small = v;
          return s;
        }
      }
    return r;
  };
  SD.match = match;

  /* o.progress(share, what): called now and then. For the evaluation: o.library, another list of entries, and
   * o.libraryOnly, to stop after the first step */
  /* traces: a list, or what SD.parseTraces gives */
  SD.detect = function (B, traces, o) {
    let wrong = null;
    if (!Array.isArray(traces)) {
      if (traces.name && traces.name !== B.name)
        wrong = 'These are the traces of battery ' + traces.name + ', not of ' + B.name + '.';
      else if (traces.checksum && traces.checksum !== SD.checksum(B))
        wrong =
          'These traces belong to another version of battery ' +
          B.name +
          '. Please write new ones with the inputs of this version.';
      traces = traces.traces;
    }
    o = o || {};
    const P = B.probes,
      lib = o.library || SD.library,
      tell = o.progress || (() => {}),
      R = {
        battery: B.name,
        probes: P.length,
        problems: [],
        exact: [],
        families: [],
        near: [],
        variant: null,
        facts: null,
        kind: null,
        policy: null,
        level: 'none'
      };
    if (wrong) R.problems.push({ fatal: true, text: wrong });
    else if (traces.length !== P.length)
      R.problems.push({ fatal: true, text: 'There are ' + traces.length + ' traces for ' + P.length + ' inputs.' });
    traces.forEach((t, i) => {
      const n = P[i] ? P[i].keys.length : 0;
      for (let k = 0; k < t.q.length; k++)
        if (!(t.q[k] >= 0 && t.q[k] < n)) {
          if (!R.problems.length)
            R.problems.push({
              fatal: true,
              text:
                'Trace ' +
                (i + 1) +
                ' names element ' +
                t.q[k] +
                ', but its input has only the elements 0 to ' +
                (n - 1) +
                '.'
            });
          break;
        }
    });
    if (R.problems.length) {
      R.level = 'broken';
      return R;
    }
    tell(0, 'facts');
    const f = (R.facts = o.libraryOnly
      ? { asked: traces.reduce((q, t) => q + (t.q.length >> 1), 0) }
      : SD.structure.facts(B, traces));
    if (!f.asked) {
      R.level = 'broken';
      R.problems.push({ fatal: true, text: 'The sort did not ask a single question.' });
      return R;
    }
    if (typeof f.unsorted === 'number')
      R.problems.push({
        text:
          'The result of input ' +
          (f.unsorted + 1) +
          ' is not in order. This sort has a mistake, or the trace belongs to another battery.'
      });
    if (f.gap)
      R.problems.push({
        text:
          'On input ' +
          (f.gap.probe + 1) +
          ' it never compared the elements ' +
          f.gap.pair[0] +
          ' and ' +
          f.gap.pair[1] +
          ', although nothing stands between them. Their order does not follow from the other answers. So either this is not a correct sort, or it knows more about the elements than the questions show.'
      });
    if (f.changed)
      R.problems.push({
        soft: true,
        text:
          'It does not always ask the same: input ' +
          (f.changed.probe + 1) +
          ' is a repetition of input ' +
          (f.changed.twin + 1) +
          ', but the questions differ.',
        why: ' Either it uses chance, or a JIT compiler has replaced it on the way.'
      });

    /* Chance can imitate any rule: a quicksort without a shuffle is also one whose shuffle has changed nothing. So a
     * sort that uses chance is only believed if chance really shows. It does not if every repetition of an input gets
     * the same questions although the dice were thrown (odds), or if they have always shown what a rule without dice
     * would say (dull). Both are left to chance only with less than 1 in 10^9 */
    const steady = P.every((p, i) => {
        if (p.twin === undefined) return true;
        const a = traces[i].q,
          b = traces[p.twin].q;
        if (a.length !== b.length) return false;
        for (let k = 0; k < a.length; k++) if (a[k] !== b[k]) return false;
        return true;
      }),
      SURE = Math.log(1e9);
    const Dice = () => {
      let odds = 0,
        dull = 0,
        wild = false;
      return {
        add: (i, r) => {
          if (P[i].twin !== undefined) odds += r.odds;
          dull += r.dull;
          wild = wild || r.wild;
        },
        loaded: () => steady && (odds > SURE ? 'steady' : dull > SURE && !wild ? 'dull' : null)
      };
    };

    /* 1. the library */
    const S = lib.map((e, k) => {
      if (k % 8 === 0) tell(0.1 + (0.4 * k) / lib.length, 'library');
      let same = 0,
        small = 0,
        share = 0,
        first = null,
        why = null;
      const miss = [],
        dice = Dice();
      for (let i = 0; i < P.length; i++) {
        const r = match(e, P[i], traces[i]);
        if (r.all) {
          same++;
          share++;
          dice.add(i, r);
          if (r.small && r.small.why) {
            small++;
            why = r.small.why;
          }
        } else {
          miss.push(i);
          share += r.same / Math.max(1, traces[i].q.length >> 1);
          if (!first) first = { probe: i, same: r.same, other: r.other };
        }
      }
      return {
        entry: e,
        same: same,
        small: small,
        why: why,
        share: share / P.length,
        first: first,
        miss: miss,
        loaded: e.chance && same === P.length ? dice.loaded() : null
      };
    });
    let hits = S.filter((s) => s.same === P.length && !s.loaded);
    if (hits.some((s) => !s.entry.chance)) hits = hits.filter((s) => !s.entry.chance);
    R.exact = hits;
    R.near = S.filter((s) => s.same < P.length || s.loaded)
      .sort((a, b) => b.same - a.same || b.share - a.share)
      .slice(0, 8);
    /* the same questions, but with the two elements exchanged here and there */
    if (!hits.length)
      for (const s of S.slice().sort((a, b) => b.share - a.share)) {
        let ok = true;
        const dice = Dice();
        for (let i = 0; ok && i < P.length; i++) {
          const r = match(s.entry, P[i], traces[i], { loose: true });
          ok = r.all;
          if (ok) dice.add(i, r);
        }
        if (ok && !(s.entry.chance && dice.loaded())) {
          R.exact.push(Object.assign({}, s, { loose: true }));
        }
      }
    if (R.exact.some((s) => !s.entry.chance)) R.exact = R.exact.filter((s) => !s.entry.chance);
    /* the same questions after one that was asked in advance, say to try the comparison function out, as Vim does */
    if (!R.exact.length) {
      const cut = traces.map((t, i) => ({
        q: t.q.length >= 2 * SD.CAP * P[i].keys.length ? t.q : t.q.subarray(2),
        out: t.out
      }));
      if (traces.every((t, i) => P[i].keys.length < 2 || t.q.length > 2))
        for (const s of S) {
          if (s.entry.chance) continue;
          let ok = true;
          for (let i = 0; ok && i < P.length; i++) if (cut[i].q !== traces[i].q) ok = match(s.entry, P[i], cut[i]).all;
          if (ok) R.exact.push(Object.assign({}, s, { early: true }));
        }
    }

    /* the same questions on the input from right to left: a list that was built from the other end, or a program that
     * turns its input around first */
    if (!R.exact.length) {
      const TP = P.map((p) => ({ keys: p.keys.slice().reverse() })),
        TT = traces.map((t, i) => {
          const n = P[i].keys.length;
          return { q: t.q.map((x) => n - 1 - x) };
        });
      for (const s of S) {
        if (s.entry.chance) continue;
        let ok = true;
        for (let i = 0; ok && i < P.length; i++) ok = match(s.entry, TP[i], TT[i]).all;
        if (ok) R.exact.push(Object.assign({}, s, { turned: true }));
      }
    }

    if (o.libraryOnly) {
      R.level = R.exact.length ? (R.exact[0].loose ? 'loose' : 'library') : 'none';
      return R;
    }

    /* 2. the families of sorts with open choices */
    const order = P.map((_, i) => i),
      pp = order.map((i) => P[i]),
      tt = order.map((i) => traces[i]);
    FAMILIES.forEach((id, k) => {
      tell(0.5 + (0.3 * k) / FAMILIES.length, 'families');
      const r = SD.solve(F[id], pp, tt, o.solve);
      if (r.open.length) {
        const A = SD.simplest(r.open);
        let loaded = null;
        if (r.chance) {
          const dice = Dice();
          P.forEach((p, i) => {
            if (p.twin !== undefined)
              dice.add(i, SD.replay(F[id].sort, p.keys, traces[i], { x: new SD.Choices(A, true) }));
          });
          loaded = dice.loaded();
        }
        R.families.push({
          id: id,
          family: F[id],
          open: r.open,
          best: A,
          weight: weight(A) + idle(id, A.picks),
          text: SD.describe(id, A, loaded)
        });
      }
    });
    R.families.sort((a, b) => a.weight - b.weight);

    /* 3. nearly a known one: the same but for the dice, except on short inputs, or except on a few probes */
    const L = S.find((s) => s.loaded);
    if (!R.exact.length && L) R.variant = { near: L, most: null, loaded: L.loaded };
    else if (!R.exact.length)
      for (const s of R.near) {
        const top = Math.max(...s.miss.map((i) => P[i].keys.length)),
          longer = P.filter((p) => p.keys.length > top).length,
          shorter = P.filter((p, i) => p.keys.length <= top && P[i].keys.length > 1).length;
        if (longer >= 40 && s.miss.length < P.length * 0.6) {
          const idx = s.miss,
            sub = idx.map((i) => P[i]),
            st = idx.map((i) => traces[i]);
          let small = null;
          for (const id of ['simple', 'adaptive', 'quick', 'topDown', 'bottomUp']) {
            const r = SD.solve(F[id], sub, st, { max: 300, chance: false });
            if (r.open.length) {
              small = { id: id, open: r.open, text: SD.describe(id, SD.simplest(r.open)) };
              break;
            }
          }
          R.variant = { near: s, most: top, of: shorter, small: small };
          break;
        }
        if (s.same >= P.length * 0.9) {
          R.variant = { near: s, most: null };
          break;
        }
      }
    /* 4. what can be said without knowing any sort */
    tell(0.85, 'structure');
    R.kind = SD.structure.kind(B, traces);
    R.policy = SD.structure.policy(B, traces);
    R.level = R.exact.length
      ? R.exact[0].loose
        ? 'loose'
        : 'library'
      : R.families.length
        ? 'family'
        : R.variant
          ? 'variant'
          : 'none';
    tell(1, 'done');
    return R;
  };

  /* the best merge policy, if the sort takes planted runs as they are. sure: explains all inputs, order included */
  SD.bestPolicy = function (R) {
    const p = R.policy;
    if (!p || !p.list.length || p.natural < p.probes * 0.8 || p.wide > 0.15 * p.all) return null;
    const b = p.list[0],
      tied = p.list.filter((x) => x.order === b.order && x.tree === b.tree);
    if (b.order < p.natural * 0.7 && b.tree < p.natural * 0.7) return null;
    return { policy: b.policy, order: b.order, tree: b.tree, of: p.natural, sure: b.order === p.probes, tied: tied };
  };
  const KIND = {
    merge: 'a merge sort',
    insertion: 'an insertion sort',
    quick: 'a quicksort',
    heap: 'a heapsort',
    gaps: 'a sort that compares over long distances first, such as Shellsort or comb sort',
    quadratic: 'an elementary sort with a quadratic number of questions, such as selection sort or bubble sort',
    unclear: null
  };

  /* the verdict in words: { title, lead, points } */
  SD.verdict = function (R) {
    const f = R.facts,
      pts = [],
      N = (x) => String(x).replace(/\B(?=(\d{3})+(?!\d))/g, ','),
      join = (l) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' or ' + l[l.length - 1]);
    let title, lead;
    if (R.level === 'broken')
      return { title: 'These traces cannot be read', lead: R.problems.map((p) => p.text).join(' '), points: [] };
    const lib = SD.library.length,
      pol = SD.bestPolicy(R);
    if (R.level === 'library' || R.level === 'loose') {
      const e = R.exact.map((s) => s.entry);
      title = e.length === 1 ? e[0].name : join(e.map((x) => x.name));
      lead = e[0].how + '.';
      const small = R.exact[0].small;
      if (e.length === 1) pts.push('Used by: ' + e[0].of.join('; ') + '.');
      pts.push(
        (R.exact[0].turned
          ? 'It asks exactly the same ' +
            N(f.asked) +
            ' questions in the same order on all ' +
            R.probes +
            ' inputs, if they are read from right to left. So the input was turned around before.'
          : R.exact[0].early
            ? 'It asks one question in advance, probably to try the comparison function out. After that it asks exactly the same questions in the same order on all ' +
              R.probes +
              ' inputs.'
            : R.level === 'loose'
              ? 'It asks the same ' +
                N(f.asked) +
                ' questions in the same order on all ' +
                R.probes +
                ' inputs, only that the two elements of some questions are exchanged.'
              : 'It asked exactly the same ' +
                N(f.asked) +
                ' questions in the same order on all ' +
                R.probes +
                ' inputs.') +
          (e.length > 1 ? ' These ' + e.length + ' sorts cannot be told apart by their questions here.' : '')
      );
      if (small) pts.push('On ' + small + ' short inputs it did what V8 and JavaScriptCore do ' + R.exact[0].why + '.');
      pts.push(
        'Each of the other ' +
          (lib - e.length) +
          ' known sorts was ruled out by at least one question that it would have asked differently.'
      );
    } else if (R.level === 'family') {
      const g = R.families[0];
      title = g.text.head;
      lead = g.text.points.length ? g.text.points.join('; ').replace(/^./, (c) => c.toUpperCase()) + '.' : '';
      pts.push(
        'This combination asks exactly the same ' +
          N(f.asked) +
          ' questions in the same order on all ' +
          R.probes +
          ' inputs.'
      );
      if (g.open.length > 1)
        pts.push(
          g.open.length +
            ' combinations of this family ask the same questions on all inputs; the simplest one is shown.'
        );
      pts.push('None of the ' + lib + ' known library sorts is this one.');
    } else if (R.level === 'variant') {
      const v = R.variant,
        e = v.near.entry;
      title = 'A variant of ' + e.name;
      lead = v.loaded
        ? 'All its questions are questions that ' +
          e.name +
          ' could ask. But that sort uses chance, and this one does not: ' +
          (v.loaded === 'steady'
            ? 'it asks the same questions whenever an input is repeated.'
            : 'where chance would choose, it always takes the element in the middle.')
        : v.most
          ? 'For more than ' +
            v.most +
            ' elements it asks exactly the same questions as ' +
            e.name +
            '.' +
            (v.small
              ? ' On the ' +
                v.near.miss.length +
                ' shorter inputs where it differs, it does something else: ' +
                v.small.text.head.replace(/^./, (c) => c.toLowerCase()) +
                (v.small.text.points.length ? ' (' + v.small.text.points.join('; ') + ')' : '') +
                '.'
              : ' It differs on ' + v.near.miss.length + ' shorter inputs.')
          : 'It asks the same questions as ' + e.name + ' on ' + v.near.same + ' of ' + R.probes + ' inputs.';
      pts.push(
        'None of the ' +
          lib +
          ' known library sorts asks all these questions, so it is very likely none of them as they are.'
      );
    } else {
      title =
        'Very likely none of these' +
        (pol && pol.sure && !pol.policy.how ? ', but it merges ' + PO.how(pol.policy) : '');
      lead =
        'None of the ' +
        lib +
        ' known library sorts, and no combination of the ' +
        FAMILIES.length +
        ' families of textbook sorts, asks these questions.';
      const k = R.kind;
      if (k && KIND[k.kind])
        pts.push(
          'It looks like ' +
            KIND[k.kind] +
            (k.kind === 'merge'
              ? ': ' +
                Math.round(100 * k.easy) +
                '% of the times that it connects two groups of elements, both are sorted already' +
                (k.cuts
                  ? '. It cuts its input into ' +
                    (k.cuts.how === 'halves'
                      ? 'halves'
                      : 'blocks of a size that doubles, from the ' + (k.cuts.how === 'blocks' ? 'left' : 'right'))
                  : '')
              : k.kind === 'quick'
                ? ': at first it compares one element with nearly all the others'
                : k.kind === 'heap'
                  ? ': at first it compares parents and children of a heap with ' + k.children + ' children per node'
                  : '') +
            '.'
        );
      const n = R.near[0];
      if (n)
        pts.push(
          'The closest known sort is ' +
            n.entry.name +
            ': the same questions on ' +
            n.same +
            ' of ' +
            R.probes +
            ' inputs.'
        );
    }
    if (pol && R.level !== 'library' && !(R.level === 'family' && R.families[0].id === 'simple'))
      pts.push(
        'It takes the runs that it finds and merges them ' +
          (pol.sure ? 'exactly ' : 'mostly ') +
          PO.how(pol.policy) +
          ' (the same merges on ' +
          pol.tree +
          ' of ' +
          pol.of +
          ' inputs with planted runs' +
          (pol.order === pol.tree ? ', in the same order' : ', in the same order on ' + pol.order) +
          ').'
      );
    pts.push(
      (f.unstable
        ? 'It is not stable: on input ' +
          (f.unstable.probe + 1) +
          ' the equal elements ' +
          f.unstable.b +
          ' and ' +
          f.unstable.a +
          ' changed places'
        : f.ties
          ? 'It kept equal elements in their order on all ' + f.ties + ' inputs that have any'
          : 'The traces do not say whether it is stable') + '.'
    );
    R.problems.forEach((p) =>
      pts.push(
        p.text +
          (!p.why || (R.exact.length && R.exact[0].entry.chance)
            ? ''
            : R.exact.length && R.exact[0].small
              ? ' The JIT compiler has replaced it on the way.'
              : p.why)
      )
    );
    return { title: title, lead: lead, points: pts, policy: pol };
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = SD;
})(typeof window !== 'undefined' ? window : globalThis);
