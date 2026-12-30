"""Sorts every probe on stdin with NumPy, as an array of objects, and prints which elements it compared. See README.md for the format.
python3 numpy_sort.py [stable|quicksort|heapsort]"""
import sys
import numpy as np

CAP = 50                                    # write down at most 50 n questions for n elements
kind = sys.argv[1] if len(sys.argv) > 1 else "stable"
log = []

class E(object):
    __slots__ = ("key", "id")
    def __init__(self, key, id): self.key = key; self.id = id
    def __lt__(self, other): log.append(self.id); log.append(other.id); return self.key < other.key

for line in sys.stdin:
    if line.startswith("#"): sys.stdout.write(line); continue
    items = [E(int(k), i) for i, k in enumerate(line.split())]; n = len(items)
    a = np.empty(n, dtype=object); a[:] = items
    del log[:]; a.sort(kind=kind)
    print(" ".join(map(str, log[:2 * CAP * n] + ["|"] + [e.id for e in a])))
