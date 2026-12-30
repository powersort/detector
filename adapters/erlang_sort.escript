#!/usr/bin/env escript
%% Sorts every probe on stdin with Erlang's lists:sort/2 and prints which elements it compared. See README.md for the format.
%% (Elixir's Enum.sort/2 calls the same function.)      escript erlang_sort.escript
-define(CAP, 50).      %% write down at most 50 n questions for n elements
main(_) -> io:setopts(standard_io, [{encoding, latin1}, binary]), loop().
loop() ->
    case io:get_line("") of
        eof -> ok;
        <<"#", _/binary>> = L -> io:put_chars(L), loop();
        L ->
            Keys = [binary_to_integer(K) || K <- binary:split(string:trim(L), <<" ">>, [global]), K =/= <<>>],
            A = lists:zip(Keys, lists:seq(0, length(Keys) - 1)),
            put(log, []), put(left, ?CAP * length(A)),
            Le = fun({K, I}, {M, J}) ->
                case put(left, get(left) - 1) of N when N > 0 -> put(log, [[integer_to_list(I), $\s, integer_to_list(J), $\s] | get(log)]); _ -> ok end,
                K =< M end,
            S = lists:sort(Le, A),      %% <-- put the sort to be tested here
            io:put_chars([lists:reverse(get(log)), "|", [[$\s, integer_to_list(I)] || {_, I} <- S], "\n"]),
            loop()
    end.
