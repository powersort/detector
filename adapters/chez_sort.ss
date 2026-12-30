; Sorts every probe on stdin with the sort of Chez Scheme and prints which elements it compared. See README.md for the format.
; chez --script chez_sort.ss      (the program may also be called scheme or chezscheme)
(define cap 50)      ; write down at most 50 n questions for n elements
(define (numbers s) (let loop ([i 0] [n 0] [in? #f] [r '()]) (if (= i (string-length s)) (reverse (if in? (cons n r) r)) (let ([c (string-ref s i)]) (if (char-numeric? c) (loop (+ i 1) (+ (* 10 n) (- (char->integer c) 48)) #t r) (loop (+ i 1) 0 #f (if in? (cons n r) r)))))))
(let next () (let ([line (get-line (current-input-port))]) (unless (eof-object? line)
  (if (and (> (string-length line) 0) (char=? (string-ref line 0) #\#)) (begin (display line) (newline))
    (let* ([keys (numbers line)] [log '()] [left (* cap (length keys))] [a (let loop ([k keys] [i 0]) (if (null? k) '() (cons (cons (car k) i) (loop (cdr k) (+ i 1)))))]
           [less (lambda (x y) (when (> left 0) (set! left (- left 1)) (set! log (cons (cdr y) (cons (cdr x) log)))) (< (car x) (car y)))]
           [r (sort less a)])      ; <-- put the sort to be tested here
      (for-each (lambda (i) (display i) (display " ")) (reverse log)) (display "|") (for-each (lambda (e) (display " ") (display (cdr e))) r) (newline)))
  (next))))
