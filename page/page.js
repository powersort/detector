/* The page: starts the worker, shows the verdict and the evidence. DATA comes from build.js: { adapters: [{ file, name,
 * run, build, code }], examples: [{ name, code }] } */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id),
    SD = window.SD,
    SVG = 'http://www.w3.org/2000/svg',
    N = (x) => String(x).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const RUNS = [
    '#0DEDF7',
    '#E44BFF',
    '#00D600',
    '#FF4DA6',
    '#B5FF00',
    '#A66BFF',
    '#FFF033',
    '#3D8CFF',
    '#FF9F1C',
    '#7CF5C4'
  ];
  const state = { seed: 1, B: null, R: null, T: null, probe: 0, policy: null, near: null, against: null, name: '' };
  const el = (tag, text, cls) => {
    const e = document.createElement(tag);
    if (text !== undefined && text !== null) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  };
  const svg = (tag, o, text) => {
    const e = document.createElementNS(SVG, tag);
    for (const k in o) e.setAttribute(k, o[k]);
    if (text !== undefined) e.textContent = text;
    return e;
  };
  const save = (name, text) => {
    const u = URL.createObjectURL(new Blob([text], { type: 'text/plain' })),
      a = el('a');
    a.href = u;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 5000);
  };
  const copy = (button, text) => {
    const was = button.textContent,
      say = (s) => {
        button.textContent = s;
        setTimeout(() => {
          button.textContent = was;
        }, 1200);
      };
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(
      () => say('copied'),
      () => {
        const t = el('textarea', text);
        t.style.position = 'fixed';
        document.body.append(t);
        t.select();
        const ok = document.execCommand('copy');
        t.remove();
        say(ok ? 'copied' : 'please copy by hand');
      }
    );
  };
  const keep = {
    get: (k) => {
      try {
        return localStorage.getItem('sort-detector-' + k);
      } catch (e) {
        return null;
      }
    },
    set: (k, v) => {
      try {
        localStorage.setItem('sort-detector-' + k, v);
      } catch (e) {
        /* then not */
      }
    }
  };

  /* ---------- tabs ---------- */
  function tabs(list, shown) {
    const B = Array.from(list.querySelectorAll('[role=tab]'));
    const pick = (b, focus) => {
      B.forEach((x) => {
        const on = x === b;
        x.setAttribute('aria-selected', on);
        x.tabIndex = on ? 0 : -1;
        $(x.getAttribute('aria-controls')).hidden = !on;
      });
      if (focus) b.focus();
      if (shown) shown(b.id.slice(4));
    };
    B.forEach((b, i) => {
      b.addEventListener('click', () => pick(b));
      b.addEventListener('keydown', (e) => {
        const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (d) {
          e.preventDefault();
          pick(B[(i + d + B.length) % B.length], true);
        }
      });
    });
    return (id) => pick($('tab-' + id));
  }
  const lists = document.querySelectorAll('.tabs'),
    openSuspect = tabs(lists[0], (id) => {
      if (id === 'any') setTimeout(showAdapter, 0);
    });
  let view = 'merges';
  const openEvidence = tabs(lists[1], (id) => {
    view = id;
    draw();
  });

  /* ---------- the worker ---------- */
  const CORE = $('core').textContent,
    WORK = $('workerCode').textContent;
  let worker = null,
    clock = null;
  function stop(text) {
    if (worker) {
      worker.terminate();
      worker = null;
    }
    clearTimeout(clock);
    $('busy').hidden = true;
    if (text) failed(text);
  }
  function failed(text) {
    state.R = null;
    state.T = null;
    show({
      level: 'broken',
      title: 'That did not work',
      lead: text,
      points: [],
      exact: [],
      near: [],
      families: [],
      policies: null,
      best: null
    });
  }
  function examine(message, name) {
    stop();
    state.name = name;
    $('subject').textContent = name;
    $('busy').hidden = false;
    $('busyBar').style.width = '0';
    $('busyText').textContent = 'starting';
    $('stop').hidden = true;
    clock = setTimeout(() => {
      $('stop').hidden = false;
    }, 1500);
    const url = URL.createObjectURL(new Blob([CORE, '\n', WORK], { type: 'text/javascript' }));
    worker = new Worker(url);
    URL.revokeObjectURL(url);
    worker.onmessage = (ev) => {
      const m = ev.data;
      if (m.type === 'progress') {
        $('busyBar').style.width = Math.round(100 * m.share) + '%';
        $('busyText').textContent = m.what;
      } else if (m.type === 'failed') stop(m.text);
      else {
        stop();
        if (!state.B || state.B.seed !== m.seed) battery(m.seed);
        state.T = m.traces;
        show(m.result);
      }
    };
    worker.onerror = (e) => {
      e.preventDefault();
      stop('The browser reports an error: ' + (e.message || 'unknown'));
    };
    worker.postMessage(Object.assign({ seed: state.seed }, message));
  }
  $('stop').addEventListener('click', () => stop('Stopped.'));

  /* ---------- the verdict ---------- */
  const LEVEL = {
    library: 'a known sort',
    loose: 'a known sort, asked the other way round',
    family: 'a textbook sort',
    variant: 'nearly a known sort',
    none: 'none of these',
    broken: 'no verdict'
  };
  function show(R) {
    state.R = R;
    $('badge').textContent = LEVEL[R.level];
    $('badge').className = 'badge ' + R.level;
    $('subject').textContent = state.name;
    $('verdictTitle').textContent = R.title;
    $('verdictLead').textContent = R.lead;
    $('verdictPoints').replaceChildren(...R.points.map((p) => el('li', p)));
    $('verdictFoot').hidden = !state.T;
    document.querySelector('.verdict').scrollTop = 0;
    state.policy = R.best || 'powersort';
    const all = R.exact.concat(R.near);
    state.near = R.exact.length ? R.exact[0].id : R.near.length ? R.near[0].id : null;
    state.against = R.exact.length ? '' : state.near || '';
    fillAgainst();
    fillNear();
    const L = R.policies;
    if (L && !L.runs && state.B.probes[state.probe].kind === 'runs')
      setProbe(
        state.B.probes.findIndex((p) => p.kind === 'random' && p.keys.length === 60),
        true
      );
    else if (L && L.runs && state.B.probes[state.probe].kind !== 'runs' && all.length) setProbe(planted(), true);
    draw();
  }
  const asText = () => {
    const R = state.R;
    return [state.name, R.title, R.lead]
      .concat(
        R.points.map((p) => '- ' + p),
        '(Powersort detector, battery ' + state.B.name + ', ' + location.href.split('#')[0] + ')'
      )
      .filter(Boolean)
      .join('\n');
  };
  $('copyVerdict').addEventListener('click', () => copy($('copyVerdict'), asText()));
  $('saveTraces').addEventListener('click', () =>
    save(
      'traces.txt',
      SD.probesText(state.B).split('\n')[0] +
        '\n' +
        state.T.map((t) => Array.from(t.q).join(' ') + ' | ' + (t.out || []).join(' ')).join('\n') +
        '\n'
    )
  );

  /* ---------- the inputs ---------- */
  const KIND = {
    runs: 'planted runs',
    random: 'random order',
    equal: 'many equal elements',
    ordered: 'nearly in order',
    blocks: 'runs that interleave in blocks',
    killer: 'killer inputs for quicksorts',
    again: 'repetitions'
  };
  function battery(seed) {
    state.seed = seed;
    state.B = SD.battery(seed);
    const S = $('probe');
    S.replaceChildren();
    const groups = {};
    state.B.probes.forEach((p, i) => {
      if (!groups[p.kind]) {
        groups[p.kind] = el('optgroup');
        groups[p.kind].label = KIND[p.kind];
      }
      const o = el('option', i + 1 + ' · n = ' + N(p.keys.length));
      o.value = i;
      groups[p.kind].append(o);
    });
    for (const k in KIND) if (groups[k]) S.append(groups[k]);
    $('batteryName').textContent =
      state.B.name +
      ', ' +
      state.B.probes.length +
      ' inputs, ' +
      N(state.B.probes.reduce((s, p) => s + p.keys.length, 0)) +
      ' elements';
    setProbe(planted(), true);
  }
  /* the input that is shown first: Powersort and Timsort merge its runs differently */
  const planted = () => {
    const P = state.B.probes,
      i = P.findIndex((p) => p.runs && p.runs.join() === '82,188,202,67,66,68,66');
    return i < 0 ? P.findIndex((p) => p.runs) : i;
  };
  const order = () => Array.from($('probe').querySelectorAll('option')).map((o) => +o.value);
  function setProbe(i, quiet) {
    if (i < 0) return;
    state.probe = i;
    $('probe').value = i;
    const p = state.B.probes[i];
    $('probeNote').textContent = p.runs
      ? 'runs of ' + p.runs.join(', ')
      : p.prey
        ? 'made to slow down ' + (SD.libraryById(p.prey) || { name: 'a quicksort' }).name
        : p.twin !== undefined
          ? 'the same as input ' + (p.twin + 1)
          : KIND[p.kind];
    document.querySelectorAll('.strip button').forEach((b) => b.classList.toggle('on', +b.dataset.i === i));
    if (!quiet) draw();
  }
  $('probe').addEventListener('change', () => setProbe(+$('probe').value));
  const step = (d) => {
    const o = order();
    setProbe(o[(o.indexOf(state.probe) + d + o.length) % o.length]);
  };
  $('prevProbe').addEventListener('click', () => step(-1));
  $('nextProbe').addEventListener('click', () => step(1));

  /* ---------- evidence 1: merges ---------- */
  function draw() {
    if (!state.B) return;
    if (view === 'merges') drawMerges();
    else if (view === 'questions') drawQuestions();
  }
  /* a list of merges as rows of boxes, from the first to the last one. L: run lengths, order: the gaps between runs in
   * the order in which they are closed */
  function tree(g, L, order, x0, w, y0, h, title, other, dim) {
    const n = L.reduce((a, b) => a + b, 0),
      m = L.length,
      rows = m,
      rh = Math.min(30, (h - 24) / rows),
      X = [x0];
    L.forEach((l) => X.push(X[X.length - 1] + (w * l) / n));
    g.append(svg('text', { x: x0, y: y0 + 11, fill: dim ? '#A9BCE8' : '#B5FF00' }, title));
    const top = y0 + 20,
      bh = Math.max(4, rh * 0.62),
      first = L.map((_, i) => i),
      last = first.slice(),
      at = L.map(() => 0);
    const box = (a, b, row, label, white, mark) => {
      const y = top + row * rh;
      for (let r = a; r <= b; r++)
        g.append(
          svg('rect', {
            x: X[r],
            y: y,
            width: Math.max(0.5, X[r + 1] - X[r]),
            height: bh,
            fill: white ? '#EAF2FF' : RUNS[r % RUNS.length],
            'fill-opacity': white ? 0.95 : row ? 0.62 : 0.95
          })
        );
      g.append(
        svg('rect', {
          x: X[a] + 0.75,
          y: y,
          width: Math.max(1, X[b + 1] - X[a] - 1.5),
          height: bh,
          fill: 'none',
          stroke: mark ? '#FFFF00' : '#001C6B',
          'stroke-width': mark ? 2.5 : 1.5,
          rx: 2
        })
      );
      if (bh >= 13 && X[b + 1] - X[a] > 8 * String(label).length + 4)
        g.append(
          svg(
            'text',
            {
              x: (X[a] + X[b + 1]) / 2,
              y: y + bh / 2 + 4,
              'text-anchor': 'middle',
              fill: '#001C6B',
              'font-weight': 600
            },
            label
          )
        );
    };
    order.forEach((gap, k) => {
      const a = first[gap],
        b = last[gap + 1],
        row = k + 1;
      for (const [p, q] of [
        [a, gap],
        [gap + 1, b]
      ])
        for (const x of [X[p] + 1, X[q + 1] - 1])
          g.append(
            svg('line', {
              x1: x,
              y1: top + at[p] * rh + bh,
              x2: x,
              y2: top + row * rh,
              stroke: '#0DEDF7',
              'stroke-opacity': 0.35
            })
          );
      last[a] = b;
      first[b] = a;
      for (let r = a; r <= b; r++) {
        first[r] = a;
        last[r] = b;
        at[r] = row;
      }
    });
    L.forEach((l, r) => box(r, r, 0, l));
    const F = L.map((_, i) => i),
      E = F.slice();
    order.forEach((gap, k) => {
      const a = F[gap],
        b = E[gap + 1];
      for (let r = a; r <= b; r++) {
        F[r] = a;
        E[r] = b;
      }
      box(
        a,
        b,
        k + 1,
        L.slice(a, b + 1).reduce((x, y) => x + y, 0),
        k === m - 2,
        other && other[k] !== a + '-' + b
      );
    });
  }
  const boxes = (L, order) => {
    const F = L.map((_, i) => i),
      E = F.slice();
    return order.map((gap) => {
      const a = F[gap],
        b = E[gap + 1];
      for (let r = a; r <= b; r++) {
        F[r] = a;
        E[r] = b;
      }
      return a + '-' + b;
    });
  };
  const policyOf = (id) => SD.policies.byId(id) || SD.policies.mirrored(SD.policies.byId(id.replace(/-rtl$/, '')));
  function drawMerges() {
    const box = $('mergeBox'),
      S = $('mergeSvg'),
      w = box.clientWidth,
      h = box.clientHeight;
    if (!w) return;
    S.replaceChildren();
    S.setAttribute('width', w);
    S.setAttribute('height', h);
    const p = state.B.probes[state.probe],
      t = state.T && state.T[state.probe],
      note = (s, y) => S.append(svg('text', { x: 14, y: y || 24, fill: '#A9BCE8' }, s));
    fillPolicies();
    if (!t) return note('Nothing has been examined yet.');
    if (p.runs && state.R.policies && state.R.policies.runs) {
      const m = SD.structure.merges(p.keys, t, p.runs),
        P = policyOf(state.policy),
        O = P.run(p.runs),
        gapH = (h - 16) / 2;
      if (m.fine) {
        const A = boxes(p.runs, m.order),
          C = boxes(p.runs, O),
          same = A.join() === C.join(),
          tree1 = A.slice().sort().join() === C.slice().sort().join();
        tree(
          S,
          p.runs,
          m.order,
          14,
          w - 28,
          8,
          gapH - 8,
          'the merges of this sort, from first to last · merge cost ' + N(SD.policies.cost(m.order, p.runs)),
          C,
          false
        );
        tree(
          S,
          p.runs,
          O,
          14,
          w - 28,
          8 + gapH,
          gapH - 8,
          P.name +
            (same ? ': the same merges' : tree1 ? ': the same merges in another order' : ': other merges') +
            ' · merge cost ' +
            N(SD.policies.cost(O, p.runs)),
          A,
          true
        );
        return;
      }
    }
    if (p.keys.length > 1300) return note('This input is too long for this picture. Please choose a shorter one.');
    const J = [];
    SD.structure.groups(p.keys, t, SD.structure.self, null, (A, C) => {
      const f = (g) => {
        let l = Infinity,
          r = -1;
        for (const i of g.list) {
          if (i < l) l = i;
          if (i > r) r = i;
        }
        return [l, r, g.list.length, !g.open.size];
      };
      J.push([f(A), f(C)]);
    });
    const n = p.keys.length,
      rh = (h - 40) / Math.max(1, J.length),
      sx = (w - 28) / n;
    note(
      p.runs
        ? 'This sort does not merge the planted runs as they are. Every row: two groups of elements that are connected by a question'
        : 'Every row: two groups of elements that are connected by a question for the first time',
      18
    );
    J.forEach(([a, c], k) => {
      const y = 30 + k * rh,
        H = Math.max(0.8, rh * 0.78);
      const [l, r] = a[0] <= c[0] ? [a, c] : [c, a];
      S.append(
        svg('rect', {
          x: 14 + l[0] * sx,
          y: y,
          width: Math.max(1.5, (l[1] - l[0] + 1) * sx),
          height: H,
          fill: '#0DEDF7',
          'fill-opacity': l[3] ? 0.9 : 0.35
        }),
        svg('rect', {
          x: 14 + r[0] * sx,
          y: y,
          width: Math.max(1.5, (r[1] - r[0] + 1) * sx),
          height: H,
          fill: '#FF4DA6',
          'fill-opacity': r[3] ? 0.85 : 0.35
        })
      );
    });
  }
  function fillPolicies() {
    const P = state.R && state.R.policies,
      L = $('policyList');
    L.replaceChildren();
    L.classList.toggle('text', !P || !P.runs);
    if (!P) {
      $('policyTitle').textContent = '';
      return;
    }
    if (!P.runs) {
      $('policyTitle').textContent =
        'This sort does not take the runs of its input as they are, so it has no merge policy.';
      L.append(
        el(
          'p',
          'The picture shows how pieces of the input grow together, from the first question at the top to the last one at the bottom: every row is a question that connects two groups of elements for the first time, the left one blue, the right one pink. A group is pale as long as its order is not known completely. In a merge sort two sorted pieces meet that lie next to each other.'
        )
      );
      return;
    }
    $('policyTitle').textContent =
      'On how many of ' + P.probes + ' inputs with planted runs does a merge policy merge in the same order?';
    for (const x of P.list) {
      const b = el('button', null, 'policy' + (x.order === P.probes ? ' full' : ''));
      b.type = 'button';
      b.setAttribute('aria-pressed', x.id === state.policy);
      b.append(el('span', x.name, 'name'));
      const m = el('span', null, 'meter'),
        i = el('i');
      i.style.width = (100 * x.order) / P.probes + '%';
      m.append(i);
      b.append(m, el('span', x.order + '/' + P.probes, 'num'));
      b.title = x.name + ': the same order on ' + x.order + ', the same merges on ' + x.tree + ' of ' + P.probes;
      b.addEventListener('click', () => {
        const top = L.scrollTop;
        state.policy = x.id;
        if (!state.B.probes[state.probe].runs) setProbe(planted(), true);
        drawMerges();
        L.scrollTop = top;
      });
      L.append(b);
    }
  }

  /* ---------- evidence 2: questions ---------- */
  const GROUPS = {
    powersort: 'Powersort',
    timsort: 'Timsort',
    merge: 'other merge sorts',
    quick: 'quicksorts',
    heap: 'heapsorts',
    other: 'others',
    textbook: 'textbook sorts'
  };
  function options(select, first) {
    select.replaceChildren();
    if (first) {
      const o = el('option', first);
      o.value = '';
      select.append(o);
    }
    for (const g in GROUPS) {
      const G = el('optgroup');
      G.label = GROUPS[g];
      SD.library
        .filter((e) => e.group === g)
        .forEach((e) => {
          const o = el('option', e.name);
          o.value = e.id;
          G.append(o);
        });
      select.append(G);
    }
  }
  function fillAgainst() {
    $('against').value = state.against || '';
  }
  function drawQuestions() {
    const box = $('plotBox'),
      C = $('plot'),
      w = box.clientWidth,
      h = box.clientHeight,
      d = window.devicePixelRatio || 1;
    if (!w) return;
    C.width = w * d;
    C.height = h * d;
    C.style.width = w + 'px';
    C.style.height = h + 'px';
    const c = C.getContext('2d');
    c.scale(d, d);
    c.clearRect(0, 0, w, h);
    c.font = '12px "IBM Plex Mono", monospace';
    const t = state.T && state.T[state.probe];
    if (!t) {
      $('plotNote').textContent = '';
      return;
    }
    const keys = state.B.probes[state.probe].keys,
      n = keys.length,
      rank = new Int32Array(n),
      byRank = $('axis').value === 'rank';
    Array.from({ length: n }, (_, i) => i)
      .sort((x, y) => keys[x] - keys[y] || x - y)
      .forEach((x, r) => {
        rank[x] = r;
      });
    const e = state.against && SD.libraryById(state.against);
    let u = null,
      first = -1;
    if (e) {
      u = SD.record(e.sort, keys).q;
      let k = 0;
      while (k < t.q.length && k < u.length && t.q[k] === u[k]) k++;
      if (k < Math.max(t.q.length, u.length)) first = k >> 1;
    }
    const m = Math.max(t.q.length, u ? u.length : 0) >> 1,
      left = 14,
      top = 22,
      W = w - 28,
      one = (u ? (h - 14) / 2 : h - 8) - top,
      pane = (q, y0, title) => {
        c.fillStyle = '#B5FF00';
        c.fillText(title, left, y0 + 14);
        if (!y0) {
          let x = w - 14;
          for (const [col, s] of [
            ['#FF4DA6', 'second element'],
            ['#0DEDF7', 'first element']
          ]) {
            x -= c.measureText(s).width;
            c.fillStyle = '#A9BCE8';
            c.fillText(s, x, 14);
            c.fillStyle = col;
            c.beginPath();
            c.arc(x - 9, 10, 4, 0, 7);
            c.fill();
            x -= 34;
          }
        }
        const s = m > 6000 ? 1 : m > 1200 ? 1.5 : m > 200 ? 2.4 : 4;
        c.globalAlpha = m > 20000 ? 0.35 : m > 4000 ? 0.6 : 0.9;
        for (const j of [0, 1]) {
          c.fillStyle = j ? '#FF4DA6' : '#0DEDF7';
          for (let k = j; k < q.length; k += 2) {
            const z = byRank ? rank[q[k]] : q[k];
            c.fillRect(left + ((k >> 1) / m) * W, y0 + top + (n > 1 ? z / (n - 1) : 0) * (one - s), s, s);
          }
        }
        c.globalAlpha = 1;
        if (first >= 0) {
          const x = left + (first / m) * W;
          c.strokeStyle = '#FFFF00';
          c.lineWidth = 1.5;
          c.beginPath();
          c.moveTo(x, y0 + top - 4);
          c.lineTo(x, y0 + top + one);
          c.stroke();
        }
      };
    pane(
      t.q,
      0,
      'this sort: ' + N(t.q.length >> 1) + ' questions' + (t.q.length >= 2 * SD.CAP * n ? ' (the first ones)' : '')
    );
    if (u) pane(u, (h + 6) / 2, e.name + ': ' + N(u.length >> 1) + ' questions');
    const say = (q, k) =>
      2 * k < q.length ? 'about the elements ' + q[2 * k] + ' and ' + q[2 * k + 1] : 'nothing more';
    $('plotNote').textContent = !e
      ? 'From left to right: one question after the other. Every question is two dots, one for each element that it compares.'
      : first < 0
        ? 'Both ask the same questions on this input.'
        : (first
            ? 'The first ' +
              (first > 1 ? N(first) + ' questions are' : 'question is') +
              ' the same. Then this sort asks '
            : 'They differ from the first question on: this sort asks ') +
          say(t.q, first) +
          ', and ' +
          e.name +
          ' ' +
          say(u, first) +
          '.';
  }
  $('against').addEventListener('change', () => {
    state.against = $('against').value;
    drawQuestions();
  });
  $('axis').addEventListener('change', drawQuestions);

  /* ---------- evidence 3: relatives ---------- */
  function fillNear() {
    const R = state.R,
      L = $('nearList');
    L.replaceChildren();
    const total = state.B.probes.length,
      all = R.exact.concat(R.near);
    if (!all.length) {
      $('nearIntro').textContent = '';
      $('strip').replaceChildren();
      $('stripTitle').textContent = '';
      return;
    }
    $('nearIntro').textContent =
      'How many of the ' +
      total +
      ' inputs do the known sorts treat with exactly the same questions? One other question is enough to rule out a sort.';
    for (const x of all.slice(0, 9)) {
      const b = el('button', null, 'near');
      b.type = 'button';
      b.dataset.id = x.id;
      b.append(el('span', x.name));
      const m = el('span', null, 'meter' + (x.same === total ? ' full' : '')),
        i = el('i');
      i.style.width = (100 * x.same) / total + '%';
      if (x.same === total) i.style.background = 'var(--lime)';
      m.append(i);
      const q = x.first;
      b.append(
        m,
        el('span', x.same + '/' + total, 'num'),
        el(
          'span',
          x.loose
            ? 'the same questions, but some the other way round'
            : x.early
              ? 'the same after one question in advance'
              : x.turned
                ? 'the same on the input from right to left'
                : !q
                  ? 'the same questions everywhere'
                  : 'first difference: input ' + (q.probe + 1) + ', question ' + N(q.same + 1),
          'why'
        )
      );
      b.addEventListener('click', () => {
        state.near = x.id;
        fillStrip();
      });
      L.append(b);
    }
    fillStrip();
  }
  function fillStrip() {
    const R = state.R,
      x = R.exact.concat(R.near).find((y) => y.id === state.near);
    document.querySelectorAll('.near').forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === state.near));
    if (!x) return;
    const miss = new Set(x.loose || x.early || x.turned ? [] : x.miss);
    $('stripTitle').textContent =
      'Every box is one input: blue where this sort and ' +
      x.name +
      ' ask the same, pink where they differ. Click on one to see the questions.';
    $('strip').replaceChildren(
      ...state.B.probes.map((p, i) => {
        const b = el('button', null, miss.has(i) ? 'miss' : '');
        b.type = 'button';
        b.dataset.i = i;
        b.title = 'input ' + (i + 1) + ', ' + KIND[p.kind] + ', n = ' + p.keys.length;
        b.setAttribute('aria-label', b.title + (miss.has(i) ? ': other questions' : ': the same questions'));
        if (i === state.probe) b.classList.add('on');
        b.addEventListener('click', () => {
          state.against = x.id;
          fillAgainst();
          setProbe(i, true);
          openEvidence('questions');
        });
        return b;
      })
    );
  }

  /* ---------- where the sort comes from ---------- */
  $('runArray').addEventListener('click', () =>
    examine({ source: 'browser', typed: false }, 'Array.prototype.sort in this browser')
  );
  $('runTyped').addEventListener('click', () =>
    examine({ source: 'browser', typed: true }, 'typed arrays in this browser')
  );
  DATA.examples.forEach((x, i) => {
    const o = el('option', x.name);
    o.value = i;
    $('example').append(o);
  });
  const mine = keep.get('code');
  if (mine) {
    const o = el('option', 'your last code');
    o.value = 'mine';
    $('example').append(o);
  }
  $('code').value = DATA.examples[0].code;
  $('example').addEventListener('change', () => {
    const v = $('example').value;
    $('code').value = v === 'mine' ? mine : DATA.examples[+v].code;
  });
  $('runCode').addEventListener('click', () => {
    const code = $('code').value,
      x = DATA.examples.find((e) => e.code === code);
    if (!x) keep.set('code', code);
    examine({ source: 'code', code: code }, x ? x.name : 'your code');
  });
  $('code').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      $('runCode').click();
    }
  });
  DATA.adapters.forEach((x, i) => {
    const o = el('option', x.name);
    o.value = i;
    $('adapter').append(o);
  });
  const adapter = () => DATA.adapters[+$('adapter').value || 0];
  const showAdapter = () => {
    const x = adapter();
    $('adapterCode').replaceChildren(
      ...x.code
        .split('\n')
        .flatMap((l) => [
          /<-- put the sort/.test(l) ? el('mark', l) : document.createTextNode(l),
          document.createTextNode('\n')
        ])
    );
    const m = $('adapterCode').querySelector('mark');
    const box = $('adapterCode');
    box.scrollTop = 0;
    if (m)
      box.scrollTop = Math.max(
        0,
        m.getBoundingClientRect().top - box.getBoundingClientRect().top - box.clientHeight / 2
      );
    $('command').textContent = x.run;
  };
  $('adapter').addEventListener('change', showAdapter);
  $('copyAdapter').addEventListener('click', () => copy($('copyAdapter'), adapter().code));
  $('saveAdapter').addEventListener('click', () => save(adapter().file.replace(/.*\//, ''), adapter().code));
  $('saveProbes').addEventListener('click', () => save('probes.txt', SD.probesText(state.B)));
  const open = (file) => {
    if (!file) return;
    const r = new FileReader();
    r.onload = () => {
      openSuspect('any');
      examine({ source: 'traces', text: String(r.result) }, file.name);
    };
    r.readAsText(file);
  };
  $('tracesFile').addEventListener('change', () => {
    open($('tracesFile').files[0]);
    $('tracesFile').value = '';
  });
  $('tracesLabel').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      $('tracesFile').click();
    }
  });
  let depth = 0;
  const files = (e) => e.dataTransfer && Array.from(e.dataTransfer.types).includes('Files');
  addEventListener('dragenter', (e) => {
    if (files(e)) {
      depth++;
      document.body.classList.add('dropping');
    }
  });
  addEventListener('dragleave', (e) => {
    if (files(e) && --depth <= 0) {
      depth = 0;
      document.body.classList.remove('dropping');
    }
  });
  addEventListener('dragover', (e) => {
    if (files(e)) e.preventDefault();
  });
  addEventListener('drop', (e) => {
    if (files(e)) {
      e.preventDefault();
      depth = 0;
      document.body.classList.remove('dropping');
      open(e.dataTransfer.files[0]);
    }
  });
  options($('libSort'));
  options($('against'), 'no other sort');
  const libNote = () => {
    const e = SD.libraryById($('libSort').value);
    $('libNote').textContent = e.how + '. ' + e.of.join('; ') + '.';
  };
  $('libSort').addEventListener('change', libNote);
  libNote();
  $('runLib').addEventListener('click', () => {
    const e = SD.libraryById($('libSort').value);
    examine({ source: 'library', id: e.id }, 'port of ' + e.name);
  });

  /* ---------- the list of known sorts ---------- */
  for (const g in GROUPS) {
    const o = el('option', GROUPS[g]);
    o.value = g;
    $('group').append(o);
  }
  function rows() {
    const q = $('filter').value.trim().toLowerCase().split(/\s+/).filter(Boolean),
      out = [];
    for (const g in GROUPS) {
      if ($('group').value && $('group').value !== g) continue;
      const L = SD.library.filter(
        (e) =>
          e.group === g &&
          q.every((w) => (e.name + ' ' + e.of.join(' ') + ' ' + e.how + ' ' + (e.real || '')).toLowerCase().includes(w))
      );
      if (!L.length) continue;
      const r = el('tr', null, 'grp'),
        d = el('td', GROUPS[g] + ' · ' + L.length);
      d.colSpan = 4;
      r.append(d);
      out.push(r);
      for (const e of L) {
        const tr = el('tr'),
          a = el('a', e.name),
          name = el('td'),
          of = el('td');
        if (e.url) {
          a.href = e.url;
          a.target = '_blank';
          a.rel = 'noopener';
          name.append(a);
        } else name.textContent = e.name;
        e.of.forEach((x) => of.append(el('div', x)));
        tr.append(
          name,
          of,
          el('td', e.how),
          e.real ? el('td', e.real) : el('td', 'nothing; written from the source code', 'none')
        );
        out.push(tr);
      }
    }
    $('knownRows').replaceChildren(...out);
  }
  $('filter').addEventListener('input', rows);
  $('group').addEventListener('change', rows);
  rows();

  /* ---------- sizes that can be dragged ---------- */
  function drag(handle, across, get, set, least, most) {
    const root = document.documentElement;
    const put = (v) => {
      const x = Math.max(least(), Math.min(most(), v));
      set(x);
      draw();
    };
    handle.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      handle.setPointerCapture(e.pointerId);
      handle.classList.add('is-dragging');
      const s = across ? e.clientX : e.clientY,
        v = get();
      const move = (f) => put(v + (across ? f.clientX : f.clientY) - s),
        up = () => {
          handle.classList.remove('is-dragging');
          handle.removeEventListener('pointermove', move);
          handle.removeEventListener('pointerup', up);
          handle.removeEventListener('pointercancel', up);
        };
      handle.addEventListener('pointermove', move);
      handle.addEventListener('pointerup', up);
      handle.addEventListener('pointercancel', up);
    });
    handle.addEventListener('keydown', (e) => {
      const d = {
        ArrowLeft: across ? -24 : 0,
        ArrowRight: across ? 24 : 0,
        ArrowUp: across ? 0 : -24,
        ArrowDown: across ? 0 : 24
      }[e.key];
      if (d) {
        e.preventDefault();
        put(get() + d);
      }
    });
    void root;
  }
  const bench = $('bench'),
    side = bench.querySelector('.side');
  drag(
    $('colResizer'),
    true,
    () => side.offsetWidth,
    (v) => bench.style.setProperty('--left', v + 'px'),
    () => 340,
    () => bench.offsetWidth - 420
  );
  drag(
    $('rowResizer'),
    false,
    () => bench.offsetHeight,
    (v) => bench.style.setProperty('--bench', v + 'px'),
    () => 620,
    () => 1600
  );
  new ResizeObserver(() => draw()).observe($('mergeBox').parentElement.parentElement);

  battery(1);
  showAdapter();
  const known = /known=([\w.+-]+)/.exec(decodeURIComponent(location.hash));
  if (known && SD.libraryById(known[1])) {
    openSuspect('lib');
    $('libSort').value = known[1];
    libNote();
    $('runLib').click();
  } else $('runArray').click();
})();
