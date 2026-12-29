" Sorts every probe of a file with Vim's sort() and prints which elements it compared. See README.md for the format.
" PROBES=probes.txt TRACES=traces.txt vim -u NONE -N -es -S vim_sort.vim
let s:cap = 50      " write down at most 50 n questions for n elements
let s:out = []
func! Ask(x, y)
  if len(s:log) < s:most | call extend(s:log, [a:x[1], a:y[1]]) | endif
  return a:x[0] - a:y[0]
endfunc
for s:line in readfile($PROBES)
  if s:line[0] ==# '#' | call add(s:out, s:line) | continue | endif
  let s:a = map(split(s:line), '[str2nr(v:val), v:key]') | let s:log = [] | let s:most = 2 * s:cap * len(s:a)
  call sort(s:a, 'Ask')      " <-- put the sort to be tested here
  call add(s:out, join(s:log, ' ') . ' | ' . join(map(s:a, 'v:val[1]'), ' '))
endfor
call writefile(s:out, $TRACES)
qa!
