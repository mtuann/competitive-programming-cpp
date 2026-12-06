// Problem: Sum of Two Values (CSES 1640), one-pass map version
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1640
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/two-pointers/sumoftwovalues/
// Convention: positions are 1-based, as printed.
// Idea: read the values in order; before storing a[i], look up x - a[i] among the values already seen
//       (map value -> position). A hit is a pair of distinct positions; no sorting, so the original
//       positions come for free. std::map instead of unordered_map: no anti-hash slowdowns.
// Complexity: O(n log n) time (one lookup and one insert per value), O(n) memory.

#include <iostream>
#include <map>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    long long x;
    cin >> n >> x;
    map<long long, int> seen;  // value -> a position holding it (the first one)
    for (int i = 1; i <= n; ++i) {
        long long a;
        cin >> a;
        auto it = seen.find(x - a);
        if (it != seen.end()) {
            cout << it->second << ' ' << i << '\n';
            return 0;
        }
        seen.emplace(a, i);    // keeps the first position if a repeats
    }
    cout << "IMPOSSIBLE\n";
    return 0;
}
