"""Sorts every probe on stdin with SQLite's ORDER BY and prints which elements it compared. See README.md for the format.
python3 sqlite_sort.py"""
import sqlite3
import sys

CAP = 50                                    # write down at most 50 n questions for n elements
log = []

def compare(x, y):
    k, i = x.split(); l, j = y.split()
    log.append(i); log.append(j)
    return (int(k) > int(l)) - (int(k) < int(l))

db = sqlite3.connect(":memory:")
db.create_collation("probe", compare)
db.execute("create table a(x text)")
for line in sys.stdin:
    if line.startswith("#"): sys.stdout.write(line); continue
    keys = line.split(); n = len(keys)
    db.execute("delete from a"); db.executemany("insert into a values (?)", [("%s %d" % (k, i),) for i, k in enumerate(keys)])
    del log[:]
    out = [x.split()[1] for (x,) in db.execute("select x from a order by x collate probe")]      # <-- put the sort to be tested here
    print(" ".join(log[:2 * CAP * n] + ["|"] + out))
