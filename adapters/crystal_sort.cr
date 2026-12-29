# Sorts every probe on stdin with a sort of Crystal's standard library and prints which elements it compared. See README.md for the format.
# crystal build --release crystal_sort.cr      ./crystal_sort [unstable]
CAP = 50 # write down at most 50 n questions for n elements
unstable = ARGV.size > 0 && ARGV[0] == "unstable"
STDIN.each_line do |line|
  if line.starts_with?("#")
    puts line
    next
  end
  key = line.split.map(&.to_i)
  a = (0...key.size).to_a
  log = IO::Memory.new
  left = CAP * a.size
  cmp = ->(x : Int32, y : Int32) { log << x << ' ' << y << ' ' if (left -= 1) >= 0; key[x] <=> key[y] }
  if unstable # <-- put the sort to be tested here
    a.unstable_sort! { |x, y| cmp.call(x, y) }
  else
    a.sort! { |x, y| cmp.call(x, y) }
  end
  puts "#{log}| #{a.join(' ')}"
end
