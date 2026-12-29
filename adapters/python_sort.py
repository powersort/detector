"""Sorts every probe on stdin with Python's own sort and prints which elements it compared. See README.md for the format."""
import sys

CAP = 50                                    # write down at most 50 n questions for n elements
log = []

class E(object):
    __slots__ = ("key", "id")
    def __init__(self, key, id): self.key = key; self.id = id
    def __lt__(self, other): log.append(self.id); log.append(other.id); return self.key < other.key

def sort(a): a.sort()                       # <-- put the sort to be tested here

for line in sys.stdin:
    if line.startswith("#"): sys.stdout.write(line); continue
    a = [E(int(k), i) for i, k in enumerate(line.split())]; n = len(a)
    del log[:]; sort(a)
    print(" ".join(map(str, log[:2 * CAP * n] + ["|"] + [e.id for e in a])))
