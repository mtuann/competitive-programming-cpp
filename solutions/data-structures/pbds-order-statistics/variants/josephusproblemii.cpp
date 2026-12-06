// Problem: Josephus Problem II
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/2163
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/pbds-order-statistics/josephusproblemii/
// Idea: no PBDS: a Fenwick tree over positions 1..n holding 1 for every child still in the circle. The removal
// rank is the same as in the main file, pos = (pos + k) mod size (0-based); the child with that rank is the
// (pos + 1)-th one, found by the Fenwick binary-lifting descent in O(log n), then removed with add(-1).
// Complexity: O(n log n) time, O(n) memory; portable to any compiler.

#include <iostream>
#include <string>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    long long k;
    cin >> n >> k;
    vector<int> bit(n + 1, 0);
    for (int i = 1; i <= n; ++i) {  // O(n) build: every position holds 1
        bit[i] += 1;
        int j = i + (i & -i);
        if (j <= n) bit[j] += bit[i];
    }
    int LOG = 1;
    while ((1 << LOG) <= n) ++LOG;

    auto kth = [&](int r) {  // smallest position p with prefix(p) >= r (1-based r)
        int p = 0;
        for (int step = 1 << (LOG - 1); step > 0; step >>= 1) {
            if (p + step <= n && bit[p + step] < r) {
                p += step;
                r -= bit[p];
            }
        }
        return p + 1;
    };

    string out;
    long long pos = 0;
    for (int size = n; size >= 1; --size) {
        pos = (pos + k) % size;
        int child = kth((int)pos + 1);
        for (int i = child; i <= n; i += i & -i) bit[i] -= 1;
        out += to_string(child);
        out += (size > 1 ? ' ' : '\n');
    }
    cout << out;
    return 0;
}
