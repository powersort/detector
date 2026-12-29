# Sorts every probe on stdin with Tcl's lsort and prints which elements it compared. See README.md for the format.
set CAP 50      ;# write down at most 50 n questions for n elements
proc cmp {x y} { if {[incr ::left -1] >= 0} { lappend ::log [lindex $x 1] [lindex $y 1] }; expr {[lindex $x 0] - [lindex $y 0]} }
while {[gets stdin line] >= 0} {
    if {[string match "#*" $line]} { puts $line; continue }
    set a {}; set i -1; foreach k $line { lappend a [list $k [incr i]] }
    set log {}; set left [expr {$CAP * [llength $a]}]
    set a [lsort -command cmp $a]      ;# <-- put the sort to be tested here
    puts "$log | [lmap e $a {lindex $e 1}]"
}
