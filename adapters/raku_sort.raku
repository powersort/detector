# Sorts every probe on stdin with Raku's own sort and prints which elements it compared. See README.md for the format.
# raku raku_sort.raku
constant CAP = 50;      # write down at most 50 n questions for n elements
for $*IN.lines -> $line {
  if $line.starts-with('#') { say $line; next }
  my @key = $line.words.map(*.Int); my @a = (^@key.elems).List; my $left = CAP * @a.elems; my @log;
  my @r = @a.sort(-> $x, $y { if $left > 0 { $left--; @log.push(+$x); @log.push(+$y) }; @key[$x] <=> @key[$y] });      # <-- put the sort to be tested here
  say (|@log, '|', |@r).join(' ');
}
