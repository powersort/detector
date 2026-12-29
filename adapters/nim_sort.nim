# Sorts every probe on stdin with the sort of Nim's standard library and prints which elements it compared. See README.md for the format.
# nim c -d:release nim_sort.nim
import std/[algorithm, strutils]
const CAP = 50      # write down at most 50 n questions for n elements
type E = object
  key, id: int
for line in stdin.lines:
  if line.startsWith("#"): echo line; continue
  var a: seq[E]
  for k in line.splitWhitespace: a.add E(key: k.parseInt, id: a.len)
  var log = ""
  var left = CAP * a.len
  proc ask(x, y: E): int =
    if left > 0: dec left; log.add $x.id & " " & $y.id & " "
    cmp(x.key, y.key)
  a.sort(ask)      # <-- put the sort to be tested here
  log.add "|"
  for e in a: log.add " " & $e.id
  echo log
