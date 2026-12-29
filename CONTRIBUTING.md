# Contributing

**A sort that the detector does not know, or a wrong verdict:** please open an issue and attach the traces. The issue template says how to get them.

**Code:** this repository is a copy of the main branch of the repository in which we work. So pull requests are not merged here. We take them over there, and they come back with the next update, with your name.

## Adding a sort

1. Look at the license of the original first.
   - A permissive one (MIT, BSD, Apache 2.0, …): you can translate the code. It goes into one of the modules in `src/`.
   - The LGPL, the MPL and the like: you can translate it, too, but it needs a file of its own in `src/copyleft/`, with a notice like the others there.
   - The GNU GPL: do not translate the code. Then everything would have to be under the GPL. Write down in your own words what the method does, and write the function from this description, as in `src/described.js`. Step 5 shows whether it asks the same questions.
2. Write a function `(a, cmp)` that sorts the array `a` and calls `cmp(x, y)` exactly as the original does. Many originals share parts, so look for what is there already: ways to find runs, to merge, to partition.
3. Add an entry to `src/library.js`. Its `url` is a link to the source file at a fixed version. Only published methods can be added.
4. If the project is new, add its license and its copyright notice to `tools/sources.js`, and the text of the license to `LICENSES/`. Then `npm run sources` writes the new `SOURCES.md`.
5. Compare it with the original: `node detect.js -- …` must name it. An adapter for the language is in `adapters/`, or can be written after one of these. Add the run to `eval/originals.md`.
6. `npm test` checks, among other things, that the new sort differs from every other known sort on at least three inputs. If it does not, it asks the same questions as one that is there already, and belongs into that entry.

## Adding a merge policy

Add it to `src/policies.js`, with a reference. `node eval/profiles.js` looks for run lengths on which it differs from the others, if those in `src/probes.js` are not enough.

## A new version of a language

`npm run test:newest` downloads the newest versions of the most common languages and lets them sort. `npm run test:browsers` does the same with three browsers. If one of them gets “none of these”, its sort has changed.

## Before you send something

`npm test`, and `npm run format` for the layout of the code. There are no dependencies, and it should stay like this.
