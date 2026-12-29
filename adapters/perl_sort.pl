# Sorts every probe on stdin with Perl's own sort and prints which elements it compared. See README.md for the format.
use strict; use warnings;
my $CAP = 50;      # write down at most 50 n questions for n elements
while (my $line = <STDIN>) {
    if ($line =~ /^#/) { print $line; next }
    my $i = 0; my @a = map { [$_, $i++] } split ' ', $line; my @log; my $most = 2 * $CAP * @a;
    @a = sort { push @log, $a->[1], $b->[1] if @log < $most; $a->[0] <=> $b->[0] } @a;      # <-- put the sort to be tested here
    print join(' ', @log), ' | ', join(' ', map { $_->[1] } @a), "\n";
}
