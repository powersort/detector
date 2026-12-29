#!/usr/bin/env node
/* The detector on the command line.
 *   node detect.js -- python3 adapters/python_sort.py    gives the inputs to a program, and says which sort it uses
 *   node detect.js traces.txt                            says which sort wrote these traces
 *   node detect.js --probes > probes.txt                 writes the inputs
 *   node detect.js --list [word ...]                     lists the known sorts
 * Options: --seed N (another battery of inputs), --keep FILE (keeps the traces), --json (for other programs)
 * Exit code: 0 for a known or a textbook sort, 1 for neither, 2 if something is wrong */
const fs = require('fs'),
  { spawnSync } = require('child_process'),
  SD = require('./src/all.js');
const all = process.argv.slice(2),
  cut = all.indexOf('--'),
  command = cut < 0 ? null : all.slice(cut + 1),
  args = cut < 0 ? all : all.slice(0, cut);
const flag = (n) => {
    const i = args.indexOf(n);
    if (i < 0) return false;
    args.splice(i, 1);
    return true;
  },
  value = (n, d) => {
    const i = args.indexOf(n);
    return i < 0 ? d : args.splice(i, 2)[1];
  },
  fail = (text) => {
    console.error(text);
    process.exit(2);
  };
const usage = fs
  .readFileSync(__filename, 'utf8')
  .split('*/')[0]
  .replace(/^.*\/\*/s, '')
  .replace(/^ \* ?/gm, '')
  .trim();
/* ... --probes | head */
process.stdout.on('error', (e) => process.exit(e.code === 'EPIPE' ? 0 : 2));
if (flag('--help') || flag('-h')) {
  console.log(usage);
  return;
}
const json = flag('--json'),
  seed = +value('--seed', 1),
  keep = value('--keep', null);
if (!Number.isInteger(seed) || seed < 0) fail('--seed needs a number');
if (flag('--probes')) {
  process.stdout.write(SD.probesText(SD.battery(args.length ? +args[0] : seed)));
  return;
}
if (flag('--list')) {
  const q = args.map((a) => a.toLowerCase());
  for (const e of SD.library)
    if (q.every((w) => (e.id + ' ' + e.name + ' ' + e.of.join(' ') + ' ' + e.how).toLowerCase().includes(w)))
      console.log(e.id.padEnd(26) + e.name + '\n' + e.of.map((x) => ' '.repeat(28) + x).join('\n'));
  return;
}
let text;
if (command && command.length) {
  const r = spawnSync(command[0], command.slice(1), {
    input: SD.probesText(SD.battery(seed)),
    encoding: 'utf8',
    maxBuffer: 1 << 30,
    stdio: ['pipe', 'pipe', 'inherit']
  });
  if (r.error) fail('cannot run ' + command[0] + ': ' + r.error.message);
  if (r.status) fail(command[0] + ' stopped with exit code ' + r.status);
  text = r.stdout;
} else if (args.length !== 1) fail(usage);
else
  try {
    text = fs.readFileSync(args[0] === '-' ? 0 : args[0], 'utf8');
  } catch (e) {
    fail('cannot read ' + args[0] + ': ' + e.message);
  }
if (keep) fs.writeFileSync(keep, text);
let T;
try {
  T = SD.parseTraces(text);
} catch (e) {
  fail('These are not traces: ' + e.message);
}
const B = SD.batteryByName(T.name);
if (!B)
  fail(
    'The traces do not say which battery they belong to. Their first line should be the first line of the file of probes.'
  );
const R = SD.detect(B, T),
  V = SD.verdict(R);
if (json)
  console.log(
    JSON.stringify(
      {
        level: R.level,
        title: V.title,
        lead: V.lead,
        points: V.points,
        sorts: R.exact.map((s) => s.entry.id),
        families: R.families.map((f) => ({
          family: f.id,
          choices: f.best.picks,
          least: f.best.least,
          most: f.best.most,
          combinations: f.open.length
        })),
        policy: V.policy ? V.policy.policy.id : null,
        near: R.near.map((s) => ({ id: s.entry.id, same: s.same })),
        battery: B.name,
        probes: B.probes.length
      },
      null,
      1
    )
  );
else {
  const wrap = (s, ind) =>
    s
      .replace(/(\S.{0,96}\S|\S)(?:\s+|$)/g, (m, l) => l + '\n')
      .trimEnd()
      .split('\n')
      .map((l, i) => (i ? ' '.repeat(ind) : '') + l)
      .join('\n');
  console.log(
    '\n' +
      V.title.toUpperCase() +
      '\n' +
      (V.lead ? wrap(V.lead, 0) + '\n' : '') +
      '\n' +
      V.points.map((p) => '- ' + wrap(p, 2)).join('\n') +
      '\n'
  );
}
process.exitCode =
  R.level === 'broken' ? 2 : R.level === 'library' || R.level === 'loose' || R.level === 'family' ? 0 : 1;
