/* All modules in the order in which they build on each other. In Node.js: const SD = require('./src/all.js') */
const fs = require('fs'),
  path = require('path');
const NAMES = [
  'policies',
  'trace',
  'timsort',
  'mergesorts',
  'heapsorts',
  'quicksorts',
  'rust',
  'powersorts',
  'languages',
  'families',
  'textbook',
  'others',
  'described',
  'copyleft/',
  'solve',
  'library',
  'probes',
  'structure',
  'detect'
];
/* copyleft/ is a folder with ports that have other licenses than the rest. Everything also works without it, and without
 * any of its files */
const files = (folder) => {
  try {
    const list = fs.readdirSync(path.join(__dirname, folder));
    return list.sort().map((f) => folder + f.replace(/\.js$/, ''));
  } catch (e) {
    return [];
  }
};
const there = NAMES.flatMap((name) => (name.endsWith('/') ? files(name) : name));
let SD;
for (const name of there) SD = require('./' + name + '.js');
module.exports = SD;
SD.modules = there;
