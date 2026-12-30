// Sorts every probe on stdin with a sort of Rust's standard library and prints which elements it compared. See README.md for the format.
// rustc -O rust_sort.rs      ./rust_sort [unstable]
use std::fmt::Write as _;
use std::io::{self, BufRead, Write};

const CAP: usize = 50;      // write down at most 50 n questions for n elements
#[derive(Clone, Copy)]
struct E { key: i32, id: u32 }

fn main() {
    let unstable = std::env::args().nth(1).map_or(false, |s| s == "unstable");
    let stdin = io::stdin();
    let mut out = io::BufWriter::new(io::stdout());
    for line in stdin.lock().lines() {
        let line = line.unwrap();
        if line.starts_with('#') { writeln!(out, "{}", line).unwrap(); continue; }
        let mut a: Vec<E> = line.split_whitespace().enumerate().map(|(i, k)| E { key: k.parse().unwrap(), id: i as u32 }).collect();
        let mut log = String::new();
        let mut left = CAP * a.len();
        let cmp = |x: &E, y: &E| { if left > 0 { left -= 1; write!(log, "{} {} ", x.id, y.id).unwrap(); } x.key.cmp(&y.key) };
        if unstable { a.sort_unstable_by(cmp) } else { a.sort_by(cmp) }      // <-- put the sort to be tested here
        log.push('|');
        for e in &a { write!(log, " {}", e.id).unwrap(); }
        writeln!(out, "{}", log).unwrap();
    }
}
