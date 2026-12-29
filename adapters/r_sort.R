# Sorts every probe on stdin with R's sort of objects that have a class, and prints which elements it compared. See README.md for the format.
# Rscript r_sort.R < probes.txt > traces.txt
CAP <- 50        # write down at most 50 n questions for n elements
keys <- NULL; asked <- 0

# An element is its place in the input. R asks a == b and then, if they are not equal, also a > b. That is one question, so only the first one is written down.
`[.element` <- function(x, i) structure(unclass(x)[i], class = "element")
is.numeric.element <- function(x) FALSE
`==.element` <- function(e1, e2) {
  a <- unclass(e1); b <- unclass(e2); asked <<- asked + 1
  if (asked <= CAP * length(keys)) cat(a, b, "")
  keys[a + 1L] == keys[b + 1L]
}
`>.element` <- function(e1, e2) keys[unclass(e1) + 1L] > keys[unclass(e2) + 1L]

for (line in readLines(file("stdin"))) {
  if (line == "") next
  if (startsWith(line, "#")) { cat(line, "\n", sep = ""); next }
  keys <- as.integer(strsplit(line, " ", fixed = TRUE)[[1]]); asked <- 0
  a <- structure(seq_along(keys) - 1L, class = "element")
  r <- sort(a)                                                   # <-- put the sort to be tested here
  cat("|", unclass(r)); cat("\n")
}
