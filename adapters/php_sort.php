<?php /* Sorts every probe on stdin with PHP's own sort and prints which elements it compared. See README.md for the format. */
const CAP = 50;      // write down at most 50 n questions for n elements
while (($line = fgets(STDIN)) !== false) {
    if ($line[0] === '#') { echo $line; continue; }
    $a = []; foreach (preg_split('/\s+/', trim($line)) as $i => $k) $a[] = [(int) $k, $i];
    $log = []; $left = CAP * count($a);
    usort($a, function ($x, $y) use (&$log, &$left) { if ($left-- > 0) { $log[] = $x[1]; $log[] = $y[1]; } return $x[0] <=> $y[0]; });      // <-- put the sort to be tested here
    echo implode(' ', $log), ' | ', implode(' ', array_column($a, 1)), "\n";
}
