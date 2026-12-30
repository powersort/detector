; Sorts every probe on stdin with the sort of CHICKEN Scheme and prints which elements it compared. See README.md for the format.
; csi -s chicken_sort.scm
(import scheme (chicken base) (chicken sort) (chicken io) (chicken string))
(define cap 50)      ; write down at most 50 n questions for n elements
(let next () (let ((line (read-line))) (unless (eof-object? line)
  (if (and (> (string-length line) 0) (char=? (string-ref line 0) #\#)) (begin (display line) (newline))
    (let* ((keys (map string->number (string-split line " "))) (log '()) (left (* cap (length keys))) (a (let loop ((k keys) (i 0)) (if (null? k) '() (cons (cons (car k) i) (loop (cdr k) (+ i 1))))))
           (less (lambda (x y) (when (> left 0) (set! left (- left 1)) (set! log (cons (cdr y) (cons (cdr x) log)))) (< (car x) (car y))))
           (r (sort a less)))      ; <-- put the sort to be tested here
      (for-each (lambda (i) (display i) (display " ")) (reverse log)) (display "|") (for-each (lambda (e) (display " ") (display (cdr e))) r) (newline)))
  (next))))
