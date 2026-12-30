/* A small card that tells every visitor of a page whether the JavaScript of this browser sorts with Powersort.
 *   <script src="https://powersort.github.io/detector/gadget.js" defer></script>
 * It floats at the bottom right until the reader scrolls on or closes it. Its link leads to the folder of this script,
 * where the detector is. Attributes of the script element:
 *   data-top="1260"   in windows of at least this width the card stands at the top right, under the header of the page
 *   data-count        the GoatCounter of the page counts the verdicts, as events js-sort-powersort and so on
 * If the page has an element with the id powersort-gadget, the card stands there and does not float.
 * build.js puts check.js in front of this file. */
(function () {
  'use strict';
  const script = document.currentScript,
    tool = new URL('./', script.src).href,
    wide = script.hasAttribute('data-top') ? `(min-width: ${parseInt(script.dataset.top, 10) || 1200}px)` : 'not all',
    CLOSED = 'powersort-gadget-closed';
  const TEXT = {
    powersort: {
      title: 'Your browser’s JavaScript sorts with Powersort.',
      text: 'It has just merged three test inputs exactly as Powersort does, and as no other method we know.',
      link: 'Run the full test'
    },
    timsort: {
      title: 'Your browser’s JavaScript still sorts with Timsort.',
      text: 'It has just merged three test inputs exactly as Timsort does, the predecessor of Powersort.',
      link: 'Run the full test'
    },
    other: {
      title: 'Your browser’s JavaScript does not sort like Powersort.',
      text: 'It has just treated three test inputs in another way.',
      link: 'What does it use?'
    }
  };
  const STYLE = `
    :host { display: block; color-scheme: dark; }
    :host(.floating) { position: fixed; z-index: 30; right: max(18px, env(safe-area-inset-right));
      bottom: max(18px, env(safe-area-inset-bottom)); width: min(396px, calc(100vw - 24px)); opacity: 0;
      visibility: hidden; transform: translateY(14px); transition: opacity .35s, transform .35s, visibility .35s; }
    :host(.floating.shown) { opacity: 1; visibility: visible; transform: none; }
    * { box-sizing: border-box; }
    .card { position: relative; display: grid; grid-template-columns: 96px 1fr; gap: 14px; align-items: center;
      max-width: 396px; padding: 13px 16px 13px 14px; border: 1px solid rgba(13, 237, 247, .5); border-radius: 14px;
      background: #001457; box-shadow: 0 10px 34px rgba(0, 8, 40, .55); color: #EAF2FF; text-align: left;
      font: 400 13.5px/1.42 "IBM Plex Sans", system-ui, -apple-system, "Segoe UI", sans-serif; }
    .title { margin: 0 0 3px; padding-right: 22px; font-weight: 600; font-size: 15px; line-height: 1.3; }
    .powersort .title { color: #B5FF00; }
    p { margin: 0; }
    a { color: #0DEDF7; font-weight: 600; white-space: nowrap; }
    svg { display: block; width: 96px; height: 58px; }
    button { position: absolute; top: 5px; right: 5px; width: 30px; height: 30px; padding: 0; border: 0;
      border-radius: 50%; background: none; color: #A9BCE8; font: 400 20px/1 system-ui, sans-serif; cursor: pointer; }
    button:hover { color: #EAF2FF; background: rgba(13, 237, 247, .14); }
    :focus-visible { outline: 3px solid #FFFF00; outline-offset: 1px; }
    @media (max-width: 460px) { :host(.floating) { right: 12px; bottom: max(12px, env(safe-area-inset-bottom)); } }
    @media ${wide} { :host(.floating) { position: absolute; z-index: 10; top: var(--top, 24px); bottom: auto;
      right: clamp(1rem, 4vw, 3rem); } }
    @media (prefers-reduced-motion: reduce) { :host(.floating) { transition: none; } }
    @media print { :host(.floating) { display: none; } }`;

  /* the runs of the first input at the bottom, and above them what was merged from them, one bar for every merge */
  function picture(runs, order, dashed) {
    const total = runs.reduce((a, b) => a + b),
      H = 58,
      block = [];
    let at = 0;
    for (const length of runs) {
      block.push({ from: at, to: at + length, level: 0 });
      at += length;
    }
    const bars = block.slice(),
      of = block.slice(); // the block to which every run belongs by now
    for (const gap of order.split(' ').map(Number)) {
      const a = of[gap],
        b = of[gap + 1],
        c = { from: a.from, to: b.to, level: 1 + Math.max(a.level, b.level) };
      of.forEach((x, i) => {
        if (x === a || x === b) of[i] = c;
      });
      bars.push(c);
    }
    const rows = 1 + Math.max(...bars.map((b) => b.level)),
      step = H / rows,
      x = (v) => (96 * v) / total;
    return (
      `<svg viewBox="0 0 96 ${H}" aria-hidden="true">` +
      bars
        .map((b) => {
          const color = b.level ? (b.level + 1 === rows ? '#FFFF00' : '#B5FF00') : '#0DEDF7',
            box = [x(b.from) + 0.8, H - (b.level + 1) * step + 1.6, x(b.to - b.from) - 1.6, step - 3.2],
            [left, top, width, height] = box.map((v) => v.toFixed(1)),
            look = dashed && b.level ? `fill="none" stroke="#7F95CF" stroke-dasharray="2 2"` : `fill="${color}"`;
          return `<rect x="${left}" y="${top}" width="${width}" height="${height}" rx="1.6" ${look}/>`;
        })
        .join('') +
      '</svg>'
    );
  }

  function card(result, place) {
    const t = TEXT[result.verdict],
      host = place || document.createElement('aside'),
      root = host.attachShadow({ mode: 'open' }),
      like = result.verdict !== 'other';
    host.dataset.verdict = result.verdict;
    if (!place) {
      host.id = 'powersort-gadget';
      host.className = 'floating';
      host.setAttribute('aria-label', 'Does this browser use Powersort?');
    }
    root.innerHTML =
      `<style>${STYLE}</style><div class="card ${result.verdict}">` +
      picture(result.runs, like ? result.order : window.powersortCheck.INPUTS[0].powersort, !like) +
      `<div><p class="title">${t.title}</p><p>${t.text} <a href="${tool}">${t.link}&nbsp;→</a></p></div>` +
      (place ? '' : '<button type="button" aria-label="Close">×</button>') +
      '</div>';
    return host;
  }

  /* localStorage can be forbidden. Then the card comes back on the next visit */
  const remember = (value) => {
    try {
      if (value) localStorage.setItem(CLOSED, value);
      return localStorage.getItem(CLOSED);
    } catch (e) {
      return null;
    }
  };

  /* calls then() as soon as ready() is true, and at the latest after ten seconds */
  const wait = (ready, then, left) => {
    if (ready() || left === 0) then();
    else setTimeout(wait, 250, ready, then, (left === undefined ? 40 : left) - 1);
  };

  function start() {
    let result;
    try {
      result = window.powersortCheck.check((a, cmp) => a.sort(cmp));
    } catch (e) {
      return; // better no card than a wrong one
    }
    if (script.hasAttribute('data-count')) {
      const counter = () => window.goatcounter && window.goatcounter.count;
      wait(counter, () => {
        if (counter()) counter()({ path: 'js-sort-' + result.verdict, title: TEXT[result.verdict].title, event: true });
      });
    }
    const place = document.getElementById('powersort-gadget');
    if (place) return void card(result, place);
    if (remember() === result.verdict) return; // closed before, and nothing has changed since

    const host = card(result),
      splash = document.getElementById('splash-screen'),
      show = () => {
        const header = document.querySelector('header');
        host.style.setProperty('--top', (header ? header.offsetHeight : 0) + 28 + 'px');
        host.classList.toggle('shown', matchMedia(wide).matches || window.scrollY < 0.35 * window.innerHeight);
      };
    host.shadowRoot.querySelector('button').addEventListener('click', () => {
      remember(result.verdict);
      for (const e of ['scroll', 'resize']) window.removeEventListener(e, show);
      host.remove();
    });
    document.body.append(host);
    wait(
      () => !splash || splash.classList.contains('is-hidden'),
      () => {
        for (const e of ['scroll', 'resize']) window.addEventListener(e, show, { passive: true });
        requestAnimationFrame(show);
      }
    );
  }
  const soon = () => (window.requestIdleCallback || ((f) => setTimeout(f, 200)))(start);
  if (document.readyState === 'complete') soon();
  else window.addEventListener('load', soon);
})();
