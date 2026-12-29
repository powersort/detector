% Sorts every probe on stdin with predsort/3 and prints which elements it compared. See README.md for the format.
% swipl prolog_sort.pl
:- initialization(main).
cap(50).      % write down at most 50 n questions for n elements
ask(O, K1-I1, K2-I2) :- nb_getval(left, L), ( L > 0 -> L1 is L-1, nb_setval(left, L1), format("~d ~d ", [I1, I2]) ; true ), compare(O0, K1, K2), ( O0 == (=) -> O = (<) ; O = O0 ).      % predsort drops elements for which = is said
line(S) :- sub_string(S, 0, 1, _, "#"), !, writeln(S).
line(S) :-
    split_string(S, " ", " ", Ps), findall(K, (member(P, Ps), P \== "", number_string(K, P)), Ks), length(Ks, N), cap(C), L is C*N, nb_setval(left, L), findall(K-I, nth0(I, Ks, K), A),
    predsort(ask, A, R),      % <-- put the sort to be tested here
    write("|"), forall(member(_-I, R), format(" ~d", [I])), nl.
loop :- read_line_to_string(user_input, S), ( S == end_of_file -> true ; line(S), loop ).
main :- loop, halt.
