// Template: binary search last false
// Signal: monotone predicate, want the last bad answer
//         (e.g. maximum feasible x: call it with is_good(x) = !feasible(x)).
// Assumes: integer domain; on a 0-based array a[0..n-1] call last_false(-1, n, ...) (returns -1 if none is bad):
// - l is bad
// - r is good
// - answer is in [l, r)
// Exposes: last_false(l, r, is_good).
// Complexity: at most ceil(log2(r - l)) predicate calls.
// Note: is_good is only called strictly inside (l, r), so l and r may be
//       virtual sentinels such as -1 and n that are never evaluated.
// Main trap: mixing this variant with first-true semantics and returning the wrong endpoint.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/patterns/binary-search/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/binary-search/factorymachines/
// Invariant:
// - l is bad
// - r is good
// - answer is in [l, r)

#include <functional>
#include <iostream>

using namespace std;

long long last_false(long long l, long long r, const function<bool(long long)> &is_good) {
    while (r - l > 1) {
        long long mid = l + (r - l) / 2;
        if (is_good(mid)) {
            r = mid;
        } else {
            l = mid;
        }
    }
    return l;
}

int main() {
    auto is_good = [](long long x) { return x * x >= 30; };
    cout << last_false(0, 30, is_good) << '\n';
    return 0;
}
