/* Sorts every probe on stdin with JavaScript's own sort and prints which elements it compared. See README.md for the
 * format.
 * node javascript_sort.js [typed] (also: bun, deno) typed: TypedArray.prototype.sort instead of Array.prototype.sort */
const CAP = 50; // write down at most 50 n questions for n elements
const typed = process.argv[2] === 'typed',
  out = [];
const sort = (a, cmp) => a.sort(cmp); // <-- put the sort to be tested here
for (const line of require('fs').readFileSync(0, 'utf8').split('\n')) {
  if (line[0] === '#') {
    out.push(line);
    continue;
  }
  if (!line.trim()) continue;
  const key = line.trim().split(/\s+/).map(Number),
    log = [],
    ids = key.map((_, i) => i),
    a = typed ? Int32Array.from(ids) : ids;
  sort(a, (x, y) => {
    if (log.length < 2 * CAP * key.length) log.push(x, y);
    return key[x] - key[y];
  });
  out.push(log.join(' ') + ' | ' + a.join(' '));
}
require('fs').writeSync(1, '');
process.stdout.write(out.join('\n') + '\n');
