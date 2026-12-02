// Template: binary search first true
// Signal: monotone predicate, want the first feasible answer.
// Assumes: integer domain; on a 0-based array a[0..n-1] call first_true(-1, n, ...) (returns n if none is good):
// - l is bad
// - r is good
// - answer is in (l, r]
// Exposes: first_true(l, r, is_good).
// Complexity: at most ceil(log2(r - l)) predicate calls.
// Note: is_good is only called strictly inside (l, r), so l and r may be
//       virtual sentinels such as -1 and n that are never evaluated.
// Main trap: the predicate is not actually monotone, or endpoint meanings drift mid-loop.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/patterns/binary-search/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/binary-search/factorymachines/
// Invariant:
// - l is bad
// - r is good
// - answer is in (l, r]

#include <functional>
#include <iostream>

using namespace std;

long long first_true(long long l, long long r, const function<bool(long long)> &is_good) {
    while (r - l > 1) {
        long long mid = l + (r - l) / 2;
        if (is_good(mid)) {
            r = mid;
        } else {
            l = mid;
        }
    }
    return r;
}

int main() {
    auto is_good = [](long long x) { return x * x >= 30; };
    cout << first_true(0, 30, is_good) << '\n';
    return 0;
}
