{ Sorts every probe on stdin with TList.Sort and prints which elements it compared. See README.md for the format.
  fpc -O1 pascal_sort.pas      ./pascal_sort }
{$mode objfpc}{$H+}
program pascal_sort;
uses Classes;
const CAP = 50;      { write down at most 50 n questions for n elements }
type PE = ^TE; TE = record key, id: longint; end;
var asked, most: int64; line: string; a: array of TE; l: TList; i, n, k: longint; outbuf, inbuf: array[0..1 shl 20] of char;
function cmp(x, y: pointer): longint;
begin
  if asked < most then begin inc(asked); write(PE(x)^.id, ' ', PE(y)^.id, ' '); end;
  if PE(x)^.key < PE(y)^.key then exit(-1); if PE(x)^.key > PE(y)^.key then exit(1); exit(0);
end;
begin
  settextbuf(output, outbuf); settextbuf(input, inbuf);
  while not eof do begin
    readln(line); if (length(line) > 0) and (line[1] = '#') then begin writeln(line); continue; end;
    n := 0; setlength(a, length(line) + 1); i := 1;
    while i <= length(line) do begin
      while (i <= length(line)) and (line[i] = ' ') do inc(i); if i > length(line) then break;
      k := 0; while (i <= length(line)) and (line[i] in ['0'..'9']) do begin k := 10 * k + ord(line[i]) - 48; inc(i); end; a[n].key := k; a[n].id := n; inc(n);
    end;
    l := TList.create; for i := 0 to n - 1 do l.add(@a[i]); asked := 0; most := CAP * n;
    l.sort(@cmp);      { <-- put the sort to be tested here }
    write('|'); for i := 0 to n - 1 do write(' ', PE(l[i])^.id); writeln; l.free;
  end;
end.
