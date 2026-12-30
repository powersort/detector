// Sorts every probe on stdin with Swift's own sort and prints which elements it compared. See README.md for the format.
// swiftc -O swift_sort.swift      ./swift_sort
let CAP = 50      // write down at most 50 n questions for n elements
while let line = readLine() {
    if line.hasPrefix("#") { print(line); continue }
    var a = line.split(separator: " ").enumerated().map { (key: Int($0.element)!, id: $0.offset) }
    var log = "", left = CAP * a.count
    a.sort { x, y in
        if left > 0 { left -= 1; log += "\(x.id) \(y.id) " }
        return x.key < y.key
    }      // <-- put the sort to be tested here
    print(log + "|" + a.map { " \($0.id)" }.joined())
}
