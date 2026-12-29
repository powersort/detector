;;; Sorts every probe of a file with the sort of Emacs and prints which elements it compared. See README.md for the format.  -*- lexical-binding: t -*-
;;; emacs --batch -l emacs_sort.el probes.txt 2> /dev/null > traces.txt
(let ((cap 50))      ; write down at most 50 n questions for n elements
  (with-temp-buffer
    (insert-file-contents (car command-line-args-left)) (setq command-line-args-left nil) (goto-char (point-min))
    (while (not (eobp))
      (let ((line (buffer-substring (line-beginning-position) (line-end-position))))
        (if (string-prefix-p "#" line) (princ (concat line "\n"))
          (let* ((keys (mapcar #'string-to-number (split-string line))) (i -1) (left (* cap (length keys))) (log nil)
                 (a (mapcar (lambda (k) (setq i (1+ i)) (cons k i)) keys))
                 (less (lambda (x y) (when (> left 0) (setq left (1- left)) (push (cdr x) log) (push (cdr y) log)) (< (car x) (car y))))
                 (r (sort a less)))      ; <-- put the sort to be tested here
            (princ (concat (mapconcat #'number-to-string (nreverse log) " ") " | " (mapconcat (lambda (e) (number-to-string (cdr e))) r " ") "\n")))))
      (forward-line 1))))
