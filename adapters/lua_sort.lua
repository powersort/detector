-- Sorts every probe on stdin with Lua's own sort and prints which elements it compared. See README.md for the format.
local CAP = 50      -- write down at most 50 n questions for n elements
for line in io.lines() do
  if line:sub(1, 1) == "#" then print(line) else
    local a, log, m = {}, {}, 0
    for k in line:gmatch("%S+") do a[#a + 1] = { key = tonumber(k), id = #a } end
    local most = 2 * CAP * #a
    table.sort(a, function(x, y) if m < most then log[m + 1] = x.id; log[m + 2] = y.id; m = m + 2 end return x.key < y.key end)      -- <-- put the sort to be tested here
    local ids = {}; for i, e in ipairs(a) do ids[i] = e.id end
    print(table.concat(log, " ") .. " | " .. table.concat(ids, " "))
  end
end
