(* Sorts every probe of a file with Wolfram Language's Sort and an ordering function, and prints which elements it compared. See README.md for the format.
   wolframscript -file wolfram_sort.wls probes.txt > traces.txt *)
cap = 50;      (* write down at most 50 n questions for n elements *)
Do[
  If[StringStartsQ[line, "#"], WriteString["stdout", line, "\n"]; Continue[]];
  keys = ToExpression /@ StringSplit[line]; most = cap*Length[keys]; asked = 0; log = Internal`Bag[];
  ask = Function[{u, v}, With[{i = First[u], j = First[v]}, If[asked++ < most, Internal`StuffBag[log, i]; Internal`StuffBag[log, j]]; Sign[keys[[j + 1]] - keys[[i + 1]]]]];
  r = Sort[element /@ Range[0, Length[keys] - 1], ask];          (* <-- put the sort to be tested here *)
  WriteString["stdout", StringRiffle[Internal`BagPart[log, All]], " | ", StringRiffle[First /@ r], "\n"],
  {line, ReadList[Last[$ScriptCommandLine], String]}]
