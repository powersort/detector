;; Sorts every probe on stdin with a sort of Guile Scheme and prints which elements it compared. See README.md for the format.
;; guile guile_sort.scm [vector]
(use-modules (ice-9 rdelim) (srfi srfi-1))
(define cap 50)      ; write down at most 50 n questions for n elements
(define vec? (and (pair? (cdr (command-line))) (string=? (cadr (command-line)) "vector")))
(let loop ((line (read-line)))
  (unless (eof-object? line)
    (if (string-prefix? "#" line) (begin (display line) (newline))
        (let* ((keys (map string->number (string-tokenize line))) (a (map cons keys (iota (length keys)))) (log '()) (left (* cap (length keys))))
          (define (less x y) (when (> left 0) (set! left (- left 1)) (set! log (cons* (cdr y) (cdr x) log))) (< (car x) (car y)))
          (define s (if vec? (vector->list (sort (list->vector a) less)) (sort a less)))      ; <-- put the sort to be tested here
          (for-each (lambda (i) (display i) (display " ")) (reverse log)) (display "|")
          (for-each (lambda (e) (display " ") (display (cdr e))) s) (newline)))
    (loop (read-line))))
