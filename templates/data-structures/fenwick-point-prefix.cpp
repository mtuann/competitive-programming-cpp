// Template: Fenwick tree / BIT
// Signal: point updates plus prefix or range sums.
// Assumes: the public API is 0-based and inclusive, same convention as Prefix Sums: add(i, delta) changes a[i],
//   sum_prefix(r) = a[0] + ... + a[r] (r = -1 gives 0), sum_range(l, r) = a[l] + ... + a[r]. The tree inside is
//   1-based (documented exception: idx & -idx is 0 at idx = 0), so each public call adds 1 once. Combine = addition.
// Exposes: Fenwick with add(i, delta), sum_prefix(r), sum_range(l, r).
// Complexity: O(log n) per update or query, O(n) memory.
// Main trap: calling the loops with a 0-based idx (add never stops at 0); the ++idx line does the shift once.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/fenwick-tree/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/fenwick-tree/cvp00001/

#include <iostream>
#include <vector>

using namespace std;

struct Fenwick {
    int n;
    vector<long long> bit;  // bit[1..n]: 1-based inside, because idx & -idx is 0 at idx = 0

    explicit Fenwick(int n) : n(n), bit(n + 1, 0) {}

    void add(int idx, long long delta) {  // a[idx] += delta, idx is 0-based
        ++idx;                            // public 0-based index -> tree position 1..n
        for (; idx <= n; idx += idx & -idx) {
            bit[idx] += delta;
        }
    }

    long long sum_prefix(int idx) const {  // a[0] + ... + a[idx], 0-based inclusive; idx = -1 gives 0
        long long result = 0;
        ++idx;                             // tree position: the prefix is [1, idx] inside the tree
        for (; idx > 0; idx -= idx & -idx) {
            result += bit[idx];
        }
        return result;
    }

    long long sum_range(int l, int r) const {  // a[l] + ... + a[r], 0-based inclusive
        return sum_prefix(r) - sum_prefix(l - 1);
    }
};

int main() {
    Fenwick fw(5);
    fw.add(0, 3);
    fw.add(2, 4);
    fw.add(4, 2);
    cout << fw.sum_range(1, 4) << '\n';  // a = [3, 0, 4, 0, 2]: 0 + 4 + 0 + 2 = 6
    return 0;
}
