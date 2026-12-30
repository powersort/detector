(* Sorts every probe on stdin with a sort of OCaml's standard library and prints which elements it compared. See README.md for the format.
   ocaml ocaml_sort.ml [list|array|array_stable] *)
let cap = 50      (* write down at most 50 n questions for n elements *)
let () =
  let which = if Array.length Sys.argv > 1 then Sys.argv.(1) else "list" in
  try while true do
    let line = input_line stdin in
    if line <> "" && line.[0] = '#' then print_endline line else begin
      let keys = List.filter (fun s -> s <> "") (String.split_on_char ' ' line) in
      let a = Array.of_list (List.mapi (fun i k -> (int_of_string k, i)) keys) in
      let log = Buffer.create 65536 and left = ref (cap * Array.length a) in
      let cmp (k, i) (l, j) = if !left > 0 then (decr left; Buffer.add_string log (Printf.sprintf "%d %d " i j)); compare (k : int) l in
      let a = match which with      (* <-- put the sort to be tested here *)
        | "array" -> Array.sort cmp a; a
        | "array_stable" -> Array.stable_sort cmp a; a
        | _ -> Array.of_list (List.sort cmp (Array.to_list a)) in
      print_string (Buffer.contents log); print_char '|';
      Array.iter (fun (_, i) -> Printf.printf " %d" i) a; print_newline ()
    end
  done with End_of_file -> ()
