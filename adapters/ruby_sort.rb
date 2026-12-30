# Sorts every probe on stdin with Ruby's own sort and prints which elements it compared. See README.md for the format.
CAP = 50      # write down at most 50 n questions for n elements
E = Struct.new(:key, :id)
STDIN.each_line do |line|
  if line.start_with?("#") then print line; next end
  a = line.split.each_with_index.map { |k, i| E.new(k.to_i, i) }
  log = []
  a = a.sort { |x, y| log << x.id << y.id if log.size < 2 * CAP * a.size; x.key <=> y.key }      # <-- put the sort to be tested here
  puts "#{log.join(' ')} | #{a.map(&:id).join(' ')}"
end
