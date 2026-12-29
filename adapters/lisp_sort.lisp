;;; Sorts every probe on stdin with a sort of Common Lisp and prints which elements it compared. See README.md for the format.
;;; sbcl --script lisp_sort.lisp [vector|stable-vector|list]
(defvar *which* (or (second sb-ext:*posix-argv*) "vector"))
(defconstant +cap+ 50)      ; write down at most 50 n questions for n elements
(loop for line = (read-line *standard-input* nil) while line do
  (if (and (> (length line) 0) (char= (char line 0) #\#)) (write-line line)
    (let* ((keys (with-input-from-string (s line) (loop for k = (read s nil) while k collect k)))
           (a (loop for k in keys for i from 0 collect (cons k i))) (log '()) (left (* +cap+ (length a)))
           (less (lambda (x y) (when (> left 0) (decf left) (push (cdr x) log) (push (cdr y) log)) (< (car x) (car y))))
           (r (cond ((string= *which* "vector") (coerce (sort (coerce a 'vector) less) 'list))      ; <-- put the sort to be tested here
                    ((string= *which* "stable-vector") (coerce (stable-sort (coerce a 'vector) less) 'list))
                    (t (sort a less)))))
      (format t "~{~a ~}|~{ ~a~}~%" (reverse log) (mapcar #'cdr r)))))
