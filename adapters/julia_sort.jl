# Sorts every probe on stdin with Julia's own sort and prints which elements it compared. See README.md for the format.
# julia julia_sort.jl
const CAP = 50      # write down at most 50 n questions for n elements
function main()
    for line in eachline(stdin)
        if startswith(line, "#"); println(line); continue; end
        key = parse.(Int, split(line)); trace = Int[]; most = 2CAP * length(key)
        a = collect(zip(key, 0:length(key)-1))
        ask(x, y) = (length(trace) < most && push!(trace, x[2], y[2]); x[1] < y[1])
        b = sort(a, lt = ask)      # <-- put the sort to be tested here
        println(join(trace, ' '), " | ", join(last.(b), ' '))
    end
end
main()
