#lang racket/base
;; Sorts every probe on stdin with Racket's own sort and prints which elements it compared. See README.md for the format.
(require racket/string)
(define cap 50)      ; write down at most 50 n questions for n elements
(for ([line (in-lines)])
  (if (string-prefix? line "#") (displayln line)
      (let* ([keys (map string->number (string-split line))] [a (for/list ([k keys] [i (in-naturals)]) (cons k i))] [log '()] [left (* cap (length keys))])
        (define (less x y) (when (> left 0) (set! left (- left 1)) (set! log (list* (cdr y) (cdr x) log))) (< (car x) (car y)))
        (define s (sort a less))      ; <-- put the sort to be tested here
        (for ([i (reverse log)]) (display i) (display " ")) (display "|")
        (for ([e s]) (display " ") (display (cdr e))) (newline))))
